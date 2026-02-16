import { useState } from 'react';
import { useAchievements } from '../../hooks/useSkillTree';
import type { Achievement, EarnedAchievement } from '../../api/client';

function AchievementCard({ achievement, earned }: { achievement: Achievement; earned?: EarnedAchievement }) {
  const isUnlocked = !!earned;
  const isHidden = achievement.hidden && !isUnlocked;

  return (
    <div
      className={`relative p-5 rounded-lg border transition-all duration-200 ${
        isUnlocked
          ? 'bg-slate-800 border-indigo-500/40 hover:border-indigo-500/60 shadow-lg shadow-indigo-500/5'
          : 'bg-slate-800/60 border-slate-700 hover:border-slate-600'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className={`text-3xl ${isUnlocked ? '' : 'grayscale opacity-40'}`}>
          {isHidden ? '\u2753' : achievement.icon}
        </span>
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-semibold ${isUnlocked ? 'text-slate-100' : 'text-slate-400'}`}>
            {isHidden ? '???' : achievement.name}
          </p>
          <p className={`text-xs mt-0.5 ${isUnlocked ? 'text-slate-400' : 'text-slate-500'}`}>
            {isHidden ? 'Hidden achievement' : achievement.description}
          </p>
          {earned && (
            <p className="text-[10px] text-indigo-400 mt-2">
              Earned {new Date(earned.earned_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          )}
        </div>
      </div>
      {isUnlocked && (
        <div className="absolute top-3 right-3">
          <span className="text-xs text-green-400">{'\u2713'}</span>
        </div>
      )}
    </div>
  );
}

export function AchievementsPage() {
  const { data, isLoading, error } = useAchievements();
  const [filter, setFilter] = useState<string>('all');

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-16 bg-slate-800 rounded-lg border border-slate-700" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 bg-slate-800 rounded-lg border border-slate-700" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-red-400 text-sm">Failed to load achievements</p>
          <p className="text-slate-500 text-xs mt-1">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  const { achievements, earned, stats } = data!;
  const earnedMap = new Map(earned.map((e) => [e.id, e]));

  const categories = ['all', ...new Set(achievements.map((a) => a.category))];
  const filtered = filter === 'all' ? achievements : achievements.filter((a) => a.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Achievements</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {stats.earned} / {stats.total} earned ({stats.percentage}%)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-32 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
          <span className="text-xs font-medium text-indigo-400">{stats.percentage}%</span>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 capitalize ${
              filter === cat
                ? 'bg-indigo-500/15 text-indigo-400 border border-indigo-500/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((ach) => (
          <AchievementCard key={ach.id} achievement={ach} earned={earnedMap.get(ach.id)} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-500 text-sm">No achievements in this category</p>
        </div>
      )}
    </div>
  );
}
