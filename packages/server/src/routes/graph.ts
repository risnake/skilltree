import { Router } from 'express';
import { getSkillDetails, getAllEdges, getAllCategories } from '@skilltree/db';

const router = Router();

router.get('/', (_req, res) => {
  const skills = getSkillDetails();
  const edges = getAllEdges();
  const categories = getAllCategories();

  const nodes = skills.map((s: any) => ({
    id: s.id,
    name: s.name,
    category_id: s.category_id,
    category_name: s.category_name,
    category_color: s.category_color,
    total_xp: s.total_xp,
    mastery_level: s.mastery_level,
    log_count: s.log_count,
  }));

  const categoryHubs = categories.map((c: any) => {
    const catSkills = skills.filter((s: any) => s.category_id === c.id);
    return {
      id: c.id,
      name: c.name,
      color: c.color,
      icon: c.icon,
      skill_count: catSkills.length,
      total_xp: catSkills.reduce((sum: number, s: any) => sum + s.total_xp, 0),
    };
  }).filter((c: any) => c.skill_count > 0);

  res.json({ nodes, edges, categories: categoryHubs });
});

export default router;
