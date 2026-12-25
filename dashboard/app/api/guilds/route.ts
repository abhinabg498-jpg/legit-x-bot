export const dynamic = 'force-dynamic';

// language: TypeScript, dashboard — guild list (verified server-side)
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { fetchGuilds, fetchBotGuilds } from '@/lib/discord';
import { getModels } from '@legitx/shared';

export async function GET() {
  const session = await getSession();
  if (!session.isLoggedIn || !session.accessToken) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { Guild, GuildConfig } = getModels();
  const enrich = async (g: { id: string; name: string; icon: string | null; owner: boolean }) => {
    let dbGuild: any = null;
    let cfg: any = null;
    try {
      dbGuild = await Guild.findOne({ where: { guildId: g.id } });
      cfg = await GuildConfig.findOne({ where: { guildId: g.id } });
    } catch (e) {
      console.error('[api/guilds] db lookup failed:', String(e));
    }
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
  };

  // Root admin sees EVERY server where the LEGIT X bots exist — from the bot gateway
  // (SECURE AIM X token → /users/@me/guilds), with the DB "Guilds" table as fallback.
  if (session.isAdmin) {
    try {
      const botGuilds = (await fetchBotGuilds()) ?? [];
      if (botGuilds.length) {
        const enriched = await Promise.all(botGuilds.map((g) => enrich({ id: g.id, name: g.name, icon: g.icon, owner: true })));
        return NextResponse.json({ guilds: enriched, admin: true });
      }
      const rows: any[] = await Guild.findAll({ order: [['name', 'ASC']] });
      const enriched = await Promise.all(rows.map((g) => enrich({
        id: String(g.guildId), name: String(g.name ?? 'Unknown Server'), icon: null, owner: false,
      })));
      return NextResponse.json({ guilds: enriched, admin: true });
    } catch (e) {
      console.error('[api/guilds] admin guild list failed:', String(e));
      return NextResponse.json({ guilds: [], admin: true, error: String(e) });
    }
  }

  // Normal user: only servers they can manage on Discord (owner / Manage Server / Administrator).
  const guilds = await fetchGuilds(session.accessToken);
  if (!guilds) return NextResponse.json({ error: 'Failed to fetch guilds' }, { status: 502 });

  const MANAGE_GUILD = 1n << 5n, ADMIN = 1n << 3n;
  const manageable = guilds.filter((g) => {
    try {
      const p = BigInt(g.permissions || '0');
      return g.owner || (p & MANAGE_GUILD) !== 0n || (p & ADMIN) !== 0n;
    } catch { return false; }
  });

  const enriched = await Promise.all(manageable.map((g) => enrich(g)));
  return NextResponse.json({ guilds: enriched });
}
