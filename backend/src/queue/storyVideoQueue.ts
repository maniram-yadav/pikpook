import { createQueue } from './factory';
import { JobLike } from './types';
import type { TransitionEffect } from '../services/ffmpeg.service';

export interface StoryVideoJobData {
  storyVideoJobId: string;
  userId: string;
  storyId: string;
  transition: TransitionEffect;
  transitionDuration: number;
}

export const storyVideoQueue = createQueue<StoryVideoJobData>('story-video', 'story-video-queue', {
  attempts: 2,
  backoff: { type: 'exponential', delay: 5000 },
  removeOnComplete: { age: 3600 * 24 },
  removeOnFail:    { age: 3600 * 72 },
});

export async function addStoryVideoJob(
  data: StoryVideoJobData,
): Promise<JobLike<StoryVideoJobData>> {
  return storyVideoQueue.add('story-video', data);
}

export async function removeStoryVideoJob(bullJobId: string): Promise<void> {
  const job = await storyVideoQueue.getJob(bullJobId);
  if (job) await job.remove().catch(() => { /* already active/completed */ });
}
