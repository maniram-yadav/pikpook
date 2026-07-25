'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Wallet } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { useWalletStore } from '@/store/walletStore';

const AUTO_CLOSE_MS = 3000;

export function InsufficientBalanceModal() {
  const isOpen = useWalletStore((s) => s.insufficientModalOpen);
  const hideInsufficientModal = useWalletStore((s) => s.hideInsufficientModal);
  const router = useRouter();

  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => hideInsufficientModal(), AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [isOpen, hideInsufficientModal]);

  return (
    <Modal isOpen={isOpen} onClose={hideInsufficientModal} title="Insufficient Token Balance" size="sm">
      <div className="flex flex-col items-center text-center gap-3 py-2">
        <div className="rounded-full bg-red-100 p-3 dark:bg-red-900/30">
          <Wallet className="h-6 w-6 text-red-600 dark:text-red-400" />
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          You don&apos;t have enough tokens to perform this action. Please recharge your wallet to continue.
        </p>
        <Button
          className="mt-1"
          onClick={() => {
            hideInsufficientModal();
            router.push('/wallet');
          }}
        >
          Recharge Wallet
        </Button>
      </div>
    </Modal>
  );
}
