'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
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
  onPromptChange: (prompt: string) => void;
  onGenerate: () => void;
}

export default function SceneCard({ scene, onPromptChange, onGenerate }: SceneCardProps) {
  const [editing, setEditing] = useState(false);

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between mb-2">
        <div>
          <Badge variant="default">Scene {scene.sceneIndex}</Badge>
          <h4 className="text-sm font-semibold mt-1">{scene.title}</h4>
        </div>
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

      {editing ? (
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
          className="text-xs text-dark-200 bg-dark-800 rounded-lg px-3 py-2 mb-3 cursor-pointer hover:bg-dark-750"
          onClick={() => setEditing(true)}
          title="Click to edit"
        >
          {scene.imagePrompt}
        </p>
      )}

      {scene.status === 'generating' && scene.progress !== undefined && (
        <ProgressBar progress={scene.progress} size="sm" className="mb-3" />
      )}

      {scene.status === 'done' && scene.imageUrl && (
        <img
          src={scene.imageUrl}
          alt={scene.title}
          className="w-full rounded-lg mb-3 aspect-video object-cover"
        />
      )}

      {(scene.status === 'pending' || scene.status === 'failed') && (
        <Button size="sm" onClick={onGenerate}>
          <Sparkles className="h-3.5 w-3.5 mr-1" />
          Generate Image
        </Button>
      )}
    </Card>
  );
}
