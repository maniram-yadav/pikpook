import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { videoGenerationService } from '../services/videoGeneration.service';
import { createLogger } from '../config/logger';
import { VideoJobData } from '../types/video.types';

const logger = createLogger('video-worker');

const workerRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

const worker = new Worker<VideoJobData>(
  'video-generation',
  async (job) => videoGenerationService.processJob(job),
  {
    connection: workerRedis,
    concurrency: 5,
    limiter: {
      max: 20,
      duration: 10000,
    },
  },
);

worker.on('completed', (job) => {
  logger.info('Video job completed', { jobId: job.id, name: job.name });
});

worker.on('failed', (job, err) => {
  logger.error('Video job failed', {
    jobId: job?.id,
    name: job?.name,
    error: err.message,
  });
});

worker.on('error', (err) => {
  logger.error('Video worker error', { error: err.message });
});

worker.on('stalled', (jobId) => {
  logger.warn('Video job stalled', { jobId });
});

export async function startVideoWorker(): Promise<void> {
  logger.info('Video generation worker started');
  await worker.waitUntilReady();
}

export async function stopVideoWorker(): Promise<void> {
  logger.info('Shutting down video generation worker');
  await worker.close();
}
