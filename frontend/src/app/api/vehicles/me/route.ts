import { NextRequest, NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/backendApi';

export async function GET(req: NextRequest) {
  const response = await forwardToBackend(req, '/api/vehicles/me');
  if (response.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(response.data, {
    status: response.status,
    headers: response.headers,
  });
}
