// language: TypeScript, dashboard — guild page with full section tabs (single page, all modules)
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface OverviewData {
  guild: { id: string; name: string; memberCount: number; protectionScore: number; iconUrl: string | null };
  modules: { antinuke: boolean; antiraid: boolean; antispam: boolean };
  stats: { events24h: number; incidents7d: number; openIncidents: number; openTickets: number; moderationActions: number; aiCalls7d: number };
  recentEvents: { id: number; type: string; severity: string; actor: string | null; risk: number; action: string | null; at: string }[];
  recentModActions: { id: number; action: string; user: string; mod: string; reason: string | null; at: string }[];
}

const sevColor: Record<string, string> = { low: 'text-success', medium: 'text-warning', high: 'text-accent', critical: 'text-accent font-semibold' };

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'security', label: 'Security' },
  { id: 'antinuke', label: 'Anti-Nuke' },
  { id: 'antiraid', label: 'Anti-Raid' },
  { id: 'trust', label: 'Trusted' },
  { id: 'incidents', label: 'Incidents' },
  { id: 'events', label: 'Events' },
  { id: 'ai', label: 'AI' },
  { id: 'emoji', label: 'Emoji' },
  { id: 'tickets', label: 'Tickets' },
];

export default function GuildPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const [data, setData] = useState<OverviewData | null>(null);
  const [tab, setTab] = useState('overview');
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
      {/* header */}
      <div className="flex items-center gap-4 mb-4">
        {data.guild.iconUrl ? <img src={data.guild.iconUrl} className="w-12 h-12 rounded-xl" alt="" /> : <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center text-accent font-bold">{data.guild.name[0]}</div>}
        <div>
          <h1 className="text-2xl font-semibold">{data.guild.name}</h1>
          <p className="text-text-muted text-sm">{data.guild.memberCount} members</p>
        </div>
        <div className="ml-auto flex gap-2">
          {(['antinuke', 'antiraid', 'antispam'] as const).map((m) => (
            <span key={m} className={`text-xs px-3 py-1.5 rounded-lg border ${data.modules[m] ? 'border-success/30 bg-success/10 text-success' : 'border-border bg-card text-text-muted'}`}>
              {m} {data.modules[m] ? 'ON' : 'OFF'}
            </span>
          ))}
        </div>
      </div>

      {/* tabs */}
      <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm whitespace-nowrap border-b-2 -mb-px transition-colors ${tab === t.id ? 'border-accent text-text-primary' : 'border-transparent text-text-muted hover:text-text-primary'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="text-xs text-text-muted mb-1">Protection Score</div>
              <div className={`text-3xl font-bold ${score >= 80 ? 'text-success' : score >= 50 ? 'text-warning' : 'text-accent'}`}>{score}</div>
            </div>
            <div className="bg-card border border-border rounded-xl p-4">
              <div className="text-xs text-text-muted mb-1">Events (24h)</div>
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-card border border-border rounded-xl p-4">
              <h2 className="font-medium mb-3 text-sm">Recent Security Events</h2>
              {data.recentEvents.length === 0 ? <p className="text-text-muted text-sm">No events yet.</p> : (
                <div className="space-y-2">
                  {data.recentEvents.map((e) => (
                    <div key={e.id} className="flex items-center gap-2 text-sm border-b border-border/50 pb-2 last:border-0">
                      <span className={`text-xs ${sevColor[e.severity] ?? ''}`}>{e.type}</span>
                      {e.action && <span className="text-text-muted text-xs">→ {e.action}</span>}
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
      )}

      {tab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl">
          <Link href={`/dashboard/guild/${guildId}/security`} className="card-hover bg-card border border-border rounded-xl p-4">
            <div className="font-medium text-sm">🛡️ Security Center</div>
            <div className="text-xs text-text-muted mt-1">Module toggles</div>
          </Link>
          <Link href={`/dashboard/guild/${guildId}/ai`} className="card-hover bg-card border border-border rounded-xl p-4">
            <div className="font-medium text-sm">🤖 AI Configuration</div>
            <div className="text-xs text-text-muted mt-1">Provider + keys (encrypted)</div>
          </Link>
          <a href={`/api/guild/${guildId}/security`} className="card-hover bg-card border border-border rounded-xl p-4">
            <div className="font-medium text-sm">⚙️ Raw Config API</div>
            <div className="text-xs text-text-muted mt-1">GET current config JSON</div>
          </a>
        </div>
      )}

      {(tab === 'antinuke' || tab === 'antiraid') && (
        <div className="bg-card border border-border rounded-xl p-5 max-w-2xl">
          <p className="text-sm text-text-muted">
            Configure per-event thresholds, punishments and exemptions in the Security Center, or via the
            <code className="mx-1 px-1.5 py-0.5 bg-surface rounded text-xs">/antinuke</code> slash command in Discord.
            {tab === 'antinuke' ? ' 21 event types are monitored.' : ' Join-rate, account-age scoring and auto-lockdown are available.'}
          </p>
          <SecurityConfigEditor guildId={guildId as string} section={tab} />
        </div>
      )}

      {tab === 'trust' && <TrustManager guildId={guildId as string} />}
      {tab === 'incidents' && <IncidentList guildId={guildId as string} />}
      {tab === 'events' && <EventList guildId={guildId as string} />}
      {tab === 'ai' && <AiConfigPanel guildId={guildId as string} />}
      {tab === 'emoji' && <EmojiAutomationManager guildId={guildId as string} />}
      {tab === 'tickets' && <TicketManager guildId={guildId as string} />}
    </div>
  );
}

// ---------- section components ----------

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="bg-card border border-border rounded-xl p-5 max-w-3xl">{title && <h2 className="font-medium mb-4 text-sm">{title}</h2>}{children}</div>;
}

function SecurityConfigEditor({ guildId, section }: { guildId: string; section: string }) {
  const [cfg, setCfg] = useState<Record<string, unknown> | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => { fetch(`/api/guild/${guildId}/security`).then((r) => r.json()).then(setCfg); }, [guildId]);
  if (!cfg) return <p className="text-text-muted text-sm mt-3">Loading config…</p>;
  const key = section === 'antinuke' ? 'antinukeConfig' : 'antiraidConfig';
  const val = JSON.stringify(cfg[key] ?? {}, null, 2);
  return (
    <div className="mt-4">
      <textarea value={val} readOnly rows={8} className="w-full bg-surface border border-border rounded-lg p-3 text-xs font-mono text-text-muted" />
      <p className="text-xs text-text-muted mt-2">Edit thresholds via slash command in Discord, or PATCH the /security API with this JSON shape.</p>
    </div>
  );
}

