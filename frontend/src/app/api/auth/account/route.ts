import { NextRequest } from 'next/server';
import { forwardToBackend, toNextResponse } from '@/lib/backendApi';

export async function DELETE(req: NextRequest) {
  return toNextResponse(await forwardToBackend(req, '/api/auth/account'));
}
