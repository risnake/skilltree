import { Router } from 'express';
import {
  createLog,
  getSkillByName,
  createSkill,
  getCategoryByName,
  getAllCategories,
  updateSkillXP,
  getRecentLogs,
  getUserStats,
  refreshUserStats,
} from '@skilltree/db';
import { validate } from '../middleware/validate.js';
import { createLogSchema } from '../schemas/log.js';
import { parseNaturalInput } from '../services/nlp-categorizer.js';
import { calculateXP } from '../services/xp-calculator.js';
import { getMasteryLevel, getProgressToNextLevel } from '../services/mastery.js';
import { processStreak } from '../services/streak-tracker.js';
import { checkAchievements } from '../services/achievement-engine.js';

const router = Router();

router.get('/', (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const logs = getRecentLogs(limit);
  res.json(logs);
});

router.post('/', validate(createLogSchema), (req, res) => {
  const input = req.body;

  let skillName: string;
  let notes: string;
  let effort: number;
  let durationMinutes: number;
  let categoryGuess: string | null = null;

  if (input.natural_input) {
    const parsed = parseNaturalInput(input.natural_input);
    skillName = parsed.skillName;
    notes = input.natural_input;
    effort = parsed.effort;
    durationMinutes = parsed.durationMinutes;
    categoryGuess = parsed.categoryGuess;
  } else {
    skillName = input.skill_name!;
    notes = input.notes || '';
    effort = input.effort || 3;
    durationMinutes = input.duration_minutes || 30;
    categoryGuess = input.category || null;
  }

  // Find or create skill
  let skill = getSkillByName(skillName);
  const isNewSkill = !skill;

  if (!skill) {
    // Try to find category
    let categoryId = 1; // default to first category
    if (categoryGuess) {
      const cat = getCategoryByName(categoryGuess);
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
    input.natural_input || '',
    notes,
    effort,
    durationMinutes,
    xpResult.totalXP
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

  res.status(201).json({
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
  });
});

export default router;
