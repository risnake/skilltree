import {
  getAllAchievements,
  isAchievementEarned,
  earnAchievement,
  getUserStats,
} from '@skilltree/db';
import { getDb } from '@skilltree/db';

export interface NewAchievement {
  id: number;
  name: string;
  description: string;
  icon: string;
}

export function checkAchievements(currentHour?: number): NewAchievement[] {
  const stats = getUserStats();
  const achievements = getAllAchievements();
  const newlyEarned: NewAchievement[] = [];

  // Get max mastery level across all skills
  const db = getDb();
  const maxMasteryRow = db.prepare(
    'SELECT MAX(mastery_level) as val FROM skills'
  ).get() as { val: number | null };
  const maxMastery = maxMasteryRow.val ?? 0;

  for (const achievement of achievements) {
    if (isAchievementEarned(achievement.id)) {
      continue;
    }

    let conditionMet = false;

    switch (achievement.condition_type) {
      case 'total_logs':
        conditionMet = stats.total_logs >= achievement.condition_value;
        break;
      case 'categories_explored':
        conditionMet = stats.total_categories_explored >= achievement.condition_value;
        break;
      case 'total_skills':
        conditionMet = stats.total_skills >= achievement.condition_value;
        break;
      case 'max_mastery':
        conditionMet = maxMastery >= achievement.condition_value;
        break;
      case 'current_streak':
        conditionMet = stats.current_streak >= achievement.condition_value;
        break;
      case 'total_xp':
        conditionMet = stats.total_xp >= achievement.condition_value;
        break;
      case 'night_session': {
        const hour = currentHour ?? new Date().getHours();
        conditionMet = hour >= 0 && hour < 4;
        break;
      }
      case 'early_session': {
        const hour = currentHour ?? new Date().getHours();
        conditionMet = hour >= 4 && hour < 6;
        break;
      }
    }

    if (conditionMet) {
      earnAchievement(achievement.id);
      newlyEarned.push({
        id: achievement.id,
        name: achievement.name,
        description: achievement.description,
        icon: achievement.icon,
      });
    }
  }

  return newlyEarned;
}
