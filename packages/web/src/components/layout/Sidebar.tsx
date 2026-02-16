import { NavLink } from 'react-router-dom';
import { useStats } from '../../hooks/useSkillTree';
import { getPlayerLevel } from '../../lib/mastery';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '\u{1F4CA}' },
  { to: '/tree', label: 'Skill Tree', icon: '\u{1F333}' },
  { to: '/log', label: 'Log Session', icon: '\u{270F}\u{FE0F}' },
  { to: '/achievements', label: 'Achievements', icon: '\u{1F3C6}' },
];

export function Sidebar() {
  const { data } = useStats();
  const totalXP = data?.stats?.total_xp ?? 0;
  const playerLevel = data ? getPlayerLevel(totalXP) : 1;
  const streakLength = data?.recent_activity?.length ?? 0;

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-slate-800 border-r border-slate-700">
      <div className="px-5 py-6 border-b border-slate-700">
        <h1 className="text-xl font-bold text-slate-100 tracking-tight">
          {'\u26A1'} Skill Tree
        </h1>
        <p className="text-xs text-slate-400 mt-1">Learning Tracker</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 border border-transparent'
              }`
            }
          >
            <span className="text-base">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-slate-700 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Level</span>
          <span className="font-bold text-indigo-400">{playerLevel}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Total XP</span>
          <span className="font-bold text-amber-400">{totalXP.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Skills</span>
          <span className="font-bold text-slate-200">{data?.stats?.total_skills ?? 0}</span>
        </div>
        {streakLength > 0 && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">Sessions</span>
            <span className="font-bold text-orange-400">{data?.stats?.total_sessions ?? 0}</span>
          </div>
        )}
      </div>
    </aside>
  );
}
