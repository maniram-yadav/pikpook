import crypto from 'crypto';
import { LLMProviderFactory } from '../providers/llm/LLMProviderFactory';
import { redis as redisClient } from '../config/redis';
import { createLogger } from '../config/logger';
import { StoryScene, StoryCharacter } from '../types/prompt.types';

const logger = createLogger('prompt-service');

const ENHANCE_CACHE_TTL = 3600; // 1 hour in seconds

const ENHANCE_SYSTEM_PROMPT = `You are an expert image prompt engineer. Your task is to enhance the given prompt for optimal visual quality in AI image generation.

Rules:
- Keep the core intent and subject of the original prompt
- Add details about lighting, composition, style, color palette, and mood
- Make the prompt vivid and descriptive for image generation models
- Keep the enhanced prompt under 200 words
- Return ONLY the enhanced prompt text, nothing else`;

const STORY_SYSTEM_PROMPT = `You are a visual storytelling expert. Your task is to break down the given story text into distinct visual scenes suitable for AI image generation.

For each scene, provide:
- sceneIndex: sequential number starting from 0
- title: a short title for the scene
- description: a brief narrative description of what happens
- imagePrompt: a detailed image generation prompt capturing the visual elements

Return your response as a valid JSON array of scene objects. Example:
[
  {
    "sceneIndex": 0,
    "title": "Scene Title",
    "description": "What happens in this scene",
    "imagePrompt": "Detailed visual prompt for image generation"
  }
]

Return ONLY the JSON array, no additional text or markdown.`;

const AUDIO_ENHANCE_SYSTEM_PROMPT = `You are an expert speech writer and text-to-speech specialist. Your task is to rewrite the given text to sound more natural and engaging when read aloud by an AI voice.

Rules:
- Preserve the original meaning and intent completely
- Use natural spoken language patterns with good rhythm and pacing
- Add punctuation (commas, em dashes, ellipses) where helpful for natural pauses
- Expand contractions or abbreviations that may confuse TTS engines
- Break up overly long sentences into shorter, breath-friendly ones
- Keep numbers and dates in a form that reads naturally (e.g. "two thousand and twenty-four" or "2024" depending on context)
- Return ONLY the rewritten text, nothing else`;

const CHARACTER_SYSTEM_PROMPT = `You are a character design expert for visual storytelling. Extract every named character from the story and write a locked visual description for each one that will be used verbatim in every AI image generation prompt to guarantee appearance consistency across all scenes.

Each visual description must cover (where available or reasonably inferred):
- Age and body type
- Skin tone and facial features
- Hair color, length, and style
- Eye color
- Clothing and accessories (a consistent "signature" outfit or style)
- Any distinctive marks or traits

Return a valid JSON array. Example:
[
  {
    "name": "Elena",
    "visualDescription": "young woman in her mid-20s, slender build, warm olive skin, long wavy chestnut-brown hair, bright green eyes, wearing a tailored navy blue coat and white scarf, small silver earrings"
  }
]

Return ONLY the JSON array, no additional text or markdown. If there are no named characters, return an empty array [].`;

