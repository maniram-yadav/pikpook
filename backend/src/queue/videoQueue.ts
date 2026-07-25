import { createQueue } from './factory';
import { JobLike } from './types';
import { VideoJobData } from '../types/video.types';

export const videoQueue = createQueue<VideoJobData>('video-generation', 'video-queue', {
  attempts: 2,
  backoff: {
    type: 'exponential',
    delay: 5000,
  },
  removeOnComplete: { age: 3600 * 24 },
  removeOnFail: { age: 3600 * 72 },
});

export async function addVideoJob(data: VideoJobData): Promise<JobLike<VideoJobData>> {
  return videoQueue.add('generate', data);
}
