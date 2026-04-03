export interface GenerationJob {
  jobId: string;
  status: 'queued' | 'processing' | 'done' | 'failed';
  progress: number;
  imageUrl?: string;
  prompt: string;
  model: string;
  error?: string;
}

export interface GenerationResult {
  jobId: string;
  imageUrl: string;
  prompt: string;
  model: string;
  style?: string;
  createdAt: string;
}

export interface JobUpdate {
  status: 'queued' | 'processing' | 'done' | 'failed';
  progress: number;
  imageUrl?: string;
  error?: string;
}
