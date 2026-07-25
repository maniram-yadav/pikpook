import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { imageService } from '../services/image.service';
import { storageService } from '../services/storage.service';
import { imageJobRepository } from '../repositories/imageJob.repository';
import { jobEvents } from '../patterns/observer/JobEventEmitter';
import { parsePaginationQuery } from '../utils/pagination';
import { AppError } from '../middleware/errorHandler';
import { log } from 'console';
import { createLogger } from '../config/logger';

const logger = createLogger('image.controller');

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
    res.write(`data: ${JSON.stringify({ status: 'processing', progress })}\n\n`);
  };

  const onDone = async (rawImageUrl: string): Promise<void> => {
    const imageUrl = await storageService.getSignedUrlForStoredUrl(rawImageUrl);
    res.write(`data: ${JSON.stringify({ status: 'done', progress: 100, imageUrl })}\n\n`);
    cleanup();
    res.end();
  };

  const onFailed = (error: string): void => {
    res.write(`data: ${JSON.stringify({ status: 'failed', progress: 0, error })}\n\n`);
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
    res.write(`data: ${JSON.stringify(status)}\n\n`);
  } catch (err) {
    res.write(`data: ${JSON.stringify({ status: 'failed', progress: 0, error: (err as Error).message })}\n\n`);
    cleanup();
    res.end();
  }
};

const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query as Record<string, string>);
  const { status, model } = req.query as Record<string, string | undefined>;
  const data = await imageService.getUserHistory(req.user!.id, pagination, { status, model });
  res.status(200).json({ success: true, data });
});

const cancelJob = asyncHandler(async (req: Request, res: Response) => {
  await imageService.cancelJob(req.params.jobId, req.user!.id);
  res.status(200).json({ success: true, data: { message: 'Job cancelled' } });
});

const styleTransfer = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file as Express.Multer.File;
  log('Received style transfer request with file:', file?.originalname);
  const referenceImageUrl = await storageService.uploadToS3(
    file.buffer,
    `style-refs/${req.user!.id}/${Date.now()}-${file.originalname}`,
  );

  const data = await imageService.enqueueJob(req.user!.id, {
    ...req.body,
    referenceImageUrl,
    jobType: 'style-transfer',
    styleStrength: parseFloat(req.body.strength ?? '0.7'),
    width: parseInt(req.body.width ?? '1024', 10),
    height: parseInt(req.body.height ?? '1024', 10),
    negativePrompt: req.body.negativePrompt || undefined,
  }, req.user!.role);
  logger.info('Enqueued style transfer job with ID:', data);
  res.status(202).json({ success: true, data });
});

const downloadImage = asyncHandler(async (req: Request, res: Response) => {
  const job = await imageJobRepository.findById(req.params.jobId);

  if (!job) throw new AppError('Job not found', 404, 'JOB_NOT_FOUND');
  if (job.userId.toString() !== req.user!.id) throw new AppError('Forbidden', 403, 'FORBIDDEN');
  if (!job.imageUrl) throw new AppError('Image not ready', 404, 'IMAGE_NOT_READY');

  const stream = await storageService.getObjectStream(job.imageUrl);
  const ext = job.format ?? 'png';
  const mime = ext === 'jpeg' ? 'image/jpeg' : ext === 'webp' ? 'image/webp' : 'image/png';

  const name = job.identifier ?? job._id.toString();
  res.setHeader('Content-Disposition', `attachment; filename="${name}.${ext}"`);
  res.setHeader('Content-Type', mime);
  stream.pipe(res);
});

const uploadImage = asyncHandler(async (req: Request, res: Response) => {
  const file = req.file as Express.Multer.File;
  if (!file) throw new AppError('No file provided', 400, 'NO_FILE');
  const ext = file.originalname.split('.').pop()?.toLowerCase() ?? 'jpg';
  const key = `uploads/${req.user!.id}/${Date.now()}.${ext}`;
  const url = await storageService.uploadToS3(file.buffer, key);
  res.status(200).json({ success: true, data: { url } });
});

export { generate, getJobStatus, streamJob, getHistory, cancelJob, styleTransfer, downloadImage, uploadImage };
