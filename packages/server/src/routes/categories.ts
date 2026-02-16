import { Router } from 'express';
import { getAllCategories, createCategory } from '@skilltree/db';
import { validate } from '../middleware/validate.js';
import { createCategorySchema } from '../schemas/category.js';

const router = Router();

router.get('/', (_req, res) => {
  const categories = getAllCategories();
  res.json(categories);
});

router.post('/', validate(createCategorySchema), (req, res) => {
  const { name, color, icon } = req.body;
  const category = createCategory(name, color, icon);
  res.status(201).json(category);
});

export default router;
