import { Router } from 'express';
import { getUserStats, getRecentLogs, getSkillDetails, getAllCategories, getLogCountByDate } from '@skilltree/db';

const router = Router();

router.get('/', (_req, res) => {
  const stats = getUserStats();
  const recentActivity = getRecentLogs(10);
  const allSkills = getSkillDetails();

  // Top skills by XP
  const topSkills = [...allSkills]
    .filter((s: any) => s.total_xp > 0)
    .sort((a: any, b: any) => b.total_xp - a.total_xp)
    .slice(0, 10);

  // Category breakdown
  const categories = getAllCategories();
  const categoryBreakdown = categories.map((cat: any) => {
    const catSkills = allSkills.filter((s: any) => s.category_id === cat.id);
    return {
      id: cat.id,
      name: cat.name,
      color: cat.color,
      icon: cat.icon,
      skill_count: catSkills.filter((s: any) => s.total_xp > 0).length,
      total_xp: catSkills.reduce((sum: number, s: any) => sum + s.total_xp, 0),
    };
  }).filter((c: any) => c.skill_count > 0);

  // Activity chart (last 30 days)
  const activityChart = getLogCountByDate(30);

  res.json({
    stats,
    recent_activity: recentActivity,
    top_skills: topSkills,
    category_breakdown: categoryBreakdown,
    activity_chart: activityChart,
  });
});

export default router;
