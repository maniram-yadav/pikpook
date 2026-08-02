'use client';

import { useEffect, useRef, useState } from 'react';
import { Film, Download, Play, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/formatDuration';
import apiClient from '@/lib/apiClient';

const POLL_INTERVAL_MS = 30000;
const MAX_POLLS = 10; // 10 * 30s = 5 minutes

export type TransitionEffect =
  | 'none'
  | 'fade'
  | 'fadeblack'
  | 'fadewhite'
  | 'dissolve'
  | 'wipeleft'
  | 'wiperight'
  | 'wipeup'
  | 'wipedown'
  | 'slideleft'
  | 'slideright';

const TRANSITIONS: { value: TransitionEffect; label: string; desc: string }[] = [
  { value: 'fade',      label: 'Cross Fade',          desc: 'Smooth blend between clips' },
  { value: 'fadeblack', label: 'Fade Through Black',   desc: 'Fade to black, then in' },
  { value: 'fadewhite', label: 'Fade Through White',   desc: 'Fade to white, then in' },
  { value: 'dissolve',  label: 'Dissolve',             desc: 'Pixel-level dissolve' },
  { value: 'wipeleft',  label: 'Wipe Left',            desc: 'Next clip sweeps left' },
  { value: 'wiperight', label: 'Wipe Right',           desc: 'Next clip sweeps right' },
  { value: 'wipeup',    label: 'Wipe Up',              desc: 'Next clip sweeps up' },
  { value: 'wipedown',  label: 'Wipe Down',            desc: 'Next clip sweeps down' },
  { value: 'slideleft', label: 'Slide Left',           desc: 'Current clip slides out left' },
  { value: 'slideright',label: 'Slide Right',          desc: 'Current clip slides out right' },
  { value: 'none',      label: 'Cut (No Transition)',  desc: 'Hard cut between clips' },
];


interface StoryVideoPanelProps {
  storyId: string;
  mergedSceneCount: number; // scenes with mergeStatus === 'done'
  initialJobId?: string | null;
  initialStatus?: string | null;
  initialVideoUrl?: string | null;
  initialProgress?: number;
}

export default function StoryVideoPanel({
  storyId,
  mergedSceneCount,
  initialJobId,
  initialStatus,
  initialVideoUrl,
  initialProgress,
}: StoryVideoPanelProps) {
  const [transition, setTransition]   = useState<TransitionEffect>('fade');
  const [transitionDuration, setTransitionDuration] = useState(1);
  const [showOptions, setShowOptions] = useState(false);

  const [jobId, setJobId]     = useState<string | null>(initialJobId ?? null);
  const [status, setStatus]   = useState<string | null>(initialStatus ?? null);
  const [videoUrl, setVideoUrl] = useState<string | null>(initialVideoUrl ?? null);
  const [progress, setProgress] = useState(initialProgress ?? 0);
  const [merging, setMerging]         = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [cancelling, setCancelling]   = useState(false);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isActive = status === 'queued' || status === 'processing';
  const canMerge = mergedSceneCount >= 2 && !isActive;

  // Poll while active, capped at MAX_POLLS
  useEffect(() => {
    if (!jobId || !isActive) return;
    let pollCount = 0;
    const id = setInterval(async () => {
      pollCount++;
      try {
        const { data } = await apiClient.get(`/api/story/story-video/${jobId}`);
        if (data.success) {
          const job = data.data;
          setStatus(job.status);
          setProgress(job.progress ?? 0);
          if (job.status === 'done' && job.videoUrl) setVideoUrl(job.videoUrl);
        }
      } catch { /* ignore */ }
      if (pollCount >= MAX_POLLS) clearInterval(id);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [jobId, isActive]);

  const handleCancel = async () => {
    if (!jobId) return;
    setCancelling(true);
    try {
      await apiClient.delete(`/api/story/story-video/${jobId}`);
      setStatus('cancelled');
      setProgress(0);
    } catch { /* toast handled by interceptor */ }
    finally { setCancelling(false); }
  };

  const handleMerge = async () => {
    setMerging(true);
    try {
      const { data } = await apiClient.post(`/api/story/${storyId}/story-video`, {
        transition,
        transitionDuration,
      });
      if (data.success) {
        setJobId(data.data.storyVideoJobId);
        setStatus('queued');
        setVideoUrl(null);
        setProgress(0);
        setShowOptions(false);
      }
    } catch { /* toast handled by apiClient interceptor */ }
    finally { setMerging(false); }
  };

  const handleDownload = async () => {
    if (!jobId) return;
    setDownloading(true);
    try {
      const response = await apiClient.get(`/api/story/story-video/${jobId}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `story-full-video.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="border-t-2 border-primary-600/30 bg-cyan-100 px-4 py-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-dark-800 flex items-center gap-2">
          <Film className="h-4 w-4 text-primary-400" />
          Full Story Video
          {status && (
            <Badge
              variant={
                status === 'done'   ? 'success' :
                status === 'failed' ? 'danger'  :
                isActive            ? 'warning' : 'default'
              }
            >
              {status}
            </Badge>
          )}
          {status === 'done' && videoDuration != null && (
            <span className="text-xs text-dark-400 font-normal">
              {formatDuration(videoDuration)}
            </span>
          )}
        </p>
        {videoUrl && (
          <video
            ref={videoRef}
            src={videoUrl}
            preload="metadata"
            className="hidden"
            onLoadedMetadata={() => {
              if (videoRef.current) setVideoDuration(videoRef.current.duration);
            }}
          />
        )}

        {mergedSceneCount < 2 && (
          <p className="text-[11px] text-dark-500">
            Need at least 2 merged scene videos ({mergedSceneCount} ready)
          </p>
        )}
      </div>

      {/* Options toggle */}
      {canMerge && (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => setShowOptions((o) => !o)}
            className="text-[11px] text-primary-400 hover:text-primary-300 underline-offset-2 hover:underline"
          >
            Transition: <span className="font-medium">
              {TRANSITIONS.find((t) => t.value === transition)?.label}
            </span>
            {' '}· Duration: <span className="font-medium">{transitionDuration}s</span> ▾
          </button>

          {showOptions && (
            <div className="mt-3 space-y-3">
              {/* Transition picker */}
              <div className="flex flex-wrap gap-1.5">
                {TRANSITIONS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    title={t.desc}
                    onClick={() => setTransition(t.value)}
                    className={cn(
                      'rounded-lg px-2.5 py-1.5 text-[10px] font-medium border transition-all',
                      transition === t.value
                        ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-1 ring-primary-500/30'
                        : 'border-dark-500 text-dark-300 hover:border-dark-400',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Transition duration */}
              {transition !== 'none' && (
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-dark-400 w-28 shrink-0">
                    Transition duration
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={3}
                    step={0.5}
                    value={transitionDuration}
                    onChange={(e) => setTransitionDuration(Number(e.target.value))}
                    className="flex-1 accent-primary-500"
                  />
                  <span className="text-[11px] text-dark-300 w-8 text-right">
                    {transitionDuration}s
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Progress + Cancel */}
      {isActive && (
        <div className="mb-3 space-y-1.5">
          <ProgressBar progress={progress} size="sm" />
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-dark-400">
              {progress}% — concatenating {mergedSceneCount} scene videos…
            </p>
            <button
              type="button"
              onClick={handleCancel}
              disabled={cancelling}
              className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-0.5 disabled:opacity-50"
            >
              <X className="h-3 w-3" />
              {cancelling ? 'Cancelling…' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        {canMerge && (
          <Button size="sm" onClick={handleMerge} loading={merging}>
            <Film className="h-3.5 w-3.5 mr-1" />
            {status === 'done' ? 'Regenerate Video' : 'Merge All Scenes'}
          </Button>
        )}

        {status === 'done' && videoUrl && (
          <>
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium border border-dark-500 text-dark-200 hover:border-dark-300 transition-colors"
            >
              <Play className="h-3 w-3" />
              Preview
            </a>
            <Button size="sm" variant="outline" onClick={handleDownload} loading={downloading}>
              <Download className="h-3.5 w-3.5 mr-1" />
              Download MP4
            </Button>
            {canMerge && (
              <Button size="sm" variant="outline" onClick={handleMerge} loading={merging}>
                <RefreshCw className="h-3.5 w-3.5 mr-1" />
                Regenerate
              </Button>
            )}
          </>
        )}

        {(status === 'failed' || status === 'cancelled') && canMerge && (
          <Button size="sm" onClick={handleMerge} loading={merging}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            {status === 'cancelled' ? 'Merge Again' : 'Retry'}
          </Button>
        )}
      </div>
    </div>
  );
}
