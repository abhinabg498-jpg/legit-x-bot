// language: TypeScript, dashboard — /dashboard layout: premium shell with sidebar + topnav
// Fetches the session user + guilds server-side, renders DashboardShell around every page.
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { fetchGuilds } from '@/lib/discord';
import { DashboardShell, type ShellGuild } from '@/components/DashboardShell';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session.isLoggedIn || !session.accessToken) redirect('/');

  const guilds = (await fetchGuilds(session.accessToken)) ?? [];
  const MANAGE_GUILD = 1n << 5n, ADMIN = 1n << 3n;
  const manageable = guilds.filter((g) => {
    try { return g.owner || (BigInt(g.permissions || '0') & MANAGE_GUILD) !== 0n || (BigInt(g.permissions || '0') & ADMIN) !== 0n; }
    catch { return false; }
  });
  const shellGuilds: ShellGuild[] = manageable.map((g) => ({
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
