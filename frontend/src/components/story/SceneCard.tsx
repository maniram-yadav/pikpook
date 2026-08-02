'use client';

import { useEffect, useRef, useState } from 'react';
import { Sparkles, RefreshCw, ImageOff, Mic, Download, Play, Pause, X, ChevronLeft, ChevronRight, Trash2, Pencil, Check } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import SceneAudioModal from './SceneAudioModal';
import SceneMergePanel from './SceneMergePanel';
import apiClient from '@/lib/apiClient';
import { formatDuration } from '@/utils/formatDuration';
import { POLL_INTERVAL_MS } from '@/lib/config';
import { hasSufficientBalance } from '@/lib/tokenGuard';

export interface Scene {
  sceneIndex: number;
  title: string;
  description: string;
  imagePrompt: string;
  imageUrl?: string;
  images?: string[];
  status: 'pending' | 'generating' | 'done' | 'failed';
  progress?: number;
  // audio
  audioJobId?: string;
  audioUrl?: string;
  audioStatus?: string;
  audioProgress?: number;
  // merge
  mergeJobId?: string;
  mergeVideoUrl?: string;
  mergeStatus?: string;
}

interface SceneCardProps {
  scene: Scene;
  storyId?: string;
  onPromptChange?: (prompt: string) => void;
  onGenerate: () => void;
  onCancelGenerate?: () => void;
  onDescriptionChange?: (description: string) => void;
  onImageDeleted?: (imageIndex: number) => void;
}


