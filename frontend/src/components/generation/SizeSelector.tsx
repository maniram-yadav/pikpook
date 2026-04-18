'use client';

import { cn } from '@/utils/cn';
import { presetSizes } from '@/utils/imageSize';

interface SizeSelectorProps {
  width: number;
  height: number;
  onChange: (width: number, height: number) => void;
}

export default function SizeSelector({ width, height, onChange }: SizeSelectorProps) {
  const selected = presetSizes.find((s) => s.width === Number(width) && s.height === Number(height));

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Size</label>
      <div className="flex flex-wrap gap-2">
        {presetSizes.map((size) => (
          <button
            key={size.name}
            type="button"
            onClick={() => onChange(size.width, size.height)}
            className={cn(
              'rounded-lg px-3 py-2 text-xs font-medium border transition-colors',
              selected?.name === size.name
                ? 'border-primary-500 bg-primary-600/30 text-primary-300 ring-1 ring-primary-500'
                : 'border-dark-500 text-dark-200 hover:border-dark-300',
            )}
          >
            {size.name}
            <span className="block text-[10px] text-dark-300 mt-0.5">
              {size.width}x{size.height}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