function TrustManager({ guildId }: { guildId: string }) {
  const [data, setData] = useState<{ users: { userId: string; addedBy: string; note?: string }[]; bots: { botId: string }[]; roles: { roleId: string }[] } | null>(null);
  const [input, setInput] = useState('');
  const [type, setType] = useState('user');
  const load = () => fetch(`/api/guild/${guildId}/trust`).then((r) => r.json()).then(setData);
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);

  const add = async () => {
    if (!input.trim()) return;
    await fetch(`/api/guild/${guildId}/trust`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, id: input.trim() }) });
    setInput(''); load();
  };
  const remove = async (t: string, id: string) => {
    await fetch(`/api/guild/${guildId}/trust`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: t, id }) });
    load();
  };

  if (!data) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <SectionCard title="🤝 Trusted Users, Bots & Roles — exempt from antinuke enforcement">
      <div className="flex gap-2 mb-4">
        <select value={type} onChange={(e) => setType(e.target.value)} className="bg-surface border border-border rounded-lg px-3 py-2 text-sm">
          <option value="user">User ID</option><option value="bot">Bot ID</option><option value="role">Role ID</option>
        </select>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Discord ID" className="flex-1 bg-surface border border-border rounded-lg px-3 py-2 text-sm" />
        <button onClick={add} className="bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-lg text-sm">Add</button>
      </div>
      {(['users', 'bots', 'roles'] as const).map((k) => (
        <div key={k} className="mb-3">
          <div className="text-xs uppercase text-text-muted mb-1">{k}</div>
          {data[k].length === 0 ? <p className="text-xs text-text-muted">none</p> : data[k].map((item) => {
            const id = (item as { userId?: string; botId?: string; roleId?: string }).userId ?? (item as { botId?: string }).botId ?? (item as { roleId?: string }).roleId;
            return (
              <div key={id} className="flex items-center gap-2 text-sm py-1 border-b border-border/50">
                <code className="text-xs">{id}</code>
                {('note' in item && item.note) && <span className="text-xs text-text-muted">{item.note}</span>}
                <button onClick={() => remove(k === 'users' ? 'user' : k === 'bots' ? 'bot' : 'role', id!)} className="ml-auto text-xs text-accent hover:underline">remove</button>
              </div>
            );
          })}
        </div>
      ))}
    </SectionCard>
  );
}

