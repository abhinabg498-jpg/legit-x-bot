// language: TypeScript, dashboard — bot-to-dashboard sync API
// External Discord bot processes call this with BOT_SYNC_SECRET header to
// push live status heartbeats and pull fresh per-guild config from Neon.
// Tables are Sequelize PascalCase with camelCase columns (see packages/shared/src/db/models/index.ts).
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';

function authed(req: Request): boolean {
  const secret = process.env.BOT_SYNC_SECRET;
  if (!secret) return false;
  return req.headers.get('x-bot-sync-secret') === secret || req.headers.get('authorization') === `Bearer ${secret}`;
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
    // Sequelize tables: "Guilds" + "GuildConfigs" (no snake_case config table exists).
    const [guild, cfg] = await Promise.all([
      sql`SELECT * FROM "Guilds" WHERE "guildId" = ${guildId} LIMIT 1`,
      sql`SELECT * FROM "GuildConfigs" WHERE "guildId" = ${guildId} LIMIT 1`,
    ]);
    const guildRows: any[] = Array.isArray(guild) ? guild : ((guild as any).rows || []);
    const cfgRows: any[] = Array.isArray(cfg) ? cfg : ((cfg as any).rows || []);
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
    const { heartbeat } = body;

    try {
      const { getDb } = await import('@/src/db/index');
      const sql = getDb();
      if (sql && heartbeat) {
        await sql`
          INSERT INTO "BotStatuses" ("botId", "name", "online", "lastSeen", "guildCount", "latency", "version", "createdAt", "updatedAt")
          VALUES (${heartbeat.botId ?? 'unknown'}, ${heartbeat.botName ?? 'Unknown Bot'}, true, NOW(), ${heartbeat.guildCount ?? 0}, ${heartbeat.latency ?? 0}, ${heartbeat.version ?? '1.0.0'}, NOW(), NOW())
          ON CONFLICT ("botId") DO UPDATE SET
            "online" = EXCLUDED."online",
            "lastSeen" = NOW(),
            "guildCount" = EXCLUDED."guildCount",
            "latency" = EXCLUDED."latency",
            "updatedAt" = NOW();
        `;
      }
    } catch (dbErr) {
      console.error('[api/sync POST] db write failed:', String(dbErr));
    }

    return NextResponse.json({ ok: true, guildId });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
