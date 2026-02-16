export const MASTERY_LEVELS = [
  { level: 0, name: 'Novice', minXP: 0, color: '#94a3b8' },
  { level: 1, name: 'Apprentice', minXP: 100, color: '#22c55e' },
  { level: 2, name: 'Intermediate', minXP: 350, color: '#3b82f6' },
  { level: 3, name: 'Advanced', minXP: 800, color: '#a855f7' },
  { level: 4, name: 'Expert', minXP: 1500, color: '#f59e0b' },
  { level: 5, name: 'Master', minXP: 3000, color: '#ef4444' },
] as const;

export type MasteryInfo = (typeof MASTERY_LEVELS)[number];

export function getMasteryLevel(xp: number): number {
  for (let i = MASTERY_LEVELS.length - 1; i >= 0; i--) {
    if (xp >= MASTERY_LEVELS[i].minXP) {
      return MASTERY_LEVELS[i].level;
    }
  }
  return 0;
}

export function getMasteryInfo(level: number): MasteryInfo {
  const clamped = Math.max(0, Math.min(5, level));
  return MASTERY_LEVELS[clamped];
}

export function getProgressToNextLevel(xp: number): { current: number; next: number; progress: number } | null {
  const currentLevel = getMasteryLevel(xp);
  if (currentLevel >= 5) {
    return null; // Already at max level
  }

  const currentThreshold = MASTERY_LEVELS[currentLevel].minXP;
  const nextThreshold = MASTERY_LEVELS[currentLevel + 1].minXP;
  const range = nextThreshold - currentThreshold;
  const earned = xp - currentThreshold;
  const progress = Math.min(earned / range, 1);

  return {
    current: currentThreshold,
    next: nextThreshold,
    progress,
  };
}
