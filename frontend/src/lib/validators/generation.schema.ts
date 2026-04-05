import { z } from 'zod';

export const generationSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required').max(2000, 'Prompt must be 2000 characters or less'),
  identifier: z.string().max(60).optional(),
  model: z.string().min(1, 'Model is required'),
  style: z.string().optional(),
  width: z.number().min(256).max(2048).default(1024),
  height: z.number().min(256).max(2048).default(1024),
  format: z.enum(['png', 'jpeg', 'webp']).default('png'),
  steps: z.number().min(1).max(100).default(30),
  cfgScale: z.number().min(1).max(20).default(7),
  seed: z.number().optional(),
  count: z.number().min(1).max(8).default(1),
});

export type GenerationFormData = z.infer<typeof generationSchema>;
