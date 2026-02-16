import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#6366f1'),
  icon: z.string().optional().default('📚'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
