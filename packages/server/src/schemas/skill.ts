import { z } from 'zod';

export const createSkillSchema = z.object({
  name: z.string().min(1).max(100),
  category_id: z.number().int().positive(),
  description: z.string().optional().default(''),
});

export const createEdgeSchema = z.object({
  source_skill_id: z.number().int().positive(),
  target_skill_id: z.number().int().positive(),
  edge_type: z.enum(['prerequisite', 'related', 'parent_child']),
});

export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type CreateEdgeInput = z.infer<typeof createEdgeSchema>;
