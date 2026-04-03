import axios from 'axios';
import { IAudioProvider } from './IAudioProvider';
import { AudioGenerationRequest, AudioResult, AudioProviderMeta } from '../../types/audio.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('google-audio-provider');

const GOOGLE_TTS_BASE = 'https://texttospeech.googleapis.com/v1';

// Maps emotion → { pitch, speakingRateDelta }
const EMOTION_CONFIG: Record<string, { pitch: number; rateDelta: number }> = {
  neutral:  { pitch:  0.0, rateDelta:  0.0  },
  happy:    { pitch:  2.0, rateDelta:  0.1  },
  sad:      { pitch: -2.0, rateDelta: -0.15 },
  excited:  { pitch:  4.0, rateDelta:  0.2  },
  calm:     { pitch: -1.0, rateDelta: -0.1  },
  angry:    { pitch:  1.0, rateDelta:  0.15 },
};

export class GoogleAudioProvider implements IAudioProvider {
  public readonly name = 'google';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateAudio(request: AudioGenerationRequest): Promise<AudioResult> {
    const emotionKey = request.emotion ?? 'neutral';
    const { pitch, rateDelta } = EMOTION_CONFIG[emotionKey] ?? EMOTION_CONFIG.neutral;
    const speakingRate = Math.min(4.0, Math.max(0.25, (request.speed ?? 1.0) + rateDelta));

    // Voice name is stored directly as the voiceId (e.g. "en-US-Neural2-C")
    const voiceName = request.voiceId;
    const langCode = voiceName.split('-').slice(0, 2).join('-'); // "en-US"

    logger.info('Google TTS request', { voiceName, emotion: emotionKey, speakingRate, pitch });

    const body = {
      input: { text: request.text },
      voice: { languageCode: langCode, name: voiceName },
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate,
        pitch,
        effectsProfileId: ['headphone-class-device'],
      },
    };

    const { data } = await axios.post(`${GOOGLE_TTS_BASE}/text:synthesize`, body, {
      params: { key: this.apiKey },
      headers: { 'Content-Type': 'application/json' },
      timeout: 60000,
    });

    if (!data.audioContent) {
      throw new Error('Google TTS returned no audio content');
    }

    const buffer = Buffer.from(data.audioContent, 'base64');

    logger.info('Google TTS complete', { bytes: buffer.byteLength });

    return {
      buffer,
      mimeType: 'audio/mpeg',
      extension: 'mp3',
    };
  }

  getProviderMeta(): AudioProviderMeta {
    return {
      key: 'google',
      label: 'Google TTS',
      voices: [
        { id: 'en-US-Neural2-A', label: 'Neural2-A', gender: 'male'   },
        { id: 'en-US-Neural2-C', label: 'Neural2-C', gender: 'female' },
        { id: 'en-US-Neural2-D', label: 'Neural2-D', gender: 'male'   },
        { id: 'en-US-Neural2-E', label: 'Neural2-E', gender: 'female' },
        { id: 'en-US-Neural2-F', label: 'Neural2-F', gender: 'female' },
        { id: 'en-US-Neural2-G', label: 'Neural2-G', gender: 'female' },
        { id: 'en-US-Neural2-H', label: 'Neural2-H', gender: 'female' },
        { id: 'en-US-Neural2-I', label: 'Neural2-I', gender: 'male'   },
        { id: 'en-US-Neural2-J', label: 'Neural2-J', gender: 'male'   },
        { id: 'en-US-Wavenet-A', label: 'Wavenet-A', gender: 'male'   },
        { id: 'en-US-Wavenet-C', label: 'Wavenet-C', gender: 'female' },
        { id: 'en-US-Wavenet-D', label: 'Wavenet-D', gender: 'male'   },
        { id: 'en-US-Wavenet-F', label: 'Wavenet-F', gender: 'female' },
      ],
      models: [
        { value: 'google-tts', label: 'Google TTS Neural2' },
      ],
      supportsEmotion: true,
      supportsSpeed: true,
    };
  }
}
