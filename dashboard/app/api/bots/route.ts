// language: TypeScript, dashboard — bot fleet status (live from Neon heartbeat)
// Safe fallback: returns empty bot list if DB/session unavailable.
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

export async function GET() {
  let session;
  try {
    session = await getSession();
  } catch {
    session = { isLoggedIn: false };
  }
  if (!session?.isLoggedIn) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const { getDb } = await import('@/src/db/index');
    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ bots: [], updatedAt: new Date().toISOString(), degraded: true });
    }
    const result = await sql`SELECT * FROM bot_statuses ORDER BY name ASC`;
    const rows: any[] = Array.isArray(result) ? result : (result.rows || []);
    const now = Date.now();
    const bots = rows.map((r: any) => {
      const lastSeen = new Date(r.last_seen).getTime();
      const stale = now - lastSeen > 90000;
      return {
        botId: r.bot_id,
        name: r.name,
        online: Boolean(r.online) && !stale,
        lastSeen: r.last_seen,
        guildCount: r.guild_count ?? 0,
        latency: r.latency ?? 0,
        version: r.version ?? '1.0.0',
      };
    });
    return NextResponse.json({ bots, updatedAt: new Date().toISOString() });
  } catch (e) {
    console.error('[api/bots] error:', String(e));
    return NextResponse.json({ bots: [], updatedAt: new Date().toISOString(), degraded: true, error: String(e) });
  }
}
