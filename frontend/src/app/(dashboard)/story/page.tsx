'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { storySchema, type StoryFormData } from '@/lib/validators/story.schema';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';
import { useToast } from '@/providers/ToastProvider';
import PageWrapper from '@/components/layout/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import StoryInput from '@/components/story/StoryInput';
import SceneList from '@/components/story/SceneList';
import StoryGallery from '@/components/story/StoryGallery';
import MyStoriesList from '@/components/story/MyStoriesList';
import StoryImageConfig, { DEFAULT_IMAGE_CONFIG, type ImageConfig } from '@/components/story/StoryImageConfig';
import StoryAudioModal from '@/components/story/StoryAudioModal';
import type { Scene } from '@/components/story/SceneCard';
import { useSceneGeneration } from '@/hooks/useSceneGeneration';
import { useStoryAudioPolling } from '@/hooks/useStoryAudioPolling';
import { useStoryImagePolling } from '@/hooks/useStoryImagePolling';
import { Mic, Images } from 'lucide-react';

export default function StoryPage() {
  const { addToast } = useToast();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [analysing, setAnalysing] = useState(false);
  const [storyId, setStoryId] = useState<string>('');
  const [imageConfig, setImageConfig] = useState<ImageConfig>(DEFAULT_IMAGE_CONFIG);
  const [savingConfig, setSavingConfig] = useState(false);
  const [storyAudioModalOpen, setStoryAudioModalOpen] = useState(false);
  const [generatingAllImages, setGeneratingAllImages] = useState(false);
  const { generateScene } = useSceneGeneration();
  const { startPolling: startAudioPolling } = useStoryAudioPolling();
  const { startPolling: startImagePolling } = useStoryImagePolling();

  const { control, handleSubmit, formState: { errors } } = useForm<StoryFormData>({
    resolver: zodResolver(storySchema),
    defaultValues: { storyText: '', title: '' },
  });

  const onAnalyse = async (data: StoryFormData) => {
    if (!hasSufficientBalance()) return;
    setAnalysing(true);
    try {
      const { data: resp } = await apiClient.post('/api/story/analyse', {
        storyText: data.storyText,
        title: data.title,
        maxScenes: data.maxScenes,
      });
      if (resp.success) {
        setStoryId(resp.data._id);
        setScenes(
          resp.data.scenes.map((s: any) => ({
            ...s,
            status: 'pending',
            progress: 0,
          })),
        );
        // Apply current config to the newly created story
        await apiClient.patch(`/api/story/${resp.data._id}/config`, imageConfig);
        addToast(`Extracted ${resp.data.scenes.length} scenes`, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Story analysis failed', 'error');
    } finally {
      setAnalysing(false);
    }
  };

  const handleConfigChange = async (config: ImageConfig) => {
    setImageConfig(config);
    if (!storyId) return;
    setSavingConfig(true);
    try {
      await apiClient.patch(`/api/story/${storyId}/config`, config);
    } catch {
      addToast('Failed to save image config', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const handlePromptChange = (index: number, prompt: string) => {
    setScenes((prev) =>
      prev.map((s, i) => (i === index ? { ...s, imagePrompt: prompt } : s)),
    );
  };

  const handleGenerateScene = (index: number) => {
    const scene = scenes[index];
    setScenes((prev) =>
      prev.map((s, i) => (i === index ? { ...s, status: 'generating', progress: 0 } : s)),
    );
    generateScene(storyId, scene.sceneIndex, {
      onProgress: (progress) =>
        setScenes((prev) =>
          prev.map((s, i) => (i === index ? { ...s, progress } : s)),
        ),
      onDone: (imageUrl) =>
        setScenes((prev) =>
          prev.map((s, i) =>
            i === index ? { ...s, status: 'done', imageUrl, progress: 100 } : s,
          ),
        ),
      onFailed: () => {
        setScenes((prev) =>
          prev.map((s, i) => (i === index ? { ...s, status: 'failed' } : s)),
        );
        addToast('Scene generation failed', 'error');
      },
    });
  };

  const handleGenerateAll = () => {
    const pending = scenes.filter((s) => s.status === 'pending' || s.status === 'failed');
    for (const scene of pending) {
      const idx = scenes.findIndex((s) => s.sceneIndex === scene.sceneIndex);
      handleGenerateScene(idx);
    }
  };

  const handleGenerateAllImages = async () => {
    if (!storyId || generatingAllImages) return;
    setGeneratingAllImages(true);
    try {
      const { data } = await apiClient.post(`/api/story/${storyId}/scenes/images`);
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

        addToast(`Queued image generation for ${results.length} scene(s)`, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Failed to queue image generation', 'error');
    } finally {
      setGeneratingAllImages(false);
    }
  };

  const handleStoryAudioQueued = (results: { sceneIndex: number; jobId: string; identifier: string }[]) => {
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
  };

  return (
    <PageWrapper title="Story Mode" description="Paste a story and AI generates scene-by-scene illustrations.">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input */}
        <div className="lg:col-span-2">
          <Card className="p-6">
            <form onSubmit={handleSubmit(onAnalyse)} className="space-y-4">
              <Controller
                name="title"
                control={control}
                render={({ field }) => (
                  <Input
                    label="Story Title (optional)"
                    placeholder="Give your story a title"
                    {...field}
                  />
                )}
              />
              <Controller
                name="storyText"
                control={control}
                render={({ field }) => (
                  <StoryInput
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.storyText?.message}
                  />
                )}
              />
              <Button type="submit" className="w-full" loading={analysing}>
                Analyse Story
              </Button>
            </form>
          </Card>
        </div>

        {/* Image Config */}
        <div>
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold">Image Settings</h3>
              {savingConfig && (
                <span className="text-xs text-dark-400">Saving…</span>
              )}
            </div>
            <p className="text-xs text-dark-400 mb-4">
              Applied to all scenes in this story.
            </p>
            <StoryImageConfig config={imageConfig} onChange={handleConfigChange} />
          </Card>
        </div>
      </div>

      {/* Scenes */}
      {scenes.length > 0 && (
        <div className="mt-6">
          <div className="mb-4 flex justify-end gap-2">
            <Button onClick={handleGenerateAll} size="sm">
              Generate All Scenes
            </Button>
            <Button onClick={handleGenerateAllImages} size="sm" variant="outline" loading={generatingAllImages}>
              <Images className="h-3.5 w-3.5 mr-1" />
              Generate Scenes Images
            </Button>
            <Button onClick={() => setStoryAudioModalOpen(true)} size="sm" variant="outline">
              <Mic className="h-3.5 w-3.5 mr-1" />
              Generate Scenes Audio
            </Button>
          </div>
          <SceneList
            scenes={scenes}
            storyId={storyId}
            onPromptChange={handlePromptChange}
            onGenerateScene={handleGenerateScene}
          />
        </div>
      )}

      {storyAudioModalOpen && storyId && (
        <StoryAudioModal
          storyId={storyId}
          onClose={() => setStoryAudioModalOpen(false)}
          onQueued={handleStoryAudioQueued}
        />
      )}

      <StoryGallery scenes={scenes} />

      <div className="mt-10">
        <h2 className="text-lg font-semibold mb-4">My Stories</h2>
        <MyStoriesList />
      </div>
    </PageWrapper>
  );
}
