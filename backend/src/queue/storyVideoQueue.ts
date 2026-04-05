import { Queue, Job } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import type { TransitionEffect } from '../services/ffmpeg.service';

export interface StoryVideoJobData {
  storyVideoJobId: string;
  userId: string;
  storyId: string;
  transition: TransitionEffect;
  transitionDuration: number;
}

const queueRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

export const storyVideoQueue = new Queue<StoryVideoJobData>('story-video', {
  connection: queueRedis,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { age: 3600 * 24 },
    removeOnFail:    { age: 3600 * 72 },
  },
});

export async function addStoryVideoJob(
  data: StoryVideoJobData,
): Promise<Job<StoryVideoJobData>> {
  return storyVideoQueue.add('story-video', data);
}

export async function removeStoryVideoJob(bullJobId: string): Promise<void> {
  const job = await storyVideoQueue.getJob(bullJobId);
  if (job) await job.remove().catch(() => { /* already active/completed */ });
}
