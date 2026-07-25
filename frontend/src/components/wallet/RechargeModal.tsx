'use client';

import { useState } from 'react';
import { Phone } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { formatTokens, formatUsd } from '@/utils/formatTokens';
import apiClient from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';
import { useWalletStore } from '@/store/walletStore';

// E.164: '+' followed by country code + subscriber number, 8-15 digits total.
const PHONE_REGEX = /^\+[1-9]\d{7,14}$/;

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
  const [customerPhone, setCustomerPhone] = useState('');
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();
  const { setBalance } = useWalletStore();

  const isPhoneValid = PHONE_REGEX.test(customerPhone.trim());

  const handleRecharge = async () => {
    if (!isPhoneValid) {
      setPhoneTouched(true);
      addToast('Enter a valid phone number with country code, e.g. +91 9876543210', 'error');
      return;
    }

    setLoading(true);
    try {
      const { data } = await apiClient.post('/api/transactions/initiate', {
        packageId: selected,
        customerPhone: customerPhone.trim(),
      });
      const providerData = data?.data?.providerData;
      console.log(data);
       console.log(providerData);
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

      <div className="mb-6">
        <label htmlFor="customer-phone" className="flex items-center gap-1.5 text-xs font-medium text-dark-200 mb-1.5">
          <span title="Phone number with country code" className="inline-flex">
            <Phone size={14} />
          </span>
          Phone number
        </label>
        <input
          id="customer-phone"
          type="tel"
          inputMode="tel"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          onBlur={() => setPhoneTouched(true)}
          title="Enter your phone number including the country code, e.g. +919876543210"
          placeholder="+919876543210"
          className={cn(
            'w-full rounded-lg border bg-slate-100 px-3 py-2 text-sm outline-none transition-colors',
            phoneTouched && !isPhoneValid
              ? 'border-red-500 focus:border-red-500'
              : 'border-dark-500 focus:border-primary-500',
          )}
        />
        {phoneTouched && !isPhoneValid && (
          <p className="mt-1 text-xs text-red-400">
            Enter a valid phone number with country code, e.g. +919876543210
          </p>
        )}
      </div>

      <Button
        className="w-full"
        onClick={handleRecharge}
        loading={loading}
        disabled={phoneTouched && !isPhoneValid}
      >
        Continue to Payment
      </Button>
    </Modal>
  );
}
