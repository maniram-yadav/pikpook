import { Queue, Job } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { ImageJobData } from '../types/image.types';

const queueRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

export const imageQueue = new Queue<ImageJobData>('image-generation', {
  connection: queueRedis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600 * 24,
    },
    removeOnFail: {
      age: 3600 * 72,
    },
  },
});

export async function addImageJob(
  data: ImageJobData,
): Promise<Job<ImageJobData>> {
  return imageQueue.add('generate', data);
}

export async function removeImageJob(bullJobId: string): Promise<void> {
  const job = await imageQueue.getJob(bullJobId);
  if (job) await job.remove().catch(() => { /* already active/completed */ });
}
