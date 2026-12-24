// language: TypeScript, dashboard — guild picker for section routes
// Routes like /dashboard/security need a guild context: pick one, then jump.
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';

export default function GuildSectionRedirect({ section }: { section: string }) {
  const { guildId } = useParams<{ guildId: string }>();
  return null;
}

// section picker slugs → guild workspace tab ids
const SECTION_TAB: Record<string, string> = {
  security: 'security', trust: 'trust', incidents: 'incidents', logs: 'events',
  ai: 'ai', emoji: 'emoji', tickets: 'tickets',
};
function guildHref(guildId: string, section: string): string {
  const tab = SECTION_TAB[section];
  return tab ? `/dashboard/guild/${guildId}?tab=${tab}` : `/dashboard/guild/${guildId}`;
}

/** Shared: fetch manageable guilds; if exactly one, jump straight to it. */
export function useGuildJump(section: string) {
  const router = useRouter();
  const [guilds, setGuilds] = useState<{ id: string; name: string; icon: string | null }[] | null>(null);
  useEffect(() => {
    fetch('/api/guilds').then((r) => r.json()).then((d) => {
      const g: { id: string; name: string; icon: string | null }[] = d.guilds ?? [];
      setGuilds(g);
      if (g.length === 1) router.replace(guildHref(g[0].id, section));
    });
  }, [router, section]);
  return { guilds, section };
}

export function GuildPicker({ guilds, section }: { guilds: { id: string; name: string; icon: string | null }[] | null; section: string }) {
  if (guilds === null) return <div className="text-text-muted">Loading servers…</div>;
  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1 capitalize">{section}</h1>
      <p className="text-text-muted text-sm mb-6">Choose a server to manage.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {guilds.map((g) => (
          <a key={g.id} href={guildHref(g.id, section)} className="card-hover bg-card border border-border rounded-xl p-4 flex items-center gap-3">
            {g.icon ? <img src={g.icon} className="w-10 h-10 rounded-lg" alt="" /> : <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center text-accent font-bold">{g.name[0]}</div>}
            <div className="font-medium">{g.name}</div>
          </a>
        ))}
      </div>
    </div>
  );
}
