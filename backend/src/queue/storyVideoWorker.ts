import { Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import fs from 'fs';
import os from 'os';
import path from 'path';
import axios from 'axios';
import { config } from '../config';
import { concatenateVideos } from '../services/ffmpeg.service';
import { storageService } from '../services/storage.service';
import { storyVideoRepository } from '../repositories/storyVideo.repository';
import { storyRepository } from '../repositories/story.repository';
import { createLogger } from '../config/logger';
import type { StoryVideoJobData } from './storyVideoQueue';

const logger = createLogger('story-video-worker');

const workerRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

async function downloadToTemp(url: string, ext: string, onDownloadProgress?: (progress: number) => void): Promise<string> {
  const dest = path.join(
    os.tmpdir(),
    `svid-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`,
  );
  const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000, 
    onDownloadProgress: (progressEvent) => {
    if (onDownloadProgress) {
      const pct = Math.round((progressEvent.loaded / progressEvent.total) * 100);
      onDownloadProgress(pct);
    }}
  });
  fs.writeFileSync(dest, Buffer.from(response.data));
  return dest;
}

async function processStoryVideo(job: Job<StoryVideoJobData>): Promise<void> {
  const { storyVideoJobId, userId, storyId, transition, transitionDuration } = job.data;

  await storyVideoRepository.updateStatus(storyVideoJobId, { status: 'processing', progress: 5 });
  await job.updateProgress(5);
  logger.info('Started processing story video job', { storyVideoJobId, storyId, userId });
  // Fetch story to get all scene mergeVideoUrls
  const story = await storyRepository.findById(storyId);
  if (!story) throw new Error(`Story ${storyId} not found`);

  const sceneVideoUrls = story.scenes
    .filter((s) => s.mergeVideoUrl)
    .sort((a, b) => a.sceneIndex - b.sceneIndex)
    .map((s) => s.mergeVideoUrl as string);

  if (sceneVideoUrls.length < 2) {
    throw new Error('Need at least 2 merged scene videos to concatenate');
  }

  logger.info('Downloading scene videos for story concatenation', {
    storyId,
    count: sceneVideoUrls.length,
  });

  // Download all scene videos
  const tempFiles: string[] = [];
  try {
    const progressPerDownload = 40 / sceneVideoUrls.length;
    for (let i = 0; i < sceneVideoUrls.length; i++) {
      const signedUrl = await storageService.getSignedUrlForStoredUrl(sceneVideoUrls[i]);
      logger.info('Downloading scene video', { url: sceneVideoUrls[i], signedUrl });
      // register a logger whcih logs continusly the download progress of the video, since some videos can be large and take a while to download
      const onDownloadProgress = (progressEvent: any) => {
        const pct = Math.round((progressEvent.loaded / progressEvent.total) * progressPerDownload);
        const overallPct = 5 + i * progressPerDownload + pct;
        job.updateProgress(overallPct).catch(() => {});
        storyVideoRepository.updateStatus(storyVideoJobId, { progress: overallPct }).catch(() => {});
      };

      // const response = await axios.get(signedUrl, {
      //   responseType: 'arraybuffer',
      //   timeout: 120000,
      //   onDownloadProgress,
      // });
      const ext = path.extname(sceneVideoUrls[i]).slice(1) || 'mp4';
      // pass onDownloadProgress to downloadToTemp via axios config and emit progress events from there since downloadToTemp is where the actual download happens

      const tmpPath = await downloadToTemp(signedUrl, ext,onDownloadProgress);
      tempFiles.push(tmpPath);
      logger.info('Downloaded scene video', { url: sceneVideoUrls[i], tempPath: tmpPath });
      const dlProgress = Math.round(5 + (i + 1) * progressPerDownload);
      await storyVideoRepository.updateStatus(storyVideoJobId, { progress: dlProgress });
      await job.updateProgress(dlProgress);
    }

    logger.info('All scene videos downloaded', { count: tempFiles.length });

    const outputPath = path.join(os.tmpdir(), `story-${storyVideoJobId}.mp4`);

    try {
      // FFmpeg complex filtergraph doesn't report percent — drive a time-based heartbeat
      let ffmpegProgress = 45;
      const heartbeat = setInterval(async () => {
        if (ffmpegProgress < 88) {
          ffmpegProgress = Math.min(88, ffmpegProgress + 3);
          await storyVideoRepository.updateStatus(storyVideoJobId, { progress: ffmpegProgress }).catch(() => {});
          await job.updateProgress(ffmpegProgress).catch(() => {});
        }
      }, 3000);

      try {
        await concatenateVideos({
          videoPaths: tempFiles,
          transition,
          transitionDuration,
          outputPath,
          onProgress: async (pct) => {
            const scaled = Math.round(45 + pct * 0.45); // 45%–90% if percent is available
            ffmpegProgress = scaled;
            await storyVideoRepository.updateStatus(storyVideoJobId, { progress: scaled }).catch(() => {});
            await job.updateProgress(scaled).catch(() => {});
          },
        });
      } finally {
        clearInterval(heartbeat);
      }

      await storyVideoRepository.updateStatus(storyVideoJobId, { progress: 92 });
      await job.updateProgress(92);

      // Check if job was cancelled while FFmpeg was running
      const currentJob = await storyVideoRepository.findById(storyVideoJobId);
      if (currentJob?.status === 'cancelled') {
        logger.info('Story video job was cancelled — skipping upload', { storyVideoJobId });
        return;
      }

      // Upload to S3
      const buffer = fs.readFileSync(outputPath);
      const s3Key = `story-videos/${userId}/${storyId}/${storyVideoJobId}.mp4`;
      const videoUrl = await storageService.uploadToS3(buffer, s3Key);

      logger.info('Story video uploaded to S3', { videoUrl, storyVideoJobId, storyId });

      await storyVideoRepository.updateStatus(storyVideoJobId, {
        status:      'done',
        videoUrl,
        progress:    100,
        completedAt: new Date(),
      });

      await job.updateProgress(100);
      logger.info('Story video job completed', { storyVideoJobId, storyId });
    } finally {
      try { fs.unlinkSync(outputPath); } catch { /* ignore */ }
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error('Story video job failed', { storyVideoJobId, storyId, error: msg });

    await storyVideoRepository.updateStatus(storyVideoJobId, {
      status: 'failed',
      errorMessage: msg,
    });

    throw error;
  } finally {
    for (const f of tempFiles) {
      try { fs.unlinkSync(f); } catch { /* ignore */ }
    }
  }
}

const worker = new Worker<StoryVideoJobData>('story-video', processStoryVideo, {
  connection: workerRedis,
  concurrency: 1, // very CPU-heavy: concatenating multiple videos
});

worker.on('completed', (job) =>
  logger.info('Story video job completed', { jobId: job.id }),
);
worker.on('failed', (job, err) =>
  logger.error('Story video job failed', { jobId: job?.id, error: err.message }),
);
worker.on('error', (err) =>
  logger.error('Story video worker error', { error: err.message }),
);

export async function startStoryVideoWorker(): Promise<void> {
  logger.info('Story video worker started');
  await worker.waitUntilReady();
}

export async function stopStoryVideoWorker(): Promise<void> {
  logger.info('Shutting down story video worker');
  await worker.close();
}
