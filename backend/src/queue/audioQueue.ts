import { createQueue } from './factory';
import { JobLike } from './types';
import { AudioJobData } from '../types/audio.types';

export const audioQueue = createQueue<AudioJobData>('audio-generation', 'audio-queue', {
  attempts: 2,
  backoff: { type: 'exponential', delay: 3000 },
  removeOnComplete: { age: 3600 * 24 },
  removeOnFail:    { age: 3600 * 72 },
});

export async function addAudioJob(data: AudioJobData): Promise<JobLike<AudioJobData>> {
  return audioQueue.add('generate', data);
}

export async function removeAudioJob(bullJobId: string): Promise<void> {
  const job = await audioQueue.getJob(bullJobId);
  if (job) await job.remove().catch(() => { /* already active/completed */ });
}
