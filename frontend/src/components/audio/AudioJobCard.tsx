'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, Play, Pause, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import apiClient from '@/lib/apiClient';
import type { AudioJob } from '@/types/audio.types';

const STATUS_VARIANT: Record<string, 'default' | 'warning' | 'success' | 'danger' | 'info'> = {
  queued:     'default',
  processing: 'warning',
  done:       'success',
  failed:     'danger',
};

const PROVIDER_LABEL: Record<string, string> = {
  openai:     'OpenAI TTS',
  elevenlabs: 'ElevenLabs',
  google:     'Google TTS',
};

interface AudioJobCardProps {
  job: AudioJob;
}

export default function AudioJobCard({ job }: AudioJobCardProps) {
  const audioRef                    = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying]       = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [textExpanded, setTextExpanded] = useState(false);
  const [copied, setCopied]         = useState(false);

  // Sync play/pause state with audio element events
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onPlay  = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => setPlaying(false);
    el.addEventListener('play',  onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('ended', onEnded);
    return () => {
      el.removeEventListener('play',  onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    playing ? el.pause() : el.play();
  };

  const copyIdentifier = () => {
    navigator.clipboard.writeText(job.identifier);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const response = await apiClient.get(`/api/audio/jobs/${job._id}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const a   = document.createElement('a');
      a.href     = url;
      a.download = `audio-${job.identifier}.mp3`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const shortText = job.text.length > 120 ? job.text.slice(0, 120) + '…' : job.text;

  return (
    <Card className="overflow-hidden">
      {/* Header */}
      <div className="p-4 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Identifier */}
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs bg-dark-700 border border-dark-500 rounded px-2 py-0.5 text-primary-400 truncate max-w-[180px]">
              {job.identifier}
            </span>
            <button
              onClick={copyIdentifier}
              className="p-1 rounded hover:bg-dark-600 transition-colors text-dark-400 hover:text-dark-100"
              title="Copy identifier"
            >
              {copied
                ? <Check className="h-3.5 w-3.5 text-green-400" />
                : <Copy  className="h-3.5 w-3.5" />
              }
            </button>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-1.5 mb-1">
            <Badge variant={STATUS_VARIANT[job.status] ?? 'default'}>{job.status}</Badge>
            <Badge variant="info">{PROVIDER_LABEL[job.provider] ?? job.provider}</Badge>
            {job.emotion && job.emotion !== 'neutral' && (
              <Badge variant="default">{job.emotion}</Badge>
            )}
          </div>

          <p className="text-xs text-dark-300">
            Voice: <span className="text-dark-100">{job.voiceId}</span>
            {job.speed !== 1 && (
              <span className="ml-2 text-dark-400">{job.speed.toFixed(2)}×</span>
            )}
          </p>
        </div>

        <div className="text-right shrink-0 text-xs text-dark-400">
          <p>{job.tokenCost} tokens</p>
          <p className="text-[10px] mt-0.5">{new Date(job.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      {/* Progress */}
      {job.status === 'processing' && (
        <div className="px-4 pb-2">
          <ProgressBar progress={job.progress} size="sm" />
          <p className="text-xs text-dark-400 mt-1">{job.progress}% complete</p>
        </div>
      )}

      {/* Audio player */}
      {job.status === 'done' && job.audioUrl && (
        <div className="px-4 pb-3">
          <audio ref={audioRef} src={job.audioUrl} preload="metadata" className="hidden" />
          <div className="flex items-center gap-3 bg-dark-700 rounded-lg px-4 py-3">
            <button
              onClick={togglePlay}
              className="p-2 rounded-full bg-primary-600 hover:bg-primary-500 transition-colors shrink-0"
            >
              {playing
                ? <Pause className="h-4 w-4 text-white" />
                : <Play  className="h-4 w-4 text-white ml-0.5" />
              }
            </button>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-dark-200 truncate">{job.model}</p>
              <p className="text-[10px] text-dark-400">Click play to listen</p>
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {job.status === 'failed' && job.errorMessage && (
        <div className="px-4 pb-3">
          <p className="text-xs text-red-400 bg-red-900/20 border border-red-800/30 rounded p-2">
            {job.errorMessage}
          </p>
        </div>
      )}

      {/* Text (collapsible) */}
      <div className="border-t border-dark-600 px-4 py-3">
        <button
          type="button"
          onClick={() => setTextExpanded((o) => !o)}
          className="flex items-center gap-1 text-xs text-dark-400 hover:text-dark-200 transition-colors w-full text-left"
        >
          {textExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          Text
        </button>
        <p className="text-xs text-dark-200 mt-2 leading-relaxed">
          {textExpanded ? job.text : shortText}
        </p>
      </div>

      {/* Download */}
      {job.status === 'done' && (
        <div className="border-t border-dark-600 px-4 py-3">
          <Button size="sm" onClick={handleDownload} loading={downloading}>
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Download MP3
          </Button>
        </div>
      )}
    </Card>
  );
}
