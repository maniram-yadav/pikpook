import { VideoGenerationRequest, VideoResult } from '../../types/video.types';

export interface IVideoProvider {
  readonly name: string;
  readonly supportedDurations: number[];
  readonly supportsImageInput: boolean;
  generateVideo(request: VideoGenerationRequest): Promise<VideoResult>;
  supportedStyles(): string[];
  supportedResolutions(): Array<{ width: number; height: number; label: string }>;
}
