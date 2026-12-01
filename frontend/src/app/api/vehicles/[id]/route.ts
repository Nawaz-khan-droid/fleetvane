import { NextRequest } from 'next/server';
import { forwardToBackend, toNextResponse } from '@/lib/backendApi';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return toNextResponse(await forwardToBackend(req, `/api/vehicles/${id}`));
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const url = new URL(req.url);
  const search = url.search;
  const path = url.pathname.endsWith('/status') ? `/status` : '';
  return toNextResponse(await forwardToBackend(req, `/api/vehicles/${id}${path}${search}`));
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return toNextResponse(await forwardToBackend(req, `/api/vehicles/${id}`));
}
