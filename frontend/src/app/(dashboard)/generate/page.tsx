'use client';

import { useState } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import { Card } from '@/components/ui/Card';
import GeneratorForm from '@/components/generation/GeneratorForm';
import GenerationQueue from '@/components/generation/GenerationQueue';
import ParallelGrid from '@/components/generation/ParallelGrid';

export default function GeneratePage() {
  const [activeJobIds, setActiveJobIds] = useState<string[]>([]);

  const handleJobsCreated = (jobIds: string[]) => {
    setActiveJobIds((prev) => [...jobIds, ...prev]);
  };

  return (
    <PageWrapper title="Generate Image" description="Create stunning AI-generated images from text prompts.">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <Card className="p-6 shadow-md">
            <GeneratorForm onJobsCreated={handleJobsCreated} />
          </Card>
          <GenerationQueue />
        </div>
        {/* will be enabled later */}
        {/* <div className="lg:col-span-2">
          <ParallelGrid jobIds={activeJobIds} />
        </div> */}
      </div>
    </PageWrapper>
  );
}
