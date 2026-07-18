import { Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { config } from '../config';
import { mergeImageAndAudio, mergeImagesWithAudio } from '../services/ffmpeg.service-v1';
import { storageService } from '../services/storage.service';
import { sceneMergeRepository } from '../repositories/sceneMerge.repository';
import { storyRepository } from '../repositories/story.repository';
import { createLogger } from '../config/logger';
import type { MergeJobData } from './mergeQueue';

const logger = createLogger('merge-worker');

const workerRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

async function processMerge(job: Job<MergeJobData>): Promise<void> {
  const { mergeJobId, userId, storyId, sceneIndex, imageUrl, imageUrls, audioUrl, effect } = job.data;

  await sceneMergeRepository.updateStatus(mergeJobId, { status: 'processing', progress: 5 });
  await job.updateProgress(5);

  const outputPath = path.join(os.tmpdir(), `merge-${mergeJobId}.mp4`);

  try {
    // Get signed URLs so FFmpeg can download the assets
    const rawImageUrls = imageUrls && imageUrls.length > 0 ? imageUrls : [imageUrl];
    const signedImageUrls = await Promise.all(
      rawImageUrls.map((url) => storageService.getSignedUrlForStoredUrl(url)),
    );
    const signedAudioUrl = await storageService.getSignedUrlForStoredUrl(audioUrl);

    const onProgress = async (pct: number) => {
      const scaled = Math.round(5 + pct * 0.85); // 5%–90%
      await sceneMergeRepository.updateStatus(mergeJobId, { progress: scaled });
      await job.updateProgress(scaled);
    };

    if (signedImageUrls.length > 1) {
      await mergeImagesWithAudio({
        imageUrls: signedImageUrls,
        audioUrl:  signedAudioUrl,
        effect,
        outputPath,
        onProgress,
      });
    } else {
      await mergeImageAndAudio({
        imageUrl: signedImageUrls[0],
        audioUrl: signedAudioUrl,
        effect,
        outputPath,
        onProgress,
      });
    }

    await job.updateProgress(92);
    await sceneMergeRepository.updateStatus(mergeJobId, { progress: 92 });

    // Check if job was cancelled while FFmpeg was running
    const currentJob = await sceneMergeRepository.findById(mergeJobId);
    if (currentJob?.status === 'cancelled') {
      logger.info('Scene merge job was cancelled — skipping upload', { mergeJobId });
      return;
    }

    // Upload merged MP4 to S3
    const buffer = fs.readFileSync(outputPath);
    const s3Key  = `merges/${userId}/${storyId}/scene-${sceneIndex}-${mergeJobId}.mp4`;
    const videoUrl = await storageService.uploadToS3(buffer, s3Key);

    logger.info('[MERGE_VIDEO_URL] Uploaded merged video', { videoUrl, mergeJobId, storyId, sceneIndex });

    // Persist result
    await sceneMergeRepository.updateStatus(mergeJobId, {
      status:      'done',
      videoUrl,
      progress:    100,
      completedAt: new Date(),
    });

    // Write mergeJobId + status back to the scene subdoc
    await storyRepository.updateScene(storyId, sceneIndex, {
      mergeJobId,
      mergeVideoUrl: videoUrl,
      mergeStatus:   'done',
    } as any);

    await job.updateProgress(100);

    logger.info('Scene merge job completed', { mergeJobId, storyId, sceneIndex });
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error('Scene merge job failed', { mergeJobId, storyId, sceneIndex, error: msg });

    await sceneMergeRepository.updateStatus(mergeJobId, {
      status: 'failed',
      errorMessage: msg,
    });

    await storyRepository.updateScene(storyId, sceneIndex, {
      mergeStatus: 'failed',
    } as any);

    throw error;
  } finally {
    try { fs.unlinkSync(outputPath); } catch { /* ignore */ }
  }
}

const worker = new Worker<MergeJobData>('scene-merge', processMerge, {
  connection: workerRedis,
  concurrency: 2,            // FFmpeg is CPU-heavy, keep concurrency low
});

worker.on('completed', (job) => logger.info('Merge job completed', { jobId: job.id }));
worker.on('failed', (job, err) => logger.error('Merge job failed', { jobId: job?.id, error: err.message }));
worker.on('error', (err) => logger.error('Merge worker error', { error: err.message }));

export async function startMergeWorker(): Promise<void> {
  logger.info('Scene merge worker started');
  await worker.waitUntilReady();
}

export async function stopMergeWorker(): Promise<void> {
  logger.info('Shutting down merge worker');
  await worker.close();
}
