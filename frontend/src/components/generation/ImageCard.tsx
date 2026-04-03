'use client';

import { useState } from 'react';
import { Download, RefreshCw, Expand, Video } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import ImageModal from './ImageModal';
import apiClient from '@/lib/apiClient';

interface ImageCardProps {
  jobId: string;
  imageUrl: string;
  prompt: string;
  model: string;
  style?: string;
  createdAt?: string;
  onRegenerate?: () => Promise<void>;
  onGenerateVideo?: () => void;
}

export default function ImageCard({ jobId, imageUrl, prompt, model, style, createdAt, onRegenerate, onGenerateVideo }: ImageCardProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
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
    <>
      <Card className="overflow-hidden group cursor-pointer" onClick={() => setModalOpen(true)}>
        <div className="relative aspect-square">
          <img src={imageUrl} alt={prompt} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
            <div className="flex gap-2">
              <button
                onClick={(e) => { e.stopPropagation(); setModalOpen(true); }}
                className="p-2 bg-dark-700/80 rounded-lg hover:bg-dark-600 transition-colors"
                title="View full image"
              >
                <Expand className="h-4 w-4" />
              </button>
              <button
                onClick={handleDownload}
                className="p-2 bg-dark-700/80 rounded-lg hover:bg-dark-600 transition-colors"
                title="Download"
              >
                <Download className="h-4 w-4" />
              </button>
              {onGenerateVideo && (
                <button
                  onClick={(e) => { e.stopPropagation(); onGenerateVideo(); }}
                  className="p-2 bg-dark-700/80 rounded-lg hover:bg-dark-600 transition-colors"
                  title="Generate video from this image"
                >
                  <Video className="h-4 w-4" />
                </button>
              )}
              {onRegenerate && (
                <button
                  onClick={(e) => { e.stopPropagation(); onRegenerate(); }}
                  className="p-2 bg-dark-700/80 rounded-lg hover:bg-dark-600 transition-colors"
                  title="Regenerate"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="p-3">
          <p className="text-xs text-dark-200 truncate">{prompt}</p>
          <div className="flex gap-1.5 mt-2">
            <Badge variant="default">{model}</Badge>
            {style && <Badge variant="info">{style}</Badge>}
          </div>
        </div>
      </Card>

      {modalOpen && (
        <ImageModal
          jobId={jobId}
          imageUrl={imageUrl}
          prompt={prompt}
          model={model}
          style={style}
          createdAt={createdAt}
          onClose={() => setModalOpen(false)}
          onRegenerate={onRegenerate}
          onGenerateVideo={onGenerateVideo}
        />
      )}
    </>
  );
}
