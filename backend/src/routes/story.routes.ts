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

const sceneAudioSchema = z.object({
  text:       z.string().min(1).max(5000),
  provider:   z.enum(['openai', 'elevenlabs', 'google']),
  voiceId:    z.string().min(1),
  emotion:    z.enum(['neutral', 'happy', 'sad', 'excited', 'calm', 'angry']).optional(),
  speed:      z.number().min(0.25).max(4.0).default(1.0),
  model:      z.string().min(1),
  identifier: z.string().regex(/^[a-zA-Z0-9_-]*$/).max(64).optional(),
});

const storyAudioSchema = z.object({
  provider:         z.enum(['openai', 'elevenlabs', 'google']),
  voiceId:          z.string().min(1),
  emotion:          z.enum(['neutral', 'happy', 'sad', 'excited', 'calm', 'angry']).optional(),
  speed:            z.number().min(0.25).max(4.0).default(1.0),
  model:            z.string().min(1),
  overrideExisting: z.boolean().optional().default(false),
});

const imageConfigSchema = z.object({
  model: z.string(),
  style: z.string(),
  width: z.number().int().min(256).max(2048),
  height: z.number().int().min(256).max(2048),
});

const titleSchema = z.object({
  title: z.string().min(1).max(200),
});

router.get('/', authenticate, storyController.getMyStories);
router.post('/analyse', authenticate, validate(analyseSchema), storyController.analyse);
router.get('/:storyId', authenticate, storyController.getStory);
router.patch('/:storyId/title', authenticate, validate(titleSchema), storyController.updateTitle);
router.delete('/:storyId', authenticate, storyController.deleteStory);
router.patch('/:storyId/config', authenticate, validate(imageConfigSchema), storyController.updateImageConfig);
router.patch('/:storyId/scenes/:sceneIndex', authenticate, storyController.updateScenePrompt);
router.post('/:storyId/scenes/:sceneIndex/generate', authenticate, storyController.generateScene);
router.post('/:storyId/scenes/images',               authenticate, storyController.generateStoryImages);
router.delete('/:storyId/scenes/:sceneIndex/generate', authenticate, storyController.cancelSceneImage);
router.delete('/:storyId/scenes/:sceneIndex/images/:imageIndex', authenticate, storyController.deleteSceneImage);
router.post('/:storyId/scenes/:sceneIndex/audio',    authenticate, validate(sceneAudioSchema), storyController.generateSceneAudio);
router.post('/:storyId/scenes/audio',                authenticate, validate(storyAudioSchema), storyController.generateStoryAudio);
router.post('/:storyId/scenes/:sceneIndex/merge',    authenticate, storyController.mergeScene);
router.post('/:storyId/scenes/merge',                authenticate, storyController.mergeStoryScenes);
router.get('/merge/:mergeJobId',                          authenticate, storyController.getMergeStatus);
router.get('/merge/:mergeJobId/download',                 authenticate, storyController.downloadMergeVideo);
router.delete('/merge/:mergeJobId',                       authenticate, storyController.cancelSceneMerge);
router.post('/:storyId/story-video',                      authenticate, storyController.generateStoryVideo);
router.get('/story-video/:storyVideoJobId',               authenticate, storyController.getStoryVideoStatus);
router.get('/story-video/:storyVideoJobId/download',      authenticate, storyController.downloadStoryVideo);
router.delete('/story-video/:storyVideoJobId',            authenticate, storyController.cancelStoryVideo);

export default router;
