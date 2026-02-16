import {
  getSkillByName,
  createSkill,
  getCategoryByName,
  createLog,
  updateSkillXP,
  getUserStats,
  refreshUserStats,
} from '@skilltree/db';
import { calculateXP } from './xp-calculator.js';
import type { XPResult } from './xp-calculator.js';
import { getMasteryLevel, getProgressToNextLevel } from './mastery.js';
import { processStreak } from './streak-tracker.js';
import type { StreakResult } from './streak-tracker.js';
import { checkAchievements } from './achievement-engine.js';
import type { NewAchievement } from './achievement-engine.js';
import type { LearningLog, Skill, UserStats } from '@skilltree/db';

export interface LogSessionResult {
  log: LearningLog;
  skill: Skill & { log_count: number };
  xp_result: XPResult;
  mastery_progress: { current: number; next: number; progress: number } | null;
  streak: StreakResult;
  new_achievements: NewAchievement[];
  stats: UserStats;
}

/**
 * Core log-session pipeline extracted from the POST /api/logs handler.
 *
 * Flow: find/create skill -> process streak -> calc XP -> create log ->
 *       update skill XP/mastery -> refresh stats -> check achievements.
 */
export function logSession(params: {
  skillName: string;
  notes: string;
  effort: number;
  durationMinutes: number;
  categoryName?: string | null;
}): LogSessionResult {
  const { skillName, notes, effort, durationMinutes, categoryName } = params;

  // Find or create skill
  let skill = getSkillByName(skillName);
  const isNewSkill = !skill;

  if (!skill) {
    let categoryId = 1; // default to first category
    if (categoryName) {
      const cat = getCategoryByName(categoryName);
      if (cat) categoryId = cat.id;
    }
    skill = createSkill(skillName, categoryId);
  }

  // Process streak
  const streak = processStreak();

  // Calculate XP
  const currentStats = getUserStats();
  const xpResult = calculateXP({
    effort,
    durationMinutes,
    isNewSkill,
    currentMasteryLevel: skill.mastery_level,
    currentStreak: streak.currentStreak,
  });

  // Create log
  const log = createLog(
    skill.id,
    '',
    notes,
    effort,
    durationMinutes,
    xpResult.totalXP,
  );

  // Update skill XP and mastery
  const newTotalXP = skill.total_xp + xpResult.totalXP;
  const newMasteryLevel = getMasteryLevel(newTotalXP);
  updateSkillXP(skill.id, xpResult.totalXP, newMasteryLevel);

  // Refresh stats
  const updatedStats = refreshUserStats();

  // Check achievements
  const currentHour = new Date().getHours();
  const newAchievements = checkAchievements(currentHour);

  // Get progress to next mastery level
  const masteryProgress = getProgressToNextLevel(newTotalXP);

  return {
    log,
    skill: {
      ...skill,
      total_xp: newTotalXP,
      mastery_level: newMasteryLevel,
      log_count: skill.log_count + 1,
    },
    xp_result: xpResult,
    mastery_progress: masteryProgress,
    streak,
    new_achievements: newAchievements,
    stats: updatedStats,
  };
}
