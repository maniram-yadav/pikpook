import axios from 'axios';
import { ILLMProvider } from './ILLMProvider';
import { createLogger } from '../../config/logger';

const logger = createLogger('anthropic-llm-provider');

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';

interface AnthropicContentBlock {
  type: 'text';
  text: string;
}

interface AnthropicResponse {
  id: string;
  content: AnthropicContentBlock[];
  usage: { input_tokens: number; output_tokens: number };
}

export class AnthropicProvider implements ILLMProvider {
  public readonly name = 'anthropic';
  private readonly apiKey: string;
  private readonly model: string;

  constructor(apiKey: string, model = 'claude-sonnet-4-20250514') {
    this.apiKey = apiKey;
    this.model = model;
  }

  async complete(systemPrompt: string, userPrompt: string): Promise<string> {
    try {
      logger.info('Sending completion request to Anthropic', {
        model: this.model,
        systemPromptLength: systemPrompt.length,
        userPromptLength: userPrompt.length,
      });

      const response = await axios.post<AnthropicResponse>(
        ANTHROPIC_API_URL,
        {
          model: this.model,
          max_tokens: 2048,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
            'anthropic-version': ANTHROPIC_VERSION,
          },
        },
      );

      const textBlock = response.data.content.find((block) => block.type === 'text');
      if (!textBlock) {
        throw new Error('No text content in Anthropic response');
      }

      logger.info('Anthropic completion successful', {
        inputTokens: response.data.usage.input_tokens,
        outputTokens: response.data.usage.output_tokens,
      });

      return textBlock.text;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const detail = error.response?.data?.error?.message ?? error.message;
        logger.error('Anthropic API error', { status, detail });
        throw new Error(`Anthropic error (${status}): ${detail}`);
      }
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Anthropic completion failed', { error: message });
      throw new Error(`Anthropic completion failed: ${message}`);
    }
  }
}
