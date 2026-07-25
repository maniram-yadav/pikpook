'use client';

import { useState, useEffect } from 'react';
import PageWrapper from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/Button';
import BalanceCard from '@/components/wallet/BalanceCard';
import RechargeModal from '@/components/wallet/RechargeModal';
import TransactionTable from '@/components/wallet/TransactionTable';
import TokenCostInfo from '@/components/wallet/TokenCostInfo';
import apiClient from '@/lib/apiClient';
import { useWalletStore } from '@/store/walletStore';
import type { Transaction } from '@/types/wallet.types';

export default function WalletPage() {
  const [showRecharge, setShowRecharge] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const setBalance = useWalletStore((s) => s.setBalance);

  useEffect(() => {
    async function fetchData() {
      try {
        const [balRes, txRes] = await Promise.all([
          apiClient.get('/api/wallet/balance'),
          apiClient.get('/api/wallet/transactions'),
        ]);
        if (balRes.data.success) setBalance(balRes.data.data.balance);
        if (txRes.data.success) setTransactions(txRes.data.data.data);
      } catch {
        // handled by interceptor
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [setBalance]);

  return (
    <PageWrapper title="Wallet" description="Manage your token balance and billing.">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <BalanceCard />
          <Button className="w-full" onClick={() => setShowRecharge(true)}>
            Top Up Tokens
          </Button>
          <TokenCostInfo />
        </div>

        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold mb-3">Transaction History</h2>
          <div className='m-20 '>Comming Soon</div>
          {/* <TransactionTable transactions={transactions} loading={loading} /> */}
        </div>
      </div>

      <RechargeModal isOpen={showRecharge} onClose={() => setShowRecharge(false)} />
    </PageWrapper>
  );
}
