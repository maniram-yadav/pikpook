'use client';

import { Select } from '@/components/ui/Select';

const models = [
  { value: 'openai/gpt-image-1', label: 'GPT Images 1', modelEnabled: true },
  { value: 'stability/sdxl', label: 'Stable Diffusion XL', modelEnabled: false },
  { value: 'replicate/sdxl', label: 'Replicate SDXL', modelEnabled: false },
  { value: 'google/imagen-3', label: 'Google Imagen 3', modelEnabled: false },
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
      className="bg-white text-black"
      options={models.map((m) => ({
        value: m.value,
        label: m.modelEnabled ? m.label : `${m.label} (Coming soon)`,
        disabled: !m.modelEnabled,
      }))}
      error={error}
    />
  );
}
