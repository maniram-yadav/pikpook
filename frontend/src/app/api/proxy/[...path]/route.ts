import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function proxyRequest(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const joined = path.join('/');
  const url = `${API_URL}/api/${joined}${req.nextUrl.search}`;

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const headers: Record<string, string> = {
    'Content-Type': req.headers.get('Content-Type') || 'application/json',
  };

  if (token?.accessToken) {
    headers['Authorization'] = `Bearer ${token.accessToken as string}`;
  }

  const body =
    req.method !== 'GET' && req.method !== 'HEAD' ? await req.text() : undefined;

  const response = await fetch(url, {
    method: req.method,
    headers,
    body,
  });

  const data = await response.text();

  return new NextResponse(data, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'application/json',
    },
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
