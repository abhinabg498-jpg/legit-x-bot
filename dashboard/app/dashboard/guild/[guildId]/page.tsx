// language: TypeScript, dashboard — main overview (real DB data)
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface OverviewData {
  guild: { id: string; name: string; memberCount: number; protectionScore: number; iconUrl: string | null };
  modules: { antinuke: boolean; antiraid: boolean; antispam: boolean };
  stats: { events24h: number; incidents7d: number; openIncidents: number; openTickets: number; moderationActions: number; aiCalls7d: number };
  recentEvents: { id: number; type: string; severity: string; actor: string | null; risk: number; action: string | null; at: string }[];
  recentModActions: { id: number; action: string; user: string; mod: string; reason: string | null; at: string }[];
}

const sevColor: Record<string, string> = { low: 'text-success', medium: 'text-warning', high: 'text-accent', critical: 'text-accent font-semibold' };

export default function GuildOverview() {
  const { guildId } = useParams<{ guildId: string }>();
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/guild/${guildId}/overview`).then(async (r) => {
      if (!r.ok) { setError((await r.json()).error ?? 'Failed'); return; }
      setData(await r.json());
    });
  }, [guildId]);

  if (error) return <div className="bg-card border border-accent/30 rounded-xl p-6 text-accent">{error}</div>;
  if (!data) return <div className="text-text-muted">Loading…</div>;

  const score = data.guild.protectionScore ?? 0;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        {data.guild.iconUrl && <img src={data.guild.iconUrl} className="w-12 h-12 rounded-xl" alt="" />}
        <div>
          <h1 className="text-2xl font-semibold">{data.guild.name}</h1>
          <p className="text-text-muted text-sm">{data.guild.memberCount} members</p>
        </div>
        <div className="ml-auto flex gap-2">
          {(['antinuke', 'antiraid', 'antispam'] as const).map((m) => (
            <span key={m} className={`text-xs px-3 py-1.5 rounded-lg border ${data.modules[m] ? 'border-success/30 bg-success/10 text-success' : 'border-border bg-card text-text-muted'}`}>
              {m === 'antinuke' ? '☢️ Anti-Nuke' : m === 'antiraid' ? '⚔️ Anti-Raid' : '📢 Anti-Spam'} {data.modules[m] ? 'ON' : 'OFF'}
            </span>
          ))}
        </div>
      </div>

      {/* stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted mb-1">Protection Score</div>
          <div className={`text-3xl font-bold ${score >= 80 ? 'text-success' : score >= 50 ? 'text-warning' : 'text-accent'}`}>{score}</div>
          <div className="text-[10px] text-text-muted mt-1">Run /security scan to update</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted mb-1">Security Events (24h)</div>
          <div className="text-3xl font-bold">{data.stats.events24h}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted mb-1">Open Incidents</div>
          <div className={`text-3xl font-bold ${data.stats.openIncidents > 0 ? 'text-accent' : 'text-success'}`}>{data.stats.openIncidents}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-text-muted mb-1">Open Tickets</div>
          <div className="text-3xl font-bold">{data.stats.openTickets}</div>
        </div>
      </div>

      {/* activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-medium mb-3 text-sm">Recent Security Events</h2>
          {data.recentEvents.length === 0 ? <p className="text-text-muted text-sm">No events yet.</p> : (
            <div className="space-y-2">
              {data.recentEvents.map((e) => (
                <div key={e.id} className="flex items-center gap-2 text-sm border-b border-border/50 pb-2 last:border-0">
                  <span className={`text-xs ${sevColor[e.severity] ?? ''}`}>{e.type}</span>
                  <span className="text-text-muted text-xs ml-auto">{new Date(e.at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <h2 className="font-medium mb-3 text-sm">Recent Moderation Actions</h2>
          {data.recentModActions.length === 0 ? <p className="text-text-muted text-sm">No actions yet.</p> : (
            <div className="space-y-2">
              {data.recentModActions.map((m) => (
                <div key={m.id} className="text-sm border-b border-border/50 pb-2 last:border-0">
                  <span className="text-accent text-xs uppercase">{m.action}</span> <span className="text-text-muted">{m.user}</span>
                  {m.reason && <div className="text-xs text-text-muted">{m.reason}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
