import { Queue, Worker } from 'bullmq';
import { config } from '../config';
import { createLogger } from '../config/logger';
import { MemoryQueue } from './memory/MemoryQueue';
import { MemoryWorker } from './memory/MemoryWorker';
import { JobOptions, JobProcessor, QueueLike, WorkerLike, WorkerOptionsLike } from './types';

const logger = createLogger('queue-factory');

// Parallel implementation to the Redis connection: every queue/worker pair
// is built through here so QUEUE_DRIVER (env) picks the backend once, in one
// place, instead of each queue/worker file branching on it. QUEUE_DRIVER=redis
// wires the existing BullMQ + Redis path unchanged; QUEUE_DRIVER=memory swaps
// in an in-process queue (see ./memory) with no external dependency.
//
// The Redis connection helpers are `require`d lazily (not imported at module
// top-level) so that in memory mode `../config/redis` — and its eager Redis
// connection attempt — is never touched at all.

export function createQueue<T>(
  queueName: string,
  label: string,
  defaultJobOptions?: JobOptions,
): QueueLike<T> {
  if (config.queueDriver === 'memory') {
    logger.info(`[${label}] using in-memory queue backend (QUEUE_DRIVER=memory)`);
    return new MemoryQueue<T>(queueName, { defaultJobOptions });
  }

  const { withConnectionLabel } = require('../config/redis') as typeof import('../config/redis');
  return new Queue<T>(queueName, {
    connection: withConnectionLabel(label),
    defaultJobOptions: defaultJobOptions as unknown as import('bullmq').DefaultJobOptions,
  }) as unknown as QueueLike<T>;
}

export function createWorker<T, R = unknown>(
  queueName: string,
  label: string,
  processor: JobProcessor<T, R>,
  options?: WorkerOptionsLike,
): WorkerLike<T> {
  if (config.queueDriver === 'memory') {
    logger.info(`[${label}] using in-memory worker backend (QUEUE_DRIVER=memory)`);
    return new MemoryWorker<T, R>(queueName, processor, options);
  }

  const { createWorkerConnection } = require('../config/redis') as typeof import('../config/redis');
  return new Worker<T>(queueName, processor as any, {
    connection: createWorkerConnection(label),
    ...options,
  }) as unknown as WorkerLike<T>;
}
