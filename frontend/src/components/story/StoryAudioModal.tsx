'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import apiClient from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import type { AudioProvider, AudioProviderMeta, VoiceOption } from '@/types/audio.types';

const EMOTIONS = [
  { value: 'neutral', label: 'Neutral' },
  { value: 'happy',   label: 'Happy'   },
  { value: 'sad',     label: 'Sad'     },
  { value: 'excited', label: 'Excited' },
  { value: 'calm',    label: 'Calm'    },
  { value: 'angry',   label: 'Angry'   },
];

const GENDER_BADGE: Record<string, string> = { male: 'M', female: 'F', neutral: '–' };
const GENDER_COLOR: Record<string, string> = {
  male:    'text-blue-400',
  female:  'text-pink-400',
  neutral: 'text-dark-400',
};

interface StoryAudioModalProps {
  storyId: string;
  onClose: () => void;
  onQueued: (results: { sceneIndex: number; jobId: string; identifier: string }[]) => void;
}

export default function StoryAudioModal({ storyId, onClose, onQueued }: StoryAudioModalProps) {
  const { addToast } = useToast();

  const [providers, setProviders] = useState<AudioProviderMeta[]>([]);
  const [provider, setProvider]   = useState<AudioProvider>('openai');
  const [model, setModel]         = useState('tts-1');
  const [voiceId, setVoiceId]     = useState('alloy');
  const [emotion, setEmotion]     = useState('neutral');
  const [speed, setSpeed]         = useState(1.0);
  const [overrideExisting, setOverrideExisting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Close on Escape
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  // Load providers
  useEffect(() => {
    apiClient.get('/api/audio/providers').then(({ data }) => {
      if (data.success) {
        setProviders(data.data);
        const first: AudioProviderMeta = data.data[0];
        if (first) {
          setProvider(first.key);
          setModel(first.models[0]?.value ?? '');
          setVoiceId(first.voices[0]?.id ?? '');
        }
      }
    });
  }, []);

  const currentMeta = providers.find((p) => p.key === provider);

  const handleProviderChange = (p: AudioProvider) => {
    setProvider(p);
    const meta = providers.find((m) => m.key === p);
    if (meta) {
      setModel(meta.models[0]?.value ?? '');
      setVoiceId(meta.voices[0]?.id ?? '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await apiClient.post(`/api/story/${storyId}/scenes/audio`, {
        provider,
        voiceId,
        emotion,
        speed,
        model,
        overrideExisting,
      });
      if (data.success) {
        addToast(`Queued audio generation for ${data.data.length} scene(s)`, 'success');
        onQueued(data.data);
        onClose();
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Audio generation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-slate-100 rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 sticky top-0 bg-dark-800 z-10">
          <h2 className="text-sm font-semibold">Generate Scenes Audio</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-dark-700/80 hover:bg-dark-600 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-dark-400">
            These settings will be applied to every scene that doesn&apos;t already have audio.
            Each scene&apos;s own description is used as its narration text.
          </p>

          {/* Override existing */}
          <label className="flex items-start gap-2 rounded-lg border border-dark-500 px-3 py-2.5 cursor-pointer hover:border-dark-300 transition-colors">
            <input
              type="checkbox"
              checked={overrideExisting}
              onChange={(e) => setOverrideExisting(e.target.checked)}
              className="mt-0.5 accent-primary-500"
            />
            <span>
              <span className="block text-xs font-medium">
                Regenerate all scenes (override existing audio)
              </span>
              <span className="block text-[11px] text-dark-400 mt-0.5">
                Also regenerates scenes that already have audio. Their previous audio files
                will be permanently deleted from storage and replaced.
              </span>
            </span>
          </label>
          {overrideExisting && (
            <p className="text-[11px] text-amber-400 -mt-2">
              This cannot be undone — existing audio for completed scenes will be deleted.
            </p>
          )}

          {/* Provider */}
          <div>
            <label className="block text-sm font-medium mb-2">Provider</label>
            <div className="flex flex-wrap gap-2">
              {providers.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => handleProviderChange(p.key)}
                  className={cn(
                    'rounded-lg px-3 py-2 text-xs font-medium border transition-all',
                    provider === p.key
                      ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-2 ring-primary-500/30 shadow-[0_0_8px_rgba(99,102,241,0.3)]'
                      : 'border-dark-500 text-dark-200 hover:border-dark-300',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Model */}
          {currentMeta && currentMeta.models.length > 1 && (
            <div>
              <label className="block text-sm font-medium mb-2">Model</label>
              <div className="flex flex-wrap gap-2">
                {currentMeta.models.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    onClick={() => setModel(m.value)}
                    className={cn(
                      'rounded-lg px-3 py-2 text-xs font-medium border transition-all',
                      model === m.value
                        ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-2 ring-primary-500/30 shadow-[0_0_8px_rgba(99,102,241,0.3)]'
                        : 'border-dark-500 text-dark-200 hover:border-dark-300',
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Voice */}
          {currentMeta && (
            <div>
              <label className="block text-sm font-medium mb-2">Voice</label>
              <div className="flex flex-wrap gap-2">
                {currentMeta.voices.map((v: VoiceOption) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVoiceId(v.id)}
                    className={cn(
                      'rounded-lg px-3 py-2 text-xs font-medium border transition-all flex items-center gap-1.5',
                      voiceId === v.id
                        ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-2 ring-primary-500/30 shadow-[0_0_8px_rgba(99,102,241,0.3)]'
                        : 'border-dark-500 text-dark-200 hover:border-dark-300',
                    )}
                  >
                    <span className={cn('text-[10px] font-bold leading-none', voiceId === v.id ? 'text-primary-400' : GENDER_COLOR[v.gender])}>
                      {GENDER_BADGE[v.gender]}
                    </span>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Emotion */}
          {currentMeta?.supportsEmotion && (
            <div>
              <label className="block text-sm font-medium mb-2">Emotion</label>
              <div className="flex flex-wrap gap-2">
                {EMOTIONS.map((e) => (
                  <button
                    key={e.value}
                    type="button"
                    onClick={() => setEmotion(e.value)}
                    className={cn(
                      'rounded-lg px-3 py-2 text-xs font-medium border transition-all',
                      emotion === e.value
                        ? 'border-primary-500 bg-primary-600/10 text-primary-400 ring-2 ring-primary-500/30 shadow-[0_0_8px_rgba(99,102,241,0.3)]'
                        : 'border-dark-500 text-dark-200 hover:border-dark-300',
                    )}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Speed */}
          {currentMeta?.supportsSpeed && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium">Speed</label>
                <span className="text-xs font-mono text-primary-400">{speed.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={4.0}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="w-full accent-primary-500"
              />
              <div className="flex justify-between text-[10px] text-dark-400 mt-1">
                <span>0.25×</span><span>1×</span><span>2×</span><span>4×</span>
              </div>
            </div>
          )}

          <Button type="submit" className="w-full" loading={submitting}>
            Generate All
          </Button>
        </form>
      </div>
    </div>
  );
}
