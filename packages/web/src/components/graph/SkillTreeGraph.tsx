import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import type { GraphNode, GraphEdge } from '../../api/client';
import { getMasteryColor, getMasteryName, getXPProgress } from '../../lib/mastery';

interface SimNode extends d3.SimulationNodeDatum {
  id: number;
  name: string;
  category_id: number;
  category_name: string;
  category_color: string;
  total_xp: number;
  mastery_level: number;
  log_count: number;
  radius: number;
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

function edgeDistance(type: string): number {
  switch (type) {
    case 'prerequisite': return 150;
    case 'parent_child': return 100;
    case 'related': return 200;
    default: return 150;
  }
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
}

export function SkillTreeGraph({ nodes, edges }: SkillTreeGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const simulationRef = useRef<d3.Simulation<SimNode, SimEdge> | null>(null);
  const [detail, setDetail] = useState<DetailData | null>(null);

  const getConnected = useCallback(
    (nodeId: number): { name: string; type: string }[] => {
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

    // Build simulation data
    const simNodes: SimNode[] = nodes.map((n) => ({
      ...n,
      radius: nodeRadius(n.total_xp),
    }));

    const nodeMap = new Map(simNodes.map((n) => [n.id, n]));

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

    // Edges
    const edgeGroup = g.append('g').attr('class', 'edges');
    const edgeSelection = edgeGroup
      .selectAll<SVGLineElement, SimEdge>('line')
      .data(simEdges)
      .join('line')
      .attr('class', (d) => `edge-line ${d.edge_type}`)
      .attr('marker-end', (d) => (d.edge_type === 'prerequisite' ? 'url(#arrow)' : ''));

    // Node groups
    const nodeGroup = g.append('g').attr('class', 'nodes');
    const nodeSelection = nodeGroup
      .selectAll<SVGGElement, SimNode>('g')
      .data(simNodes)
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
      .text((d) => d.name);

    // Drag behavior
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

    // Hover interactions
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

    // Click -> detail panel
    nodeSelection.on('click', (_event, d) => {
      setDetail({
        node: d,
        connected: getConnected(d.id),
      });
    });

    // Force simulation
    const simulation = d3
      .forceSimulation<SimNode>(simNodes)
      .force(
        'link',
        d3
          .forceLink<SimNode, SimEdge>(simEdges)
          .id((d) => d.id)
          .distance((d) => edgeDistance(d.edge_type)),
      )
      .force('charge', d3.forceManyBody<SimNode>().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide<SimNode>().radius((d) => d.radius + 12))
      .force('x', d3.forceX(width / 2).strength(0.05))
      .force('y', d3.forceY(height / 2).strength(0.05))
      .on('tick', () => {
        edgeSelection
          .attr('x1', (d) => (d.source as SimNode).x!)
          .attr('y1', (d) => (d.source as SimNode).y!)
          .attr('x2', (d) => (d.target as SimNode).x!)
          .attr('y2', (d) => (d.target as SimNode).y!);

        nodeSelection.attr('transform', (d) => `translate(${d.x},${d.y})`);
      });

    simulationRef.current = simulation;

    // Initial zoom to fit
    const initialTransform = d3.zoomIdentity.translate(0, 0).scale(0.9);
    svg.call(zoom.transform, initialTransform);

    return () => {
      simulation.stop();
    };
  }, [nodes, edges, getConnected]);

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
