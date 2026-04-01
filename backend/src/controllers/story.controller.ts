import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { storyService } from '../services/story.service';

const analyse = asyncHandler(async (req: Request, res: Response) => {
  const story = await storyService.createStory(
    req.user!.id,
    req.body.storyText,
    req.body.title,
  );
  res.status(201).json({ success: true, data: story });
});

const getStory = asyncHandler(async (req: Request, res: Response) => {
  const story = await storyService.getStory(req.params.storyId, req.user!.id);
  res.status(200).json({ success: true, data: story });
});

const updateScenePrompt = asyncHandler(async (req: Request, res: Response) => {
  const { storyId, sceneIndex } = req.params;
  const story = await storyService.updateScenePrompt(
    storyId,
    parseInt(sceneIndex, 10),
    req.body.imagePrompt,
    req.user!.id,
  );
  res.status(200).json({ success: true, data: story });
});

const generateScene = asyncHandler(async (req: Request, res: Response) => {
  const { storyId, sceneIndex } = req.params;
  const jobId = await storyService.generateSceneImage(
    storyId,
    parseInt(sceneIndex, 10),
    req.user!.id,
    req.body,
  );
  res.status(202).json({ success: true, data: { jobId } });
});

export { analyse, getStory, updateScenePrompt, generateScene };
