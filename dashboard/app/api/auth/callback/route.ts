export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — OAuth callback
// NOTE: NextResponse.redirect REQUIRES absolute URLs in route handlers —
// relative strings throw "URL is malformed" → HTTP 500 (the login-breaking bug).
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { exchangeCode, fetchUser } from '@/lib/discord';
import { getModels } from '@legitx/shared';
import { encryptSecret } from '@legitx/shared';

function abs(req: Request, path: string): URL {
  return new URL(path, new URL(req.url).origin);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const session = await getSession();

  if (!code) return NextResponse.redirect(abs(req, '/?error=no_code'));
  // CSRF: verify state matches what we issued
  const expectedState = (session as unknown as Record<string, unknown>).oauthState;
  if (!state || state !== expectedState) {
    return NextResponse.redirect(abs(req, '/?error=state_mismatch'));
  }
  delete (session as unknown as Record<string, unknown>).oauthState;

  const tokens = await exchangeCode(code);
  if (!tokens) return NextResponse.redirect(abs(req, '/?error=token_exchange_failed'));

  const user = await fetchUser(tokens.access_token);
  if (!user) return NextResponse.redirect(abs(req, '/?error=user_fetch_failed'));

  // persist user + encrypted tokens
  try {
    const { DashboardUser } = getModels();
    await DashboardUser.upsert({
      discordId: user.id,
      username: user.username,
      globalName: user.global_name,
      avatarUrl: user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : null,
      accessTokenEnc: encryptSecret(tokens.access_token),
      refreshTokenEnc: encryptSecret(tokens.refresh_token),
      tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
    } as never);
  } catch (e) {
    // never hard-500 on a DB hiccup — session still works, log and continue
    console.error('[auth/callback] user persist failed:', String(e));
  }

  session.discordId = user.id;
  session.username = user.username;
  session.avatar = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png` : undefined;
  session.accessToken = tokens.access_token;
  session.isLoggedIn = true;
  await session.save();

  return NextResponse.redirect(abs(req, '/dashboard'));
}
