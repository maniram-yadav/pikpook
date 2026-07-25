import { NextRequest, NextResponse } from 'next/server';

/**
 * Browser redirect target set as Cashfree's `return_url`. Proxies to the
 * backend's `GET /api/transactions/callback/cashfree`, which re-verifies the
 * order status live against Cashfree's API (the query params on this request
 * are never trusted directly), then redirects the browser to the matching
 * success/failure page.
 */
export async function GET(request: NextRequest) {
  const transactionId = request.nextUrl.searchParams.get('transactionId') ?? '';
  const orderId = request.nextUrl.searchParams.get('order_id') || transactionId;

  let status: 'completed' | 'failed' = 'failed';
  try {
    const backendUrl = new URL('/api/transactions/callback/cashfree', process.env.NEXT_PUBLIC_API_URL);
    backendUrl.searchParams.set('transactionId', transactionId);
    backendUrl.searchParams.set('order_id', orderId);

    const response = await fetch(backendUrl, { cache: 'no-store' });
    const body = await response.json();
    if (body?.data?.status === 'completed') {
      status = 'completed';
    }
  } catch {
    status = 'failed';
  }

  const redirectPath = status === 'completed' ? '/payment/success' : '/payment/failure';
  const redirectUrl = new URL(redirectPath, process.env.NEXT_PUBLIC_APP_URL);
  redirectUrl.searchParams.set('transactionId', transactionId);

  return NextResponse.redirect(redirectUrl);
}
