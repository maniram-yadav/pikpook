'use client';

import { useRef, useState } from 'react';
import { Sparkles, Upload, X } from 'lucide-react';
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

interface ImageToVideoFormProps {
  sourceImageUrl?: string;
  initialPrompt?: string;
  onSubmitted?: () => void;
}

export default function ImageToVideoForm({ sourceImageUrl: propImageUrl, initialPrompt, onSubmitted }: ImageToVideoFormProps) {
  const { addToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [prompt, setPrompt] = useState(initialPrompt ?? '');
  const [model, setModel] = useState(
    (VIDEO_MODELS.find((m) => m.supportsImage) ?? VIDEO_MODELS[0]).value,
  );
  const [style, setStyle] = useState('cinematic');
  const [duration, setDuration] = useState(5);
  const [resolution, setResolution] = useState(RESOLUTIONS[0]);
  const [identifier, setIdentifier] = useState('');
  const [textOverlay, setTextOverlay] = useState<TextOverlay | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [enhancing, setEnhancing] = useState(false);

  // Upload state for when no propImageUrl is provided
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const sourceImageUrl = propImageUrl ?? uploadedImageUrl ?? undefined;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show local preview immediately
    const reader = new FileReader();
    reader.onload = (ev) => setUploadPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    // Upload to S3 via backend
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const { data } = await apiClient.post('/api/image/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (data.success) {
        setUploadedImageUrl(data.data.url);
        addToast('Image uploaded', 'success');
      }
    } catch {
      addToast('Image upload failed', 'error');
      setUploadPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const clearUploadedImage = () => {
    setUploadedImageUrl(null);
    setUploadPreview(null);
    if (fileRef.current) fileRef.current.value = '';
  };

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
    if (!sourceImageUrl) {
      addToast('Please upload a source image', 'error');
      return;
    }
    if (!hasSufficientBalance()) return;
    setSubmitting(true);
    try {
      const { data } = await apiClient.post('/api/video/generate', {
        jobType: 'image2video',
        prompt: prompt.trim(),
        model,
        style,
        width: resolution.w,
        height: resolution.h,
        duration,
        sourceImageUrl,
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

  const handleModelChange = (m: string) => {
    setModel(m);
    const meta = VIDEO_MODELS.find((v) => v.value === m);
    if (meta && !meta.durations.includes(duration)) {
      setDuration(meta.durations[0]);
    }
  };

  const displayPreview = propImageUrl ?? uploadPreview;

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Source image */}
        <div>
          <label className="block text-sm font-medium mb-2">Source Image</label>

          {displayPreview ? (
            <div className="relative w-full max-w-sm">
              <div className="aspect-video rounded-lg overflow-hidden bg-dark-700 border border-dark-600">
                <img src={displayPreview} alt="Source" className="w-full h-full object-cover" />
              </div>
              {/* Only allow removal if it was uploaded by user (not from prop) */}
              {!propImageUrl && (
                <button
                  type="button"
                  onClick={clearUploadedImage}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-dark-800/80 hover:bg-dark-700 transition-colors"
                  title="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
                  <span className="text-sm text-white">Uploading…</span>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="flex flex-col items-center justify-center w-full max-w-sm aspect-video rounded-lg border-2 border-dashed border-dark-500 hover:border-primary-500 bg-dark-100 hover:bg-dark-100/80 transition-colors text-dark-900 hover:text-black-400"
            >
              <Upload className="h-8 w-8 mb-2" />
              <span className="text-sm font-medium">Click to upload image</span>
              <span className="text-xs mt-1 text-dark-400">PNG, JPG, WEBP up to 10 MB</span>
            </button>
          )}

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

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
            placeholder="Describe the motion or action for this image…"
            required
            className="w-full rounded-lg  border border-dark-500 px-3 py-2 text-sm text-dark-900 focus:border-primary-500 focus:outline-none resize-none"
          />
        </div>

        <VideoModelSelector value={model} onChange={handleModelChange} imageOnly />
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
            placeholder="Leave blank for auto-assign"
            pattern="[a-zA-Z0-9_-]*"
            maxLength={64}
            className="w-full rounded-lg border border-dark-500 px-3 py-2 text-sm text-dark-900 focus:border-primary-500 focus:outline-none"
          />
          <p className="text-[10px] text-dark-400 mt-1">Duplicates get a counter suffix automatically.</p>
        </div>

        <TextOverlayConfig value={textOverlay} onChange={setTextOverlay} />

        <Button type="submit" className="w-full" loading={submitting} disabled={!sourceImageUrl || uploading}>
          Generate Video from Image
        </Button>
      </form>
    </Card>
  );
}
