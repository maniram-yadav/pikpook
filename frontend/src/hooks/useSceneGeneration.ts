'use client';

import { useCallback } from 'react';
import apiClient from '@/lib/apiClient';
import { POLL_INTERVAL_MS } from '@/lib/config';
import type { ImageConfig } from '@/components/story/StoryImageConfig';

interface SceneGenerationCallbacks {
  onProgress: (progress: number) => void;
  onDone: (imageUrl: string) => void;
  onFailed: () => void;
}
const MAX_POLLS = 150; // 5 minutes max

export function useSceneGeneration() {
  const generateScene = useCallback(
    async (storyId: string, sceneIndex: number, callbacks: SceneGenerationCallbacks, config?: ImageConfig) => {
      const { onProgress, onDone, onFailed } = callbacks;

      try {
        const { data: resp } = await apiClient.post(
          `/api/story/${storyId}/scenes/${sceneIndex}/generate`,
          config ?? {},
        );

        if (!resp.success) { onFailed(); return; }

        const jobId = resp.data.jobId;
        let polls = 0;

        const poll = async () => {
          if (polls++ >= MAX_POLLS) { onFailed(); return; }

          try {
            const { data } = await apiClient.get(`/api/image/jobs/${jobId}`);
            const job = data.data;

            if (job.status === 'done') {
              onDone(job.imageUrl);
            } else if (job.status === 'failed' || job.status === 'cancelled') {
              onFailed();
            } else {
              if (job.progress !== undefined) onProgress(job.progress);
              setTimeout(poll, POLL_INTERVAL_MS);
            }
          } catch {
            onFailed();
          }
        };

        setTimeout(poll, POLL_INTERVAL_MS);
      } catch {
        onFailed();
      }
    },
    [],
  );

  return { generateScene };
}
