import { Queue, Job } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { VideoJobData } from '../types/video.types';

const queueRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

export const videoQueue = new Queue<VideoJobData>('video-generation', {
  connection: queueRedis,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: { age: 3600 * 24 },
    removeOnFail: { age: 3600 * 72 },
  },
});

export async function addVideoJob(data: VideoJobData): Promise<Job<VideoJobData>> {
  return videoQueue.add('generate', data);
}
