import axios from 'axios';
import { IAudioProvider } from './IAudioProvider';
import { AudioGenerationRequest, AudioResult, AudioProviderMeta } from '../../types/audio.types';
import { createLogger } from '../../config/logger';

const logger = createLogger('elevenlabs-provider');

const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';

// Maps emotion → { style, stability } values for voice_settings
const EMOTION_SETTINGS: Record<string, { style: number; stability: number; similarity_boost: number }> = {
  neutral:  { style: 0.0, stability: 0.75, similarity_boost: 0.75 },
  happy:    { style: 0.5, stability: 0.5,  similarity_boost: 0.75 },
  sad:      { style: 0.3, stability: 0.8,  similarity_boost: 0.7  },
  excited:  { style: 0.8, stability: 0.3,  similarity_boost: 0.8  },
  calm:     { style: 0.1, stability: 0.9,  similarity_boost: 0.7  },
  angry:    { style: 0.9, stability: 0.2,  similarity_boost: 0.85 },
};

export class ElevenLabsProvider implements IAudioProvider {
  public readonly name = 'elevenlabs';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateAudio(request: AudioGenerationRequest): Promise<AudioResult> {
    const emotionKey = request.emotion ?? 'neutral';
    const voiceSettings = EMOTION_SETTINGS[emotionKey] ?? EMOTION_SETTINGS.neutral;
    const modelId = request.model || 'eleven_multilingual_v2';

    logger.info('ElevenLabs TTS request', { voiceId: request.voiceId, model: modelId, emotion: emotionKey });
    const requestBody = {
      text: request.text,
      model_id: modelId,
      voice_settings: {
        stability:        voiceSettings.stability,
        similarity_boost: voiceSettings.similarity_boost,
        style:            voiceSettings.style,
        use_speaker_boost: true,
      },
    };

    const requestConfig = {
      headers: {
        'xi-api-key': this.apiKey,
        'Content-Type': 'application/json',
        'Accept': 'audio/mpeg',
      },
      params: { output_format: 'mp3_44100_128' },
      responseType: 'arraybuffer' as const,
      timeout: 120000,
    };
    logger.debug('ElevenLabs TTS request body', { requestBody, requestConfig: { ...requestConfig, responseType: undefined } });
    // print curl request equivalent for debugging (without the actual API key)
    const curlCommand = `curl -X POST "${ELEVENLABS_BASE}/text-to-speech/${request.voiceId}" \\
  -H "xi-api-key: [REDACTED]" \\
  -H "Content-Type: application/json" \\
  -H "Accept: audio/mpeg" \\
  -d '${JSON.stringify(requestBody)}'`;
    logger.debug('ElevenLabs TTS curl command', { curlCommand }); 


    const response = await axios.post(
      `${ELEVENLABS_BASE}/text-to-speech/${request.voiceId}`,
      requestBody,
      requestConfig,
    );

    logger.info('ElevenLabs TTS complete', { bytes: response.data.byteLength });

    return {
      buffer: Buffer.from(response.data),
      mimeType: 'audio/mpeg',
      extension: 'mp3',
    };
  }

  getProviderMeta(): AudioProviderMeta {
    return {
      key: 'elevenlabs',
      label: 'ElevenLabs',
      voices: [
        { id: '21m00Tcm4TlvDq8ikWAM', label: 'Rachel',  gender: 'female'  },
        { id: '29vD33N1AvkYvDSyzqx3', label: 'Drew',    gender: 'male'    },
        { id: '2EiwWnXFnvU5JabPnv8n', label: 'Clyde',   gender: 'male'    },
        { id: 'AZnzlk1XvdvUeBnXmlld', label: 'Domi',    gender: 'female'  },
        { id: 'EXAVITQu4vr4xnSDxMaL', label: 'Bella',   gender: 'female'  },
        { id: 'ErXwobaYiN019PkySvjV', label: 'Antoni',  gender: 'male'    },
        { id: 'MF3mGyEYCl7XYWbV9V6O', label: 'Elli',    gender: 'female'  },
        { id: 'N2lVS1w4EtoT3dr4eOWO', label: 'Callum',  gender: 'male'    },
        { id: 'ODq5zmih8GrVes37Dy39', label: 'Patrick', gender: 'male'    },
        { id: 'ThT5KcBeYPX3keUQqHPh', label: 'Dorothy', gender: 'female'  },
        { id: 'TxGEqnHWrfWFTfGW9XjX', label: 'Josh',    gender: 'male'    },
        { id: 'VR6AewLTigWG4xSOukaG', label: 'Arnold',  gender: 'male'    },
      ],
      models: [
        { value: 'eleven_multilingual_v2', label: 'Multilingual v2 (Best quality)' },
        { value: 'eleven_turbo_v2',        label: 'Turbo v2 (Fast)'                },
        { value: 'eleven_monolingual_v1',  label: 'English v1 (Legacy)'            },
      ],
      supportsEmotion: true,
      supportsSpeed: false,
    };
  }
}