export default function SceneCard({ scene, storyId, onPromptChange, onGenerate, onCancelGenerate, onDescriptionChange, onImageDeleted }: SceneCardProps) {
  const [audioModalOpen, setAudioModalOpen] = useState(false);

  // Prompt edit state
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [promptDraft, setPromptDraft]     = useState(scene.imagePrompt);
  const [savingPrompt, setSavingPrompt]   = useState(false);
  const [enhancingPrompt, setEnhancingPrompt] = useState(false);

  // Carousel state
  const images = scene.images ?? (scene.imageUrl ? [scene.imageUrl] : []);
  const [carouselIndex, setCarouselIndex] = useState(() => Math.max(0, (scene.images?.length ?? 1) - 1));
  const [deletingImage, setDeletingImage] = useState(false);

  // Keep carousel pointing at last image when new images arrive
  useEffect(() => {
    if (images.length > 0) setCarouselIndex(images.length - 1);
  }, [images.length]);

  // Local audio state
  const [audioJobId, setAudioJobId]     = useState<string | null>(scene.audioJobId ?? null);
  const [audioStatus, setAudioStatus]   = useState<string | null>(scene.audioStatus ?? null);
  const [audioUrl, setAudioUrl]         = useState<string | null>(scene.audioUrl ?? null);
  const [audioProgress, setAudioProgress] = useState(0);
  // True only while this card's own modal-triggered job is being polled locally,
  // so bulk story-level audio (polled by the parent) doesn't get double-polled here.
  const [ownJobActive, setOwnJobActive] = useState(false);

  const audioRef              = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying]         = useState(false);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onPlay     = () => setPlaying(true);
    const onPause    = () => setPlaying(false);
    const onEnded    = () => setPlaying(false);
    const onMetadata = () => setAudioDuration(el.duration);
    el.addEventListener('play',             onPlay);
    el.addEventListener('pause',            onPause);
    el.addEventListener('ended',            onEnded);
    el.addEventListener('loadedmetadata',   onMetadata);
    return () => {
      el.removeEventListener('play',            onPlay);
      el.removeEventListener('pause',           onPause);
      el.removeEventListener('ended',           onEnded);
      el.removeEventListener('loadedmetadata',  onMetadata);
    };
  }, []);

  // Poll audio while in-progress (only for jobs this card itself started)
  useEffect(() => {
    if (!ownJobActive || !audioJobId || audioStatus === 'done' || audioStatus === 'failed' || !audioStatus) return;
    const id = setInterval(async () => {
      try {
        const { data } = await apiClient.get(`/api/audio/jobs/${audioJobId}`);
        if (data.success) {
          const job = data.data;
          setAudioStatus(job.status);
          setAudioProgress(job.progress ?? 0);
          if (job.status === 'done' && job.audioUrl) setAudioUrl(job.audioUrl);
        }
      } catch { /* ignore */ }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [ownJobActive, audioJobId, audioStatus]);

  // Mirror story-level (bulk) audio updates from the parent's polling into local state.
  // Skipped while this card owns its own polling to avoid the two fighting over state.
  useEffect(() => {
    if (ownJobActive) return;
    if (
      (scene.audioJobId ?? null) !== audioJobId ||
      (scene.audioStatus ?? null) !== audioStatus ||
      (scene.audioUrl ?? null) !== audioUrl
    ) {
      setAudioJobId(scene.audioJobId ?? null);
      setAudioStatus(scene.audioStatus ?? null);
      setAudioUrl(scene.audioUrl ?? null);
      setAudioProgress(scene.audioProgress ?? 0);
    }
  }, [ownJobActive, scene.audioJobId, scene.audioStatus, scene.audioUrl, scene.audioProgress]);

  const handleAudioQueued = (jobId: string, text: string) => {
    setOwnJobActive(true);
    setAudioJobId(jobId);
    setAudioStatus('queued');
    setAudioUrl(null);
    setAudioProgress(0);
    onDescriptionChange?.(text);
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    playing ? el.pause() : el.play();
  };

  const handleAudioDownload = async () => {
    if (!audioJobId) return;
    setDownloading(true);
    try {
      const response = await apiClient.get(`/api/audio/jobs/${audioJobId}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const a   = document.createElement('a');
      a.href = url;
      a.download = `scene-${scene.sceneIndex + 1}-audio.mp3`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const handleDeleteImage = async () => {
    alert("Image deletion is disaled temporarily.");
    return;
    if (!storyId || deletingImage) return;
    setDeletingImage(true);
    try {
      // await apiClient.delete(`/api/story/${storyId}/scenes/${scene.sceneIndex}/images/${carouselIndex}`);
      // onImageDeleted?.(carouselIndex);
    } catch { /* ignore — parent will refresh on next poll */ }
    finally { setDeletingImage(false); }
  };

  const handleStartEditPrompt = () => {
    setPromptDraft(scene.imagePrompt);
    setEditingPrompt(true);
  };

  const handleCancelEditPrompt = () => {
    setEditingPrompt(false);
    setPromptDraft(scene.imagePrompt);
  };

  const handleEnhancePrompt = async () => {
    if (!promptDraft.trim()) return;
    if (!hasSufficientBalance()) return;
    setEnhancingPrompt(true);
    try {
      const { data } = await apiClient.post('/api/prompt/enhance', { prompt: promptDraft });
      if (data.success && data.data?.enhancedPrompt) {
        setPromptDraft(data.data.enhancedPrompt);
      }
    } catch { /* keep draft on failure — toast handled by apiClient interceptor */ }
    finally { setEnhancingPrompt(false); }
  };

  const handleSavePrompt = async () => {
    if (!storyId || !promptDraft.trim()) return;
    setSavingPrompt(true);
    try {
      await apiClient.patch(`/api/story/${storyId}/scenes/${scene.sceneIndex}`, { imagePrompt: promptDraft });
      onPromptChange?.(promptDraft);
      setEditingPrompt(false);
    } catch { /* toast handled by apiClient interceptor */ }
    finally { setSavingPrompt(false); }
  };

  const isAudioActive = audioStatus === 'queued' || audioStatus === 'processing';
  const imageReady    = scene.status === 'done' && !!scene.imageUrl;
  const audioReady    = audioStatus === 'done';

  return (
    <>
      <Card className="overflow-hidden">
        {/* Image / carousel section */}
        <div className="relative w-full aspect-video bg-dark-700">
          {images.length > 0 ? (
            <>
              <img
                src={images[carouselIndex]}
                alt={`${scene.title} – ${carouselIndex + 1} of ${images.length}`}
                className="w-full h-full object-cover"
              />

              {/* Scene label */}
              <span className="absolute top-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded">
                Scene {scene.sceneIndex + 1}
              </span>

              {/* Counter */}
              {images.length > 1 && (
                <span className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                  {carouselIndex + 1} / {images.length}
                </span>
              )}

              {/* Prev / Next arrows */}
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setCarouselIndex((i) => (i - 1 + images.length) % images.length)}
                    className="absolute left-1 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/50 hover:bg-black/80 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4 text-white" />
                  </button>
                  <button
                    onClick={() => setCarouselIndex((i) => (i + 1) % images.length)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded-full bg-black/50 hover:bg-black/80 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4 text-white" />
                  </button>
                </>
              )}

              {/* Delete current image button */}
              {storyId && images.length > 0 && (
                <button
                  onClick={handleDeleteImage}
                  disabled={deletingImage}
                  className="absolute hidden bottom-2 right-2 p-1.5 rounded-full bg-red-600/80 hover:bg-red-600 transition-colors disabled:opacity-50"
                  title="Delete this image"

                >
                  <Trash2 className="h-3.5 w-3.5 text-white" />
                </button>
              )}
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-dark-500">
              {scene.status === 'generating' ? (
                <><Sparkles className="h-6 w-6 animate-pulse text-primary-400" /><span className="text-xs">Generating…</span></>
              ) : (
                <><ImageOff className="h-6 w-6" /><span className="text-xs">No image yet</span></>
              )}
              <span className="absolute top-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded">
                Scene {scene.sceneIndex + 1}
              </span>
            </div>
          )}
        </div>

        {scene.status === 'generating' && <ProgressBar progress={scene.progress ?? 0} size="sm" />}

        {/* Content */}
        <div className="p-4">
          <div className="flex items-start justify-between mb-1">
            <h4 className="text-sm font-semibold">{scene.title}</h4>
            <Badge
              variant={
                scene.status === 'done'       ? 'success' :
                scene.status === 'failed'     ? 'danger'  :
                scene.status === 'generating' ? 'warning' : 'default'
              }
            >
              {scene.status}
            </Badge>
          </div>

          <p className="text-xs text-dark-700 mb-3">{scene.description}</p>

          {/* Prompt editor */}
          {editingPrompt ? (
            <div className="mb-3">
              <textarea
                value={promptDraft}
                onChange={(e) => setPromptDraft(e.target.value)}
                rows={3}
                className="w-full rounded-lg bg-white border border-dark-500 px-3 py-2 text-xs text-dark-800 focus:border-primary-500 focus:outline-none resize-none"
                autoFocus
              />
              <div className="flex gap-2 mt-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleEnhancePrompt}
                  loading={enhancingPrompt}
                  disabled={!promptDraft.trim() || savingPrompt}
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1" />
                  Enhance
                </Button>
                <Button
                  size="sm"
                  onClick={handleSavePrompt}
                  loading={savingPrompt}
                  disabled={!promptDraft.trim() || enhancingPrompt}
                >
                  <Check className="h-3.5 w-3.5 mr-1" />
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={handleCancelEditPrompt} disabled={savingPrompt}>
                  <X className="h-3.5 w-3.5 mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-2 text-xs text-dark-900 bg-cyan-100 border-1 rounded-lg px-3 py-2 mb-3">
              <p>
                <b>Scene Image Prompt : </b><br/>
                {scene.imagePrompt}
              </p>
              {storyId && (
                <button
                  type="button"
                  onClick={handleStartEditPrompt}
                  title="Edit prompt"
                  className="shrink-0 p-1 rounded hover:bg-dark-600/20"
                >
                  <Pencil className="h-3.5 w-3.5 text-dark-700 hover:text-dark-900" />
                </button>
              )}
            </div>
          )}

          {/* Image + audio action buttons */}
          <div className="flex gap-2 flex-wrap">
            {(scene.status === 'pending' || scene.status === 'failed') && (
              <Button size="sm" onClick={onGenerate}>
                <Sparkles className="h-3.5 w-3.5 mr-1" />
                Generate Image
              </Button>
            )}
            {scene.status === 'generating' && onCancelGenerate && (
              <Button size="sm" variant="outline" onClick={onCancelGenerate}>
                <X className="h-3.5 w-3.5 mr-1" />
                Cancel
              </Button>
            )}
            {scene.status === 'done' && (
              <Button size="sm" variant="outline" onClick={onGenerate}>
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Regenerate
              </Button>
            )}
            {storyId && !isAudioActive && (
              <Button size="sm" variant="outline" onClick={() => setAudioModalOpen(true)}>
                <Mic className="h-3.5 w-3.5 mr-1" />
                {audioJobId ? 'Re-generate Audio' : 'Generate Audio'}
              </Button>
            )}
          </div>
        </div>

        {/* Audio section */}
        {audioStatus && (
          <div className="border-t border-dark-600 px-4 py-3">
            <p className="text-xs font-medium text-dark-300 mb-2 flex items-center gap-1.5">
              <Mic className="h-3.5 w-3.5" />
              Audio
              <Badge
                variant={
                  audioStatus === 'done'   ? 'success' :
                  audioStatus === 'failed' ? 'danger'  :
                  isAudioActive            ? 'warning' : 'default'
                }
              >
                {audioStatus}
              </Badge>
              {audioStatus === 'done' && audioDuration != null && (
                <span className="text-[10px] text-dark-400 font-normal">
                  {formatDuration(audioDuration)}
                </span>
              )}
            </p>

            {isAudioActive && (
              <div className="space-y-1">
                <ProgressBar progress={audioProgress} size="sm" />
                <p className="text-[10px] text-dark-400">{audioProgress}% complete</p>
              </div>
            )}

            {audioStatus === 'done' && audioUrl && (
              <div className="flex items-center gap-3">
                <audio ref={audioRef} src={audioUrl} preload="metadata" className="hidden" />
                <button
                  onClick={togglePlay}
                  className="p-2 rounded-full bg-primary-600 hover:bg-primary-500 transition-colors shrink-0"
                >
                  {playing
                    ? <Pause className="h-3.5 w-3.5 text-white" />
                    : <Play  className="h-3.5 w-3.5 text-white ml-0.5" />
                  }
                </button>
                <Button size="sm" variant="outline" onClick={handleAudioDownload} loading={downloading}>
                  <Download className="h-3.5 w-3.5 mr-1" />
                  Download Audio
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Merge panel — show when storyId available */}
        {storyId && (
          <SceneMergePanel
            key={`${scene.sceneIndex}-${scene.mergeJobId ?? 'none'}-${scene.mergeStatus ?? 'none'}`}
            storyId={storyId}
            sceneIndex={scene.sceneIndex}
            imageReady={imageReady}
            audioReady={audioReady}
            initialMergeJobId={scene.mergeJobId}
            initialMergeStatus={scene.mergeStatus}
            initialMergeVideoUrl={scene.mergeVideoUrl}
          />
        )}
      </Card>

      {audioModalOpen && storyId && (
        <SceneAudioModal
          storyId={storyId}
          sceneIndex={scene.sceneIndex}
          initialText={scene.description}
          onClose={() => setAudioModalOpen(false)}
          onQueued={handleAudioQueued}
        />
      )}
    </>
  );
}
