'use client';

import { Download, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface ImageCardProps {
  imageUrl: string;
  prompt: string;
  model: string;
  style?: string;
  onRegenerate?: () => void;
}

export default function ImageCard({ imageUrl, prompt, model, style, onRegenerate }: ImageCardProps) {
  const handleDownload = async () => {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `generated-${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="overflow-hidden group">
      <div className="relative aspect-square">
        <img src={imageUrl} alt={prompt} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
          <div className="flex gap-2">
            <button
              onClick={handleDownload}
              className="p-2 bg-dark-700/80 rounded-lg hover:bg-dark-600 transition-colors"
              title="Download"
            >
              <Download className="h-4 w-4" />
            </button>
            {onRegenerate && (
              <button
                onClick={onRegenerate}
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
  );
}
