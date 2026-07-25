import { useWalletStore } from '@/store/walletStore';

/**
 * Pre-flight check for token-gated API calls. Call this before invoking any
 * endpoint that costs tokens; if the balance is exhausted it triggers the
 * insufficient-balance modal and returns false so the caller can bail out
 * without hitting the backend.
 */
export function hasSufficientBalance(): boolean {
  const { balance, showInsufficientModal } = useWalletStore.getState();
  if (balance <= 0) {
    showInsufficientModal();
    return false;
  }
  return true;
}
