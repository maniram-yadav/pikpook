'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { formatTokens, formatUsd } from '@/utils/formatTokens';
import apiClient from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';
import { useWalletStore } from '@/store/walletStore';

const packages = [
  { id: 'starter', name: 'Starter', priceUsd: 499, tokens: 550, bonus: 0 },
  { id: 'creator', name: 'Creator', priceUsd: 1499, tokens: 1750, bonus: 10 },
  { id: 'pro', name: 'Pro', priceUsd: 2999, tokens: 3800, bonus: 27 },
  { id: 'studio', name: 'Studio', priceUsd: 5999, tokens: 8000, bonus: 30 },
];

interface RechargeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RechargeModal({ isOpen, onClose }: RechargeModalProps) {
  const [selected, setSelected] = useState('creator');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();
  const { setBalance } = useWalletStore();

  const handleRecharge = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.post('/api/transactions/initiate', {
        packageId: selected,
      });

      const providerData = data?.data?.providerData;

      if (providerData?.sessionId) {
        // Cashfree: hand off to the hosted Drop-in checkout via the session id.
        const { load } = await import('@cashfreepayments/cashfree-js');
        const cashfree = await load({
          mode: process.env.NEXT_PUBLIC_CASHFREE_MODE === 'production' ? 'production' : 'sandbox',
        });
        addToast('Redirecting to Cashfree checkout...', 'info');
        await cashfree.checkout({
          paymentSessionId: providerData.sessionId,
          redirectTarget: '_self',
        });
        return;
      }

      if (providerData?.clientSecret) {
        addToast('Payment initiated! Redirecting...', 'info');
        // In production, confirm the Stripe PaymentIntent here via @stripe/stripe-js
      }
    } catch (err: any) {
      addToast(err.response?.data?.error?.message || 'Recharge failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Top Up Tokens">
      <div className="grid grid-cols-2 gap-3 mb-6">
        {packages.map((pkg) => (
          <button
            key={pkg.id}
            onClick={() => setSelected(pkg.id)}
            className={cn(
              'rounded-xl border p-4 text-left transition-all',
              selected === pkg.id
                ? 'border-primary-500 ring-2 ring-primary-500/30 bg-primary-600/5'
                : 'border-dark-500 hover:border-dark-300',
            )}
          >
            <p className="font-semibold text-sm">{pkg.name}</p>
            <p className="text-xl font-bold mt-1">{formatUsd(pkg.priceUsd)}</p>
            <p className="text-xs text-dark-300 mt-1">{formatTokens(pkg.tokens)}</p>
            {pkg.bonus > 0 && (
              <span className="inline-block mt-1.5 text-[10px] bg-green-600/20 text-green-400 px-1.5 py-0.5 rounded-full font-medium">
                +{pkg.bonus}% bonus
              </span>
            )}
          </button>
        ))}
      </div>

      <Button className="w-full" onClick={handleRecharge} loading={loading}>
        Continue to Payment
      </Button>
    </Modal>
  );
}
