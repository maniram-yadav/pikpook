'use client';

import { useEffect, useState } from 'react';
import { X, Download, RefreshCw, Video } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import apiClient from '@/lib/apiClient';

interface ImageModalProps {
  jobId: string;
  imageUrl: string;
  prompt: string;
  model: string;
  style?: string;
  createdAt?: string;
  onClose: () => void;
  onRegenerate?: () => Promise<void>;
  onGenerateVideo?: () => void;
}

export default function ImageModal({ jobId, imageUrl, prompt, model, style, createdAt, onClose, onRegenerate, onGenerateVideo }: ImageModalProps) {
  const [regenerating, setRegenerating] = useState(false);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleDownload = async () => {
    const response = await apiClient.get(`/api/image/jobs/${jobId}/download`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(response.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `image-${jobId}.png`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-dark-800 rounded-2xl overflow-hidden shadow-2xl w-full max-w-4xl flex flex-col lg:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-dark-700/80 hover:bg-dark-600 transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Image */}
        <div className="lg:w-2/3 bg-dark-900 flex items-center justify-center">
          <img
            src={imageUrl}
            alt={prompt}
            className="w-full h-full object-contain max-h-[70vh] lg:max-h-screen"
          />
        </div>

        {/* Metadata */}
        <div className="lg:w-1/3 p-6 flex flex-col gap-4 overflow-y-auto max-h-[40vh] lg:max-h-screen">
          <h3 className="text-sm font-semibold text-dark-50">Image Details</h3>

          <div>
            <p className="text-xs text-dark-400 mb-1">Prompt</p>
            <p className="text-sm text-dark-100 leading-relaxed">{prompt}</p>
          </div>

          <div>
            <p className="text-xs text-dark-400 mb-1.5">Model</p>
            <Badge variant="default">{model}</Badge>
          </div>

          {style && (
            <div>
              <p className="text-xs text-dark-400 mb-1.5">Style</p>
              <Badge variant="info">{style}</Badge>
            </div>
          )}

          {createdAt && (
            <div>
              <p className="text-xs text-dark-400 mb-1">Created</p>
              <p className="text-sm text-dark-200">
                {new Date(createdAt).toLocaleDateString(undefined, {
                  year: 'numeric', month: 'long', day: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
              </p>
            </div>
          )}

          <div className="mt-auto pt-4 flex flex-col gap-2">
            {onGenerateVideo && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => { onGenerateVideo(); onClose(); }}
              >
                <Video className="h-4 w-4 mr-2" />
                Generate Video
              </Button>
            )}
            {onRegenerate && (
              <Button
                variant="outline"
                className="w-full"
                loading={regenerating}
                onClick={async () => {
                  setRegenerating(true);
                  try { await onRegenerate(); } finally { setRegenerating(false); }
                }}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Regenerate
              </Button>
            )}
            <Button onClick={handleDownload} className="w-full">
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
