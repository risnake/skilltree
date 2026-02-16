import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import type { GraphNode, GraphEdge, CategoryHub } from '../../api/client';
import { getMasteryColor, getMasteryName, getXPProgress, getPlayerLevel } from '../../lib/mastery';

interface SimNode extends d3.SimulationNodeDatum {
  id: number | string;
  name: string;
  category_id: number;
  category_name: string;
  category_color: string;
  total_xp: number;
  mastery_level: number;
  log_count: number;
  radius: number;
  isHub?: boolean;
  isCenter?: boolean;
}

interface SimEdge extends d3.SimulationLinkDatum<SimNode> {
  id: number;
  edge_type: string;
}

interface DetailData {
  node: SimNode;
  connected: { name: string; type: string }[];
}

function nodeRadius(xp: number): number {
  return Math.min(60, 15 + Math.sqrt(xp) * 0.5);
}

function DetailPanel({ detail, onClose }: { detail: DetailData; onClose: () => void }) {
  const { node, connected } = detail;
  const progress = getXPProgress(node.total_xp, node.mastery_level);

  return (
    <div className="absolute top-4 right-4 w-72 bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20 animate-fade-in-up">
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        <h3 className="text-sm font-bold text-slate-100">{node.name}</h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-200 transition-colors text-lg leading-none">&times;</button>
      </div>
      <div className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: node.category_color }} />
          <span className="text-xs text-slate-400">{node.category_name}</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{
              backgroundColor: getMasteryColor(node.mastery_level) + '22',
              color: getMasteryColor(node.mastery_level),
            }}
          >
            {getMasteryName(node.mastery_level)}
          </span>
          <span className="text-xs text-amber-400 font-medium">{node.total_xp} XP</span>
        </div>

        <div>
          <div className="flex justify-between text-[10px] text-slate-500 mb-1">
            <span>{getMasteryName(node.mastery_level)}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${progress}%`, backgroundColor: getMasteryColor(node.mastery_level) }}
            />
          </div>
        </div>

        <div className="flex justify-between text-xs text-slate-400">
          <span>{node.log_count} sessions</span>
        </div>

        {connected.length > 0 && (
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5">Connected Skills</p>
            <div className="space-y-1">
              {connected.map((c, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{c.name}</span>
                  <span className="text-slate-500 capitalize">{c.type.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface SkillTreeGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  categories: CategoryHub[];
}

export function SkillTreeGraph({ nodes, edges, categories }: SkillTreeGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<d3.Simulation<SimNode, SimEdge> | null>(null);
  const [detail, setDetail] = useState<DetailData | null>(null);

  const getConnected = useCallback(
    (nodeId: number | string): { name: string; type: string }[] => {
      if (typeof nodeId === 'string') return [];
      const result: { name: string; type: string }[] = [];
      const nodeMap = new Map(nodes.map((n) => [n.id, n]));
      for (const e of edges) {
        if (e.source === nodeId) {
          const target = nodeMap.get(e.target);
          if (target) result.push({ name: target.name, type: e.edge_type });
        } else if (e.target === nodeId) {
          const source = nodeMap.get(e.source);
          if (source) result.push({ name: source.name, type: e.edge_type });
        }
      }
      return result;
    },
    [nodes, edges],
  );

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || nodes.length === 0) return;

    const container = containerRef.current;
    const { width, height } = container.getBoundingClientRect();
    const svg = d3.select(svgRef.current);
    const tooltip = d3.select(tooltipRef.current);

    // Clear previous render
    svg.selectAll('*').remove();

    const cx = width / 2;
    const cy = height / 2;
    const R = Math.min(width, height) * 0.3;

    // Compute total XP across all skills for player level
    const totalXP = nodes.reduce((sum, n) => sum + n.total_xp, 0);
    const playerLevel = getPlayerLevel(totalXP);

    // Arrow marker for prerequisite edges
    const defs = svg.append('defs');
    defs
      .append('marker')
      .attr('id', 'arrow')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 20)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#475569');

    // Build center node
    const centerNode: SimNode = {
      id: 'center',
      name: `Lv ${playerLevel}`,
      category_id: 0,
      category_name: '',
      category_color: '#6366f1',
      total_xp: totalXP,
      mastery_level: 0,
      log_count: 0,
      radius: 50,
      isCenter: true,
      fx: cx,
      fy: cy,
    };

    // Build hub nodes positioned evenly on the circle
    const hubNodes: SimNode[] = categories.map((cat, i) => {
      const angle = (2 * Math.PI * i) / categories.length - Math.PI / 2;
      return {
        id: `hub-${cat.id}`,
        name: cat.name,
        category_id: cat.id,
        category_name: cat.name,
        category_color: cat.color,
        total_xp: cat.total_xp,
        mastery_level: 0,
        log_count: 0,
        radius: 40,
        isHub: true,
        fx: cx + R * Math.cos(angle),
        fy: cy + R * Math.sin(angle),
      };
    });

    // Map from category_id to hub angle for positioning skills
    const hubAngleMap = new Map<number, number>();
    categories.forEach((cat, i) => {
      const angle = (2 * Math.PI * i) / categories.length - Math.PI / 2;
      hubAngleMap.set(cat.id, angle);
    });

    // Build skill nodes, positioned initially near their category hub
    const skillNodes: SimNode[] = nodes.map((n) => {
      const angle = hubAngleMap.get(n.category_id) ?? 0;
      const jitterAngle = angle + (Math.random() - 0.5) * 0.5;
      const jitterR = R * 0.6 + (Math.random() - 0.5) * 40;
      return {
        ...n,
        radius: nodeRadius(n.total_xp),
        x: cx + jitterR * Math.cos(jitterAngle),
        y: cy + jitterR * Math.sin(jitterAngle),
      };
    });

    // All simulation nodes
    const simNodes: SimNode[] = [centerNode, ...hubNodes, ...skillNodes];
    const nodeMap = new Map<number | string, SimNode>(simNodes.map((n) => [n.id, n]));

    // Build simulation edges (only between skill nodes)
    const simEdges: SimEdge[] = edges
      .filter((e) => nodeMap.has(e.source) && nodeMap.has(e.target))
      .map((e) => ({
        id: e.id,
        source: nodeMap.get(e.source)!,
        target: nodeMap.get(e.target)!,
        edge_type: e.edge_type,
      }));

    // Container group for zoom
    const g = svg.append('g');

    // Zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Edge group - use paths for curves
    const edgeGroup = g.append('g').attr('class', 'edges');
    const edgeSelection = edgeGroup
      .selectAll<SVGPathElement, SimEdge>('path')
      .data(simEdges)
      .join('path')
      .attr('class', (d) => `edge-path ${d.edge_type}`)
      .attr('fill', 'none')
      .attr('stroke', '#475569')
      .attr('stroke-width', (d) => (d.edge_type === 'parent_child' ? 2 : 1))
      .attr('stroke-dasharray', (d) => (d.edge_type === 'related' ? '6,3' : 'none'))
      .attr('marker-end', (d) => (d.edge_type === 'prerequisite' ? 'url(#arrow)' : ''));

    // Hub node group
    const hubGroup = g.append('g').attr('class', 'hubs');

    // Center hub
    const centerGroup = hubGroup
      .append('g')
      .attr('class', 'center-hub')
      .attr('transform', `translate(${cx},${cy})`);

    centerGroup
      .append('circle')
      .attr('r', 50)
      .attr('fill', '#6366f120')
      .attr('stroke', '#6366f1')
      .attr('stroke-width', 3);

    centerGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('fill', '#c7d2fe')
      .attr('font-size', '20px')
      .attr('font-weight', 'bold')
      .text(playerLevel.toString());

    centerGroup
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', -24)
      .attr('fill', '#818cf8')
      .attr('font-size', '9px')
      .attr('font-weight', '600')
      .attr('letter-spacing', '1px')
      .text('LEVEL');

    // Category hub nodes
    const hubSelection = hubGroup
      .selectAll<SVGGElement, SimNode>('g.category-hub')
      .data(hubNodes)
      .join('g')
      .attr('class', 'category-hub')
      .attr('transform', (d) => `translate(${d.fx},${d.fy})`);

    // Hub outer circle
    hubSelection
      .append('circle')
      .attr('r', 40)
      .attr('fill', (d) => d.category_color + '33')
      .attr('stroke', (d) => d.category_color)
      .attr('stroke-width', 3);

    // Hub icon emoji
    hubSelection
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('font-size', '20px')
      .text((d) => {
        const cat = categories.find((c) => c.id === d.category_id);
        return cat?.icon ?? '';
      });

    // Hub label below
    hubSelection
      .append('text')
      .attr('class', 'node-label')
      .attr('text-anchor', 'middle')
      .attr('y', 54)
      .attr('fill', (d) => d.category_color)
      .attr('font-size', '11px')
      .attr('font-weight', '600')
      .text((d) => d.name);

    // Skill node groups
    const nodeGroup = g.append('g').attr('class', 'nodes');
    const nodeSelection = nodeGroup
      .selectAll<SVGGElement, SimNode>('g')
      .data(skillNodes)
      .join('g')
      .attr('cursor', 'pointer');

    // Category ring (outer circle)
    nodeSelection
      .append('circle')
      .attr('r', (d) => d.radius + 3)
      .attr('fill', 'none')
      .attr('stroke', (d) => d.category_color)
      .attr('stroke-width', 2)
      .attr('opacity', 0.6);

    // Main circle
    nodeSelection
      .append('circle')
      .attr('r', (d) => d.radius)
      .attr('fill', (d) => getMasteryColor(d.mastery_level))
      .attr('opacity', 0.85)
      .attr('stroke', (d) => getMasteryColor(d.mastery_level))
      .attr('stroke-width', 1);

    // Label
    nodeSelection
      .append('text')
      .attr('class', 'node-label')
      .attr('dy', (d) => d.radius + 14)
      .attr('text-anchor', 'middle')
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .text((d) => d.name);

    // Drag behavior for skill nodes only (not hubs)
    const drag = d3
      .drag<SVGGElement, SimNode>()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    nodeSelection.call(drag);

    // Hover interactions on skill nodes
    nodeSelection
      .on('mouseenter', (event, d) => {
        // Highlight this node, dim others
        nodeSelection.attr('opacity', (n) => {
          if (n.id === d.id) return 1;
          const connected = simEdges.some(
            (e) =>
              ((e.source as SimNode).id === d.id && (e.target as SimNode).id === n.id) ||
              ((e.target as SimNode).id === d.id && (e.source as SimNode).id === n.id),
          );
          return connected ? 0.9 : 0.25;
        });

        edgeSelection.attr('opacity', (e) =>
          (e.source as SimNode).id === d.id || (e.target as SimNode).id === d.id ? 1 : 0.1,
        );

        // Show tooltip
        tooltip
          .classed('visible', true)
          .html(
            `<div class="tooltip-name">${d.name}</div>` +
              `<div class="tooltip-category">${d.category_name}</div>` +
              `<div class="tooltip-row"><span>Mastery</span><span>${getMasteryName(d.mastery_level)}</span></div>` +
              `<div class="tooltip-row"><span>XP</span><span class="tooltip-xp">${d.total_xp}</span></div>` +
              `<div class="tooltip-row"><span>Sessions</span><span>${d.log_count}</span></div>`,
          )
          .style('left', event.pageX - container.getBoundingClientRect().left + 12 + 'px')
          .style('top', event.pageY - container.getBoundingClientRect().top - 10 + 'px');
      })
      .on('mousemove', (event) => {
        tooltip
          .style('left', event.pageX - container.getBoundingClientRect().left + 12 + 'px')
          .style('top', event.pageY - container.getBoundingClientRect().top - 10 + 'px');
      })
      .on('mouseleave', () => {
        nodeSelection.attr('opacity', 1);
        edgeSelection.attr('opacity', 1);
        tooltip.classed('visible', false);
      });

    // Click -> detail panel (skill nodes only)
    nodeSelection.on('click', (_event, d) => {
      if (typeof d.id === 'number') {
        setDetail({
          node: d,
          connected: getConnected(d.id),
        });
      }
    });

    // Build custom radial force per category
    // Each skill is pulled toward a radial distance of R*0.6 from center,
    // at the angle of its category hub
    const skillRadialTarget = R * 0.6;

    // Force simulation
    const simulation = d3
      .forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimEdge>(simEdges)
          .id((d) => d.id as any)
          .distance(120)
          .strength(0.3),
      )
      .force('charge', d3.forceManyBody<SimNode>().strength((d) => {
        if (d.isHub || d.isCenter) return 0;
        return -100;
      }))
      .force('collision', d3.forceCollide<SimNode>().radius((d) => d.radius + 8))
      .force('radial', d3.forceRadial<SimNode>(
        (d) => {
          if (d.isCenter) return 0;
          if (d.isHub) return R;
          return skillRadialTarget;
        },
        cx,
        cy,
      ).strength((d) => {
        if (d.isCenter || d.isHub) return 0;
        return 0.3;
      }))
      .force('categoryPull', () => {
        // Custom force: pull each skill toward its category hub's angular position
        for (const node of skillNodes) {
          const hubAngle = hubAngleMap.get(node.category_id);
          if (hubAngle === undefined || node.x === undefined || node.y === undefined) continue;

          const targetX = cx + skillRadialTarget * Math.cos(hubAngle);
          const targetY = cy + skillRadialTarget * Math.sin(hubAngle);

          const dx = targetX - node.x;
          const dy = targetY - node.y;

          // Apply angular pull (gentle attraction toward the hub's angular sector)
          const strength = 0.03;
          node.vx = (node.vx ?? 0) + dx * strength;
          node.vy = (node.vy ?? 0) + dy * strength;
        }
      })
      .on('tick', () => {
        // Update edge paths with curved bezier
        edgeSelection.attr('d', (d) => {
          const s = d.source as SimNode;
          const t = d.target as SimNode;
          if (s.x === undefined || s.y === undefined || t.x === undefined || t.y === undefined) return '';

          const mx = (s.x + t.x) / 2;
          const my = (s.y + t.y) / 2;

          // Calculate perpendicular offset for curve
          const dx = t.x - s.x;
          const dy = t.y - s.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const offset = Math.min(30, dist * 0.15);

          // Perpendicular direction
          const nx = -dy / dist;
          const ny = dx / dist;

          const cpx = mx + nx * offset;
          const cpy = my + ny * offset;

          return `M${s.x},${s.y} Q${cpx},${cpy} ${t.x},${t.y}`;
        });

        // Update skill node positions
        nodeSelection.attr('transform', (d) => `translate(${d.x},${d.y})`);
      });

    simulationRef.current = simulation;

    // Initial zoom to fit
    const initialTransform = d3.zoomIdentity.translate(0, 0).scale(0.9);
    svg.call(zoom.transform, initialTransform);

    return () => {
      simulation.stop();
    };
  }, [nodes, edges, categories, getConnected]);

  return (
    <div ref={containerRef} className="relative w-full h-full">
      <svg
        ref={svgRef}
        className="w-full h-full bg-slate-900"
        style={{ minHeight: '500px' }}
      />
      <div ref={tooltipRef} className="graph-tooltip" />
      {detail && <DetailPanel detail={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}
