// language: TypeScript, dashboard — server selection
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Guild { id: string; name: string; icon: string | null; owner: boolean; isBotPresent: boolean; protectionScore: number | null; modules: { antinuke: boolean; antiraid: boolean; antispam: boolean }; }

export default function ServersPage() {
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/guilds').then((r) => r.json()).then((d) => { setGuilds(d.guilds ?? []); setLoading(false); });
  }, []);

  if (loading) return <div className="text-text-muted">Loading servers…</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1">Your Servers</h1>
      <p className="text-text-muted text-sm mb-6">Servers where you have Manage Server or Administrator permission.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {guilds.map((g) => (
          <Link key={g.id} href={`/dashboard/guild/${g.id}`}
            className="card-hover block bg-card border border-border rounded-xl p-4">
            <div className="flex items-center gap-3">
              {g.icon ? <img src={g.icon} className="w-10 h-10 rounded-lg" alt="" /> : <div className="w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center text-accent font-bold">{g.name[0]}</div>}
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{g.name}</div>
                <div className="text-xs text-text-muted">{g.isBotPresent ? '🟢 Bot active' : '⚪ Bot not invited'}</div>
              </div>
            </div>
            {g.isBotPresent && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {g.modules.antinuke && <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/10 text-accent">Anti-Nuke</span>}
                {g.modules.antiraid && <span className="text-[10px] px-2 py-0.5 rounded-full bg-info/10 text-info">Anti-Raid</span>}
                {g.modules.antispam && <span className="text-[10px] px-2 py-0.5 rounded-full bg-success/10 text-success">Anti-Spam</span>}
                {g.protectionScore != null && <span className="text-[10px] px-2 py-0.5 rounded-full bg-card text-text-muted">Score {g.protectionScore}</span>}
              </div>
            )}
          </Link>
        ))}
      </div>
      {guilds.length === 0 && (
        <div className="bg-card border border-border rounded-xl p-8 text-center">
          <p className="text-text-muted">No manageable servers found.</p>
          <p className="text-xs text-text-muted mt-2">You need Manage Server permission in at least one server.</p>
        </div>
      )}
    </div>
  );
}
