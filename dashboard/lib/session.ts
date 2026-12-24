// language: TypeScript, dashboard — session management (iron-session, encrypted cookies)
import { getIronSession, IronSession, SessionOptions } from 'iron-session';
import { cookies } from 'next/headers';
import { headers } from 'next/headers';
import crypto from 'node:crypto';

export interface SessionData {
  discordId?: string;
  username?: string;
  avatar?: string;
  accessToken?: string;
  csrfToken?: string;
  isLoggedIn?: boolean;
  isAdmin?: boolean;
}

export const sessionOptions: SessionOptions = {
  password: process.env.DASHBOARD_SESSION_SECRET || '',
  cookieName: 'legitx_session',
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24, // 24h
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  if (!process.env.DASHBOARD_SESSION_SECRET) {
    throw new Error('DASHBOARD_SESSION_SECRET is not set — copy .env.example to .env');
  }
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

/** CSRF: double-submit token. */
export async function getCsrfToken(): Promise<string> {
  const session = await getSession();
  if (!session.csrfToken) {
    session.csrfToken = crypto.randomBytes(32).toString('hex');
    await session.save();
  }
  return session.csrfToken;
}

export async function validateCsrf(token: string | null): Promise<boolean> {
  const session = await getSession();
  return !!token && !!session.csrfToken && token === session.csrfToken;
}

/** Require login for API routes. Returns session or null. */
export async function requireAuth(): Promise<IronSession<SessionData> | null> {
  const session = await getSession();
  if (!session.isLoggedIn || !session.discordId) return null;
  return session;
}

export async function createSession(data: Partial<SessionData> & { isLoggedIn: true }): Promise<IronSession<SessionData>> {
  const session = await getSession();
  Object.assign(session, data);
  session.isLoggedIn = true;
  await session.save();
  return session;
}

/** Rate limiting per IP (uses shared redis). */
export async function rateLimitRequest(limit: number, windowSec: number): Promise<boolean> {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0] ?? 'local';
  const { rateLimit } = await import('@legitx/shared');
  const r = await rateLimit(`dashboard:${ip}`, limit, windowSec);
  return r.ok;
}
