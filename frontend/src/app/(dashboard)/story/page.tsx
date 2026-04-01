'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { storySchema, type StoryFormData } from '@/lib/validators/story.schema';
import apiClient from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';
import PageWrapper from '@/components/layout/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import StoryInput from '@/components/story/StoryInput';
import SceneList from '@/components/story/SceneList';
import StoryGallery from '@/components/story/StoryGallery';
import MyStoriesList from '@/components/story/MyStoriesList';
import type { Scene } from '@/components/story/SceneCard';
import { useSceneGeneration } from '@/hooks/useSceneGeneration';

export default function StoryPage() {
  const { addToast } = useToast();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [analysing, setAnalysing] = useState(false);
  const [storyId, setStoryId] = useState<string>('');
  const { generateScene } = useSceneGeneration();

  const { control, handleSubmit, formState: { errors } } = useForm<StoryFormData>({
    resolver: zodResolver(storySchema),
    defaultValues: { storyText: '', title: '' },
  });

  const onAnalyse = async (data: StoryFormData) => {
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
        addToast(`Extracted ${resp.data.scenes.length} scenes`, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Story analysis failed', 'error');
    } finally {
      setAnalysing(false);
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

  const handleGenerateAll = async () => {
    const pending = scenes.filter((s) => s.status === 'pending' || s.status === 'failed');
    for (const scene of pending) {
      const idx = scenes.findIndex((s) => s.sceneIndex === scene.sceneIndex);
      await handleGenerateScene(idx);
    }
  };

  return (
    <PageWrapper title="Story Mode" description="Paste a story and AI generates scene-by-scene illustrations.">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input */}
        <div>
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

        {/* Scenes */}
        <div>
          {scenes.length > 0 && (
            <div className="mb-4 flex justify-end">
              <Button onClick={handleGenerateAll} size="sm">
                Generate All Scenes
              </Button>
            </div>
          )}
          <SceneList
            scenes={scenes}
            onPromptChange={handlePromptChange}
            onGenerateScene={handleGenerateScene}
          />
        </div>
      </div>

      <StoryGallery scenes={scenes} />

      <div className="mt-10">
        <h2 className="text-lg font-semibold mb-4">My Stories</h2>
        <MyStoriesList />
      </div>
    </PageWrapper>
  );
}
