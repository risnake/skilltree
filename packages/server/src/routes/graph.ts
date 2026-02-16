import { Router } from 'express';
import { getSkillDetails, getAllEdges } from '@skilltree/db';

const router = Router();

router.get('/', (_req, res) => {
  const skills = getSkillDetails();
  const edges = getAllEdges();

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

  res.json({ nodes, edges });
});

export default router;
