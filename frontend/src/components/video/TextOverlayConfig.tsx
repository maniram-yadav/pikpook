'use client';

import { useState } from 'react';
import { cn } from '@/utils/cn';
import type { TextOverlay, TextOverlayPosition } from '@/types/video.types';
import { Select } from '@/components/ui/Select';

const POSITIONS: TextOverlayPosition[] = [
  'top-left',    'top-center',    'top-right',
  'center-left', 'center',        'center-right',
  'bottom-left', 'bottom-center', 'bottom-right',
];

const POSITION_LABELS: Record<TextOverlayPosition, string> = {
  'top-left': '↖', 'top-center': '↑', 'top-right': '↗',
  'center-left': '←', 'center': '●', 'center-right': '→',
  'bottom-left': '↙', 'bottom-center': '↓', 'bottom-right': '↘',
};

const DEFAULT_OVERLAY: TextOverlay = {
  text: '',
  position: 'bottom-center',
  style: 'bold',
  fontSize: 24,
  color: '#ffffff',
};

interface TextOverlayConfigProps {
  value: TextOverlay | null;
  onChange: (v: TextOverlay | null) => void;
}

export default function TextOverlayConfig({ value, onChange }: TextOverlayConfigProps) {
  const [enabled, setEnabled] = useState(value !== null);

  const handleToggle = (checked: boolean) => {
    setEnabled(checked);
    onChange(checked ? DEFAULT_OVERLAY : null);
  };

  const update = (patch: Partial<TextOverlay>) => {
    if (!value) return;
    onChange({ ...value, ...patch });
  };

  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => handleToggle(e.target.checked)}
          className="w-4 h-4 rounded accent-primary-500"
        />
        <span className="text-sm font-medium">Add text overlay</span>
      </label>

      {enabled && value && (
        <div className="border border-dark-600 rounded-lg p-4 space-y-4 bg-dark-800">
          {/* Text input */}
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1">Text (max 200 chars)</label>
            <input
              type="text"
              maxLength={200}
              value={value.text}
              onChange={(e) => update({ text: e.target.value })}
              placeholder="Enter overlay text…"
              className="w-full rounded-lg bg-dark-700 border border-dark-500 px-3 py-2 text-sm text-dark-50 focus:border-primary-500 focus:outline-none"
            />
          </div>

          {/* Position grid */}
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-2">Position</label>
            <div className="grid grid-cols-3 gap-1 w-36">
              {POSITIONS.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => update({ position: pos })}
                  title={pos}
                  className={cn(
                    'h-9 rounded text-sm border transition-colors',
                    value.position === pos
                      ? 'border-primary-500 bg-primary-600/20 text-primary-400'
                      : 'border-dark-500 text-dark-300 hover:border-dark-300',
                  )}
                >
                  {POSITION_LABELS[pos]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Style */}
            <Select
              label="Text style"
              value={value.style}
              onChange={(e) => update({ style: e.target.value as TextOverlay['style'] })}
              options={[
                { value: 'normal', label: 'Normal' },
                { value: 'bold', label: 'Bold' },
                { value: 'italic', label: 'Italic' },
                { value: 'bold-italic', label: 'Bold Italic' },
              ]}
            />

            {/* Color */}
            <div>
              <label className="block text-sm font-medium mb-1">Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={value.color}
                  onChange={(e) => update({ color: e.target.value })}
                  className="w-10 h-9 rounded cursor-pointer border border-dark-500 bg-dark-700 p-0.5"
                />
                <span className="text-xs text-dark-300 font-mono">{value.color}</span>
              </div>
            </div>
          </div>

          {/* Font size */}
          <div>
            <label className="block text-xs font-medium text-dark-300 mb-1">
              Font size: <span className="text-dark-50">{value.fontSize}px</span>
            </label>
            <input
              type="range"
              min={12}
              max={96}
              step={2}
              value={value.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) })}
              className="w-full accent-primary-500"
            />
            <div className="flex justify-between text-[10px] text-dark-400 mt-0.5">
              <span>12px</span><span>96px</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
