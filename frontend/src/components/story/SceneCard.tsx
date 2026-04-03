'use client';

import { useState } from 'react';
import { Sparkles, RefreshCw, ImageOff } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';

export interface Scene {
  sceneIndex: number;
  title: string;
  description: string;
  imagePrompt: string;
  imageUrl?: string;
  status: 'pending' | 'generating' | 'done' | 'failed';
  progress?: number;
}

interface SceneCardProps {
  scene: Scene;
  onPromptChange?: (prompt: string) => void;
  onGenerate: () => void;
}

export default function SceneCard({ scene, onPromptChange, onGenerate }: SceneCardProps) {
  const [editing, setEditing] = useState(false);

  return (
    <Card className="overflow-hidden">
      {/* Image section — always at the top */}
      <div className="relative w-full aspect-video bg-dark-700">
        {scene.status === 'done' && scene.imageUrl ? (
          <>
            <img
              src={scene.imageUrl}
              alt={scene.title}
              className="w-full h-full object-cover"
            />
            {/* Counter label overlay */}
            <span className="absolute top-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded">
              Scene {scene.sceneIndex + 1}
            </span>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-dark-500">
            {scene.status === 'generating' ? (
              <>
                <Sparkles className="h-6 w-6 animate-pulse text-primary-400" />
                <span className="text-xs">Generating…</span>
              </>
            ) : (
              <>
                <ImageOff className="h-6 w-6" />
                <span className="text-xs">No image yet</span>
              </>
            )}
            {/* Counter label for non-done states */}
            <span className="absolute top-2 left-2 bg-black/60 text-white text-xs font-bold px-2 py-0.5 rounded">
              Scene {scene.sceneIndex + 1}
            </span>
          </div>
        )}
      </div>

      {/* Progress bar for generating state */}
      {scene.status === 'generating' && (
        <ProgressBar progress={scene.progress ?? 0} size="sm" />
      )}

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-1">
          <h4 className="text-sm font-semibold">{scene.title}</h4>
          <Badge
            variant={
              scene.status === 'done' ? 'success' :
              scene.status === 'failed' ? 'danger' :
              scene.status === 'generating' ? 'warning' : 'default'
            }
          >
            {scene.status}
          </Badge>
        </div>

        <p className="text-xs text-dark-300 mb-3">{scene.description}</p>

        {onPromptChange && editing ? (
          <textarea
            value={scene.imagePrompt}
            onChange={(e) => onPromptChange(e.target.value)}
            onBlur={() => setEditing(false)}
            rows={3}
            className="w-full rounded-lg bg-dark-800 border border-dark-500 px-3 py-2 text-xs text-dark-50 focus:border-primary-500 focus:outline-none resize-none mb-3"
            autoFocus
          />
        ) : (
          <p
            className={`text-xs text-dark-200 bg-dark-800 rounded-lg px-3 py-2 mb-3 ${onPromptChange ? 'cursor-pointer hover:bg-dark-750' : ''}`}
            onClick={() => onPromptChange && setEditing(true)}
            title={onPromptChange ? 'Click to edit prompt' : undefined}
          >
            {scene.imagePrompt}
          </p>
        )}

        <div className="flex gap-2">
          {(scene.status === 'pending' || scene.status === 'failed') && (
            <Button size="sm" onClick={onGenerate}>
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              Generate Image
            </Button>
          )}
          {scene.status === 'done' && (
            <Button size="sm" variant="outline" onClick={onGenerate}>
              <RefreshCw className="h-3.5 w-3.5 mr-1" />
              Regenerate
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
