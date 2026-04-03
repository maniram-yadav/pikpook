'use client';

import { cn } from '@/utils/cn';

const VIDEO_STYLES = [
  { id: 'cinematic',      label: 'Cinematic',      color: 'from-amber-600 to-orange-800' },
  { id: 'photorealistic', label: 'Photorealistic',  color: 'from-gray-400 to-gray-700' },
  { id: 'anime',          label: 'Anime',           color: 'from-pink-500 to-purple-600' },
  { id: '3d-render',      label: '3D Render',       color: 'from-teal-400 to-emerald-600' },
  { id: 'slow-motion',    label: 'Slow Motion',     color: 'from-blue-500 to-indigo-700' },
  { id: 'timelapse',      label: 'Timelapse',       color: 'from-yellow-400 to-orange-500' },
  { id: 'stop-motion',    label: 'Stop Motion',     color: 'from-red-500 to-pink-700' },
  { id: 'documentary',    label: 'Documentary',     color: 'from-green-600 to-emerald-800' },
];

interface VideoStylePickerProps {
  value?: string;
  onChange: (v: string) => void;
}

export default function VideoStylePicker({ value, onChange }: VideoStylePickerProps) {
  return (
    <div>
      <label className="block text-sm font-medium mb-2">Video Style</label>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {VIDEO_STYLES.map((style) => (
          <button
            key={style.id}
            type="button"
            onClick={() => onChange(value === style.id ? '' : style.id)}
            className={cn(
              'flex-shrink-0 rounded-lg px-4 py-2 text-xs font-medium border transition-all',
              value === style.id
                ? 'border-primary-500 ring-2 ring-primary-500/30'
                : 'border-dark-500 hover:border-dark-300',
            )}
          >
            <div className={cn('w-12 h-8 rounded mb-1.5 bg-gradient-to-br', style.color)} />
            {style.label}
          </button>
        ))}
      </div>
    </div>
  );
}
