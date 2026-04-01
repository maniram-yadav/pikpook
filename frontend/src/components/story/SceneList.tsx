'use client';

import SceneCard, { type Scene } from './SceneCard';

interface SceneListProps {
  scenes: Scene[];
  onPromptChange: (index: number, prompt: string) => void;
  onGenerateScene: (index: number) => void;
}

export default function SceneList({ scenes, onPromptChange, onGenerateScene }: SceneListProps) {
  if (scenes.length === 0) return null;

  const sorted = [...scenes].sort((a, b) => a.sceneIndex - b.sceneIndex);

  return (
    <div className="space-y-4">
      {sorted.map((scene) => (
        <SceneCard
          key={scene.sceneIndex}
          scene={scene}
          onPromptChange={(prompt) => onPromptChange(scenes.indexOf(scene), prompt)}
          onGenerate={() => onGenerateScene(scenes.indexOf(scene))}
        />
      ))}
    </div>
  );
}
