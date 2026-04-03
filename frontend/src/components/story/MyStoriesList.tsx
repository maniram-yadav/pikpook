'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronDown, ChevronUp, BookOpen, Settings2 } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import SceneCard, { type Scene } from './SceneCard';
import StoryImageConfig, { DEFAULT_IMAGE_CONFIG, type ImageConfig } from './StoryImageConfig';
import { useSceneGeneration } from '@/hooks/useSceneGeneration';

interface Story {
  _id: string;
  title: string;
  scenes: Scene[];
  createdAt: string;
  imageConfig?: ImageConfig;
}

interface StoryItemProps {
  story: Story;
}

function StoryItem({ story }: StoryItemProps) {
  const [open, setOpen] = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [scenes, setScenes] = useState<Scene[]>(story.scenes);
  const [imageConfig, setImageConfig] = useState<ImageConfig>(story.imageConfig ?? DEFAULT_IMAGE_CONFIG);
  const [savingConfig, setSavingConfig] = useState(false);
  const { generateScene } = useSceneGeneration();

  const handleConfigChange = useCallback(
    async (config: ImageConfig) => {
      setImageConfig(config);
      setSavingConfig(true);
      try {
        await apiClient.patch(`/api/story/${story._id}/config`, config);
      } finally {
        setSavingConfig(false);
      }
    },
    [story._id],
  );

  const handleGenerate = useCallback(
    (sceneIndex: number) => {
      setScenes((prev) =>
        prev.map((s) => (s.sceneIndex === sceneIndex ? { ...s, status: 'generating', progress: 0 } : s)),
      );

      generateScene(story._id, sceneIndex, {
        onProgress: (progress) =>
          setScenes((prev) =>
            prev.map((s) => (s.sceneIndex === sceneIndex ? { ...s, progress } : s)),
          ),
        onDone: (imageUrl) =>
          setScenes((prev) =>
            prev.map((s) =>
              s.sceneIndex === sceneIndex ? { ...s, status: 'done', imageUrl, progress: 100 } : s,
            ),
          ),
        onFailed: () =>
          setScenes((prev) =>
            prev.map((s) => (s.sceneIndex === sceneIndex ? { ...s, status: 'failed' } : s)),
          ),
      });
    },
    [story._id, generateScene],
  );

  const doneCount = scenes.filter((s) => s.status === 'done').length;

  return (
    <Card className="overflow-hidden">
      <button
        className="w-full flex items-center justify-between p-4 hover:bg-dark-750 transition-colors text-left"
        onClick={() => setOpen((o) => !o)}
      >
        <div className="flex items-center gap-3">
          <BookOpen className="h-4 w-4 text-primary-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold">{story.title}</p>
            <p className="text-xs text-dark-400 mt-0.5">
              {new Date(story.createdAt).toLocaleDateString()} &middot; {scenes.length} scenes
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Badge variant="success">{doneCount}/{scenes.length} done</Badge>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setConfigOpen((o) => !o); }}
            className="p-1 rounded hover:bg-dark-600 transition-colors"
            title="Image settings"
          >
            <Settings2 className={`h-4 w-4 ${configOpen ? 'text-primary-400' : 'text-dark-400'}`} />
          </button>
          {open ? <ChevronUp className="h-4 w-4 text-dark-400" /> : <ChevronDown className="h-4 w-4 text-dark-400" />}
        </div>
      </button>

      {configOpen && (
        <div className="border-t border-dark-600 px-4 py-4 bg-dark-800">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-dark-200">Image Settings — applied to all scenes</p>
            {savingConfig && <span className="text-xs text-dark-400">Saving…</span>}
          </div>
          <StoryImageConfig config={imageConfig} onChange={handleConfigChange} />
        </div>
      )}

      {open && (
        <div className="border-t border-dark-600 p-4 space-y-4">
          {[...scenes]
            .sort((a, b) => a.sceneIndex - b.sceneIndex)
            .map((scene) => (
              <SceneCard
                key={scene.sceneIndex}
                scene={scene}
                onGenerate={() => handleGenerate(scene.sceneIndex)}
              />
            ))}
        </div>
      )}
    </Card>
  );
}

export default function MyStoriesList() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/api/story?limit=50')
      .then(({ data }) => {
        if (data.success) setStories(data.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Spinner size="md" />
      </div>
    );
  }

  if (stories.length === 0) {
    return (
      <p className="text-sm text-dark-400 text-center py-8">
        No stories yet. Paste a story above to get started.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {stories.map((story) => (
        <StoryItem key={story._id} story={story} />
      ))}
    </div>
  );
}
