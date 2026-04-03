import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { storyService } from '../services/story.service';

const getMyStories = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt((req.query.page as string) || '1', 10);
  const limit = parseInt((req.query.limit as string) || '20', 10);
  const data = await storyService.getUserStories(req.user!.id, { page, limit, sort: { createdAt: -1 } });
  res.status(200).json({ success: true, data });
});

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
    req.user!.role,
    req.body,
  );
  res.status(202).json({ success: true, data: { jobId } });
});

const updateImageConfig = asyncHandler(async (req: Request, res: Response) => {
  const story = await storyService.updateImageConfig(
    req.params.storyId,
    req.user!.id,
    req.body,
  );
  res.status(200).json({ success: true, data: story });
});

const generateSceneAudio = asyncHandler(async (req: Request, res: Response) => {
  const { storyId, sceneIndex } = req.params;
  const result = await storyService.generateSceneAudio(
    storyId,
    parseInt(sceneIndex, 10),
    req.user!.id,
    req.user!.role,
    req.body,
  );
  res.status(202).json({ success: true, data: result });
});

const mergeScene = asyncHandler(async (req: Request, res: Response) => {
  const { storyId, sceneIndex } = req.params;
  const { effect = 'ken-burns' } = req.body;
  const result = await storyService.generateSceneMerge(
    storyId,
    parseInt(sceneIndex, 10),
    req.user!.id,
    effect,
  );
  res.status(202).json({ success: true, data: result });
});

const getMergeStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = await storyService.getMergeJobStatus(req.params.mergeJobId, req.user!.id);
  res.status(200).json({ success: true, data });
});

const downloadMergeVideo = asyncHandler(async (req: Request, res: Response) => {
  const { stream, filename } = await storyService.getMergeVideoStream(
    req.params.mergeJobId,
    req.user!.id,
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'video/mp4');
  stream.pipe(res);
});

export {
  getMyStories, analyse, getStory, updateScenePrompt, generateScene,
  updateImageConfig, generateSceneAudio, mergeScene, getMergeStatus, downloadMergeVideo,
};
