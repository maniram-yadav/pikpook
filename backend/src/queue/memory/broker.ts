import { EventEmitter } from 'events';
import { JobOptions } from '../types';

export type MemoryJobStatus = 'waiting' | 'active' | 'delayed' | 'completed' | 'failed';

export interface MemoryJobRecord<T> {
  id: string;
  name: string;
  data: T;
  opts: JobOptions;
  attemptsMade: number;
  status: MemoryJobStatus;
  progress: number | object;
  failedReason?: string;
  timestamp: number;
}

export interface MemoryQueueState<T> {
  jobs: Map<string, MemoryJobRecord<T>>;
  waiting: string[];
  emitter: EventEmitter;
  nextId: number;
  defaultJobOptions: JobOptions;
}

// One shared state per queue name, so a MemoryQueue (producer) and any
// MemoryWorker(s) (consumers) constructed separately for that same name —
// mirroring how independent BullMQ Queue/Worker instances both talk to the
// same Redis-backed list — see and mutate the same set of jobs.
const registry = new Map<string, MemoryQueueState<unknown>>();

export function getQueueState<T>(name: string): MemoryQueueState<T> {
  let state = registry.get(name) as MemoryQueueState<T> | undefined;
  if (!state) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(0);
    state = {
      jobs: new Map(),
      waiting: [],
      emitter,
      nextId: 1,
      defaultJobOptions: {},
    };
    registry.set(name, state as MemoryQueueState<unknown>);
  }
  return state;
}
