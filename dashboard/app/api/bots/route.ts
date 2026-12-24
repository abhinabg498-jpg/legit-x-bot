// language: TypeScript, dashboard — bot fleet status (live from Neon heartbeat)
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getModels } from '@legitx/shared';

export async function GET() {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { BotStatus } = getModels();
  const rows = await BotStatus.findAll({ order: [['name', 'ASC']] });
  const now = Date.now();
  // a bot is "live" only if it heartbeated within the last 90s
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

  return NextResponse.json({ bots, updatedAt: new Date().toISOString() });
}
