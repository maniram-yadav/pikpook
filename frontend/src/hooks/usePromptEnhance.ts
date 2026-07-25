'use client';

import { useState, useCallback } from 'react';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';

export function usePromptEnhance() {
  const [enhancing, setEnhancing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enhance = useCallback(async (prompt: string, style?: string, targetModel?: string) => {
    if (!prompt.trim()) return prompt;
    if (!hasSufficientBalance()) return prompt;
    setEnhancing(true);
    setError(null);

    try {
      const { data } = await apiClient.post('/api/prompt/enhance', {
        prompt,
        style,
        targetModel,
      });

      if (data.success && data.data?.enhancedPrompt) {
        return data.data.enhancedPrompt as string;
      }
      return prompt;
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Enhancement failed');
      return prompt;
    } finally {
      setEnhancing(false);
    }
  }, []);

  return { enhance, enhancing, error };
}
