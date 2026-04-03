export type AudioStatus = 'queued' | 'processing' | 'done' | 'failed';
export type AudioProvider = 'openai' | 'elevenlabs' | 'google';

export interface VoiceOption {
  id: string;
  label: string;
  gender: 'male' | 'female' | 'neutral';
  preview?: string;
}

export interface AudioProviderMeta {
  key: AudioProvider;
  label: string;
  voices: VoiceOption[];
  models: { value: string; label: string }[];
  supportsEmotion: boolean;
  supportsSpeed: boolean;
}

export interface AudioGenerationRequest {
  text: string;
  provider: AudioProvider;
  voiceId: string;
  emotion?: string;
  speed: number;
  model: string;
}

export interface AudioJobData extends AudioGenerationRequest {
  userId: string;
  jobId?: string;
  tokenCost: number;
  isAdminJob?: boolean;
}

export interface AudioResult {
  buffer: Buffer;
  mimeType: string;
  extension: string;
}

export interface AudioJobStatus {
  _id: string;
  status: AudioStatus;
  audioUrl?: string;
  errorMessage?: string;
  progress: number;
  text: string;
  provider: string;
  voiceId: string;
  emotion?: string;
  speed: number;
  model: string;
  tokenCost: number;
  createdAt: string;
  completedAt?: string;
}

export interface AudioEnqueueResult {
  jobId: string;
  estimatedCost: number;
}
