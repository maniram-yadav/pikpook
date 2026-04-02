import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/authenticate';
import * as storyController from '../controllers/story.controller';

const router = Router();

const analyseSchema = z.object({
  storyText: z.string().min(10).max(10000),
  maxScenes: z.number().optional(),
  title: z.string().optional(),
});

const imageConfigSchema = z.object({
  model: z.string(),
  style: z.string(),
  width: z.number().int().min(256).max(2048),
  height: z.number().int().min(256).max(2048),
});

router.get('/', authenticate, storyController.getMyStories);
router.post('/analyse', authenticate, validate(analyseSchema), storyController.analyse);
router.get('/:storyId', authenticate, storyController.getStory);
router.patch('/:storyId/config', authenticate, validate(imageConfigSchema), storyController.updateImageConfig);
router.patch('/:storyId/scenes/:sceneIndex', authenticate, storyController.updateScenePrompt);
router.post('/:storyId/scenes/:sceneIndex/generate', authenticate, storyController.generateScene);

export default router;
