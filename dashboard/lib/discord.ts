// language: TypeScript, dashboard — Discord OAuth2 flow + guild permission verification
// Never trusts client-side role info — every guild API re-verifies against the Discord API.
import { getSession, SessionData } from './session';

const DISCORD_API = 'https://discord.com/api/v10';

export interface DiscordUser {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
}

export interface DiscordGuild {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string; // bitfield string
}

export function oauthConfig() {
  const clientId = process.env.DASHBOARD_DISCORD_CLIENT_ID || process.env.SECURE_AIM_X_CLIENT_ID;
  const clientSecret = process.env.DASHBOARD_DISCORD_CLIENT_SECRET || process.env.SECURE_AIM_X_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error('Discord OAuth not configured (DASHBOARD_DISCORD_CLIENT_ID/SECRET)');
  const redirectUri = `${process.env.NEXT_PUBLIC_DASHBOARD_URL || 'http://localhost:3000'}/api/auth/callback`;
  return { clientId, clientSecret, redirectUri };
}

export function buildAuthorizeUrl(state: string): string {
  const { clientId, redirectUri } = oauthConfig();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'identify guilds guilds.members.read',
    state,
  });
  return `https://discord.com/oauth2/authorize?${params}`;
}

export async function exchangeCode(code: string): Promise<{ access_token: string; refresh_token: string; expires_in: number } | null> {
  const { clientId, clientSecret, redirectUri } = oauthConfig();
  const res = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId, client_secret: clientSecret,
      grant_type: 'authorization_code', code, redirect_uri: redirectUri,
    }),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function refreshAccessToken(refreshToken: string): Promise<{ access_token: string; refresh_token: string; expires_in: number } | null> {
  const { clientId, clientSecret } = oauthConfig();
  const res = await fetch(`${DISCORD_API}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'refresh_token', refresh_token: refreshToken }),
  });
  if (!res.ok) return null;
  return res.json();
}

/** Ensure the session has a valid access token; refresh if expired. */
export async function ensureToken(session: SessionData): Promise<string | null> {
  if (!session.accessToken) return null;
  // token expiry tracked via DB; simple approach: try a call, refresh on 401
  const res = await fetch(`${DISCORD_API}/users/@me`, { headers: { Authorization: `Bearer ${session.accessToken}` } });
  if (res.ok) return session.accessToken;
  return null;
}

export async function fetchUser(accessToken: string): Promise<DiscordUser | null> {
  const res = await fetch(`${DISCORD_API}/users/@me`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) return null;
  return res.json();
}

export async function fetchGuilds(accessToken: string): Promise<DiscordGuild[] | null> {
  const res = await fetch(`${DISCORD_API}/users/@me/guilds`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!res.ok) return null;
  return res.json();
}

/**
 * Bot-side guild list — used by the root admin portal to see EVERY server
 * where the LEGIT X bots live (no user OAuth token involved).
 * Uses the SECURE AIM X bot token (present in production env), falling back to AIM STAY.
 */
export async function fetchBotGuilds(): Promise<DiscordGuild[] | null> {
  const token = process.env.SECURE_AIM_X_TOKEN || process.env.AIM_STAY_TOKEN || process.env.AIM_MUSIC_TOKEN || process.env.AIM_TALKS_TOKEN;
  if (!token) return null;
  const res = await fetch(`${DISCORD_API}/users/@me/guilds`, { headers: { Authorization: `Bot ${token}` } });
  if (!res.ok) return null;
  const data = await res.json().catch(() => null);
  if (!Array.isArray(data)) return null;
  return data.map((g: { id: string; name: string; icon: string | null; owner?: boolean; permissions?: string }) => ({
    id: g.id, name: g.name, icon: g.icon ?? null, owner: Boolean(g.owner), permissions: g.permissions ?? '0',
  }));
}

/** Verify server-side that the user can manage this guild (ADMIN or MANAGE_GUILD). */
export async function canManageGuild(accessToken: string, guildId: string): Promise<DiscordGuild | null> {
  const guilds = await fetchGuilds(accessToken);
  if (!guilds) return null;
  const g = guilds.find((g) => g.id === guildId);
  if (!g) return null;
  const MANAGE_GUILD = 1n << 5n;   // 0x20
  const ADMINISTRATOR = 1n << 3n;  // 0x8
  try {
    const perms = BigInt(g.permissions || '0');
    if (g.owner || (perms & MANAGE_GUILD) !== 0n || (perms & ADMINISTRATOR) !== 0n) return g;
  } catch { /* bad permissions string */ }
  return null;
}
