import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { storyService } from '../services/story.service';

const getMyStories = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt((req.query.page as string) || '1', 10);
  const limit = parseInt((req.query.limit as string) || '20', 10);
  const result = await storyService.getUserStories(req.user!.id, { page, limit, sort: { createdAt: -1 } });

  // Append story video initial state to each story
  const storiesWithVideo = await Promise.all(
    result.data.map(async (story) => {
      const videoState = await storyService.getStoryVideoInitialState(story);
      return { ...story.toObject(), ...videoState };
    }),
  );

  res.status(200).json({ success: true, data: { ...result, data: storiesWithVideo } });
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
  const storyVideoState = await storyService.getStoryVideoInitialState(story);
  res.status(200).json({ success: true, data: { ...story.toObject(), ...storyVideoState } });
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

const generateStoryImages = asyncHandler(async (req: Request, res: Response) => {
  const { storyId } = req.params;
  const data = await storyService.generateStoryImages(storyId, req.user!.id, req.user!.role);
  res.status(202).json({ success: true, data });
});

const updateTitle = asyncHandler(async (req: Request, res: Response) => {
  const story = await storyService.updateTitle(
    req.params.storyId,
    req.user!.id,
    req.body.title,
  );
  res.status(200).json({ success: true, data: story });
});

const deleteStory = asyncHandler(async (req: Request, res: Response) => {
  await storyService.deleteStory(req.params.storyId, req.user!.id);
  res.status(200).json({ success: true });
});

const deleteSceneImage = asyncHandler(async (req: Request, res: Response) => {
  const { storyId, sceneIndex, imageIndex } = req.params;
  const data = await storyService.deleteSceneImage(
    storyId,
    parseInt(sceneIndex, 10),
    parseInt(imageIndex, 10),
    req.user!.id,
  );
  res.status(200).json({ success: true, data });
});

const cancelSceneImage = asyncHandler(async (req: Request, res: Response) => {
  const { storyId, sceneIndex } = req.params;
  await storyService.cancelSceneImage(
    storyId,
    parseInt(sceneIndex, 10),
    req.user!.id,
  );
  res.status(200).json({ success: true });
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

const generateStoryAudio = asyncHandler(async (req: Request, res: Response) => {
  const { storyId } = req.params;
  const { overrideExisting, ...audioParams } = req.body;
  const data = await storyService.generateStoryAudio(
    storyId,
    req.user!.id,
    req.user!.role,
    audioParams,
    !!overrideExisting,
  );
  res.status(202).json({ success: true, data });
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

const mergeStoryScenes = asyncHandler(async (req: Request, res: Response) => {
  const { storyId } = req.params;
  const { effect = 'none' } = req.body;
  const data = await storyService.generateStoryMerge(storyId, req.user!.id, effect);
  res.status(202).json({ success: true, data });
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

const cancelSceneMerge = asyncHandler(async (req: Request, res: Response) => {
  await storyService.cancelSceneMerge(req.params.mergeJobId, req.user!.id);
  res.status(200).json({ success: true });
});

const cancelStoryVideo = asyncHandler(async (req: Request, res: Response) => {
  await storyService.cancelStoryVideo(req.params.storyVideoJobId, req.user!.id);
  res.status(200).json({ success: true });
});

const generateStoryVideo = asyncHandler(async (req: Request, res: Response) => {
  const { storyId } = req.params;
  const { transition = 'fade', transitionDuration = 1 } = req.body;
  const result = await storyService.generateStoryVideo(
    storyId,
    req.user!.id,
    transition,
    Number(transitionDuration),
  );
  res.status(202).json({ success: true, data: result });
});

const getStoryVideoStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = await storyService.getStoryVideoStatus(req.params.storyVideoJobId, req.user!.id);
  res.status(200).json({ success: true, data });
});

const downloadStoryVideo = asyncHandler(async (req: Request, res: Response) => {
  const { stream, filename } = await storyService.getStoryVideoStream(
    req.params.storyVideoJobId,
    req.user!.id,
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'video/mp4');
  stream.pipe(res);
});

export {
  getMyStories, analyse, getStory, updateScenePrompt, generateScene, generateStoryImages, cancelSceneImage,
  deleteSceneImage,
  updateImageConfig, generateSceneAudio, generateStoryAudio, mergeScene, mergeStoryScenes, getMergeStatus, downloadMergeVideo,
  cancelSceneMerge,
  generateStoryVideo, getStoryVideoStatus, downloadStoryVideo, cancelStoryVideo,
  updateTitle, deleteStory,
};
