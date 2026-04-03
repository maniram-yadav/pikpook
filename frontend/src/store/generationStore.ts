import { create } from 'zustand';

export interface GenerationJob {
  jobId: string;
  status: 'queued' | 'processing' | 'done' | 'failed';
  progress: number;
  imageUrl?: string;
  prompt: string;
  model: string;
  error?: string;
}

interface GenerationStore {
  jobs: GenerationJob[];
  addJob: (job: GenerationJob) => void;
  updateJob: (jobId: string, update: Partial<GenerationJob>) => void;
  removeJob: (jobId: string) => void;
  clearCompleted: () => void;
}

export const useGenerationStore = create<GenerationStore>((set) => ({
  jobs: [],

  addJob: (job) =>
    set((state) => ({
      jobs: [job, ...state.jobs],
    })),

  updateJob: (jobId, update) =>
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.jobId === jobId ? { ...job, ...update } : job,
      ),
    })),

  removeJob: (jobId) =>
    set((state) => ({
      jobs: state.jobs.filter((job) => job.jobId !== jobId),
    })),

  clearCompleted: () =>
    set((state) => ({
      jobs: state.jobs.filter((job) => job.status !== 'done' && job.status !== 'failed'),
    })),
}));
