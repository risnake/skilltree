import { z } from 'zod';

export const createLogSchema = z.object({
  natural_input: z.string().min(1).optional(),
  skill_name: z.string().min(1).optional(),
  notes: z.string().optional().default(''),
  effort: z.number().int().min(1).max(5).optional().default(3),
  duration_minutes: z.number().int().min(1).max(480).optional().default(30),
  category: z.string().optional(),
}).refine(
  (data) => data.natural_input || data.skill_name,
  { message: 'Either natural_input or skill_name is required' }
);

export type CreateLogInput = z.infer<typeof createLogSchema>;
