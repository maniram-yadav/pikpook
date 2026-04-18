export interface ImageGenerationRequest {
  prompt: string;
  enhancedPrompt?: string;
  identifier?: string;
  model: string;
  style: string;
  width: number;
  height: number;
  jobType: 'text2image' | 'style-transfer';
  format: 'png' | 'jpeg' | 'webp';
  steps: number;
  cfgScale: number;
  seed?: number;
  count: number;
  outputFormat: string;
}

export interface ImageJobData extends ImageGenerationRequest {
  userId: string;
  tokenCost: number;
  jobType: 'text2image' | 'style-transfer';
  referenceImageUrl?: string;
  styleStrength?: number;
  negativePrompt?: string;
  jobId?: string;
  isAdminJob?: boolean;
  storyId?: string;
  sceneIndex?: number;
}

export interface ImageResult {
  imageUrl: string;
  buffer?: Buffer;
}

export interface JobStatus {
  status: 'queued' | 'processing' | 'done' | 'failed' | 'cancelled';
  progress: number;
  imageUrl?: string;
  errorMessage?: string;
}

export interface EnqueueResult {
  jobIds: string[];
  estimatedCost: number;
}

export interface StyleTransferParams {
  referenceImageUrl: string;
  style: string;
  strength: number;
  prompt?: string;
  negativePrompt?: string;
  model: string;
  width: number;
  height: number;
  format: 'png' | 'jpeg' | 'webp';
}
