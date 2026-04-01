import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { imageService } from '../services/image.service';
import { storageService } from '../services/storage.service';
import { jobEvents } from '../patterns/observer/JobEventEmitter';
import { parsePaginationQuery } from '../utils/pagination';

const generate = asyncHandler(async (req: Request, res: Response) => {
  const data = await imageService.enqueueJob(req.user!.id, req.body, req.user!.role);
  res.status(202).json({ success: true, data });
});

const getJobStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = await imageService.getJobStatus(req.params.jobId, req.user!.id);
  res.status(200).json({ success: true, data });
});

const streamJob = async (req: Request, res: Response): Promise<void> => {
  const { jobId } = req.params;
  const userId = req.user!.id;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const onProgress = (progress: number): void => {
    res.write(`data: ${JSON.stringify({ type: 'progress', progress })}\n\n`);
  };

  const onDone = (result: unknown): void => {
    res.write(`data: ${JSON.stringify({ type: 'done', result })}\n\n`);
    cleanup();
    res.end();
  };

  const onFailed = (error: string): void => {
    res.write(`data: ${JSON.stringify({ type: 'failed', error })}\n\n`);
    cleanup();
    res.end();
  };

  const cleanup = (): void => {
    jobEvents.off(`job:${jobId}:progress`, onProgress);
    jobEvents.off(`job:${jobId}:done`, onDone);
    jobEvents.off(`job:${jobId}:failed`, onFailed);
  };

  jobEvents.on(`job:${jobId}:progress`, onProgress);
  jobEvents.on(`job:${jobId}:done`, onDone);
  jobEvents.on(`job:${jobId}:failed`, onFailed);

  req.on('close', () => {
    cleanup();
  });

  // Send initial status so client knows connection is established
  try {
    const status = await imageService.getJobStatus(jobId, userId);
    res.write(`data: ${JSON.stringify({ type: 'status', ...status })}\n\n`);
  } catch (err) {
    res.write(`data: ${JSON.stringify({ type: 'failed', error: (err as Error).message })}\n\n`);
    cleanup();
    res.end();
  }
};

const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query as Record<string, string>);
  const data = await imageService.getUserHistory(req.user!.id, pagination);
  res.status(200).json({ success: true, data });
});

const cancelJob = asyncHandler(async (req: Request, res: Response) => {
  await imageService.cancelJob(req.params.jobId, req.user!.id);
  res.status(200).json({ success: true, data: { message: 'Job cancelled' } });
});

const styleTransfer = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file as Express.Multer.File;
  const referenceImageUrl = await storageService.uploadToS3(
    file.buffer,
    `style-refs/${req.user!.id}/${Date.now()}-${file.originalname}`,
  );

  const data = await imageService.enqueueJob(req.user!.id, {
    ...req.body,
    referenceImageUrl,
    style: 'style-transfer',
  }, req.user!.role);

  res.status(202).json({ success: true, data });
});

export { generate, getJobStatus, streamJob, getHistory, cancelJob, styleTransfer };
