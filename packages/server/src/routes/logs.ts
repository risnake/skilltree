import { Router } from 'express';
import { getRecentLogs } from '@skilltree/db';
import { validate } from '../middleware/validate.js';
import { createLogSchema } from '../schemas/log.js';
import { parseNaturalInput } from '../services/nlp-categorizer.js';
import { logSession } from '../services/log-session.js';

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

  const result = logSession({
    skillName,
    notes,
    effort,
    durationMinutes,
    categoryName: categoryGuess,
  });

  res.status(201).json(result);
});

export default router;
