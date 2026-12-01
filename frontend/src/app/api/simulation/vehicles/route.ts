import { NextRequest, NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/backendApi';

export async function GET(req: NextRequest) {
  const response = await forwardToBackend(req, '/api/simulation/vehicles');
  return NextResponse.json(response.data, {
    status: response.status,
    headers: response.headers,
  });
}
