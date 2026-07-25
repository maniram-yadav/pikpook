// Minimal surface shared by the Redis-backed (BullMQ) and in-memory queue
// backends. Both `bullmq`'s `Job`/`Queue`/`Worker` classes and the
// `./memory` implementations satisfy these structurally, so call sites
// (queue/*.ts, services/*.ts) work unchanged regardless of QUEUE_DRIVER.

export interface JobLike<T = unknown> {
  id?: string;
  name: string;
  data: T;
  attemptsMade: number;
  updateProgress(progress: number | object): Promise<void>;
  remove(): Promise<void>;
}

export interface JobBackoffOptions {
  type: 'fixed' | 'exponential';
  delay: number;
}

export interface RemovePolicy {
  age?: number; // seconds
  count?: number;
}

export interface JobOptions {
  attempts?: number;
  backoff?: JobBackoffOptions;
  removeOnComplete?: RemovePolicy | boolean;
  removeOnFail?: RemovePolicy | boolean;
}

export interface QueueLike<T = unknown> {
  add(name: string, data: T): Promise<JobLike<T>>;
  getJob(id: string): Promise<JobLike<T> | undefined>;
}

export interface LimiterOptions {
  max: number;
  duration: number;
}

export interface WorkerOptionsLike {
  concurrency?: number;
  limiter?: LimiterOptions;
}

export type JobProcessor<T, R = unknown> = (job: JobLike<T>) => Promise<R>;

export interface WorkerLike<T = unknown> {
  on(event: 'completed', listener: (job: JobLike<T>) => void): this;
  on(event: 'failed', listener: (job: JobLike<T> | undefined, err: Error) => void): this;
  on(event: 'error', listener: (err: Error) => void): this;
  on(event: 'stalled', listener: (jobId: string) => void): this;
  waitUntilReady(): Promise<void>;
  close(): Promise<void>;
}
