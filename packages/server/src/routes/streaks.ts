import { Router } from 'express';
import { getActiveStreak, getAllStreaks, getLogCountByDate } from '@skilltree/db';

const router = Router();

router.get('/', (_req, res) => {
  const activeStreak = getActiveStreak();
  const allStreaks = getAllStreaks();

  const longest = allStreaks.reduce((max: number, s: any) => Math.max(max, s.current_length), 0);

  // Calendar heatmap data (last 90 days)
  const calendar = getLogCountByDate(90);

  res.json({
    current: activeStreak
      ? {
          length: activeStreak.current_length,
          start_date: activeStreak.start_date,
          active: Boolean(activeStreak.active),
        }
      : { length: 0, start_date: null, active: false },
    longest,
    calendar,
  });
});

export default router;
