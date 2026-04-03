'use client';

import { useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '@/lib/apiClient';
import { useWalletStore } from '@/store/walletStore';

export function useWallet() {
  const { balance, setBalance, deductOptimistic, refund } = useWalletStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['wallet-balance'],
    queryFn: async () => {
      const { data } = await apiClient.get('/api/wallet/balance');
      return data.data.balance as number;
    },
    staleTime: 30_000,
  });

  useEffect(() => {
    if (data !== undefined) {
      setBalance(data);
    }
  }, [data, setBalance]);

  const recharge = useCallback(
    async (packageId: string) => {
      const { data } = await apiClient.post('/api/wallet/recharge/initiate', { packageId });
      return data.data;
    },
    [],
  );

  return {
    balance,
    isLoading,
    deductOptimistic,
    refund,
    recharge,
    refreshBalance: refetch,
  };
}
