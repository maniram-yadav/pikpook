'use client';

import { cn } from '@/utils/cn';
import { VIDEO_MODELS } from './VideoModelSelector';

interface VideoDurationSelectorProps {
  value: number;
  onChange: (v: number) => void;
  modelValue: string;
}

export default function VideoDurationSelector({ value, onChange, modelValue }: VideoDurationSelectorProps) {
  const model = VIDEO_MODELS.find((m) => m.value === modelValue);
  const durations = model?.durations ?? [5];

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Duration</label>
      <div className="flex flex-wrap gap-2">
        {durations.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onChange(d)}
            className={cn(
              'rounded-lg px-3 py-2 text-xs font-medium border transition-all',
              value === d
                ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-2 ring-primary-500/30 shadow-[0_0_8px_rgba(99,102,241,0.3)]'
                : 'border-dark-500 text-dark-200 hover:border-dark-300',
            )}
          >
            {d}s
          </button>
        ))}
      </div>
    </div>
  );
}
