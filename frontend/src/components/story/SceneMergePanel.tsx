'use client';

import { useEffect, useRef, useState } from 'react';
import { Film, Download, Play, RefreshCw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/formatDuration';
import { POLL_INTERVAL_MS } from '@/lib/config';
import apiClient from '@/lib/apiClient';

export type VideoEffect =
  | 'none'
  | 'zoom-in'
  | 'zoom-out'
  | 'pan-left'
  | 'pan-right'
  | 'pan-up'
  | 'pan-down'
  | 'fade-in'
  | 'fade-out'
  | 'ken-burns';

const EFFECTS: { value: VideoEffect; label: string; desc: string }[] = [
  { value: 'ken-burns',  label: 'Ken Burns',   desc: 'Zoom + pan (classic)' },
  { value: 'zoom-in',    label: 'Zoom In',      desc: 'Slowly zoom toward centre' },
  { value: 'zoom-out',   label: 'Zoom Out',     desc: 'Pull back from centre' },
  { value: 'pan-left',   label: 'Pan Left',     desc: 'Slide image leftward' },
  { value: 'pan-right',  label: 'Pan Right',    desc: 'Slide image rightward' },
  { value: 'pan-up',     label: 'Pan Up',       desc: 'Slide image upward' },
  { value: 'pan-down',   label: 'Pan Down',     desc: 'Slide image downward' },
  { value: 'fade-in',    label: 'Fade In',      desc: 'Fade from black' },
  { value: 'fade-out',   label: 'Fade Out',     desc: 'Fade to black' },
  { value: 'none',       label: 'Static',       desc: 'No motion effect' },
];


interface SceneMergePanelProps {
  storyId: string;
  sceneIndex: number;
  imageReady: boolean;
  audioReady: boolean;
  // server-populated
  initialMergeJobId?: string | null;
  initialMergeStatus?: string | null;
  initialMergeVideoUrl?: string | null;
}

export default function SceneMergePanel({
  storyId,
  sceneIndex,
  imageReady,
  audioReady,
  initialMergeJobId,
  initialMergeStatus,
  initialMergeVideoUrl,
}: SceneMergePanelProps) {
  const [effect, setEffect]         = useState<VideoEffect>('ken-burns');
  const [mergeJobId, setMergeJobId] = useState<string | null>(initialMergeJobId ?? null);
  const [status, setStatus]         = useState<string | null>(initialMergeStatus ?? null);
  const [videoUrl, setVideoUrl]     = useState<string | null>(initialMergeVideoUrl ?? null);
  const [progress, setProgress]     = useState(0);
  const [merging, setMerging]         = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [cancelling, setCancelling]   = useState(false);
  const [showEffects, setShowEffects] = useState(false);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const isActive = status === 'queued' || status === 'processing';

  // Poll while active
  useEffect(() => {
    if (!mergeJobId || !isActive) return;

    const id = setInterval(async () => {
      try {
        const { data } = await apiClient.get(`/api/story/merge/${mergeJobId}`);
        if (data.success) {
          const job = data.data;
          setStatus(job.status);
          setProgress(job.progress ?? 0);
          if (job.status === 'done' && job.videoUrl) {
            setVideoUrl(job.videoUrl);
          }
        }
      } catch { /* ignore */ }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(id);
  }, [mergeJobId, isActive]);

  const handleMerge = async () => {
    setMerging(true);
    try {
      const { data } = await apiClient.post(
        `/api/story/${storyId}/scenes/${sceneIndex}/merge`,
        { effect },
      );
      if (data.success) {
        setMergeJobId(data.data.mergeJobId);
        setStatus('queued');
        setVideoUrl(null);
        setProgress(0);
        setShowEffects(false);
      }
    } catch { /* toast handled by apiClient interceptor */ }
    finally { setMerging(false); }
  };

  const handleDownload = async () => {
    if (!mergeJobId) return;
    setDownloading(true);
    try {
      const lastFive = mergeJobId.substring(mergeJobId.length - 5);
      const response = await apiClient.get(`/api/story/merge/${mergeJobId}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `${lastFive}-scene-${sceneIndex + 1}-merged.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const handleCancel = async () => {
    if (!mergeJobId) return;
    setCancelling(true);
    try {
      await apiClient.delete(`/api/story/merge/${mergeJobId}`);
      setStatus('cancelled');
      setProgress(0);
    } catch { /* toast handled by interceptor */ }
    finally { setCancelling(false); }
  };

  const canMerge = imageReady && audioReady && !isActive;

  return (
    <div className="border-t border-dark-600 px-4 py-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-medium text-dark-300 flex items-center gap-1.5">
          <Film className="h-3.5 w-3.5" />
          Merge to Video
          {status && (
            <Badge
              variant={
                status === 'done'    ? 'success' :
                status === 'failed'  ? 'danger'  :
                isActive             ? 'warning' : 'default'
              }
            >
              {status}
            </Badge>
          )}
          {status === 'done' && videoDuration != null && (
            <span className="text-[10px] text-dark-400 font-normal">
              {formatDuration(videoDuration)}
            </span>
          )}
        </p>
        {/* Hidden video to probe duration */}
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

        {!imageReady || !audioReady ? (
          <p className="text-[10px] text-dark-500">
            {!imageReady && !audioReady ? 'Need image + audio'
              : !imageReady ? 'Need image'
              : 'Need audio'}
          </p>
        ) : null}
      </div>

      {/* Effect selector toggle */}
      {canMerge && (
        <div className="mb-3">
          <button
            type="button"
            onClick={() => setShowEffects((o) => !o)}
            className="text-[11px] text-primary-700 hover:text-primary-300 underline-offset-2 hover:underline"
          >
            Effect: <span className="font-medium">{EFFECTS.find((e) => e.value === effect)?.label}</span> ▾
          </button>

          {showEffects && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {EFFECTS.map((e) => (
                <button
                  key={e.value}
                  type="button"
                  title={e.desc}
                  onClick={() => { setEffect(e.value); setShowEffects(false); }}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-[10px] font-medium border transition-all',
                    effect === e.value
                      ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-1 ring-primary-500/30'
                      : 'border-dark-500 text-dark-300 hover:border-dark-400',
                  )}
                >
                  {e.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Progress + Cancel */}
      {isActive && (
        <div className="mb-2 space-y-1.5">
          <ProgressBar progress={progress} size="sm" />
          <div className="flex items-center justify-between">
            <p className="text-[10px] text-dark-400">{progress}% — combining image + audio with FFmpeg…</p>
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

      {/* Actions row */}
      <div className="flex flex-wrap gap-2">
        {canMerge && (
          <Button size="sm" onClick={handleMerge} loading={merging} disabled={!canMerge}>
            <Film className="h-3.5 w-3.5 mr-1" />
            {status === 'done' ? 'Re-merge' : 'Merge'}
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
                Re-merge
              </Button>
            )}
          </>
        )}

        {(status === 'failed' || status === 'cancelled') && canMerge && (
          <Button size="sm" onClick={handleMerge} loading={merging}>
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            {status === 'cancelled' ? 'Merge Again' : 'Retry Merge'}
          </Button>
        )}
      </div>
    </div>
  );
}
