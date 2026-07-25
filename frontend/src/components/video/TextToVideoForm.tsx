'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';
import { useToast } from '@/providers/ToastProvider';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import VideoModelSelector, { VIDEO_MODELS } from './VideoModelSelector';
import VideoStylePicker from './VideoStylePicker';
import VideoDurationSelector from './VideoDurationSelector';
import TextOverlayConfig from './TextOverlayConfig';
import { cn } from '@/utils/cn';
import type { TextOverlay } from '@/types/video.types';

const RESOLUTIONS = [
  { w: 1280, h: 720,  label: 'HD 16:9' },
  { w: 720,  h: 1280, label: 'Portrait 9:16' },
  { w: 1080, h: 1080, label: 'Square' },
  { w: 848,  h: 480,  label: '480p 16:9' },
];

interface TextToVideoFormProps {
  onSubmitted?: () => void;
}

export default function TextToVideoForm({ onSubmitted }: TextToVideoFormProps) {
  const { addToast } = useToast();
  const [prompt, setPrompt] = useState('');
  const [model, setModel] = useState(VIDEO_MODELS[0].value);
  const [style, setStyle] = useState('cinematic');
  const [duration, setDuration] = useState(5);
  const [resolution, setResolution] = useState(RESOLUTIONS[0]);
  const [identifier, setIdentifier] = useState('');
  const [textOverlay, setTextOverlay] = useState<TextOverlay | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [enhancing, setEnhancing] = useState(false);

  const handleEnhance = async () => {
    if (!prompt.trim()) return;
    if (!hasSufficientBalance()) return;
    setEnhancing(true);
    try {
      const { data } = await apiClient.post('/api/prompt/enhance', { prompt, style });
      if (data.success) setPrompt(data.data.enhancedPrompt);
    } catch {
      addToast('Prompt enhancement failed', 'error');
    } finally {
      setEnhancing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    if (!hasSufficientBalance()) return;
    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/api/video/generate', {
        jobType: 'text2video',
        prompt: prompt.trim(),
        model,
        style,
        width: resolution.w,
        height: resolution.h,
        duration,
        identifier: identifier.trim() || undefined,
        textOverlay: textOverlay ?? undefined,
      });
      if (data.success) {
        addToast(`Video queued! Identifier: ${data.data.identifier}`, 'success');
        onSubmitted?.();
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Video generation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Sync duration when model changes (pick first valid duration)
  const handleModelChange = (m: string) => {
    setModel(m);
    const meta = VIDEO_MODELS.find((v) => v.value === m);
    if (meta && !meta.durations.includes(duration)) {
      setDuration(meta.durations[0]);
    }
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Prompt */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium">Prompt</label>
            <Button type="button" size="sm" variant="outline" onClick={handleEnhance} loading={enhancing}>
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              Enhance
            </Button>
          </div>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="Describe the video you want to generate…"
            required
            className="w-full rounded-lg border border-dark-500 px-3 py-2 text-sm text-dark-900 focus:border-primary-500 focus:outline-none resize-none"
          />
        </div>

        <VideoModelSelector value={model} onChange={handleModelChange} />
        <VideoStylePicker value={style} onChange={setStyle} />
        <VideoDurationSelector value={duration} onChange={setDuration} modelValue={model} />

        {/* Resolution */}
        <div>
          <label className="block text-sm font-medium mb-2">Resolution</label>
          <div className="flex flex-wrap gap-2">
            {RESOLUTIONS.map((r) => (
              <button
                key={r.label}
                type="button"
                onClick={() => setResolution(r)}
                className={cn(
                  'rounded-lg px-3 py-2 text-xs font-medium border transition-all',
                  resolution.label === r.label
                    ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-2 ring-primary-500/30 shadow-[0_0_8px_rgba(99,102,241,0.3)]'
                    : 'border-dark-500 text-dark-200 hover:border-dark-300',
                )}
              >
                {r.label}
                <span className="block text-[10px] text-dark-300 mt-0.5">{r.w}×{r.h}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Identifier */}
        <div>
          <label className="block text-sm font-medium mb-1">Identifier (optional)</label>
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Leave blank for auto-assign (e.g. my-intro)"
            pattern="[a-zA-Z0-9_-]*"
            maxLength={64}
            className="w-full rounded-lg border border-dark-500 px-3 py-2 text-sm text-dark-900 focus:border-primary-500 focus:outline-none"
          />
          <p className="text-[10px] text-dark-400 mt-1">Letters, numbers, hyphens and underscores only. Duplicates get a counter suffix.</p>
        </div>

        <TextOverlayConfig value={textOverlay} onChange={setTextOverlay} />

        <Button type="submit" className="w-full" loading={submitting}>
          Generate Video
        </Button>
      </form>
    </Card>
  );
}
