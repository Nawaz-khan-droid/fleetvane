import { NextRequest } from 'next/server';
import { forwardToBackend, toNextResponse } from '@/lib/backendApi';

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return toNextResponse(await forwardToBackend(req, `/api/devices/${id}`));
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  return toNextResponse(await forwardToBackend(req, `/api/devices/${id}`));
}
