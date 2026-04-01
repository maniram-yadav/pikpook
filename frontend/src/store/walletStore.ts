import { create } from 'zustand';

interface WalletStore {
  balance: number;
  setBalance: (balance: number) => void;
  deductOptimistic: (amount: number) => void;
  refund: (amount: number) => void;
}

export const useWalletStore = create<WalletStore>((set) => ({
  balance: 0,

  setBalance: (balance) => set({ balance }),

  deductOptimistic: (amount) =>
    set((state) => ({
      balance: Math.max(0, state.balance - amount),
    })),

  refund: (amount) =>
    set((state) => ({
      balance: state.balance + amount,
    })),
}));
