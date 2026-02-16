import { Router } from 'express';
import { getAllSkills, getSkillById, createSkill, getSkillDetails, getAllEdges, createEdge, getEdgesForSkill } from '@skilltree/db';
import { validate } from '../middleware/validate.js';
import { createSkillSchema, createEdgeSchema } from '../schemas/skill.js';

const router = Router();

router.get('/', (_req, res) => {
  const skills = getSkillDetails();
  res.json(skills);
});

router.get('/:id', (req, res) => {
  const skill = getSkillById(Number(req.params.id));
  if (!skill) {
    res.status(404).json({ error: 'Skill not found' });
    return;
  }
  const edges = getEdgesForSkill(skill.id);
  res.json({ ...skill, edges });
});

router.post('/', validate(createSkillSchema), (req, res) => {
  const { name, category_id, description } = req.body;
  const skill = createSkill(name, category_id, description);
  res.status(201).json(skill);
});

router.get('/edges/all', (_req, res) => {
  const edges = getAllEdges();
  res.json(edges);
});

router.post('/edges', validate(createEdgeSchema), (req, res) => {
  const { source_skill_id, target_skill_id, edge_type } = req.body;
  const edge = createEdge(source_skill_id, target_skill_id, edge_type);
  res.status(201).json(edge);
});

export default router;
