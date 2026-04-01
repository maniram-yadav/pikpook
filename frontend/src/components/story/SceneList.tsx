'use client';

import SceneCard, { type Scene } from './SceneCard';

interface SceneListProps {
  scenes: Scene[];
  onPromptChange: (index: number, prompt: string) => void;
  onGenerateScene: (index: number) => void;
}

export default function SceneList({ scenes, onPromptChange, onGenerateScene }: SceneListProps) {
  if (scenes.length === 0) return null;

  return (
    <div className="space-y-4">
      {scenes.map((scene, i) => (
        <SceneCard
          key={scene.sceneIndex}
          scene={scene}
          onPromptChange={(prompt) => onPromptChange(i, prompt)}
          onGenerate={() => onGenerateScene(i)}
        />
      ))}
    </div>
  );
}
