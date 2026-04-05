'use client';

import { cn } from '@/utils/cn';

const styles = [
  { id: 'cinematic', label: 'Cinematic', color: 'from-amber-600 to-orange-800' },
  { id: 'anime', label: 'Anime', color: 'from-pink-500 to-purple-600' },
  { id: 'photorealistic', label: 'Photorealistic', color: 'from-gray-400 to-gray-700' },
  { id: 'oil-painting', label: 'Oil Painting', color: 'from-yellow-700 to-red-900' },
  { id: 'watercolor', label: 'Watercolor', color: 'from-blue-300 to-cyan-500' },
  { id: 'digital-art', label: 'Digital Art', color: 'from-violet-500 to-indigo-700' },
  { id: 'sketch', label: 'Sketch', color: 'from-gray-300 to-gray-500' },
  { id: '3d-render', label: '3D Render', color: 'from-teal-400 to-emerald-600' },
  { id: 'pixel-art',       label: 'Pixel Art',       color: 'from-green-400 to-lime-600' },
  { id: 'graphite-sketch', label: 'Graphite Sketch',  color: 'from-zinc-400 to-zinc-700' },
  { id: 'graphite-sketch-1', label: 'Graphite Sketch 1',  color: 'from-zinc-400 to-zinc-700' },
];

interface StylePickerProps {
  value?: string;
  onChange: (value: string) => void;
}

export default function StylePicker({ value, onChange }: StylePickerProps) {
  return (
    <div>
      <label className="block text-sm font-medium mb-2">Style</label>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {styles.map((style) => (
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
