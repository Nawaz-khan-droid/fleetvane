import { NextRequest } from 'next/server';
import { forwardToBackend, toNextResponse } from '@/lib/backendApi';

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return toNextResponse(await forwardToBackend(req, `/api/drivers/${id}`));
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return toNextResponse(await forwardToBackend(req, `/api/drivers/${id}`));
}
