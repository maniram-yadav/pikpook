'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Slider } from '@/components/ui/Slider';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';

interface AdvancedOptionsProps {
  model: string;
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
  model,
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
  const isGoogle = model.startsWith('google/');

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

          {!isGoogle && (
            <>
              <Slider
                label={`Steps: ${steps}`}
                min={1}
                max={100}
                value={steps}
                onChange={onStepsChange}
              />

              <Slider
                label={`CFG Scale: ${cfgScale}`}
                min={1}
                max={20}
                value={cfgScale}
                onChange={onCfgScaleChange}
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
            </>
          )}

          {isGoogle && (
            <p className="text-xs text-dark-400">
              Google Imagen 3 does not support steps, CFG scale, or seed — images are generated deterministically.
            </p>
          )}

          <Slider
            label={`Number of images: ${count}`}
            min={1}
            max={8}
            value={count}
            onChange={onCountChange}
          />
        </div>
      )}
    </div>
  );
}
