import { Router } from 'express';
import { getSuggestions } from '../services/skill-suggester.js';

const router = Router();

router.get('/', (req, res) => {
  const limit = Number(req.query?.limit) || 5;
  const suggestions = getSuggestions(limit);
  res.json(suggestions);
});

export default router;
