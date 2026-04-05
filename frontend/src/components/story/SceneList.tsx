'use client';

import SceneCard, { type Scene } from './SceneCard';

interface SceneListProps {
  scenes: Scene[];
  storyId?: string;
  onPromptChange: (index: number, prompt: string) => void;
  onGenerateScene: (index: number) => void;
}

export default function SceneList({ scenes, storyId, onPromptChange, onGenerateScene }: SceneListProps) {
  if (scenes.length === 0) return null;

  const sorted = [...scenes].sort((a, b) => a.sceneIndex - b.sceneIndex);

  return (
    <div className="space-y-4">
      {sorted.map((scene) => (
        <SceneCard
          key={scene.sceneIndex}
          scene={scene}
          storyId={storyId}
          onPromptChange={(prompt) => onPromptChange(scenes.indexOf(scene), prompt)}
          onGenerate={() => onGenerateScene(scenes.indexOf(scene))}
        />
      ))}
    </div>
  );
}
