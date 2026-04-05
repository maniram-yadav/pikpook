import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { audioService } from '../services/audio.service';
import { AudioProviderFactory } from '../providers/audio/AudioProviderFactory';
import { parsePaginationQuery } from '../utils/pagination';
import { AppError } from '../middleware/errorHandler';
import { audioJobRepository } from '../repositories/audioJob.repository';

const enqueue = asyncHandler(async (req: Request, res: Response) => {
  const data = await audioService.enqueueJob(req.user!.id, req.body, req.user!.role);
  res.status(202).json({ success: true, data });
});

const getJobStatus = asyncHandler(async (req: Request, res: Response) => {
  const data = await audioService.getJobStatus(req.params.jobId, req.user!.id);
  res.status(200).json({ success: true, data });
});

const getUserJobs = asyncHandler(async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query as Record<string, string>);
  const status = req.query.status as any;
  const data = await audioService.getUserJobs(req.user!.id, status, pagination);
  res.status(200).json({ success: true, data });
});

const searchJobs = asyncHandler(async (req: Request, res: Response) => {
  const q = (req.query.q as string) ?? '';
  if (!q.trim()) {
    const pagination = parsePaginationQuery(req.query as Record<string, string>);
    const data = await audioService.getUserJobs(req.user!.id, undefined, pagination);
    return res.status(200).json({ success: true, data });
  }
  const pagination = parsePaginationQuery(req.query as Record<string, string>);
  const data = await audioService.searchJobs(q.trim(), req.user!.id, pagination);
  res.status(200).json({ success: true, data });
});

const downloadAudio = asyncHandler(async (req: Request, res: Response) => {
  const job = await audioJobRepository.findById(req.params.jobId);
  if (!job) throw new AppError('Audio job not found', 404, 'JOB_NOT_FOUND');
  if (job.userId.toString() !== req.user!.id) throw new AppError('Forbidden', 403, 'FORBIDDEN');
  if (!job.audioUrl) throw new AppError('Audio not ready', 404, 'AUDIO_NOT_READY');

  const { stream, filename } = await audioService.getDownloadStream(req.params.jobId, req.user!.id);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'audio/mpeg');
  stream.pipe(res);
});

const getProviderMeta = asyncHandler(async (_req: Request, res: Response) => {
  const data = AudioProviderFactory.getAllProviderMeta();
  res.status(200).json({ success: true, data });
});

export { enqueue, getJobStatus, getUserJobs, searchJobs, downloadAudio, getProviderMeta };
