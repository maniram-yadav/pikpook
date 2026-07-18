export function formatTokens(amount: number): string {
  return `${amount.toLocaleString('en-US')} tokens`;
}

export function formatUsd(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}
