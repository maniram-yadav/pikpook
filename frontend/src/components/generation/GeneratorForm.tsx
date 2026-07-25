'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { generationSchema, type GenerationFormData } from '@/lib/validators/generation.schema';
import { useGenerationStore } from '@/store/generationStore';
import { useWalletStore } from '@/store/walletStore';
import apiClient from '@/lib/apiClient';
import { hasSufficientBalance } from '@/lib/tokenGuard';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatTokens } from '@/utils/formatTokens';
import PromptInput from './PromptInput';
import ModelSelector from './ModelSelector';
import StylePicker from './StylePicker';
import SizeSelector from './SizeSelector';
import AdvancedOptions from './AdvancedOptions';

interface GeneratorFormProps {
  onJobsCreated: (jobIds: string[]) => void;
}

function estimateCost(data: Partial<GenerationFormData>): number {
  const base = 40;
  const count = data.count || 1;
  const stepMultiplier = (data.steps || 30) > 50 ? 1.5 : 1;
  return Math.ceil(base * count * stepMultiplier);
}

export default function GeneratorForm({ onJobsCreated }: GeneratorFormProps) {
  const { addJob } = useGenerationStore();
  const { balance, deductOptimistic } = useWalletStore();
  const { addToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<GenerationFormData>({
    resolver: zodResolver(generationSchema),
    defaultValues: {
      prompt: '',
      model: 'openai/gpt-image-1',
      style: '',
      width: 1024,
      height: 1024,
      format: 'png',
      steps: 30,
      cfgScale: 7,
      count: 1,
    },
  });

  const watchedValues = watch();
  const cost = estimateCost(watchedValues);
  const canGenerate = balance >= cost && !!watchedValues.prompt?.trim();

  const onSubmit = async (data: GenerationFormData) => {
    if (!hasSufficientBalance()) return;
    if (balance < cost) {
      addToast('Insufficient token balance', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const { data: resp } = await apiClient.post('/api/image/generate', data);
      if (resp.success) {
        const jobIds: string[] = resp.data.jobIds || [resp.data.jobId];
        deductOptimistic(cost);

        jobIds.forEach((jobId: string) => {
          addJob({
            jobId,
            status: 'queued',
            progress: 0,
            prompt: data.prompt,
            model: data.model,
          });
        });

        onJobsCreated(jobIds);
        addToast(`${jobIds.length} image(s) queued for generation. result will appear in Gallery.`, 'success');
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Generation failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Controller
        name="prompt"
        control={control}
        render={({ field }) => (
          <PromptInput
            value={field.value}
            onChange={field.onChange}
            error={errors.prompt?.message}
          />
        )}
      />

      {/* Optional identifier */}
      <div>
        <label className="block text-xs font-medium text-dark-300 mb-1">
          Identifier <span className="text-dark-500">(optional — used as filename on download)</span>
        </label>
        <Controller
          name="identifier"
          control={control}
          render={({ field }) => (
            <input
              {...field}
              type="text"
              placeholder="e.g. my-hero-portrait (auto-assigned if blank)"
              className="w-full rounded-lg border border-dark-500  px-3 py-2 text-sm text-dark-600 placeholder-dark-500 focus:border-primary-500 focus:outline-none"
            />
          )}
        />
      </div>

      <Controller
        name="model"
        control={control}
        render={({ field }) => (
          <ModelSelector
            value={field.value}
            onChange={field.onChange}
            error={errors.model?.message}
          />
        )}
      />

      <Controller
        name="style"
        control={control}
        render={({ field }) => (
          <StylePicker value={field.value} onChange={field.onChange} />
        )}
      />

      <SizeSelector
        width={watchedValues.width}
        height={watchedValues.height}
        onChange={(w, h) => {
          setValue('width', w);
          setValue('height', h);
        }}
      />

      <Controller
        name="format"
        control={control}
        render={({ field }) => (
          <AdvancedOptions
            model={watchedValues.model}
            format={field.value}
            steps={watchedValues.steps}
            cfgScale={watchedValues.cfgScale}
            seed={watchedValues.seed}
            count={watchedValues.count}
            onFormatChange={field.onChange}
            onStepsChange={(v) => setValue('steps', v)}
            onCfgScaleChange={(v) => setValue('cfgScale', v)}
            onSeedChange={(v) => setValue('seed', v as any)}
            onCountChange={(v) => setValue('count', v)}
          />
        )}
      />

      <div className="flex items-center justify-between pt-2">
        <Badge variant="info">Est. cost: {formatTokens(cost)}</Badge>
        <Button type="submit" loading={submitting} disabled={!canGenerate}>
          Generate {watchedValues.count > 1 ? `${watchedValues.count} Images` : 'Image'}
        </Button>
      </div>
    </form>
  );
}
