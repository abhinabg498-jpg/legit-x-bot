export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — auth: start OAuth
import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getSession } from '@/lib/session';
import { buildAuthorizeUrl } from '@/lib/discord';

export async function GET() {
  const session = await getSession();
  const state = crypto.randomBytes(16).toString('hex');
  session.csrfToken = session.csrfToken ?? crypto.randomBytes(32).toString('hex');
  // store state in a short-lived cookie via session
  (session as unknown as Record<string, unknown>).oauthState = state;
  await session.save();
  return NextResponse.redirect(buildAuthorizeUrl(state));
}
