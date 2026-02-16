import { Router } from 'express';
import { getAllAchievements, getEarnedAchievements } from '@skilltree/db';

const router = Router();

router.get('/', (_req, res) => {
  const achievements = getAllAchievements();
  const earned = getEarnedAchievements();
  const total = achievements.length;
  const earnedCount = earned.length;

  res.json({
    achievements,
    earned,
    stats: {
      total,
      earned: earnedCount,
      percentage: total > 0 ? Math.round((earnedCount / total) * 100) : 0,
    },
  });
});

export default router;
