'use client';

import Link from 'next/link';
import { Sparkles, BookOpen, Palette, Image, Wallet, ArrowRight } from 'lucide-react';
import PageWrapper from '@/components/layout/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { useWalletStore } from '@/store/walletStore';
import { useGenerationStore } from '@/store/generationStore';
import { formatTokens } from '@/utils/formatTokens';

const quickActions = [
  { href: '/generate', label: 'Generate Image', icon: Sparkles, color: 'text-primary-400' },
  { href: '/story', label: 'Story Mode', icon: BookOpen, color: 'text-green-400' },
  { href: '/style-transfer', label: 'Style Transfer', icon: Palette, color: 'text-purple-400' },
  { href: '/gallery', label: 'View Gallery', icon: Image, color: 'text-amber-400' },
];

export default function DashboardPage() {
  const balance = useWalletStore((s) => s.balance);
  const jobs = useGenerationStore((s) => s.jobs);
  const recentJobs = jobs.slice(0, 5);

  return (
    <PageWrapper title="Dashboard" description="Welcome back! Here's your overview.">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card className="p-5 bg-white shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-dark-200">Token Balance</p>
              <p className="text-2xl font-bold mt-1">{formatTokens(balance)}</p>
            </div>
            <Wallet className="h-8 w-8 text-primary-400" />
          </div>
          <Link href="/wallet" className="text-xs text-primary-400 hover:underline mt-3 inline-block">
            Top up tokens <ArrowRight className="h-3 w-3 inline" />
          </Link>
        </Card>

        <Card className="p-5  shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-dark-200">Active Jobs</p>
              <p className="text-2xl font-bold mt-1">
                {jobs.filter((j) => j.status === 'queued' || j.status === 'processing').length}
              </p>
            </div>
            <Sparkles className="h-8 w-8 text-green-400" />
          </div>
        </Card>

        <Card className="p-5  shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-dark-200">Completed</p>
              <p className="text-2xl font-bold mt-1">
                {jobs.filter((j) => j.status === 'done').length}
              </p>
            </div>
            <Image className="h-8 w-8 text-amber-400" />
          </div>
        </Card>

        <Card className="p-5  shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-dark-200">Failed</p>
              <p className="text-2xl font-bold mt-1">
                {jobs.filter((j) => j.status === 'failed').length}
              </p>
            </div>
            <Badge variant="danger">
              {jobs.filter((j) => j.status === 'failed').length}
            </Badge>
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <h2 className="text-lg font-semibold mb-3">Quick Actions</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {quickActions.map((action) => (
          <Link key={action.href} href={action.href}>
            <Card className="p-5 hover:border-primary-500/40   shadow-md hover:shadow-lg hover:scale-105 transition-colors cursor-pointer text-center">
              <action.icon className={`h-8 w-8 mx-auto mb-2 ${action.color}`} />
              <p className="text-sm font-medium">{action.label}</p>
            </Card>
          </Link>
        ))}
      </div>

      {/* Recent Jobs */}
      <h2 className="text-lg font-semibold mb-3">Recent Jobs</h2>
      {recentJobs.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-dark-300">No generation jobs yet. Start creating!</p>
          <Link href="/generate">
            <Button className="mt-4" size="sm">Generate Your First Image</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-2">
          {recentJobs.map((job) => (
            <Card key={job.jobId} className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {job.imageUrl ? (
                  <img src={job.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />
                ) : (
                  <div className="h-10 w-10 rounded bg-dark-600 flex items-center justify-center">
                    <Sparkles className="h-4 w-4 text-dark-300" />
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium truncate max-w-xs">{job.prompt}</p>
                  <p className="text-xs text-dark-300">{job.model}</p>
                </div>
              </div>
              <Badge
                variant={
                  job.status === 'done'
                    ? 'success'
                    : job.status === 'failed'
                      ? 'danger'
                      : job.status === 'processing'
                        ? 'warning'
                        : 'default'
                }
              >
                {job.status}
              </Badge>
            </Card>
          ))}
        </div>
      )}
    </PageWrapper>
  );
}
