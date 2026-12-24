export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — issue the session CSRF token to authenticated clients
import { NextResponse } from 'next/server';
import { getCsrfToken, requireAuth } from '@/lib/session';

export async function GET() {
  const session = await requireAuth();
  if (!session) return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  const csrfToken = await getCsrfToken();
  return NextResponse.json({ csrfToken }, { headers: { 'Cache-Control': 'no-store' } });
}
