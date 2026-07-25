import { JobLike, JobOptions, QueueLike } from '../types';
import { getQueueState, MemoryJobRecord, MemoryQueueState } from './broker';
import { MemoryJob } from './MemoryJob';

export interface MemoryQueueOptions {
  defaultJobOptions?: JobOptions;
}

// Drop-in, single-process replacement for a BullMQ `Queue` — producers add
// jobs here, and any `MemoryWorker` created for the same queue name picks
// them up. State lives only in process memory: it does not survive a
// restart and is not shared across processes/instances.
export class MemoryQueue<T = unknown> implements QueueLike<T> {
  private readonly state: MemoryQueueState<T>;

  constructor(queueName: string, options?: MemoryQueueOptions) {
    this.state = getQueueState<T>(queueName);
    this.state.defaultJobOptions = options?.defaultJobOptions ?? this.state.defaultJobOptions;
  }

  async add(name: string, data: T): Promise<JobLike<T>> {
    const id = String(this.state.nextId++);
    const record: MemoryJobRecord<T> = {
      id,
      name,
      data,
      opts: { attempts: 1, ...this.state.defaultJobOptions },
      attemptsMade: 0,
      status: 'waiting',
      progress: 0,
      timestamp: Date.now(),
    };
    this.state.jobs.set(id, record);
    this.state.waiting.push(id);
    this.state.emitter.emit('job-added');
    return new MemoryJob<T>(record, this.state);
  }

  async getJob(id: string): Promise<JobLike<T> | undefined> {
    const record = this.state.jobs.get(id);
    if (!record) return undefined;
    return new MemoryJob<T>(record, this.state);
  }
}
