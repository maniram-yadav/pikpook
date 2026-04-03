'use client';

import { useGenerationStore } from '@/store/generationStore';
import ImageCard from './ImageCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Spinner } from '@/components/ui/Spinner';

interface ParallelGridProps {
  jobIds: string[];
}

export default function ParallelGrid({ jobIds }: ParallelGridProps) {
  const jobs = useGenerationStore((s) => s.jobs);
  const gridJobs = jobs.filter((j) => jobIds.includes(j.jobId));

  if (gridJobs.length === 0) return null;

  return (
    <div className="mt-6">
      <h3 className="text-sm font-semibold mb-3">Results</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {gridJobs.map((job) => (
          <div key={job.jobId}>
            {job.status === 'done' && job.imageUrl ? (
              <ImageCard
                jobId={job.jobId}
                imageUrl={job.imageUrl}
                prompt={job.prompt}
                model={job.model}
              />
            ) : job.status === 'failed' ? (
              <div className="aspect-square bg-dark-700 border border-red-600/30 rounded-xl flex items-center justify-center p-4">
                <p className="text-xs text-red-400 text-center">{job.error || 'Generation failed'}</p>
              </div>
            ) : (
              <div className="aspect-square bg-dark-700 border border-dark-500 rounded-xl flex flex-col items-center justify-center gap-3 p-4">
                <Spinner size="sm" />
                <ProgressBar progress={job.progress} size="sm" />
                <p className="text-[10px] text-dark-300">{job.status}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
