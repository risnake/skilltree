import { Link } from 'react-router-dom';
import { useStats, useSuggestions, useStreaks } from '../../hooks/useSkillTree';
import { getMasteryColor, getMasteryName, getPlayerLevel, getXPProgress } from '../../lib/mastery';

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="glass-card stat-glow p-5">
      <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-2xl font-bold ${color ?? 'text-slate-100'}`}>{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

function ActivityChart({ data }: { data: { date: string; count: number }[] }) {
  if (!data.length) return null;
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const barWidth = 100 / data.length;

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold text-slate-300 mb-4">Activity (Last 14 Days)</h3>
      <svg viewBox="0 0 100 40" className="w-full h-32" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bar-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>
        {data.map((d, i) => {
          const height = (d.count / maxCount) * 32;
          return (
            <g key={d.date}>
              <rect
                x={i * barWidth + barWidth * 0.15}
                y={36 - height}
                width={barWidth * 0.7}
                height={height}
                rx={1}
                fill={d.count > 0 ? 'url(#bar-gradient)' : '#334155'}
                opacity={d.count > 0 ? 0.9 : 0.4}
              />
            </g>
          );
        })}
        <line x1="0" y1="36" x2="100" y2="36" stroke="#475569" strokeWidth="0.3" />
      </svg>
      <div className="flex justify-between mt-2 text-[10px] text-slate-500">
        <span>{data[0]?.date?.slice(5)}</span>
        <span>{data[data.length - 1]?.date?.slice(5)}</span>
      </div>
    </div>
  );
}

function TopSkills({ skills }: { skills: Array<{ name: string; total_xp: number; mastery_level: number; category_name: string }> }) {
  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold text-slate-300 mb-4">Top Skills</h3>
      <div className="space-y-3">
        {skills.slice(0, 5).map((skill) => {
          const progress = getXPProgress(skill.total_xp, skill.mastery_level);
          return (
            <div key={skill.name}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-200">{skill.name}</span>
                  <span
                    className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                    style={{ backgroundColor: getMasteryColor(skill.mastery_level) + '22', color: getMasteryColor(skill.mastery_level) }}
                  >
                    {getMasteryName(skill.mastery_level)}
                  </span>
                </div>
                <span className="text-xs text-amber-400 font-medium">{skill.total_xp} XP</span>
              </div>
              <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${progress}%`,
                    backgroundColor: getMasteryColor(skill.mastery_level),
                  }}
                />
              </div>
            </div>
          );
        })}
        {skills.length === 0 && <p className="text-sm text-slate-500">No skills logged yet</p>}
      </div>
    </div>
  );
}

function RecentActivity({ logs }: { logs: Array<{ id?: number; skill_name: string; xp_earned: number; logged_at: string; notes?: string }> }) {
  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold text-slate-300 mb-4">Recent Activity</h3>
      <div className="space-y-2">
        {logs.slice(0, 10).map((log, i) => (
          <div key={log.id ?? i} className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
            <div>
              <p className="text-sm text-slate-200">{log.skill_name}</p>
              {log.notes && <p className="text-xs text-slate-500 truncate max-w-xs">{log.notes}</p>}
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-amber-400">+{log.xp_earned} XP</p>
              <p className="text-[10px] text-slate-500">
                {new Date(log.logged_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </p>
            </div>
          </div>
        ))}
        {logs.length === 0 && (
          <div className="text-center py-4">
            <p className="text-sm text-slate-500">No activity yet</p>
            <Link to="/log" className="text-xs text-indigo-400 hover:text-indigo-300 mt-1 inline-block">Start a chat to log your first session</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function CategoryGrid({ categories }: { categories: Array<{ name: string; color: string; skill_count: number; total_xp: number }> }) {
  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold text-slate-300 mb-4">Categories</h3>
      <div className="grid grid-cols-2 gap-3">
        {categories.map((cat) => (
          <div
            key={cat.name}
            className="p-3 rounded-lg border border-slate-700/50"
            style={{ borderLeftColor: cat.color, borderLeftWidth: 3 }}
          >
            <p className="text-sm font-medium text-slate-200">{cat.name}</p>
            <div className="flex items-center justify-between mt-1">
              <span className="text-xs text-slate-400">{cat.skill_count} skills</span>
              <span className="text-xs text-amber-400 font-medium">{cat.total_xp} XP</span>
            </div>
          </div>
        ))}
      </div>
      {categories.length === 0 && <p className="text-sm text-slate-500">No categories yet</p>}
    </div>
  );
}

function SuggestionCards({ suggestions }: { suggestions: Array<{ type: string; skillName?: string; categoryName?: string; reason: string; priority: number }> }) {
  if (!suggestions.length) return null;
  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-semibold text-slate-300 mb-4">Suggestions</h3>
      <div className="space-y-2">
        {suggestions.slice(0, 4).map((sug, i) => (
          <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-slate-700/30 border border-slate-700/50">
            <span className="text-lg mt-0.5">{sug.type === 'practice' ? '\u{1F3AF}' : sug.type === 'explore' ? '\u{1F50D}' : '\u{1F4A1}'}</span>
            <div>
              <p className="text-sm text-slate-200">
                {sug.skillName && <span className="font-medium">{sug.skillName}</span>}
                {sug.categoryName && !sug.skillName && <span className="font-medium">{sug.categoryName}</span>}
              </p>
              <p className="text-xs text-slate-400 mt-0.5">{sug.reason}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { data, isLoading, error } = useStats();
  const { data: suggestions } = useSuggestions();
  const { data: streakData } = useStreaks();

  if (isLoading) {
    return (
      <div className="space-y-6 page-enter">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 skeleton" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-48 skeleton" />
          <div className="h-48 skeleton" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-400 text-sm">Failed to load dashboard</p>
          <p className="text-slate-500 text-xs mt-1">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  const stats = data!.stats;
  const playerLevel = getPlayerLevel(stats.total_xp);
  const streakLen = streakData?.current?.length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-100">Dashboard</h2>
        <p className="text-sm text-slate-400 mt-0.5">Your learning journey at a glance</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Player Level" value={playerLevel} sub={`${stats.total_xp} total XP`} color="text-indigo-400" />
        <StatCard label="Total XP" value={stats.total_xp.toLocaleString()} color="text-amber-400" />
        <StatCard label="Current Streak" value={streakLen > 0 ? `${streakLen}d` : '0d'} sub={streakLen > 0 ? 'Keep it up!' : 'Start today'} color="text-orange-400" />
        <StatCard label="Skills Learned" value={stats.total_skills} sub={`${stats.total_sessions} sessions`} color="text-green-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ActivityChart data={data!.activity_chart ?? []} />
        <TopSkills skills={data!.top_skills ?? []} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <RecentActivity logs={data!.recent_activity ?? []} />
        <CategoryGrid categories={data!.category_breakdown ?? []} />
      </div>

      {suggestions && <SuggestionCards suggestions={suggestions} />}
    </div>
  );
}
