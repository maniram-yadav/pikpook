'use client';

import { X } from 'lucide-react';
import { useGenerationStore } from '@/store/generationStore';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Button } from '@/components/ui/Button';

export default function GenerationQueue() {
  const { jobs, removeJob, clearCompleted } = useGenerationStore();
  const activeJobs = jobs.filter((j) => j.status === 'queued' || j.status === 'processing');
  const completedJobs = jobs.filter((j) => j.status === 'done' || j.status === 'failed');

  if (jobs.length === 0) return null;

  return (
    <div className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold">Generation Queue</h3>
        {completedJobs.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearCompleted}>
            Clear completed
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {activeJobs.map((job) => (
          <div
            key={job.jobId}
            className="bg-dark-700 border border-dark-500 rounded-lg p-3"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs truncate max-w-[200px]">{job.prompt}</p>
              <Badge variant={job.status === 'processing' ? 'warning' : 'default'}>
                {job.status}
              </Badge>
            </div>
            <ProgressBar progress={job.progress} size="sm" />
          </div>
        ))}

        {completedJobs.map((job) => (
          <div
            key={job.jobId}
            className="bg-dark-700 border border-dark-500 rounded-lg p-3 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              {job.imageUrl && (
                <img src={job.imageUrl} alt="" className="h-8 w-8 rounded object-cover" />
              )}
              <p className="text-xs truncate max-w-[200px]">{job.prompt}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={job.status === 'done' ? 'success' : 'danger'}>
                {job.status}
              </Badge>
              <button onClick={() => removeJob(job.jobId)} className="text-dark-300 hover:text-dark-100">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
