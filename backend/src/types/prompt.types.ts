export interface StoryScene {
  sceneIndex: number;
  title: string;
  description: string;
  sentence: string;
  imagePrompt: string;
}

export interface StoryCharacter {
  name: string;
  visualDescription: string;
}

export interface PromptEnhanceRequest {
  prompt: string;
  style?: string;
  targetModel?: string;
}

export interface StoryAnalyseRequest {
  storyText: string;
  maxScenes?: number;
}
