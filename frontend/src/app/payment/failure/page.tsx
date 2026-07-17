'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

function PaymentFailureContent() {
  const searchParams = useSearchParams();
  const transactionId = searchParams.get('transactionId');

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="max-w-sm w-full text-center space-y-4">
        <XCircle className="w-14 h-14 text-red-500 mx-auto" />
        <h1 className="text-xl font-semibold">Payment failed</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Something went wrong and your payment could not be completed. No tokens were deducted.
        </p>
        {transactionId && (
          <p className="text-xs text-gray-400 dark:text-gray-500 break-all">
            Transaction ID: {transactionId}
          </p>
        )}
        <Link href="/wallet">
          <Button className="w-full">Back to Wallet</Button>
        </Link>
      </div>
    </div>
  );
}

export default function PaymentFailurePage() {
  return (
    <Suspense fallback={null}>
      <PaymentFailureContent />
    </Suspense>
  );
}
