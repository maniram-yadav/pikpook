'use client';

import { cn } from '@/utils/cn';

const predefinedStyles = [
  { id: 'anime', label: 'Anime', gradient: 'from-pink-500 to-purple-600' },
  { id: 'oil-painting', label: 'Oil Painting', gradient: 'from-yellow-700 to-red-900' },
  { id: 'watercolor', label: 'Watercolor', gradient: 'from-blue-300 to-cyan-500' },
  { id: 'pencil-sketch', label: 'Pencil Sketch', gradient: 'from-gray-300 to-gray-600' },
  { id: 'pop-art', label: 'Pop Art', gradient: 'from-red-500 to-yellow-400' },
  { id: 'cyberpunk', label: 'Cyberpunk', gradient: 'from-violet-600 to-cyan-400' },
  { id: 'studio-ghibli', label: 'Studio Ghibli', gradient: 'from-green-400 to-blue-400' },
  { id: 'comic-book', label: 'Comic Book', gradient: 'from-orange-400 to-red-500' },
  { id: 'impressionist', label: 'Impressionist', gradient: 'from-indigo-400 to-purple-300' },
];

interface StyleGridProps {
  selected: string;
  onSelect: (style: string) => void;
}

export default function StyleGrid({ selected, onSelect }: StyleGridProps) {
  return (
    <div>
      <label className="block text-sm font-medium mb-2">Style</label>
      <div className="grid grid-cols-3 gap-2">
        {predefinedStyles.map((style) => (
          <button
            key={style.id}
            type="button"
            onClick={() => onSelect(selected === style.id ? '' : style.id)}
            className={cn(
              'rounded-lg p-3 border text-center transition-all',
              selected === style.id
                ? 'border-primary-500 ring-2 ring-primary-500/30'
                : 'border-dark-500 hover:border-dark-300',
            )}
          >
            <div className={cn('w-full h-10 rounded mb-1.5 bg-gradient-to-br', style.gradient)} />
            <p className="text-xs font-medium">{style.label}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
