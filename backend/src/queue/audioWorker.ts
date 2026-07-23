import { createWorker } from './factory';
import { audioGenerationService } from '../services/audioGeneration.service';
import { createLogger } from '../config/logger';
import { AudioJobData } from '../types/audio.types';

const logger = createLogger('audio-worker');

const worker = createWorker<AudioJobData>(
  'audio-generation',
  'audio-worker',
  async (job) => audioGenerationService.processJob(job),
  {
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
  logger.info('Shutting down audio worker');
  await worker.close();
}
