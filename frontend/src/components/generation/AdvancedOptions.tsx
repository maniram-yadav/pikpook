'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import Slider from '@/components/ui/Slider';
import Select from '@/components/ui/Select';
import Input from '@/components/ui/Input';

interface AdvancedOptionsProps {
  format: string;
  steps: number;
  cfgScale: number;
  seed?: number;
  count: number;
  onFormatChange: (v: string) => void;
  onStepsChange: (v: number) => void;
  onCfgScaleChange: (v: number) => void;
  onSeedChange: (v: number | undefined) => void;
  onCountChange: (v: number) => void;
}

const formatOptions = [
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'webp', label: 'WebP' },
];

export default function AdvancedOptions({
  format,
  steps,
  cfgScale,
  seed,
  count,
  onFormatChange,
  onStepsChange,
  onCfgScaleChange,
  onSeedChange,
  onCountChange,
}: AdvancedOptionsProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-dark-500 rounded-lg">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-dark-200 hover:text-dark-50 transition-colors"
      >
        Advanced Options
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-dark-500 pt-4">
          <Select
            label="Format"
            value={format}
            onChange={(e) => onFormatChange(e.target.value)}
            options={formatOptions}
          />

          <Slider
            label={`Steps: ${steps}`}
            min={1}
            max={100}
            value={steps}
            onChange={(e) => onStepsChange(Number(e.target.value))}
          />

          <Slider
            label={`CFG Scale: ${cfgScale}`}
            min={1}
            max={20}
            value={cfgScale}
            onChange={(e) => onCfgScaleChange(Number(e.target.value))}
          />

          <Input
            label="Seed (optional)"
            type="number"
            value={seed ?? ''}
            onChange={(e) =>
              onSeedChange(e.target.value ? Number(e.target.value) : undefined)
            }
            placeholder="Random"
          />

          <Slider
            label={`Number of images: ${count}`}
            min={1}
            max={8}
            value={count}
            onChange={(e) => onCountChange(Number(e.target.value))}
          />
        </div>
      )}
    </div>
  );
}
