export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — logout
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET() {
  const session = await getSession();
  session.destroy();
  return NextResponse.redirect(new URL('/login', new URL('http://localhost').origin));
}

export async function POST() {
  const session = await getSession();
  session.destroy();
  return NextResponse.json({ ok: true });
}
