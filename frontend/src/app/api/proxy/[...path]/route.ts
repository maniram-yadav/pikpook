import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function proxyRequest(req: NextRequest, { params }: { params: { path: string[] } }) {
  const path = params.path.join('/');
  const url = `${API_URL}/api/${path}${req.nextUrl.search}`;

  const session = await getServerSession();
  const headers: Record<string, string> = {
    'Content-Type': req.headers.get('Content-Type') || 'application/json',
  };

  if ((session as any)?.accessToken) {
    headers['Authorization'] = `Bearer ${(session as any).accessToken}`;
  }

  const body = req.method !== 'GET' && req.method !== 'HEAD'
    ? await req.text()
    : undefined;

  const response = await fetch(url, {
    method: req.method,
    headers,
    body,
  });

  const data = await response.text();

  return new NextResponse(data, {
    status: response.status,
    headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/json' },
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
