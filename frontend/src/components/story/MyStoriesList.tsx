'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronDown, ChevronUp, BookOpen, Settings2, Copy, Check, Pencil, Trash2, Mic, Images, Film } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import SceneCard, { type Scene } from './SceneCard';
import StoryImageConfig, { DEFAULT_IMAGE_CONFIG, type ImageConfig } from './StoryImageConfig';
import StoryAudioModal from './StoryAudioModal';
import StoryVideoPanel from './StoryVideoPanel';
import { useSceneGeneration } from '@/hooks/useSceneGeneration';
import { useStoryAudioPolling } from '@/hooks/useStoryAudioPolling';
import { useStoryImagePolling } from '@/hooks/useStoryImagePolling';
import { useStoryMergePolling } from '@/hooks/useStoryMergePolling';

interface Story {
  _id: string;
  title: string;
  rawText: string;
  scenes: Scene[];
  createdAt: string;
  imageConfig?: ImageConfig;
  storyVideoJobId?: string | null;
  storyVideoStatus?: string | null;
  storyVideoUrl?: string | null;
  storyVideoProgress?: number;
}

interface StoryItemProps {
  story: Story;
  onDeleted: (storyId: string) => void;
  onTitleChanged: (storyId: string, title: string) => void;
}

function StoryItem({ story, onDeleted, onTitleChanged }: StoryItemProps) {
  const [open, setOpen]           = useState(false);
  const [configOpen, setConfigOpen] = useState(false);
  const [rawOpen, setRawOpen]     = useState(false);
  const [scenes, setScenes]       = useState<Scene[]>(story.scenes);
  const [imageConfig, setImageConfig] = useState<ImageConfig>(story.imageConfig ?? DEFAULT_IMAGE_CONFIG);
  const [savingConfig, setSavingConfig] = useState(false);
  const [copied, setCopied]       = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft]     = useState(story.title);
  const [savingTitle, setSavingTitle]   = useState(false);
  const [deleting, setDeleting]         = useState(false);
  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const [generatingAllImages, setGeneratingAllImages] = useState(false);
  const [mergingAllScenes, setMergingAllScenes] = useState(false);
  const { generateScene }         = useSceneGeneration();
  const { startPolling: startAudioPolling } = useStoryAudioPolling();
  const { startPolling: startImagePolling } = useStoryImagePolling();
  const { startPolling: startMergePolling } = useStoryMergePolling();

  const handleCopy = () => {
    if (!story.rawText) return;
    navigator.clipboard.writeText(story.rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSaveTitle = async () => {
    const next = titleDraft.trim();
    if (!next || next === story.title) {
      setEditingTitle(false);
      setTitleDraft(story.title);
      return;
    }
    setSavingTitle(true);
    try {
      await apiClient.patch(`/api/story/${story._id}/title`, { title: next });
      onTitleChanged(story._id, next);
      setEditingTitle(false);
    } catch {
      setTitleDraft(story.title);
    } finally {
      setSavingTitle(false);
    }
  };

  const handleDelete = async () => {
    alert("Delete is temporarily disabled.");
    return;
    if (!window.confirm(`Delete "${story.title}" and all its images, audio, and videos? This cannot be undone.`)) {
      return;
    }
    setDeleting(true);
    try {
      // await apiClient.delete(`/api/story/${story._id}`);
      // onDeleted(story._id);
    } catch {
      setDeleting(false);
    }
  };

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

  const handleCancelGenerate = useCallback(
    async (sceneIndex: number) => {
      try {
        await apiClient.delete(`/api/story/${story._id}/scenes/${sceneIndex}/generate`);
      } catch {
        // ignore — we'll still reset UI optimistically
      }
      setScenes((prev) =>
        prev.map((s) =>
          s.sceneIndex === sceneIndex ? { ...s, status: 'pending', progress: 0 } : s,
        ),
      );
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
            prev.map((s) => {
              if (s.sceneIndex !== sceneIndex) return s;
              const newImages = [...(s.images ?? []), imageUrl];
              return { ...s, status: 'done', imageUrl, images: newImages, progress: 100 };
            }),
          ),
        onFailed: () =>
          setScenes((prev) =>
            prev.map((s) => (s.sceneIndex === sceneIndex ? { ...s, status: 'failed' } : s)),
          ),
      });
    },
    [story._id, generateScene],
  );

  const handleGenerateAllImages = useCallback(async () => {
    if (generatingAllImages) return;
    setGeneratingAllImages(true);
    try {
      const { data } = await apiClient.post(`/api/story/${story._id}/scenes/images`);
      if (data.success) {
        const results = data.data as { sceneIndex: number; jobId: string }[];
        setScenes((prev) =>
          prev.map((s) => {
            const match = results.find((r) => r.sceneIndex === s.sceneIndex);
            if (!match) return s;
            return { ...s, status: 'generating', progress: 0 };
          }),
        );

        startImagePolling(results, {
          onUpdate: (sceneIndex, status, imageUrl, progress) => {
            setScenes((prev) =>
              prev.map((s) => {
                if (s.sceneIndex !== sceneIndex) return s;
                if (status === 'done' && imageUrl) {
                  const newImages = [...(s.images ?? []), imageUrl];
                  return { ...s, status: 'done', imageUrl, images: newImages, progress: 100 };
                }
                if (status === 'failed') return { ...s, status: 'failed', progress: 0 };
                return { ...s, progress };
              }),
            );
          },
        });
      }
    } finally {
      setGeneratingAllImages(false);
    }
  }, [story._id, generatingAllImages, startImagePolling]);

  const handleMergeAllScenes = useCallback(async () => {
    if (mergingAllScenes) return;
    setMergingAllScenes(true);
    try {
      const { data } = await apiClient.post(`/api/story/${story._id}/scenes/merge`, { effect: 'none' });
      if (data.success) {
        const results = data.data as { sceneIndex: number; mergeJobId: string }[];
        setScenes((prev) =>
          prev.map((s) => {
            const match = results.find((r) => r.sceneIndex === s.sceneIndex);
            if (!match) return s;
            return { ...s, mergeJobId: match.mergeJobId, mergeStatus: 'queued', mergeVideoUrl: undefined };
          }),
        );

        startMergePolling(results, {
          onUpdate: (sceneIndex, status, videoUrl, _progress) => {
            setScenes((prev) =>
              prev.map((s) =>
                s.sceneIndex === sceneIndex
                  ? { ...s, mergeStatus: status, mergeVideoUrl: videoUrl ?? s.mergeVideoUrl }
                  : s,
              ),
            );
          },
        });
      }
    } catch { /* toast handled by apiClient interceptor */ }
    finally { setMergingAllScenes(false); }
  }, [story._id, mergingAllScenes, startMergePolling]);

  const handleStoryAudioQueued = useCallback(
    (results: { sceneIndex: number; jobId: string; identifier: string }[]) => {
      setScenes((prev) =>
        prev.map((s) => {
          const match = results.find((r) => r.sceneIndex === s.sceneIndex);
          if (!match) return s;
          return { ...s, audioJobId: match.jobId, audioStatus: 'queued', audioUrl: undefined, audioProgress: 0 };
        }),
      );

      startAudioPolling(
        results.map((r) => ({ sceneIndex: r.sceneIndex, jobId: r.jobId })),
        {
          onUpdate: (sceneIndex, status, audioUrl, progress) => {
            setScenes((prev) =>
              prev.map((s) =>
                s.sceneIndex === sceneIndex
                  ? { ...s, audioStatus: status, audioUrl: audioUrl ?? s.audioUrl, audioProgress: progress }
                  : s,
              ),
            );
          },
        },
      );
    },
    [startAudioPolling],
  );

  const doneCount         = scenes.filter((s) => s.status === 'done').length;
  const mergedSceneCount  = scenes.filter((s) => s.mergeStatus === 'done').length;

  return (
    <Card className="overflow-hidden">
      {/* Story header row */}
      <div className="w-full flex items-center justify-between p-4 hover:bg-dark-750 transition-colors">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            className="shrink-0"
            onClick={() => setOpen((o) => !o)}
            title={open ? 'Collapse' : 'Expand'}
          >
            <BookOpen className="h-4 w-4 text-primary-400" />
          </button>
          <div className="min-w-0 flex-1">
            {editingTitle ? (
              <input
                type="text"
                value={titleDraft}
                autoFocus
                disabled={savingTitle}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); handleSaveTitle(); }
                  if (e.key === 'Escape') { setEditingTitle(false); setTitleDraft(story.title); }
                }}
                className="w-full bg-dark-800 border border-dark-500 rounded px-2 py-1 text-sm font-semibold text-dark-50 focus:border-primary-500 focus:outline-none"
                maxLength={200}
              />
            ) : (
              <button
                className="block w-full text-left"
                onClick={() => setOpen((o) => !o)}
              >
                <p className="text-sm font-semibold truncate">{story.title}</p>
                <p className="text-xs text-dark-400 mt-0.5">
                  {new Date(story.createdAt).toLocaleDateString()} &middot; {scenes.length} scenes
                </p>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-3">
          <Badge variant="success">{doneCount}/{scenes.length} done</Badge>

          {/* Edit title */}
          {!editingTitle && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setTitleDraft(story.title); setEditingTitle(true); }}
              className="p-1.5 rounded hover:bg-dark-600 transition-colors"
              title="Rename story"
            >
              <Pencil className="h-4 w-4 text-dark-400 hover:text-dark-100" />
            </button>
          )}

          {/* Delete story */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); handleDelete(); }}
            disabled={deleting}
            className=" hidden p-1.5 rounded hover:bg-red-900/40 transition-colors disabled:opacity-50 disabled"
            title="Delete story and all resources"
          >
            <Trash2 className="h-4 w-4 text-red-400 hover:text-red-300" />
          </button>

          {/* Copy story text */}
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 rounded hover:bg-dark-600 transition-colors"
            title="Copy full story text"
          >
            {copied
              ? <Check className="h-4 w-4 text-green-400" />
              : <Copy  className="h-4 w-4 text-dark-400 hover:text-dark-100" />
            }
          </button>

          {/* Image settings toggle */}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setConfigOpen((o) => !o); }}
            className="p-1.5 rounded hover:bg-dark-600 transition-colors"
            title="Image settings"
          >
            <Settings2 className={`h-4 w-4 ${configOpen ? 'text-primary-400' : 'text-dark-400'}`} />
          </button>

          <button onClick={() => setOpen((o) => !o)} className="p-1.5">
            {open ? <ChevronUp className="h-4 w-4 text-dark-400" /> : <ChevronDown className="h-4 w-4 text-dark-400" />}
          </button>
        </div>
      </div>

      {/* Image config panel */}
      {configOpen && (
        <div className="border-t border-dark-600 px-4 py-4 bg-slate-100">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-dark-200">Image Settings — applied to all scenes</p>
            {savingConfig && <span className="text-xs text-dark-400">Saving…</span>}
          </div>
          <StoryImageConfig config={imageConfig} onChange={handleConfigChange} />
        </div>
      )}

      {/* Scenes */}
      {open && (
        <>
          {/* Original story (collapsible) */}
          {story.rawText && (
            <div className="border-t border-dark-600 bg-cyan-100">
              <button
                type="button"
                onClick={() => setRawOpen((o) => !o)}
                className="w-full flex items-center justify-between px-4 py-2 hover:bg-dark-750 transition-colors"
              >
                <span className="text-xs font-semibold text-blue-800 font-bold underline">
                  Original story
                </span>
                {rawOpen
                  ? <ChevronUp   className="h-4 w-4 text-dark-400" />
                  : <ChevronDown className="h-4 w-4 text-dark-400" />}
              </button>
              {rawOpen && (
                <div className="px-4 pb-4">
                  <p className="text-sm text-dark-800 whitespace-pre-wrap leading-relaxed">
                    {story.rawText}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="border-t border-dark-600 p-4 space-y-4">
            <div className="flex justify-end gap-2">
              <Button onClick={handleGenerateAllImages} size="sm" variant="outline" loading={generatingAllImages}>
                <Images className="h-3.5 w-3.5 mr-1" />
                Generate Scenes Images
              </Button>
              <Button onClick={() => setAudioModalOpen(true)} size="sm" variant="outline">
                <Mic className="h-3.5 w-3.5 mr-1" />
                Generate Scenes Audio
              </Button>
              <Button onClick={handleMergeAllScenes} size="sm" variant="outline" loading={mergingAllScenes}>
                <Film className="h-3.5 w-3.5 mr-1" />
                Merge Scenes
              </Button>
            </div>
            {[...scenes]
              .sort((a, b) => a.sceneIndex - b.sceneIndex)
              .map((scene) => (
                <SceneCard
                  key={scene.sceneIndex}
                  scene={scene}
                  storyId={story._id}
                  onGenerate={() => handleGenerate(scene.sceneIndex)}
                  onCancelGenerate={() => handleCancelGenerate(scene.sceneIndex)}
                  onPromptChange={(imagePrompt) =>
                    setScenes((prev) =>
                      prev.map((s) =>
                        s.sceneIndex === scene.sceneIndex ? { ...s, imagePrompt } : s,
                      ),
                    )
                  }
                  onDescriptionChange={(description) =>
                    setScenes((prev) =>
                      prev.map((s) =>
                        s.sceneIndex === scene.sceneIndex ? { ...s, description } : s,
                      ),
                    )
                  }
                  onImageDeleted={(imageIndex) =>
                    setScenes((prev) =>
                      prev.map((s) => {
                        if (s.sceneIndex !== scene.sceneIndex) return s;
                        const newImages = (s.images ?? []).filter((_, i) => i !== imageIndex);
                        return {
                          ...s,
                          images: newImages,
                          imageUrl: newImages.length > 0 ? newImages[newImages.length - 1] : undefined,
                          status: newImages.length > 0 ? s.status : 'pending',
                        };
                      }),
                    )
                  }
                />
              ))}
          </div>

          {/* Story-level video merge panel */}
          <StoryVideoPanel
            storyId={story._id}
            mergedSceneCount={mergedSceneCount}
            initialJobId={story.storyVideoJobId}
            initialStatus={story.storyVideoStatus}
            initialVideoUrl={story.storyVideoUrl}
            initialProgress={story.storyVideoProgress}
          />
        </>
      )}

      {audioModalOpen && (
        <StoryAudioModal
          storyId={story._id}
          onClose={() => setAudioModalOpen(false)}
          onQueued={handleStoryAudioQueued}
        />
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
        <StoryItem
          key={story._id}
          story={story}
          onDeleted={(id) => setStories((prev) => prev.filter((s) => s._id !== id))}
          onTitleChanged={(id, title) =>
            setStories((prev) => prev.map((s) => (s._id === id ? { ...s, title } : s)))
          }
        />
      ))}
    </div>
  );
}
