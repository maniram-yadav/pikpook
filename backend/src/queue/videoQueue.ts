import { Queue, Job } from 'bullmq';
import { bullRedis } from '../config/redis';
import { VideoJobData } from '../types/video.types';

export const videoQueue = new Queue<VideoJobData>('video-generation', {
  connection: bullRedis,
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
