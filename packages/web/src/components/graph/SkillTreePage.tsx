import { useGraph } from '../../hooks/useSkillTree';
import { SkillTreeGraph } from './SkillTreeGraph';
import { MASTERY_LEVELS } from '../../lib/mastery';

const EDGE_TYPES = [
  { type: 'prerequisite', label: 'Prerequisite', style: 'solid' },
  { type: 'related', label: 'Related', style: 'dashed' },
  { type: 'parent_child', label: 'Parent/Child', style: 'solid thick' },
];

export function SkillTreePage() {
  const { data, isLoading, error } = useGraph();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 bg-slate-800 rounded animate-pulse" />
        <div className="h-[600px] bg-slate-800 border border-slate-700 rounded-lg animate-pulse flex items-center justify-center">
          <p className="text-slate-500 text-sm">Loading skill tree...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-400 text-sm">Failed to load skill tree</p>
          <p className="text-slate-500 text-xs mt-1">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  const { nodes, edges } = data!;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Skill Tree</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {nodes.length} skills, {edges.length} connections
          </p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 bg-slate-800 border border-slate-700 rounded-lg px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider">Mastery:</span>
          {MASTERY_LEVELS.map((m) => (
            <div key={m.level} className="flex items-center gap-1">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: m.color }} />
              <span className="text-[10px] text-slate-400">{m.name}</span>
            </div>
          ))}
        </div>
        <div className="w-px h-4 bg-slate-700" />
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider">Edges:</span>
          {EDGE_TYPES.map((e) => (
            <div key={e.type} className="flex items-center gap-1.5">
              <div
                className="w-5 h-0 border-t"
                style={{
                  borderStyle: e.style.includes('dashed') ? 'dashed' : 'solid',
                  borderColor: '#475569',
                  borderWidth: e.style.includes('thick') ? '2px' : '1px',
                }}
              />
              <span className="text-[10px] text-slate-400">{e.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Graph */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden" style={{ height: '600px' }}>
        {nodes.length > 0 ? (
          <SkillTreeGraph nodes={nodes} edges={edges} />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <p className="text-slate-400 text-sm">No skills yet</p>
              <p className="text-slate-500 text-xs mt-1">Start logging sessions to build your tree!</p>
            </div>
          </div>
        )}
      </div>

      <p className="text-[10px] text-slate-500 text-center">
        Drag nodes to rearrange. Scroll to zoom. Click a node for details.
      </p>
    </div>
  );
}
