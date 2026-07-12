'use client';

import { Select } from '@/components/ui/Select';

const models = [
  { value: 'openai/dall-e-3', label: 'DALL-E 3' },
  { value: 'stability/sdxl', label: 'Stable Diffusion XL' },
  { value: 'replicate/sdxl', label: 'Replicate SDXL' },
  { value: 'google/imagen-3', label: 'Google Imagen 3' },
];

interface ModelSelectorProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function ModelSelector({ value, onChange, error }: ModelSelectorProps) {
  return (
    <Select
      label="Model"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={models}
      error={error}
    />
  );
}
