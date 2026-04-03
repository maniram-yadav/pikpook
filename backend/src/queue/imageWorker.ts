import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { generationService } from '../services/generation.service';
import { createLogger } from '../config/logger';
import { ImageJobData } from '../types/image.types';

const logger = createLogger('image-worker');

const workerRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

const worker = new Worker<ImageJobData>(
  'image-generation',
  async (job) => generationService.processJob(job),
  {
    connection: workerRedis,
    concurrency: 10,
    limiter: {
      max: 50,
      duration: 10000,
    },
  },
);

worker.on('completed', (job) => {
  logger.info('Job completed', { jobId: job.id, name: job.name });
});

worker.on('failed', (job, err) => {
  logger.error('Job failed', {
    jobId: job?.id,
    name: job?.name,
    error: err.message,
  });
});

worker.on('error', (err) => {
  logger.error('Worker error', { error: err.message });
});

worker.on('stalled', (jobId) => {
  logger.warn('Job stalled', { jobId });
});

export async function startWorker(): Promise<void> {
  logger.info('Image generation worker started');
  await worker.waitUntilReady();
}

export async function stopWorker(): Promise<void> {
  logger.info('Shutting down image generation worker');
  await worker.close();
}
