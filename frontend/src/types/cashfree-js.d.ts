declare module '@cashfreepayments/cashfree-js' {
  interface CashfreeCheckoutOptions {
    paymentSessionId: string;
    redirectTarget?: '_self' | '_blank' | '_top' | HTMLElement;
  }

  interface Cashfree {
    checkout(options: CashfreeCheckoutOptions): Promise<unknown>;
  }

  export function load(config: { mode: 'sandbox' | 'production' }): Promise<Cashfree>;
}
