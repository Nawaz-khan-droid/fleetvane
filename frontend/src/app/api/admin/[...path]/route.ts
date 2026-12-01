import { NextRequest, NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/backendApi';

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxyAdmin(req: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const subPath = Array.isArray(path) ? path.join('/') : '';
  const response = await forwardToBackend(req, `/api/admin/${subPath}${req.nextUrl.search}`);
  return NextResponse.json(response.data, {
    status: response.status,
    headers: response.headers,
  });
}

export const GET = proxyAdmin;
export const POST = proxyAdmin;
export const PUT = proxyAdmin;
export const PATCH = proxyAdmin;
export const DELETE = proxyAdmin;
