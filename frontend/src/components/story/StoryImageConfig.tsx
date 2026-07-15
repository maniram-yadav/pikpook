'use client';

import ModelSelector from '@/components/generation/ModelSelector';
import StylePicker from '@/components/generation/StylePicker';
import SizeSelector from '@/components/generation/SizeSelector';

export interface ImageConfig {
  model: string;
  style: string;
  width: number;
  height: number;
}

export const DEFAULT_IMAGE_CONFIG: ImageConfig = {
  model: 'openai/gpt-image-1',
  style: 'cinematic',
  width: 1024,
  height: 1024,
};

interface StoryImageConfigProps {
  config: ImageConfig;
  onChange: (config: ImageConfig) => void;
}

export default function StoryImageConfig({ config, onChange }: StoryImageConfigProps) {
  return (
    <div className="space-y-5">
      <div>
        <ModelSelector
          value={config.model}
          onChange={(model) => onChange({ ...config, model })}
        />
      </div>
      <StylePicker
        value={config.style}
        onChange={(style) => onChange({ ...config, style })}
      />
      <SizeSelector
        width={config.width}
        height={config.height}
        onChange={(width, height) => onChange({ ...config, width, height })}
      />
    </div>
  );
}
