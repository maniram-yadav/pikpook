import { createQueue } from './factory';
import { JobLike } from './types';
import { ImageJobData } from '../types/image.types';

export const imageQueue = createQueue<ImageJobData>('image-generation', 'image-queue', {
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
});

export async function addImageJob(
  data: ImageJobData,
): Promise<JobLike<ImageJobData>> {
  return imageQueue.add('generate', data);
}

export async function removeImageJob(bullJobId: string): Promise<void> {
  const job = await imageQueue.getJob(bullJobId);
  if (job) await job.remove().catch(() => { /* already active/completed */ });
}
