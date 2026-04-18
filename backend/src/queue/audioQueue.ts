import { Queue, Job } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { AudioJobData } from '../types/audio.types';

const queueRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

export const audioQueue = new Queue<AudioJobData>('audio-generation', {
  connection: queueRedis,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 3000 },
    removeOnComplete: { age: 3600 * 24 },
    removeOnFail:    { age: 3600 * 72 },
  },
});

export async function addAudioJob(data: AudioJobData): Promise<Job<AudioJobData>> {
  return audioQueue.add('generate', data);
}

export async function removeAudioJob(bullJobId: string): Promise<void> {
  const job = await audioQueue.getJob(bullJobId);
  if (job) await job.remove().catch(() => { /* already active/completed */ });
}
