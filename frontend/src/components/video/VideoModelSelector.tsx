'use client';

import { cn } from '@/utils/cn';

export const VIDEO_MODELS = [
  { value: 'grokai/grok-imagine-video',       label: 'xAI Grok Imagine',            durations: [5, 10],                       supportsImage: true ,modelEnabled:true },
  { value: 'openai/sora-1.0-hd',  label: 'OpenAI Sora 1.0 HD',        durations: [5, 10, 15, 20],               supportsImage: false ,modelEnabled:false},
  { value: 'google/veo-3',        label: 'Google Veo 3',               durations: [5, 6, 7, 8],                  supportsImage: true  ,modelEnabled:false},
  { value: 'runway/gen-3-alpha',  label: 'Runway Gen-3 Alpha',         durations: [5, 10],                       supportsImage: true  ,modelEnabled:false},
  { value: 'kling/v1.5-pro',      label: 'Kling v1.5 Pro',             durations: [5, 10],                       supportsImage: true  ,modelEnabled:false},
  { value: 'stability/svd',       label: 'Stable Video Diffusion',     durations: [3, 4],                        supportsImage: true  ,modelEnabled:false},
  { value: 'replicate/wan-2.1',   label: 'Wan 2.1 (Replicate)',        durations: [1,2,3,4,5,6,7,8,9,10],       supportsImage: true  ,modelEnabled:false},
];

interface VideoModelSelectorProps {
  value: string;
  onChange: (v: string) => void;
  imageOnly?: boolean;
}

export default function VideoModelSelector({ value, onChange, imageOnly }: VideoModelSelectorProps) {
  const models = imageOnly ? VIDEO_MODELS.filter((m) => m.supportsImage) : VIDEO_MODELS;

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Model</label>
      <div className="flex flex-wrap gap-2">
        {models.map((m) => (
          <button
            key={m.value}
            type="button"
            disabled={!m.modelEnabled}
            onClick={() => onChange(m.value)}
            title={!m.modelEnabled ? 'Coming soon' : undefined}
            className={cn(
              'rounded-lg px-3 py-2 text-xs font-medium border transition-all',
              !m.modelEnabled
                ? 'cursor-not-allowed opacity-40 border-dark-500 text-dark-400'
                : value === m.value
                ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-2 ring-primary-500/30 shadow-[0_0_8px_rgba(99,102,241,0.3)]'
                : 'border-dark-500 text-dark-200 hover:border-dark-300',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
