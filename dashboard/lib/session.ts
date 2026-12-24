// language: TypeScript, dashboard — session management (iron-session, encrypted cookies)
// Degrades gracefully when DASHBOARD_SESSION_SECRET is missing — no throw at import time.
import { getIronSession, IronSession, SessionOptions } from 'iron-session';
import { cookies } from 'next/headers';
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
  password: process.env.DASHBOARD_SESSION_SECRET || 'dev-secret-change-me-32-chars-min',
  cookieName: 'legitx_session',
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24, // 24h
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  if (!process.env.DASHBOARD_SESSION_SECRET) {
    console.warn('[session] DASHBOARD_SESSION_SECRET not set — using dev fallback (not for production)');
  }
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

export async function getCsrfToken(): Promise<string> {
  const session = await getSession();
  if (!session.csrfToken) {
    session.csrfToken = crypto.randomBytes(32).toString('hex');
    await session.save();
  }
  return session.csrfToken;
}

export async function validateCsrf(token: string | null): Promise<boolean> {
  try {
    const session = await getSession();
    return !!token && !!session.csrfToken && token === session.csrfToken;
  } catch {
    return false;
  }
}

export async function requireAuth(): Promise<IronSession<SessionData> | null> {
  try {
    const session = await getSession();
    if (!session.isLoggedIn || !session.discordId) return null;
    return session;
  } catch {
    return null;
  }
}

export async function createSession(data: Partial<SessionData> & { isLoggedIn: true }): Promise<IronSession<SessionData>> {
  const session = await getSession();
  Object.assign(session, data);
  session.isLoggedIn = true;
  await session.save();
  return session;
}

export async function rateLimitRequest(limit: number, windowSec: number): Promise<boolean> {
  try {
    const { rateLimit } = await import('@legitx/shared');
    const r = await rateLimit(`dashboard:ip`, limit, windowSec);
    return r.ok;
  } catch {
    return true; // allow request if rate limiter unavailable
  }
}
