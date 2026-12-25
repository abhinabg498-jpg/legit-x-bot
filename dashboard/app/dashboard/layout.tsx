// language: TypeScript, dashboard — /dashboard layout: premium shell with sidebar + topnav
// Fetches session user + guilds. Admins (owner email) see every server where any LEGIT X bot exists.
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { fetchGuilds, fetchBotGuilds } from '@/lib/discord';
import { getModels } from '@legitx/shared';
import { DashboardShell, type ShellGuild } from '@/components/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session.isLoggedIn) redirect('/login');

  const accessToken = session.accessToken;
  if (!accessToken) redirect('/login');

  // Expose admin flag client-side so guild-scoped pages can show the right
  // access badge (server already filters the guild list per role).

  const isAdmin = Boolean(session.isAdmin);
  let guilds: any[] = [];

  if (isAdmin) {
    // Admin: every server where the LEGIT X bots live — bot gateway list (SECURE AIM X token),
    // DB "Guilds" table as fallback. Never requires the user's Discord token permissions.
    try {
      const botGuilds = (await fetchBotGuilds()) ?? [];
      if (botGuilds.length) {
        guilds = botGuilds.map((g) => ({ id: g.id, name: g.name, icon: g.icon }));
      } else {
        const { Guild } = getModels();
        const rows: any[] = await Guild.findAll({ order: [['name', 'ASC']] });
        guilds = rows.map((g) => ({ id: String(g.guildId), name: String(g.name ?? 'Unknown Server'), icon: null }));
      }
    } catch (e) {
      console.error('[dashboard/layout] admin guild load failed:', String(e));
      guilds = [];
    }
  } else {
    // Normal user: only servers they can manage on Discord.
    const discordGuilds = (await fetchGuilds(accessToken)) ?? [];
    const MANAGE_GUILD = 1n << 5n, ADMIN = 1n << 3n;
    guilds = discordGuilds.filter((g) => {
      try { return g.owner || (BigInt(g.permissions || '0') & MANAGE_GUILD) !== 0n || (BigInt(g.permissions || '0') & ADMIN) !== 0n; }
      catch { return false; }
    });
  }

  const shellGuilds: ShellGuild[] = guilds.map((g) => ({
    id: g.id,
    name: g.name,
    iconUrl: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png` : null,
  }));

  return (
    <>
      <meta name="admin" content={isAdmin ? 'true' : 'false'} />
      <DashboardShell
        user={{ username: session.username ?? 'User', avatar: session.avatar ?? null }}
        guilds={shellGuilds}
        activeGuild={shellGuilds[0] ?? null}
      >
        {children}
      </DashboardShell>
    </>
  );
}
