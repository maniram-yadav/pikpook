'use client';

import type { Transaction } from '@/types/wallet.types';
import { Badge } from '@/components/ui/Badge';
import { formatTokens } from '@/utils/formatTokens';

interface TransactionTableProps {
  transactions: Transaction[];
  loading?: boolean;
}

export default function TransactionTable({ transactions, loading }: TransactionTableProps) {
  if (loading) {
    return (
      <div className="animate-pulse space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-12 bg-dark-200 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!transactions || transactions.length === 0 || transactions) {
    return <p className="text-sm text-dark-400 text-center py-8">Under development</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-dark-600 text-dark-300 text-xs">
            <th className="text-left py-3 px-2 font-medium">Date</th>
            <th className="text-left py-3 px-2 font-medium">Type</th>
            <th className="text-left py-3 px-2 font-medium">Description</th>
            <th className="text-right py-3 px-2 font-medium">Tokens</th>
            <th className="text-right py-3 px-2 font-medium">Balance</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => (
            <tr key={tx._id} className="border-b border-dark-700 hover:bg-dark-750 transition-colors">
              <td className="py-3 px-2 text-dark-200 text-xs whitespace-nowrap">
                {new Date(tx.createdAt).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'medium',
                })}
              </td>
              <td className="py-3 px-2">
                <Badge
                  variant={
                    tx.type === 'credit' ? 'success' :
                    tx.type === 'refund' ? 'info' : 'warning'
                  }
                >
                  {tx.type}
                </Badge>
              </td>
              <td className="py-3 px-2 text-dark-200 text-xs">{tx.description}</td>
              <td className={`py-3 px-2 text-right text-xs font-medium ${tx.type === 'deduction' ? 'text-red-400' : 'text-green-400'}`}>
                {tx.type === 'deduction' ? '-' : '+'}{formatTokens(tx.tokens)}
              </td>
              <td className="py-3 px-2 text-right text-xs text-dark-300">
                {formatTokens(tx.balanceAfter)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
