import { IVideoProvider } from './IVideoProvider';
import { RunwayProvider } from './runway.provider';
import { KlingProvider } from './kling.provider';
import { StabilityVideoProvider } from './stabilityVideo.provider';
import { ReplicateVideoProvider } from './replicateVideo.provider';
import { OpenAIVideoProvider } from './openaiVideo.provider';
import { GrokAIVideoProvider } from './grokaiVideo.provider';
import { GoogleVideoProvider } from './googleVideo.provider';
import { config } from '../../config';
import { AppError } from '../../middleware/errorHandler';

export class VideoProviderFactory {
  static getProvider(providerKey: string): IVideoProvider {
    switch (providerKey) {
      case 'runway':
        return new RunwayProvider(config.runwayApiKey ?? '');
      case 'kling':
        return new KlingProvider(config.klingApiKey ?? '');
      case 'stability':
        return new StabilityVideoProvider(config.stabilityApiKey ?? '');
      case 'replicate':
        return new ReplicateVideoProvider(config.replicateApiToken ?? '');
      case 'openai':
        return new OpenAIVideoProvider(config.openaiApiKey ?? '');
      case 'grokai':
        return new GrokAIVideoProvider(config.grokaiApiKey ?? '');
      case 'google':
        return new GoogleVideoProvider(config.googleVideoApiKey ?? config.googleAiApiKey ?? '');
      default:
        throw new AppError(`Unknown video provider: ${providerKey}`, 400, 'INVALID_PROVIDER');
    }
  }

  static getAllProviderMeta() {
    return [
      { key: 'openai',    label: 'OpenAI Sora 1.0 HD',        supportedDurations: [5, 10, 15, 20],        supportsImageInput: false },
      { key: 'google',    label: 'Google Veo 3',               supportedDurations: [5, 6, 7, 8],           supportsImageInput: true  },
      { key: 'grokai',    label: 'xAI Grok Imagine',            supportedDurations: [5, 10, 15],                supportsImageInput: true  },
      { key: 'runway',    label: 'Runway Gen-3 Alpha',         supportedDurations: [5, 10],                supportsImageInput: true  },
      { key: 'kling',     label: 'Kling v1.5 Pro',             supportedDurations: [5, 10],                supportsImageInput: true  },
      { key: 'stability', label: 'Stable Video Diffusion',     supportedDurations: [3, 4],                 supportsImageInput: true  },
      { key: 'replicate', label: 'Wan 2.1 (Replicate)',        supportedDurations: [1,2,3,4,5,6,7,8,9,10], supportsImageInput: true },
    ];
  }
}
