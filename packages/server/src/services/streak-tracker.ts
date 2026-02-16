import { getActiveStreak, updateStreak, getTodayLogCount } from '@skilltree/db';

export interface StreakResult {
  currentStreak: number;
  isNewDay: boolean;
  streakExtended: boolean;
  streakBroken: boolean;
}

export function processStreak(): StreakResult {
  const today = new Date().toISOString().split('T')[0];
  const todayLogs = getTodayLogCount();
  const activeStreak = getActiveStreak();

  // If there are already logs today, the streak has been handled
  if (todayLogs > 1) {
    return {
      currentStreak: activeStreak?.current_length ?? 1,
      isNewDay: false,
      streakExtended: false,
      streakBroken: false,
    };
  }

  // This is the first log today — process the streak
  const previousStreak = activeStreak ? activeStreak.current_length : 0;
  const previousEndDate = activeStreak?.end_date ?? null;

  const streak = updateStreak(today);
  const newLength = streak.current_length;

  // Determine what happened
  const isNewDay = true;
  let streakExtended = false;
  let streakBroken = false;

  if (previousEndDate && previousEndDate !== today) {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (previousEndDate === yesterdayStr) {
      streakExtended = true;
    } else if (previousStreak > 1) {
      streakBroken = true;
    }
  }

  return {
    currentStreak: newLength,
    isNewDay,
    streakExtended,
    streakBroken,
  };
}
