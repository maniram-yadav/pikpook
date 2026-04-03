import axios from 'axios';
import { IAudioProvider } from './IAudioProvider';
import { AudioGenerationRequest, AudioResult, AudioProviderMeta } from '../../types/audio.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('openai-audio-provider');

const EMOTION_PREFIXES: Record<string, string> = {
  happy:   'Speak in a happy, upbeat tone: ',
  sad:     'Speak in a sad, melancholic tone: ',
  excited: 'Speak in an excited, energetic tone: ',
  calm:    'Speak in a calm, soothing tone: ',
  angry:   'Speak in an assertive, forceful tone: ',
  neutral: '',
};

export class OpenAIAudioProvider implements IAudioProvider {
  public readonly name = 'openai';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateAudio(request: AudioGenerationRequest): Promise<AudioResult> {
    const prefix = EMOTION_PREFIXES[request.emotion ?? 'neutral'] ?? '';
    const input = prefix ? `${prefix}${request.text}` : request.text;

    logger.info('OpenAI TTS request', { model: request.model, voice: request.voiceId, speed: request.speed });

    const response = await axios.post(
      'https://api.openai.com/v1/audio/speech',
      {
        model: request.model || 'tts-1',
        input,
        voice: request.voiceId,
        speed: Math.min(4.0, Math.max(0.25, request.speed ?? 1.0)),
        response_format: 'mp3',
      },
      {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        responseType: 'arraybuffer',
        timeout: 60000,
      },
    );

    logger.info('OpenAI TTS complete', { bytes: response.data.byteLength });

    return {
      buffer: Buffer.from(response.data),
      mimeType: 'audio/mpeg',
      extension: 'mp3',
    };
  }

  getProviderMeta(): AudioProviderMeta {
    return {
      key: 'openai',
      label: 'OpenAI TTS',
      voices: [
        { id: 'alloy',   label: 'Alloy',   gender: 'neutral' },
        { id: 'echo',    label: 'Echo',    gender: 'male'    },
        { id: 'fable',   label: 'Fable',   gender: 'neutral' },
        { id: 'onyx',    label: 'Onyx',    gender: 'male'    },
        { id: 'nova',    label: 'Nova',    gender: 'female'  },
        { id: 'shimmer', label: 'Shimmer', gender: 'female'  },
      ],
      models: [
        { value: 'tts-1',    label: 'TTS-1 (Fast)'   },
        { value: 'tts-1-hd', label: 'TTS-1 HD (High Quality)' },
      ],
      supportsEmotion: true,
      supportsSpeed: true,
    };
  }
}
