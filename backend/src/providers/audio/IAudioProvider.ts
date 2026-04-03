import type { AudioGenerationRequest, AudioResult, VoiceOption, AudioProviderMeta } from '../../types/audio.types';

export interface IAudioProvider {
  readonly name: string;
  generateAudio(request: AudioGenerationRequest): Promise<AudioResult>;
  getProviderMeta(): AudioProviderMeta;
}
