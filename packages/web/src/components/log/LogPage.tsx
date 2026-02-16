import { useState } from 'react';
import { useLogSession, useStats } from '../../hooks/useSkillTree';
import { getMasteryColor, getMasteryName, getXPProgress } from '../../lib/mastery';
import type { LogResponse, RecentLog } from '../../api/client';

const DURATION_PRESETS = [15, 30, 45, 60, 120];

function formatDuration(m: number) {
  return m < 60 ? `${m}m` : `${m / 60}h`;
}

function XPCounter({ value }: { value: number }) {
  return (
    <span className="text-3xl font-bold text-amber-400 animate-xp-glow animate-count-up">
      +{value} XP
    </span>
  );
}

function LogResult({ result }: { result: LogResponse }) {
  const { skill, xp_result, streak, new_achievements } = result;
  const progress = getXPProgress(xp_result.total_xp, xp_result.mastery_level);

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 space-y-5 animate-fade-in-up">
      <div className="text-center space-y-2">
        <XPCounter value={xp_result.xp_earned} />
        {xp_result.leveled_up && (
          <div className="animate-celebration">
            <p className="text-lg font-bold text-indigo-400">Level Up!</p>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between p-3 rounded-lg bg-slate-700/40">
        <div>
          <p className="text-sm font-medium text-slate-200">{skill.name}</p>
          <p className="text-xs text-slate-400">{skill.category_name}</p>
        </div>
        <span
          className="text-xs px-2 py-1 rounded-full font-medium"
          style={{
            backgroundColor: getMasteryColor(xp_result.mastery_level) + '22',
            color: getMasteryColor(xp_result.mastery_level),
          }}
        >
          {getMasteryName(xp_result.mastery_level)}
        </span>
      </div>

      <div>
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>{getMasteryName(xp_result.mastery_level)}</span>
          <span>{xp_result.total_xp} XP</span>
        </div>
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${progress}%`,
              backgroundColor: getMasteryColor(xp_result.mastery_level),
            }}
          />
        </div>
      </div>

      {streak.active && streak.length > 1 && (
        <div className="flex items-center gap-2 text-sm text-orange-400">
          <span>{'\u{1F525}'}</span>
          <span>{streak.length} day streak!</span>
        </div>
      )}

      {new_achievements.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">New Achievements!</p>
          {new_achievements.map((ach) => (
            <div
              key={ach.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-indigo-500/10 border border-indigo-500/30 animate-celebration"
            >
              <span className="text-2xl">{ach.icon}</span>
              <div>
                <p className="text-sm font-medium text-indigo-300">{ach.name}</p>
                <p className="text-xs text-slate-400">{ach.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RecentLogs({ logs }: { logs: RecentLog[] }) {
  if (!logs.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-5">
      <h3 className="text-sm font-semibold text-slate-300 mb-3">Recent Logs</h3>
      <div className="space-y-2">
        {logs.slice(0, 8).map((log, i) => (
          <div key={log.id ?? i} className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: log.category_color }} />
              <span className="text-sm text-slate-200">{log.skill_name}</span>
            </div>
            <div className="flex items-center gap-3">
              {log.duration_minutes > 0 && (
                <span className="text-xs text-slate-500">{log.duration_minutes}m</span>
              )}
              <span className="text-xs font-medium text-amber-400">+{log.xp_earned} XP</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LogPage() {
  const [input, setInput] = useState('');
  const [effort, setEffort] = useState(0);
  const [duration, setDuration] = useState(0);
  const logMutation = useLogSession();
  const { data: statsData } = useStats();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;

    const durationSuffix = duration > 0 ? ` for ${duration} minutes` : '';
    const naturalInput = input + durationSuffix;

    logMutation.mutate(
      {
        natural_input: naturalInput,
        ...(effort > 0 ? { effort } : {}),
        ...(duration > 0 ? { duration_minutes: duration } : {}),
      },
      {
        onSuccess: () => {
          setInput('');
          setEffort(0);
          setDuration(0);
        },
      },
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div>
        <h2 className="text-lg font-bold text-slate-100">Log Session</h2>
        <p className="text-sm text-slate-400 mt-0.5">Record what you learned today</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What did you learn today? e.g., 'Studied React hooks for 45 minutes'"
            className="w-full bg-transparent text-slate-100 placeholder-slate-500 resize-none outline-none text-sm leading-relaxed"
            rows={3}
            disabled={logMutation.isPending}
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-1.5">
            <p className="text-xs text-slate-400">Effort</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setEffort(effort === n ? 0 : n)}
                  className={`w-7 h-7 rounded-full text-xs font-medium transition-all duration-200 ${
                    n <= effort
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-slate-400">Duration</p>
            <div className="flex gap-1.5">
              {DURATION_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDuration(duration === m ? 0 : m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-200 ${
                    duration === m
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                  }`}
                >
                  {formatDuration(m)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={!input.trim() || logMutation.isPending}
          className="w-full py-3 rounded-lg font-medium text-sm transition-all duration-200 bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {logMutation.isPending ? 'Logging...' : 'Log Session'}
        </button>
      </form>

      {logMutation.error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
          <p className="text-sm text-red-400">{(logMutation.error as Error).message}</p>
        </div>
      )}

      {logMutation.data && <LogResult result={logMutation.data} />}

      <RecentLogs logs={statsData?.recent_activity ?? []} />
    </div>
  );
}
