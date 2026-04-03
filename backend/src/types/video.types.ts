export type VideoStatus = 'queued' | 'processing' | 'done' | 'failed' | 'cancelled';
export type VideoJobType = 'text2video' | 'image2video';

export type TextOverlayPosition =
  | 'top-left' | 'top-center' | 'top-right'
  | 'center-left' | 'center' | 'center-right'
  | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface TextOverlay {
  text: string;
  position: TextOverlayPosition;
  style: 'normal' | 'bold' | 'italic' | 'bold-italic';
  fontSize: number;
  color: string;
}

export interface VideoGenerationRequest {
  jobType: VideoJobType;
  prompt: string;
  model: string;
  style?: string;
  width: number;
  height: number;
  duration: number;
  fps?: number;
  sourceImageUrl?: string;
  textOverlay?: TextOverlay;
  identifier?: string;
}

export interface VideoJobData extends VideoGenerationRequest {
  userId: string;
  jobId?: string;
  tokenCost: number;
  isAdminJob?: boolean;
}

export interface VideoResult {
  videoUrl: string;
  buffer?: Buffer;
}

export interface VideoJobStatus {
  status: VideoStatus;
  progress: number;
  videoUrl?: string;
  identifier: string;
  errorMessage?: string;
}

export interface VideoEnqueueResult {
  jobId: string;
  identifier: string;
  estimatedCost: number;
}
