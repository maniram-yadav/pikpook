import { EventEmitter } from 'events';
import { JobOptions, JobProcessor, LimiterOptions, WorkerLike, WorkerOptionsLike } from '../types';
import { getQueueState, MemoryJobRecord, MemoryQueueState } from './broker';
import { MemoryJob } from './MemoryJob';

const DEFAULT_CLEANUP_AGE_MS = 60_000;

// Drop-in, single-process replacement for a BullMQ `Worker` — pulls jobs
// added via a `MemoryQueue` of the same name and runs them with the same
// concurrency/limiter/attempts/backoff semantics used by the BullMQ path,
// so callers (queue/*Worker.ts) don't need to branch on the backend.
export class MemoryWorker<T = unknown, R = unknown> extends EventEmitter implements WorkerLike<T> {
  private readonly state: MemoryQueueState<T>;
  private readonly concurrency: number;
  private readonly limiter?: LimiterOptions;
  private activeCount = 0;
  private closed = false;
  private limiterWindowStart = Date.now();
  private limiterCount = 0;

  constructor(
    queueName: string,
    private readonly processor: JobProcessor<T, R>,
    options?: WorkerOptionsLike,
  ) {
    super();
    this.setMaxListeners(0);
    this.state = getQueueState<T>(queueName);
    this.concurrency = options?.concurrency ?? 1;
    this.limiter = options?.limiter;
    this.state.emitter.on('job-added', this.onJobAdded);
    this.onJobAdded();
  }

  private onJobAdded = (): void => {
    if (this.closed) return;
    setImmediate(() => this.tryDrain());
  };

  private tryDrain(): void {
    if (this.closed) return;
    while (this.activeCount < this.concurrency && this.state.waiting.length > 0) {
      if (this.limiter && !this.consumeLimiterToken()) return;
      const id = this.state.waiting.shift();
      if (id === undefined) break;
      const record = this.state.jobs.get(id);
      if (!record) continue;
      void this.runJob(record);
    }
  }

  private consumeLimiterToken(): boolean {
    const limiter = this.limiter!;
    const now = Date.now();
    if (now - this.limiterWindowStart >= limiter.duration) {
      this.limiterWindowStart = now;
      this.limiterCount = 0;
    }
    if (this.limiterCount >= limiter.max) {
      const wait = limiter.duration - (now - this.limiterWindowStart);
      setTimeout(() => this.tryDrain(), Math.max(wait, 50));
      return false;
    }
    this.limiterCount++;
    return true;
  }

  private async runJob(record: MemoryJobRecord<T>): Promise<void> {
    this.activeCount++;
    record.status = 'active';
    record.attemptsMade++;
    const job = new MemoryJob<T>(record, this.state);

    try {
      await this.processor(job);
      record.status = 'completed';
      this.emit('completed', job);
      this.scheduleCleanup(record, record.opts.removeOnComplete);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      const attempts = record.opts.attempts ?? 1;

      if (record.attemptsMade < attempts) {
        record.status = 'delayed';
        const delay = this.computeBackoffDelay(record.opts.backoff, record.attemptsMade);
        setTimeout(() => {
          if (this.closed) return;
          record.status = 'waiting';
          this.state.waiting.push(record.id);
          this.state.emitter.emit('job-added');
        }, delay);
      } else {
        record.status = 'failed';
        record.failedReason = err.message;
        this.emit('failed', job, err);
        this.scheduleCleanup(record, record.opts.removeOnFail);
      }
    } finally {
      this.activeCount--;
      if (!this.closed) this.tryDrain();
    }
  }

  private computeBackoffDelay(backoff: JobOptions['backoff'], attemptsMade: number): number {
    if (!backoff) return 0;
    return backoff.type === 'exponential'
      ? backoff.delay * Math.pow(2, attemptsMade - 1)
      : backoff.delay;
  }

  private scheduleCleanup(record: MemoryJobRecord<T>, policy: JobOptions['removeOnComplete']): void {
    if (!policy) return; // no policy configured — keep the record for getJob() lookups
    const ageMs = typeof policy === 'object' && policy.age ? policy.age * 1000 : DEFAULT_CLEANUP_AGE_MS;
    const timer = setTimeout(() => this.state.jobs.delete(record.id), ageMs);
    timer.unref?.();
  }

  async waitUntilReady(): Promise<void> {
    // No external connection to establish — jobs are already drained on construction.
  }

  async close(): Promise<void> {
    this.closed = true;
    this.state.emitter.off('job-added', this.onJobAdded);
  }
}
