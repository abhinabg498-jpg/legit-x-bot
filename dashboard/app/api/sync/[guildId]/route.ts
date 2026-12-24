// language: TypeScript, dashboard — bot-to-dashboard sync API
// External Discord bot processes call this with BOT_SYNC_SECRET header to
// push live status heartbeats and pull fresh per-guild config from Neon.
// Safe fallback: degrades gracefully when DB env vars are missing.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';

const SYNC_SECRET = process.env.BOT_SYNC_SECRET;

function authed(req: Request): boolean {
  if (!SYNC_SECRET) return false;
  return req.headers.get('x-bot-sync-secret') === SYNC_SECRET || req.headers.get('authorization') === `Bearer ${SYNC_SECRET}`;
}

export async function GET(req: Request, { params }: { params: { guildId: string } }) {
  if (!authed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const guildId = params.guildId;

  try {
    const { getDb } = await import('@/src/db/index');
    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ error: 'Database unavailable', degraded: true }, { status: 503 });
    }
    const [guild, cfg] = await Promise.all([
      sql`SELECT * FROM guilds WHERE guild_id = ${guildId} LIMIT 1`,
      sql`SELECT * FROM secure_aim_x_configs WHERE guild_id = ${guildId} LIMIT 1`,
    ]);
    const guildRows: any[] = Array.isArray(guild) ? guild : (guild.rows || []);
    const cfgRows: any[] = Array.isArray(cfg) ? cfg : (cfg.rows || []);
    return NextResponse.json({
      guildId,
      guild: guildRows[0] ?? null,
      config: cfgRows[0] ?? null,
    });
  } catch (e) {
    console.error('[api/sync GET] error:', String(e));
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: { guildId: string } }) {
  if (!authed(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const guildId = params.guildId;

  try {
    const body = await req.json().catch(() => ({}));
    const { heartbeat, config } = body;

    try {
      const { getDb } = await import('@/src/db/index');
      const sql = getDb();
      if (sql && heartbeat) {
        await sql`
          INSERT INTO bot_statuses (bot_id, name, online, last_seen, guild_count, latency, updated_at)
          VALUES (${heartbeat.botId ?? 'unknown'}, ${heartbeat.botName ?? 'Unknown Bot'}, true, NOW(), ${heartbeat.guildCount ?? 0}, ${heartbeat.latency ?? 0}, NOW())
          ON CONFLICT (bot_id) DO UPDATE SET online = EXCLUDED.online, last_seen = NOW(), guild_count = EXCLUDED.guild_count, latency = EXCLUDED.latency, updated_at = NOW();
        `;
      }
    } catch (dbErr) {
      console.error('[api/sync POST] db write failed:', String(dbErr));
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
