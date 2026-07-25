'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';

interface PromptInputProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function PromptInput({ value, onChange, error }: PromptInputProps) {
  const [enhancing, setEnhancing] = useState(false);

  const handleEnhance = async () => {
    if (!value.trim()) return;
    if (!hasSufficientBalance()) return;
    setEnhancing(true);
    try {
      const { data } = await apiClient.post('/api/prompt/enhance', { prompt: value });
      if (data.success && data.data?.enhancedPrompt) {
        onChange(data.data.enhancedPrompt);
      }
    } catch {
      // keep original prompt on failure
    } finally {
      setEnhancing(false);
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-1.5">Prompt</label>
      <div className="relative">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Describe the image you want to generate..."
          rows={4}
          className="w-full rounded-lg bg-cyan-50 border border-dark-500 px-4 py-3 text-sm text-dark-500 placeholder-dark-300 focus:border-primary-500 focus:outline-none resize-none"
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="absolute bottom-2 border-1 shadow-sm right-2 text-green"
          onClick={handleEnhance}
          loading={enhancing}
          disabled={!value.trim()}
        >
          <Sparkles className="h-3.5 w-3.5 mr-1" />
          Enhance Prompt
        </Button>
      </div>
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}
