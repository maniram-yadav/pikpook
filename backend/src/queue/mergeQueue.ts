import { Queue, Job } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import type { VideoEffect } from '../services/ffmpeg.service';

export interface MergeJobData {
  mergeJobId: string;
  userId: string;
  storyId: string;
  sceneIndex: number;
  imageUrl: string;    // raw S3 URL — latest image (backward compat)
  imageUrls: string[]; // raw S3 URLs — all images for this scene
  audioUrl: string;    // raw S3 URL
  effect: VideoEffect;
}

const queueRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

export const mergeQueue = new Queue<MergeJobData>('scene-merge', {
  connection: queueRedis,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 3000 },
    removeOnComplete: { age: 3600 * 24 },
    removeOnFail:    { age: 3600 * 72 },
  },
});

export async function addMergeJob(data: MergeJobData): Promise<Job<MergeJobData>> {
  return mergeQueue.add('merge', data);
}

export async function removeMergeJob(bullJobId: string): Promise<void> {
  const job = await mergeQueue.getJob(bullJobId);
  if (job) await job.remove().catch(() => { /* already active/completed */ });
}
