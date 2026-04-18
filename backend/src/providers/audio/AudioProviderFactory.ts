import { IAudioProvider } from './IAudioProvider';
import { OpenAIAudioProvider } from './openaiAudio.provider';
import { ElevenLabsProvider } from './elevenlabs.provider';
import { GoogleAudioProvider } from './googleAudio.provider';
import { config } from '../../config';
import { AppError } from '../../middleware/errorHandler';
import type { AudioProvider, AudioProviderMeta } from '../../types/audio.types';

export class AudioProviderFactory {
  static getProvider(provider: AudioProvider): IAudioProvider {
    console.log('AudioProviderFactory.getProvider called :', config);
    switch (provider) {
      case 'openai':
        return new OpenAIAudioProvider(config.openaiApiKey ?? '');
      case 'elevenlabs':
        return new ElevenLabsProvider(config.elevenlabsApiKey ?? '');
      case 'google':
        return new GoogleAudioProvider(config.googleTtsApiKey ?? '');
      default:
        throw new AppError(`Unknown audio provider: ${provider}`, 400, 'INVALID_PROVIDER');
    }
  }

  static getAllProviderMeta(): AudioProviderMeta[] {
    return [
      new OpenAIAudioProvider('').getProviderMeta(),
      new ElevenLabsProvider('').getProviderMeta(),
      new GoogleAudioProvider('').getProviderMeta(),
    ];
  }
}