class PromptService {
  async enhancePrompt(
    rawPrompt: string,
    style?: string,
    model?: string,
  ): Promise<string> {
    // Check Redis cache
    const cacheKey = `enhance:${this.hash(rawPrompt + (style || ''))}`;

    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) {
        logger.debug('Prompt enhancement cache hit', { cacheKey });
        return cached;
      }
    } catch (err) {
      logger.warn('Redis cache read failed, proceeding without cache', {
        error: (err as Error).message,
      });
    }

    // Get LLM provider
    const llm = LLMProviderFactory.getProvider(model || 'openai');

    const userPrompt = style
      ? `Enhance this prompt for "${style}" style:\n\n${rawPrompt}`
      : `Enhance this prompt:\n\n${rawPrompt}`;

    const enhanced = await llm.complete(ENHANCE_SYSTEM_PROMPT, userPrompt);

    // Cache the result
    try {
      await redisClient.set(cacheKey, enhanced, 'EX', ENHANCE_CACHE_TTL);
      logger.debug('Prompt enhancement cached', { cacheKey });
    } catch (err) {
      logger.warn('Redis cache write failed', {
        error: (err as Error).message,
      });
    }

    logger.info('Prompt enhanced', {
      originalLength: rawPrompt.length,
      enhancedLength: enhanced.length,
    });

    return enhanced;
  }

  async enhanceAudioText(rawText: string): Promise<string> {
    const cacheKey = `audio-enhance:${this.hash(rawText)}`;
    try {
      const cached = await redisClient.get(cacheKey);
      if (cached) return cached;
    } catch { /* skip cache on error */ }

    const llm = LLMProviderFactory.getProvider('openai');
    const enhanced = await llm.complete(AUDIO_ENHANCE_SYSTEM_PROMPT, rawText);

    try {
      await redisClient.set(cacheKey, enhanced, 'EX', ENHANCE_CACHE_TTL);
    } catch { /* skip */ }

    logger.info('Audio text enhanced', { originalLength: rawText.length, enhancedLength: enhanced.length });
    return enhanced;
  }

  async generateStoryScenes(
    storyText: string,
    maxScenes?: number,
  ): Promise<StoryScene[]> {
    const llm = LLMProviderFactory.getProvider('openai');

    const userPrompt = maxScenes
      ? `Break this story into at most ${maxScenes} visual scenes:\n\n${storyText}`
      : `Break this story into visual scenes:\n\n${storyText}`;

    let response = await llm.complete(STORY_SYSTEM_PROMPT, userPrompt);

    let scenes = this.parseScenes(response);

    // If parsing fails, retry once with a cleaner instruction
    if (!scenes) {
      logger.warn('First scene parse attempt failed, retrying with cleaner instruction');

      const retryPrompt = `${userPrompt}\n\nIMPORTANT: Return ONLY a valid JSON array. No markdown code fences, no explanation text. Just the raw JSON array.`;
      response = await llm.complete(STORY_SYSTEM_PROMPT, retryPrompt);
      scenes = this.parseScenes(response);

      if (!scenes) {
        throw new Error('Failed to parse story scenes from LLM response after retry');
      }
    }

    logger.info('Story scenes generated', {
      storyLength: storyText.length,
      sceneCount: scenes.length,
    });

    return scenes;
  }

  async extractCharacters(storyText: string): Promise<StoryCharacter[]> {
    const llm = LLMProviderFactory.getProvider('openai');
    const response = await llm.complete(CHARACTER_SYSTEM_PROMPT, storyText);
    const parsed = this.parseJsonArray(response);

    if (!parsed) {
      logger.warn('Character extraction returned unparseable response — defaulting to no characters');
      return [];
    }

    const characters = parsed.filter(
      (c: unknown) =>
        c !== null &&
        typeof c === 'object' &&
        typeof (c as Record<string, unknown>).name === 'string' &&
        typeof (c as Record<string, unknown>).visualDescription === 'string',
    ) as StoryCharacter[];

    logger.info('Characters extracted', { count: characters.length });
    return characters;
  }

  private parseScenes(response: string): StoryScene[] | null {
    const parsed = this.parseJsonArray(response);
    if (!parsed) return null;

    for (const scene of parsed) {
      if (
        typeof scene.sceneIndex !== 'number' ||
        typeof scene.title !== 'string' ||
        typeof scene.description !== 'string' ||
        typeof scene.imagePrompt !== 'string'
      ) {
        return null;
      }
    }

    return parsed as StoryScene[];
  }

  private parseJsonArray(response: string): unknown[] | null {
    try {
      let cleaned = response.trim();
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
      }
      const parsed = JSON.parse(cleaned);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  private hash(input: string): string {
    return crypto.createHash('sha256').update(input).digest('hex');
  }
}

export const promptService = new PromptService();
