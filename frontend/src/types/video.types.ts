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

export interface VideoJob {
  _id: string;
  identifier: string;
  jobType: VideoJobType;
  status: VideoStatus;
  progress: number;
  prompt: string;
  model: string;
  style?: string;
  width: number;
  height: number;
  duration: number;
  sourceImageUrl?: string;
  videoUrl?: string;
  textOverlay?: TextOverlay;
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
}

export interface VideoProviderMeta {
  key: string;
  label: string;
  supportedDurations: number[];
  supportsImageInput: boolean;
}
