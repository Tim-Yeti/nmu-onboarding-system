import { authConfigured, handlers } from '@/auth';
import { NextResponse, type NextRequest } from 'next/server';
function unavailable() {
  return NextResponse.json(
    { error: 'Google sign-in is not configured. You can continue at /demo.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
export async function GET(request: NextRequest) {
  if (!authConfigured) return unavailable();
  return handlers.GET(request);
}
export async function POST(request: NextRequest) {
  if (!authConfigured) return unavailable();
  return handlers.POST(request);
}
