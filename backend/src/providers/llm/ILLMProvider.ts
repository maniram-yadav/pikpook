export interface ILLMProvider {
  readonly name: string;
  complete(systemPrompt: string, userPrompt: string): Promise<string>;
}
