export const MASTERY_LEVELS = [
  { level: 0, name: 'Novice', minXP: 0, color: '#94a3b8' },
  { level: 1, name: 'Apprentice', minXP: 100, color: '#22c55e' },
  { level: 2, name: 'Intermediate', minXP: 350, color: '#3b82f6' },
  { level: 3, name: 'Advanced', minXP: 800, color: '#a855f7' },
  { level: 4, name: 'Expert', minXP: 1500, color: '#f59e0b' },
  { level: 5, name: 'Master', minXP: 3000, color: '#ef4444' },
] as const;

export function getMasteryColor(level: number): string {
  const entry = MASTERY_LEVELS[level];
  return entry ? entry.color : MASTERY_LEVELS[0].color;
}

export function getMasteryName(level: number): string {
  const entry = MASTERY_LEVELS[level];
  return entry ? entry.name : 'Novice';
}

export function getXPForNextLevel(currentLevel: number): number {
  const next = MASTERY_LEVELS[currentLevel + 1];
  return next ? next.minXP : Infinity;
}

export function getXPProgress(totalXP: number, level: number): number {
  const currentMin = MASTERY_LEVELS[level]?.minXP ?? 0;
  const nextMin = MASTERY_LEVELS[level + 1]?.minXP;
  if (!nextMin) return 100;
  const range = nextMin - currentMin;
  const progress = totalXP - currentMin;
  return Math.min(100, Math.round((progress / range) * 100));
}

export function getPlayerLevel(totalXP: number): number {
  return Math.floor(totalXP / 500) + 1;
}
