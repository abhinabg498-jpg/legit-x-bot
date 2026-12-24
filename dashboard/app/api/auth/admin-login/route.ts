// language: TypeScript, dashboard — admin email/password login portal
// Verified server-side against ADMIN_EMAIL + ADMIN_PASSWORD_HASH env vars
// (scrypt salt:key). Never exposes credentials to the client.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createSession } from '@/lib/session';

function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, key] = stored.split(':');
    if (!salt || !key) return false;
    const check = crypto.scryptSync(password, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(check, 'hex'), Buffer.from(key, 'hex'));
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'email and password required' }, { status: 400 });
    }

    const expectedEmail = process.env.ADMIN_EMAIL;
    const expectedHash = process.env.ADMIN_PASSWORD_HASH;

    if (!expectedEmail || !expectedHash) {
      console.error('[admin-login] ADMIN_EMAIL or ADMIN_PASSWORD_HASH not configured');
      return NextResponse.json({ error: 'Admin login not configured' }, { status: 500 });
    }

    if (email.toLowerCase() !== expectedEmail.toLowerCase()) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const ok = verifyPassword(password, expectedHash);
    if (!ok) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const session = await createSession({
      discordId: 'admin_owner_001',
      username: expectedEmail,
      avatar: undefined,
      isAdmin: true,
      isLoggedIn: true,
      accessToken: 'admin:admin_owner_001',
    });

    return NextResponse.json({ ok: true, user: { username: expectedEmail, avatar: undefined } });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
