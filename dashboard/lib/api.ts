// language: TypeScript, dashboard — API helper utilities
import { NextResponse } from 'next/server';
import { requireAuth, validateCsrf, rateLimitRequest } from './session';
import { canManageGuild } from './discord';
import { getModels } from '@legitx/shared';

export interface GuardedRequest {
  ok: false;
  response: NextResponse;
}

export interface GuardedSuccess<T> {
  ok: true;
  session: { discordId: string; username: string; accessToken: string };
  body: T;
}

/**
 * Guard an API route: auth → rate limit → CSRF (mutations) → guild permission.
 * Returns either { ok: false, response } or { ok: true, session, body }.
 */
export async function guardApi<T = Record<string, unknown>>(
  req: Request, guildId: string | null,
  opts: { mutation?: boolean; body?: T; rateLimit?: [number, number] } = {},
): Promise<GuardedRequest | GuardedSuccess<{ body?: T }>> {
  // auth
  const session = await requireAuth();
  if (!session || !session.accessToken) {
    return { ok: false, response: NextResponse.json({ error: 'Not authenticated' }, { status: 401 }) };
  }
  // rate limit
  const [limit, window] = opts.rateLimit ?? [60, 60];
  if (!(await rateLimitRequest(limit, window))) {
    return { ok: false, response: NextResponse.json({ error: 'Rate limited' }, { status: 429 }) };
  }
  // CSRF for mutations
  if (opts.mutation) {
    const token = req.headers.get('x-csrf-token');
    if (!(await validateCsrf(token))) {
      return { ok: false, response: NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 }) };
    }
  }
  // guild permission (server-side verification against Discord API)
  // Root admin bypasses Discord permission checks — admin has access to every server.
  if (guildId && !session.isAdmin) {
    const guild = await canManageGuild(session.accessToken, guildId);
    if (!guild) {
      return { ok: false, response: NextResponse.json({ error: 'No access to this guild' }, { status: 403 }) };
    }
  }
  return { ok: true, session: { discordId: session.discordId!, username: session.username ?? 'unknown', accessToken: session.accessToken }, body: opts.body as never };
}

/** Audit a dashboard action. */
export async function auditAction(discordId: string, guildId: string | null, action: string, target: string | null, details?: Record<string, unknown>): Promise<void> {
  try {
    const { DashboardAuditLog } = getModels();
    await DashboardAuditLog.create({ userId: discordId, guildId, action, target, details });
  } catch { /* audit must not break the request */ }
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}