function IncidentList({ guildId }: { guildId: string }) {
  const [incidents, setIncidents] = useState<{ id: number; kind: string; severity: string; status: string; summary: string | null; createdAt: string }[] | null>(null);
  const load = () => fetch(`/api/guild/${guildId}/security-events?type=incidents`).then((r) => r.json()).then((d) => setIncidents(d.incidents ?? []));
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);

  const resolve = async (id: number, status: string) => {
    await fetch(`/api/guild/${guildId}/security-events`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ incidentId: id, status }) });
    load();
  };

  if (!incidents) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <SectionCard title="🚨 Security Incidents">
      {incidents.length === 0 ? <p className="text-text-muted text-sm">No incidents — the guild is quiet.</p> : incidents.map((i) => (
        <div key={i.id} className="border-b border-border/50 py-3">
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2 py-0.5 rounded-full ${i.severity === 'critical' || i.severity === 'high' ? 'bg-accent/10 text-accent' : 'bg-warning/10 text-warning'}`}>{i.severity}</span>
            <span className="text-sm font-medium">{i.kind}</span>
            <span className={`text-xs ml-auto ${i.status === 'open' ? 'text-accent' : 'text-success'}`}>{i.status}</span>
          </div>
          {i.summary && <p className="text-xs text-text-muted mt-1">{i.summary}</p>}
          <div className="flex gap-2 mt-2">
            {i.status === 'open' && (
              <>
                <button onClick={() => resolve(i.id, 'resolved')} className="text-xs px-2 py-1 rounded bg-success/10 text-success hover:bg-success/20">resolve</button>
                <button onClick={() => resolve(i.id, 'false_positive')} className="text-xs px-2 py-1 rounded bg-card text-text-muted hover:text-text-primary">false positive</button>
              </>
            )}
            <span className="text-xs text-text-muted ml-auto">{new Date(i.createdAt).toLocaleString()}</span>
          </div>
        </div>
      ))}
    </SectionCard>
  );
}

function EventList({ guildId }: { guildId: string }) {
  const [events, setEvents] = useState<{ id: number; type: string; severity: string; actorId: string | null; riskScore: number; actionTaken: string | null; createdAt: string }[] | null>(null);
  useEffect(() => { fetch(`/api/guild/${guildId}/security-events?type=events&limit=50`).then((r) => r.json()).then((d) => setEvents(d.events ?? [])); }, [guildId]);
  if (!events) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <SectionCard title="📊 Security Events (latest 50)">
      {events.length === 0 ? <p className="text-text-muted text-sm">No events.</p> : (
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-text-muted border-b border-border"><th className="py-2">Type</th><th>Severity</th><th>Actor</th><th>Risk</th><th>Action</th><th className="text-right">When</th></tr></thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-border/50">
                <td className="py-2">{e.type}</td>
                <td className={sevColor[e.severity] ?? ''}>{e.severity}</td>
                <td className="text-text-muted text-xs">{e.actorId ?? '—'}</td>
                <td>{e.riskScore}</td>
                <td className="text-text-muted text-xs">{e.actionTaken ?? '—'}</td>
                <td className="text-text-muted text-xs text-right">{new Date(e.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </SectionCard>
  );
}

function AiConfigPanel({ guildId }: { guildId: string }) {
  return (
    <SectionCard title="🤖 AI Configuration">
      <Link href={`/dashboard/guild/${guildId}/ai`} className="text-accent text-sm hover:underline">Open the full AI configuration page →</Link>
    </SectionCard>
  );
}

function EmojiAutomationManager({ guildId }: { guildId: string }) {
  const [rules, setRules] = useState<{ id: number; userId: string; emoji1: string | null; emoji2: string | null; emoji3: string | null; enabled: boolean }[] | null>(null);
  const [userId, setUserId] = useState('');
  const load = () => fetch(`/api/guild/${guildId}/emoji-automation`).then((r) => r.json()).then((d) => setRules(d.rules ?? []));
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);

  const add = async () => {
    if (!userId.trim()) return;
    await fetch(`/api/guild/${guildId}/emoji-automation`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: userId.trim(), enabled: true }) });
    setUserId(''); load();
  };
  const remove = async (id: string) => {
    await fetch(`/api/guild/${guildId}/emoji-automation`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: id }) });
    load();
  };

  if (!rules) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <SectionCard title="⚡ Emoji Automation — 3 custom emojis react when a watched user is mentioned">
      <div className="flex gap-2 mb-4">
        <input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="Discord user ID (e.g. 1334166827508695082)" className="flex-1 bg-surface border border-border rounded-lg px-3 py-2 text-sm" />
        <button onClick={add} className="bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-lg text-sm">Add rule</button>
      </div>
      {rules.length === 0 ? <p className="text-text-muted text-sm">No rules yet.</p> : rules.map((r) => (
        <div key={r.id} className="flex items-center gap-2 py-2 border-b border-border/50 text-sm">
          <code className="text-xs">{r.userId}</code>
          <span className="text-xs text-text-muted">{[r.emoji1, r.emoji2, r.emoji3].filter(Boolean).join(' ') || '(emojis auto-assigned)'}</span>
          <span className={`text-xs ${r.enabled ? 'text-success' : 'text-text-muted'}`}>{r.enabled ? 'active' : 'paused'}</span>
          <button onClick={() => remove(r.userId)} className="ml-auto text-xs text-accent hover:underline">remove</button>
        </div>
      ))}
      <p className="text-xs text-text-muted mt-3">Default owner <code>{'1334166827508695082'}</code> is seeded automatically on each guild the bot joins.</p>
    </SectionCard>
  );
}

function TicketManager({ guildId }: { guildId: string }) {
  const [stats, setStats] = useState<{ total: number; open: number; closed: number; avgRating: number | null } | null>(null);
  const [tickets, setTickets] = useState<{ id: number; userTag: string; status: string; subject: string | null; createdAt: string }[] | null>(null);
  useEffect(() => {
    fetch(`/api/guild/${guildId}/tickets?view=stats`).then((r) => r.json()).then((d) => setStats(d.stats ?? null));
    fetch(`/api/guild/${guildId}/tickets`).then((r) => r.json()).then((d) => setTickets(d.tickets ?? []));
  }, [guildId]);
  if (!stats || !tickets) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <div>
      <div className="grid grid-cols-3 gap-4 mb-6 max-w-md">
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <div className="text-xs text-text-muted">Open</div><div className="text-2xl font-bold">{stats.open}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <div className="text-xs text-text-muted">Closed</div><div className="text-2xl font-bold">{stats.closed}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 text-center">
          <div className="text-xs text-text-muted">Avg Rating</div><div className="text-2xl font-bold">{stats.avgRating ? stats.avgRating.toFixed(1) : '—'}</div>
        </div>
      </div>
      <SectionCard title="🎫 Recent Tickets">
        {tickets.length === 0 ? <p className="text-text-muted text-sm">No tickets yet.</p> : tickets.map((t) => (
          <div key={t.id} className="flex items-center gap-2 py-2 border-b border-border/50 text-sm">
            <span className={`text-xs px-2 py-0.5 rounded-full ${t.status === 'open' ? 'bg-success/10 text-success' : 'bg-card text-text-muted'}`}>{t.status}</span>
            <span>{t.userTag}</span>
            {t.subject && <span className="text-text-muted text-xs">{t.subject}</span>}
            <span className="text-xs text-text-muted ml-auto">{new Date(t.createdAt).toLocaleString()}</span>
          </div>
        ))}
      </SectionCard>
    </div>
  );
}
