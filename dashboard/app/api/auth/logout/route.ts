export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — logout
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET(req: Request) {
  const session = await getSession();
  session.destroy();
  // Absolute URL built from the request origin — never hardcode localhost in production.
  return NextResponse.redirect(new URL('/login', new URL(req.url).origin));
}

export async function POST() {
  const session = await getSession();
  session.destroy();
  return NextResponse.json({ ok: true });
}
