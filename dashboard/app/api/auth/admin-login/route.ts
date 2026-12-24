// language: TypeScript, dashboard — admin email/password login portal
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createSession } from '@/lib/session';
import { model } from '@legitx/shared';

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  const check = crypto.scryptSync(password, salt, 64).toString('hex');
  return key === check;
}

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: 'email and password required' }, { status: 400 });
    }

    const DashboardUser: any = model('DashboardUser');
    const admin = await DashboardUser.findOne({ where: { username: email } });
    if (!admin) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const ok = verifyPassword(password, admin.accessTokenEnc ?? '');
    if (!ok) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }

    const session = await createSession({
      discordId: admin.discordId,
      username: admin.username,
      avatar: admin.avatarUrl,
      isAdmin: true,
      isLoggedIn: true,
      accessToken: 'admin:' + admin.discordId,
    });

    return NextResponse.json({ ok: true, user: { username: admin.username, avatar: admin.avatarUrl } });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
