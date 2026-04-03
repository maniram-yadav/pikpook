'use client';

import type { Scene } from './SceneCard';
import { Card } from '@/components/ui/Card';

interface StoryGalleryProps {
  scenes: Scene[];
}

export default function StoryGallery({ scenes }: StoryGalleryProps) {
  const completedScenes = scenes.filter((s) => s.status === 'done' && s.imageUrl);

  if (completedScenes.length === 0) return null;

  return (
    <div className="mt-8">
      <h3 className="text-lg font-semibold mb-4">Story Gallery</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {completedScenes.map((scene) => (
          <Card key={scene.sceneIndex} className="overflow-hidden">
            <img
              src={scene.imageUrl!}
              alt={scene.title}
              className="w-full aspect-video object-cover"
            />
            <div className="p-3">
              <p className="text-xs font-medium">Scene {scene.sceneIndex}: {scene.title}</p>
              <p className="text-[10px] text-dark-300 mt-1">{scene.description}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
