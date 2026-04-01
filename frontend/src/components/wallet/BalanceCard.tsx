'use client';

import { Wallet } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { useWalletStore } from '@/store/walletStore';
import { formatTokens, formatUsd } from '@/utils/formatTokens';

const TOKENS_PER_USD = 1000;

export default function BalanceCard() {
  const balance = useWalletStore((s) => s.balance);
  const usdValue = balance / TOKENS_PER_USD;

  return (
    <Card className="p-6">
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-xl bg-primary-600/20">
          <Wallet className="h-8 w-8 text-primary-400" />
        </div>
        <div>
          <p className="text-sm text-dark-300">Token Balance</p>
          <p className="text-3xl font-bold">{formatTokens(balance)}</p>
          <p className="text-xs text-dark-400 mt-0.5">~{formatUsd(usdValue)}</p>
        </div>
      </div>
    </Card>
  );
}
