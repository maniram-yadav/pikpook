import { NextRequest, NextResponse } from 'next/server';

/**
 * Server-to-server target set as Cashfree's `notify_url`. Proxies the raw
 * request body and signature headers through to the backend's
 * `POST /api/transactions/webhook/cashfree` untouched — the HMAC signature
 * is computed over the exact raw bytes, so the body must not be re-parsed or
 * re-serialized along the way. Always responds 200 so Cashfree doesn't
 * retry-storm this endpoint; failures are the backend's problem to log.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-webhook-signature') ?? '';
  const timestamp = request.headers.get('x-webhook-timestamp') ?? '';

  try {
    const backendUrl = new URL('/api/transactions/webhook/cashfree', process.env.NEXT_PUBLIC_API_URL);
    await fetch(backendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-webhook-signature': signature,
        'x-webhook-timestamp': timestamp,
      },
      body: rawBody,
      cache: 'no-store',
    });
  } catch {
    // Swallow — see comment above on always returning 200.
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
