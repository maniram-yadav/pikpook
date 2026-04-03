import { EventEmitter } from './EventEmitter';
import { ImageResult } from '../../types/image.types';

export class JobEventEmitter extends EventEmitter {
  emitProgress(jobId: string, progress: number): void {
    this.emit(`job:${jobId}:progress`, progress);
  }

  emitDone(jobId: string, result: ImageResult | string): void {
    this.emit(`job:${jobId}:done`, result);
  }

  emitFailed(jobId: string, error: string): void {
    this.emit(`job:${jobId}:failed`, error);
  }
}

export const jobEvents = new JobEventEmitter();
