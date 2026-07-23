import { JobLike } from '../types';
import { MemoryJobRecord, MemoryQueueState } from './broker';

// Thin view over a MemoryJobRecord — the same record is wrapped fresh on
// every access (add/getJob/processor call) so `job.data`/`job.attemptsMade`
// always reflect the record's current state.
export class MemoryJob<T> implements JobLike<T> {
  constructor(
    private readonly record: MemoryJobRecord<T>,
    private readonly state: MemoryQueueState<T>,
  ) {}

  get id(): string {
    return this.record.id;
  }

  get name(): string {
    return this.record.name;
  }

  get data(): T {
    return this.record.data;
  }

  get attemptsMade(): number {
    return this.record.attemptsMade;
  }

  async updateProgress(progress: number | object): Promise<void> {
    this.record.progress = progress;
  }

  async remove(): Promise<void> {
    if (this.record.status === 'active') {
      throw new Error(`Cannot remove job ${this.record.id}: it is currently active`);
    }
    this.state.jobs.delete(this.record.id);
    const idx = this.state.waiting.indexOf(this.record.id);
    if (idx !== -1) this.state.waiting.splice(idx, 1);
  }
}
