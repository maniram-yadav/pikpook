import { useCallback, useRef } from 'react';
import apiClient from '@/lib/apiClient';

const AUDIO_POLL_INTERVAL_MS = 30000;
const AUDIO_MAX_POLLS = 10; // 10 * 30s = 5 minutes

interface AudioPollTarget {
  sceneIndex: number;
  jobId: string;
}

interface AudioPollCallbacks {
  onUpdate: (sceneIndex: number, status: string, audioUrl: string | null, progress: number) => void;
}

export function useStoryAudioPolling() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startPolling = useCallback((targets: AudioPollTarget[], { onUpdate }: AudioPollCallbacks) => {
    stopPolling();

    const poll = (jobs: AudioPollTarget[], pollCount: number) => {
      if (jobs.length === 0 || pollCount >= AUDIO_MAX_POLLS) return;

      timerRef.current = setTimeout(async () => {
        const results = await Promise.all(
          jobs.map(async ({ sceneIndex, jobId }) => {
            try {
              const { data } = await apiClient.get(`/api/audio/jobs/${jobId}`);
              return { sceneIndex, jobId, job: data.success ? data.data : null };
            } catch {
              return { sceneIndex, jobId, job: null };
            }
          }),
        );

        const stillPending: AudioPollTarget[] = [];
        for (const { sceneIndex, jobId, job } of results) {
          if (!job) {
            stillPending.push({ sceneIndex, jobId });
            continue;
          }
          onUpdate(sceneIndex, job.status, job.status === 'done' ? job.audioUrl : null, job.progress ?? 0);
          if (job.status !== 'done' && job.status !== 'failed') {
            stillPending.push({ sceneIndex, jobId });
          }
        }

        poll(stillPending, pollCount + 1);
      }, AUDIO_POLL_INTERVAL_MS);
    };

    poll(targets, 0);
  }, [stopPolling]);

  return { startPolling, stopPolling };
}
