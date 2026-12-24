// language: TypeScript, dashboard — /dashboard layout: premium shell with sidebar + topnav
// Fetches session user + guilds. Admins (owner email) see every server where any LEGIT X bot exists.
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { fetchGuilds } from '@/lib/discord';
import { DashboardShell, type ShellGuild } from '@/components/DashboardShell';

const OWNER_EMAIL = 'aayussh560@gmail.com';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session.isLoggedIn) redirect('/');

  const isAdmin = session.username === OWNER_EMAIL;
  const accessToken = session.accessToken;
  if (!accessToken) redirect('/');

  let guilds: any[] = [];
  if (isAdmin) {
    const discordGuilds = (await fetchGuilds(accessToken)) ?? [];
    guilds = discordGuilds;
  } else {
    // Normal user: only servers they can manage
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
    <DashboardShell
      user={{ username: session.username ?? 'User', avatar: session.avatar ?? null }}
      guilds={shellGuilds}
      activeGuild={shellGuilds[0] ?? null}
    >
      {children}
    </DashboardShell>
  );
}
