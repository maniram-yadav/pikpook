import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { videoService } from '../services/video.service';
import { VideoProviderFactory } from '../providers/video/VideoProviderFactory';
import { parsePaginationQuery } from '../utils/pagination';
import { VideoJobFilter } from '../repositories/videoJob.repository';
import { VideoStatus, VideoJobType } from '../types/video.types';

const enqueue = asyncHandler(async (req: Request, res: Response) => {
  const result = await videoService.enqueueJob(req.user!.id, req.body, req.user!.role);
  res.status(202).json({ success: true, data: result });
});

const getJobStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = await videoService.getJobStatus(req.params.jobId, req.user!.id);
  res.status(200).json({ success: true, data });
});

const getUserJobs = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query as Record<string, string>);
  const filter: VideoJobFilter = {};
  if (req.query.status) filter.status = req.query.status as VideoStatus;
  if (req.query.jobType) filter.jobType = req.query.jobType as VideoJobType;
  if (req.query.model) filter.model = req.query.model as string;

  const data = await videoService.getUserJobs(req.user!.id, filter, pagination);
  res.status(200).json({ success: true, data });
});

const searchJobs = asyncHandler(async (req: Request, res: Response) => {
  const q = (req.query.q as string) ?? '';
  const pagination = parsePaginationQuery(req.query as Record<string, string>);
  const data = await videoService.searchJobs(q, req.user!.id, pagination);
  res.status(200).json({ success: true, data });
});

const cancelJob = asyncHandler(async (req: Request, res: Response) => {
  await videoService.cancelJob(req.params.jobId, req.user!.id);
  res.status(200).json({ success: true, data: { message: 'Video job cancelled' } });
});

const downloadVideo = asyncHandler(async (req: Request, res: Response) => {
  const { stream, filename } = await videoService.getDownloadStream(
    req.params.jobId,
    req.user!.id,
  );
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'video/mp4');
  stream.pipe(res);
});

const getProviderMeta = asyncHandler(async (_req: Request, res: Response) => {
  const data = VideoProviderFactory.getAllProviderMeta();
  res.status(200).json({ success: true, data });
});

export { enqueue, getJobStatus, getUserJobs, searchJobs, cancelJob, downloadVideo, getProviderMeta };
