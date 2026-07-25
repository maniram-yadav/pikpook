'use client';

import { useState, useCallback } from 'react';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';
import type { Scene } from '@/components/story/SceneCard';

export function useStory() {
  const [storyId, setStoryId] = useState<string>('');
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [analysing, setAnalysing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyseStory = useCallback(async (storyText: string, title?: string, maxScenes?: number) => {
    if (!hasSufficientBalance()) return [];
    setAnalysing(true);
    setError(null);
    try {
      const { data } = await apiClient.post('/api/story/analyse', {
        storyText,
        title,
        maxScenes,
      });

      if (data.success) {
        setStoryId(data.data._id);
        const parsed: Scene[] = data.data.scenes.map((s: any) => ({
          ...s,
          status: 'pending',
          progress: 0,
        }));
        setScenes(parsed);
        return parsed;
      }
      return [];
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Story analysis failed');
      return [];
    } finally {
      setAnalysing(false);
    }
  }, []);

  const updateScenePrompt = useCallback((index: number, prompt: string) => {
    setScenes((prev) =>
      prev.map((s, i) => (i === index ? { ...s, imagePrompt: prompt } : s)),
    );
  }, []);

  const generateScene = useCallback(
    async (sceneIndex: number, params: { model: string; style?: string }) => {
      if (!storyId) return;
      const idx = scenes.findIndex((s) => s.sceneIndex === sceneIndex);
      if (idx === -1) return;

      setScenes((prev) =>
        prev.map((s, i) => (i === idx ? { ...s, status: 'generating', progress: 0 } : s)),
      );

      try {
        const { data } = await apiClient.post(
          `/api/story/${storyId}/scenes/${sceneIndex}/generate`,
          params,
        );

        if (data.success) {
          setScenes((prev) =>
            prev.map((s, i) =>
              i === idx ? { ...s, status: 'done', imageUrl: data.data.imageUrl, progress: 100 } : s,
            ),
          );
        }
      } catch {
        setScenes((prev) =>
          prev.map((s, i) => (i === idx ? { ...s, status: 'failed' } : s)),
        );
      }
    },
    [storyId, scenes],
  );

  return {
    storyId,
    scenes,
    analysing,
    error,
    analyseStory,
    updateScenePrompt,
    generateScene,
  };
}
