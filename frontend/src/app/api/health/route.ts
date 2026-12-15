import { NextRequest, NextResponse } from 'next/server';
import { forwardToBackend } from '@/lib/backendApi';

export async function GET(req: NextRequest) {
  const response = await forwardToBackend(req, '/actuator/health');
  return NextResponse.json(response.data ?? { status: response.status === 200 ? 'UP' : 'DOWN' }, {
    status: response.status,
  });
}
