export interface Transaction {
  _id: string;
  type: string;
  tokens: number;
  amountUsd?: number;
  description: string;
  createdAt: string;
  balanceAfter: number;
}

export interface RechargePackage {
  id: string;
  name: string;
  priceUsd: number;
  tokens: number;
  bonusPercent: number;
}
