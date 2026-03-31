import OpenAI from 'openai';
import { ILLMProvider } from './ILLMProvider';
import { createLogger } from '../../config/logger';

const logger = createLogger('openai-llm-provider');

export class OpenAILLMProvider implements ILLMProvider {
  public readonly name = 'openai';
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(apiKey: string, model = 'gpt-4o') {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async complete(systemPrompt: string, userPrompt: string): Promise<string> {
    try {
      logger.info('Sending completion request to OpenAI', {
        model: this.model,
        systemPromptLength: systemPrompt.length,
        userPromptLength: userPrompt.length,
      });

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content in OpenAI completion response');
      }

      logger.info('OpenAI completion successful', {
        tokensUsed: response.usage?.total_tokens,
      });

      return content;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('OpenAI completion failed', { error: message });
      throw new Error(`OpenAI completion failed: ${message}`);
    }
  }
}
