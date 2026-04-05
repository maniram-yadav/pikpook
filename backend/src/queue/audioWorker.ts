import { Worker } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { audioGenerationService } from '../services/audioGeneration.service';
import { createLogger } from '../config/logger';
import { AudioJobData } from '../types/audio.types';

const logger = createLogger('audio-worker');

const workerRedis = new Redis(config.redisUrl, { maxRetriesPerRequest: null });

const worker = new Worker<AudioJobData>(
  'audio-generation',
  async (job) => audioGenerationService.processJob(job),
  {
    connection: workerRedis,
    concurrency: 5,
  },
);

worker.on('completed', (job) => {
  logger.info('Audio job completed', { jobId: job.id });
});

worker.on('failed', (job, err) => {
  logger.error('Audio job failed', { jobId: job?.id, error: err.message });
});

worker.on('error', (err) => {
  logger.error('Audio worker error', { error: err.message });
});

export async function startAudioWorker(): Promise<void> {
  logger.info('Audio generation worker started');
  await worker.waitUntilReady();
}

export async function stopAudioWorker(): Promise<void> {
  logger.info('Shutting down audio generation worker');
  await worker.close();
}
