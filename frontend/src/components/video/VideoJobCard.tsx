'use client';

import { useState } from 'react';
import { Download, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import apiClient from '@/lib/apiClient';
import type { VideoJob } from '@/types/video.types';

const STATUS_VARIANT: Record<string, 'default' | 'warning' | 'success' | 'danger' | 'info'> = {
  queued:     'default',
  processing: 'warning',
  done:       'success',
  failed:     'danger',
  cancelled:  'default',
};

interface VideoJobCardProps {
  job: VideoJob;
}

export default function VideoJobCard({ job }: VideoJobCardProps) {
  const [copied, setCopied] = useState(false);
  const [promptExpanded, setPromptExpanded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const copyIdentifier = () => {
    navigator.clipboard.writeText(job.identifier);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const response = await apiClient.get(`/api/video/jobs/${job._id}/download`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `video-${job.identifier}.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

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
              {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={STATUS_VARIANT[job.status] ?? 'default'}>{job.status}</Badge>
            <Badge variant="info">{job.jobType === 'text2video' ? 'Text→Video' : 'Image→Video'}</Badge>
            {job.style && <Badge variant="default">{job.style}</Badge>}
          </div>
        </div>

        <div className="text-right shrink-0 text-xs text-dark-400 space-y-1">
          <p>{job.duration}s · {job.width}×{job.height}</p>
          <p className="text-[10px]">{new Date(job.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      {/* Progress */}
      {job.status === 'processing' && (
        <div className="px-4 pb-2">
          <ProgressBar progress={job.progress} size="sm" />
          <p className="text-xs text-dark-400 mt-1">{job.progress}% complete</p>
        </div>
      )}

      {/* Video player */}
      {job.status === 'done' && job.videoUrl && (
        <div className="px-4 pb-3">
          <video
            src={job.videoUrl}
            controls
            className="w-full rounded-lg bg-black max-h-64"
          />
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

      {/* Model info */}
      <div className="px-4 pb-2 text-xs text-dark-400">
        {job.model}
      </div>

      {/* Prompt (collapsible) */}
      <div className="border-t border-dark-600 px-4 py-3">
        <button
          type="button"
          onClick={() => setPromptExpanded((o) => !o)}
          className="flex items-center gap-1 text-xs text-dark-400 hover:text-dark-200 transition-colors w-full text-left"
        >
          {promptExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          Prompt
        </button>
        {promptExpanded && (
          <p className="text-xs text-dark-200 mt-2 leading-relaxed">{job.prompt}</p>
        )}
      </div>

      {/* Actions */}
      {job.status === 'done' && (
        <div className="border-t border-dark-600 px-4 py-3">
          <Button size="sm" onClick={handleDownload} loading={downloading}>
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Download
          </Button>
        </div>
      )}
    </Card>
  );
}
