import { z } from 'zod';

export const storySchema = z.object({
  storyText: z
    .string()
    .min(10, 'Story must be at least 10 characters')
    .max(10000, 'Story must be 10,000 characters or less'),
  title: z.string().optional(),
  maxScenes: z.number().min(1).max(10).optional(),
});

export type StoryFormData = z.infer<typeof storySchema>;
