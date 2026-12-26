// language: TypeScript, dashboard — bot fleet status (live from Neon heartbeat)
// Public read (only bot liveness — no secrets) so the landing page and hub show real status.
export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { NextResponse } from 'next/server';
import { unstable_noStore as noStore } from 'next/cache';

export async function GET() {
  noStore(); // never serve a build-time/static snapshot of bot status
  try {
    const { getDb } = await import('@/src/db/index');
    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ bots: [], updatedAt: new Date().toISOString(), degraded: true });
    }
    // Sequelize models create PascalCase tables with camelCase columns (see packages/shared/src/db/models/index.ts).
    const result = await sql`SELECT "botId", "name", "online", "lastSeen", "guildCount", "latency", "version" FROM "BotStatuses" ORDER BY "name" ASC`;
    const rows: any[] = Array.isArray(result) ? result : (result.rows || []);
    const now = Date.now();
    const bots = rows.map((r: any) => {
      const lastSeen = new Date(r.lastSeen).getTime();
      const stale = now - lastSeen > 90000;
      return {
        botId: r.botId,
        name: r.name,
        online: Boolean(r.online) && !stale,
        lastSeen: r.lastSeen,
        guildCount: r.guildCount ?? 0,
        latency: r.latency ?? 0,
        version: r.version ?? '1.0.0',
      };
    });
    return NextResponse.json({ bots, updatedAt: new Date().toISOString() }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  } catch (e) {
    console.error('[api/bots] error:', String(e));
    return NextResponse.json({ bots: [], updatedAt: new Date().toISOString(), degraded: true, error: String(e) }, {
      headers: { 'Cache-Control': 'no-store, max-age=0' },
    });
  }
}
