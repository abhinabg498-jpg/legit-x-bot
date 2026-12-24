export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — guild list (verified server-side)
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { fetchGuilds, canManageGuild } from '@/lib/discord';
import { getModels } from '@legitx/shared';

export async function GET() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.accessToken) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const guilds = await fetchGuilds(session.accessToken);
  if (!guilds) return NextResponse.json({ error: 'Failed to fetch guilds' }, { status: 502 });

  const { Guild, GuildConfig } = getModels();
  const manageable = guilds.filter((g) => {
    const MANAGE_GUILD = 1n << 5n, ADMIN = 1n << 3n;
    try {
      const p = BigInt(g.permissions || '0');
      return g.owner || (p & MANAGE_GUILD) !== 0n || (p & ADMIN) !== 0n;
    } catch { return false; }
  });

  // enrich with DB data
  const enriched = await Promise.all(manageable.map(async (g) => {
    const dbGuild = await Guild.findOne({ where: { guildId: g.id } });
    const cfg = await GuildConfig.findOne({ where: { guildId: g.id } });
    return {
      id: g.id,
      name: g.name,
      icon: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png` : null,
      owner: g.owner,
      isBotPresent: !!dbGuild,
      protectionScore: dbGuild?.protectionScore ?? null,
      modules: {
        antinuke: cfg?.antinukeEnabled ?? false,
        antiraid: cfg?.antiraidEnabled ?? false,
        antispam: cfg?.antispamEnabled ?? false,
      },
    };
  }));

  return NextResponse.json({ guilds: enriched });
}
