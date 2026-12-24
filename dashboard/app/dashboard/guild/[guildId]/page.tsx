// language: TypeScript, dashboard — guild page with full section tabs (single page, all modules)
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiJson } from '@/lib/client';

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
const TAB_IDS = new Set(TABS.map((t) => t.id));

export default function GuildPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const [data, setData] = useState<OverviewData | null>(null);
  const [tab, setTab] = useState('overview');
  const [error, setError] = useState<string | null>(null);

  // initial tab from ?tab=... (read client-side to avoid useSearchParams prerender constraints)
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t && TAB_IDS.has(t)) setTab(t);
  }, []);

  useEffect(() => {
    fetch(`/api/guild/${guildId}/overview`).then(async (r) => {
      if (!r.ok) { setError((await r.json()).error ?? 'Failed'); return; }
      setData(await r.json());
    });
  }, [guildId]);

  const selectTab = (id: string) => {
    setTab(id);
    const url = new URL(window.location.href);
    if (id === 'overview') url.searchParams.delete('tab'); else url.searchParams.set('tab', id);
    window.history.replaceState(null, '', url.toString());
  };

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
          <button key={t.id} onClick={() => selectTab(t.id)}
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

      {tab === 'antinuke' && (
        <div className="bg-card border border-border rounded-xl p-5">
          <AntinukeRulesEditor guildId={guildId as string} />
        </div>
      )}

      {(tab === 'antiraid' || tab === 'antispam') && (
        <div className="bg-card border border-border rounded-xl p-5 max-w-3xl">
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
  return <div className="bg-card border border-border rounded-xl p-5 max-w-4xl">{title && <h2 className="font-medium mb-4 text-sm">{title}</h2>}{children}</div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-text-muted block mb-1">{label}</span>
      {children}
    </label>
  );
}

const inputCls = 'w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus-accent';
const btnCls = 'bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50';

interface AntinukeRuleRow {
  event: string; severity: string; threshold: number; windowSec: number;
  punishment: string; enabled: boolean; notifyChannelId: string | null; customized: boolean;
}

function AntinukeRulesEditor({ guildId }: { guildId: string }) {
  const [rules, setRules] = useState<AntinukeRuleRow[] | null>(null);
  const [punishments, setPunishments] = useState<string[]>([]);
  const [status, setStatus] = useState<Record<string, string>>({});
  const load = () => fetch(`/api/guild/${guildId}/antinuke`).then((r) => r.json()).then((d) => {
    setRules(d.rules ?? []); setPunishments(d.punishments ?? []);
  });
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);

  const patch = (event: string, change: Partial<AntinukeRuleRow>) => {
    setRules((rs) => rs?.map((r) => (r.event === event ? { ...r, ...change } : r)) ?? null);
  };
  const save = async (rule: AntinukeRuleRow) => {
    setStatus((s) => ({ ...s, [rule.event]: 'saving…' }));
    try {
      await apiJson(`/api/guild/${guildId}/antinuke`, 'PATCH', {
        event: rule.event, threshold: rule.threshold, windowSec: rule.windowSec,
        punishment: rule.punishment, enabled: rule.enabled, notifyChannelId: rule.notifyChannelId,
      });
      setStatus((s) => ({ ...s, [rule.event]: '✓ saved' }));
    } catch (e) { setStatus((s) => ({ ...s, [rule.event]: `⚠ ${(e as Error).message}` })); }
    setTimeout(() => setStatus((s) => ({ ...s, [rule.event]: '' })), 2500);
  };

  if (!rules) return <p className="text-text-muted text-sm">Loading rules…</p>;
  return (
    <div>
      <h2 className="font-medium mb-1 text-sm">☢️ Anti-Nuke Rules — {rules.length} monitored events</h2>
      <p className="text-xs text-text-muted mb-4">Threshold = occurrences of the event within the window before enforcement fires. Changes apply to the live bot immediately.</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-text-muted border-b border-border">
              <th className="py-2 pr-2">Event</th><th className="pr-2">Threshold</th><th className="pr-2">Window (s)</th>
              <th className="pr-2">Punishment</th><th className="pr-2">Active</th><th className="pr-2">Notify channel ID</th><th />
            </tr>
          </thead>
          <tbody>
            {rules.map((r) => (
              <tr key={r.event} className="border-b border-border/50">
                <td className="py-1.5 pr-2">
                  <div className="font-mono text-xs">{r.event}</div>
                  <div className="text-[10px] text-text-muted uppercase">{r.severity}{r.customized ? ' · custom' : ''}</div>
                </td>
                <td className="pr-2"><input type="number" min={1} max={50} value={r.threshold}
                  onChange={(e) => patch(r.event, { threshold: +e.target.value })} className="w-16 bg-surface border border-border rounded px-2 py-1 text-xs" /></td>
                <td className="pr-2"><input type="number" min={1} max={600} value={r.windowSec}
                  onChange={(e) => patch(r.event, { windowSec: +e.target.value })} className="w-20 bg-surface border border-border rounded px-2 py-1 text-xs" /></td>
                <td className="pr-2">
                  <select value={r.punishment} onChange={(e) => patch(r.event, { punishment: e.target.value })}
                    className="bg-surface border border-border rounded px-2 py-1 text-xs">
                    {punishments.map((p) => <option key={p} value={p}>{p.replace('_', ' ')}</option>)}
                  </select>
                </td>
                <td className="pr-2"><input type="checkbox" checked={r.enabled}
                  onChange={(e) => patch(r.event, { enabled: e.target.checked })} /></td>
                <td className="pr-2"><input value={r.notifyChannelId ?? ''} placeholder="optional"
                  onChange={(e) => patch(r.event, { notifyChannelId: e.target.value.trim() || null })} className="w-32 bg-surface border border-border rounded px-2 py-1 text-xs" /></td>
                <td className="whitespace-nowrap">
                  <button onClick={() => save(r)} className="text-xs px-2 py-1 rounded bg-accent/10 text-accent hover:bg-accent/20">save</button>
                  {status[r.event] && <span className="text-[10px] text-text-muted ml-1">{status[r.event]}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SecurityConfigEditor({ guildId, section }: { guildId: string; section: string }) {
  const [cfg, setCfg] = useState<Record<string, any> | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const load = () => fetch(`/api/guild/${guildId}/security`).then((r) => r.json()).then((d) => {
    if (section === 'antiraid') {
      setCfg({ joinThreshold: 10, joinWindowSec: 30, minAccountAgeDays: 7, mentionSpamCount: 6, timeoutMinutes: 60, autoLockdown: true, ...(d.antiraidConfig ?? {}) });
    } else {
      const sp = d.antispamConfig ?? {};
      const am = (sp.automod ?? {}) as Record<string, any>;
      setCfg({
        msgThreshold: sp.msgThreshold ?? 7, windowSec: sp.windowSec ?? 5, duplicateThreshold: sp.duplicateThreshold ?? 4,
        timeoutMinutes: sp.timeoutMinutes ?? 10, action: sp.action ?? 'both',
        antiLink: am.antiLink ?? false, antiInvite: am.antiInvite ?? true, antiPhishing: am.antiPhishing ?? true, antiScam: am.antiScam ?? true,
        allowlistedDomains: (am.allowlistedDomains ?? ['discord.com', 'github.com', 'youtube.com', 'youtu.be', 'openai.com']).join(', '),
        allowlistedInvites: (am.allowlistedInvites ?? []).join(', '),
      });
    }
  });
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId, section]);

  if (!cfg) return <p className="text-text-muted text-sm">Loading config…</p>;

  const save = async () => {
    setBusy(true); setMsg('');
    try {
      if (section === 'antiraid') {
        await apiJson(`/api/guild/${guildId}/security`, 'PATCH', {
          antiraidConfig: {
            joinThreshold: cfg.joinThreshold, joinWindowSec: cfg.joinWindowSec, minAccountAgeDays: cfg.minAccountAgeDays,
            mentionSpamCount: cfg.mentionSpamCount, timeoutMinutes: cfg.timeoutMinutes, autoLockdown: cfg.autoLockdown,
          },
        });
      } else {
        await apiJson(`/api/guild/${guildId}/security`, 'PATCH', {
          antispamConfig: {
            msgThreshold: cfg.msgThreshold, windowSec: cfg.windowSec, duplicateThreshold: cfg.duplicateThreshold,
            timeoutMinutes: cfg.timeoutMinutes, action: cfg.action,
            automod: {
              antiLink: cfg.antiLink, antiInvite: cfg.antiInvite, antiPhishing: cfg.antiPhishing, antiScam: cfg.antiScam,
              allowlistedDomains: String(cfg.allowlistedDomains).split(',').map((s) => s.trim()).filter(Boolean),
              allowlistedInvites: String(cfg.allowlistedInvites).split(',').map((s) => s.trim()).filter(Boolean),
            },
          },
        });
      }
      setMsg('✓ Saved');
      setTimeout(() => setMsg(''), 2500);
    } catch (e) { setMsg(`⚠ ${(e as Error).message}`); }
    setBusy(false);
  };

  const num = (key: string, label: string, min: number, max: number) => (
    <Field label={label}>
      <input type="number" min={min} max={max} value={cfg[key]} onChange={(e) => setCfg({ ...cfg, [key]: +e.target.value })} className={inputCls} />
    </Field>
  );

  return (
    <div className="space-y-4">
      {section === 'antiraid' ? (
        <>
          <h2 className="font-medium text-sm">⚔️ Anti-Raid Configuration</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {num('joinThreshold', 'Join threshold (joins)', 3, 100)}
            {num('joinWindowSec', 'Window (seconds)', 5, 300)}
            {num('minAccountAgeDays', 'Min account age (days)', 0, 90)}
            {num('mentionSpamCount', 'Mass-mention threshold', 2, 20)}
            {num('timeoutMinutes', 'Timeout (minutes)', 1, 1440)}
            <label className="flex items-center gap-2 text-sm pt-5">
              <input type="checkbox" checked={!!cfg.autoLockdown} onChange={(e) => setCfg({ ...cfg, autoLockdown: e.target.checked })} />
              Auto-lockdown on raid
            </label>
          </div>
        </>
      ) : (
        <>
          <h2 className="font-medium text-sm">📢 Anti-Spam Configuration</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {num('msgThreshold', 'Messages per window', 3, 30)}
            {num('windowSec', 'Window (seconds)', 1, 60)}
            {num('duplicateThreshold', 'Duplicate threshold', 2, 10)}
            {num('timeoutMinutes', 'Timeout (minutes)', 1, 1440)}
            <Field label="Action">
              <select value={cfg.action} onChange={(e) => setCfg({ ...cfg, action: e.target.value })} className={inputCls}>
                <option value="delete">delete</option><option value="timeout">timeout</option><option value="both">both</option>
              </select>
            </Field>
          </div>
          <h2 className="font-medium text-sm pt-2">🧹 Content AutoMod</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            {(['antiInvite', 'antiPhishing', 'antiScam', 'antiLink'] as const).map((k) => (
              <label key={k} className="flex items-center gap-2">
                <input type="checkbox" checked={!!cfg[k]} onChange={(e) => setCfg({ ...cfg, [k]: e.target.checked })} /> {k}
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Allowlisted domains (comma-separated)">
              <input value={cfg.allowlistedDomains} onChange={(e) => setCfg({ ...cfg, allowlistedDomains: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Allowlisted invite codes (comma-separated)">
              <input value={cfg.allowlistedInvites} onChange={(e) => setCfg({ ...cfg, allowlistedInvites: e.target.value })} className={inputCls} />
            </Field>
          </div>
        </>
      )}
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className={btnCls}>{busy ? 'Saving…' : 'Save Configuration'}</button>
        {msg && <span className="text-sm">{msg}</span>}
      </div>
    </div>
  );
}

function TrustManager({ guildId }: { guildId: string }) {
  const [data, setData] = useState<{ users: { userId: string; addedBy: string; note?: string }[]; bots: { botId: string }[]; roles: { roleId: string }[] } | null>(null);
  const [input, setInput] = useState('');
  const [type, setType] = useState('user');
  const [err, setErr] = useState('');
  const load = () => fetch(`/api/guild/${guildId}/trust`).then((r) => r.json()).then(setData);
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);

  const add = async () => {
    if (!input.trim()) return;
    setErr('');
    try {
      await apiJson(`/api/guild/${guildId}/trust`, 'POST', { type, id: input.trim() });
      setInput(''); load();
    } catch (e) { setErr((e as Error).message); }
  };
  const remove = async (t: string, id: string) => {
    try {
      await apiJson(`/api/guild/${guildId}/trust`, 'DELETE', { type: t, id });
      load();
    } catch (e) { setErr((e as Error).message); }
  };

  if (!data) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <SectionCard title="🤝 Trusted Users, Bots & Roles — exempt from antinuke enforcement">
      <div className="flex gap-2 mb-2">
        <select value={type} onChange={(e) => setType(e.target.value)} className="bg-surface border border-border rounded-lg px-3 py-2 text-sm">
          <option value="user">User ID</option><option value="bot">Bot ID</option><option value="role">Role ID</option>
        </select>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Discord ID" className="flex-1 bg-surface border border-border rounded-lg px-3 py-2 text-sm" />
        <button onClick={add} className={btnCls}>Add</button>
      </div>
      {err && <p className="text-xs text-accent mb-2">{err}</p>}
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
  const [err, setErr] = useState('');
  const load = () => fetch(`/api/guild/${guildId}/security-events?type=incidents`).then((r) => r.json()).then((d) => setIncidents(d.incidents ?? []));
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);

  const resolve = async (id: number, status: string) => {
    setErr('');
    try {
      await apiJson(`/api/guild/${guildId}/security-events`, 'PATCH', { incidentId: id, status });
      load();
    } catch (e) { setErr((e as Error).message); }
  };

  if (!incidents) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <SectionCard title="🚨 Security Incidents">
      {err && <p className="text-xs text-accent mb-2">{err}</p>}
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
                <button onClick={() => resolve(i.id, 'mitigated')} className="text-xs px-2 py-1 rounded bg-warning/10 text-warning hover:bg-warning/20">mitigated</button>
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
  const [filter, setFilter] = useState('');
  const load = () => fetch(`/api/guild/${guildId}/security-events?type=events&limit=100`).then((r) => r.json()).then((d) => setEvents(d.events ?? []));
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);
  if (!events) return <p className="text-text-muted text-sm">Loading…</p>;
  const shown = filter ? events.filter((e) => e.type.toLowerCase().includes(filter.toLowerCase()) || (e.actorId ?? '').includes(filter)) : events;
  return (
    <SectionCard title="📊 Security Events (latest 100)">
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter by type or actor ID" className={`${inputCls} mb-3 max-w-sm`} />
      {shown.length === 0 ? <p className="text-text-muted text-sm">No events.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-text-muted border-b border-border"><th className="py-2">Type</th><th>Severity</th><th>Actor</th><th>Risk</th><th>Action</th><th className="text-right">When</th></tr></thead>
            <tbody>
              {shown.map((e) => (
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
        </div>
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

interface EmojiRule { id: number; userId: string; emoji1: string | null; emoji2: string | null; emoji3: string | null; enabled: boolean; cooldownSec: number; }

function EmojiAutomationManager({ guildId }: { guildId: string }) {
  const [rules, setRules] = useState<EmojiRule[] | null>(null);
  const [userId, setUserId] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const load = () => fetch(`/api/guild/${guildId}/emoji-automation`).then((r) => r.json()).then((d) => setRules(d.rules ?? []));
  useEffect(() => { load(); /* eslint-disable-line */ }, [guildId]);

  const updateLocal = (id: number, change: Partial<EmojiRule>) => setRules((rs) => rs?.map((r) => (r.id === id ? { ...r, ...change } : r)) ?? null);

  const add = async () => {
    if (!userId.trim()) return;
    setErr('');
    try {
      await apiJson(`/api/guild/${guildId}/emoji-automation`, 'POST', { userId: userId.trim(), enabled: true });
      setUserId(''); load();
    } catch (e) { setErr((e as Error).message); }
  };
  const save = async (r: EmojiRule) => {
    setErr(''); setMsg('');
    try {
      await apiJson(`/api/guild/${guildId}/emoji-automation`, 'POST', {
        userId: r.userId, emoji1: r.emoji1, emoji2: r.emoji2, emoji3: r.emoji3, enabled: r.enabled, cooldownSec: r.cooldownSec,
      });
      setMsg(`✓ Saved ${r.userId}`); setTimeout(() => setMsg(''), 2500);
    } catch (e) { setErr((e as Error).message); }
  };
  const remove = async (id: string) => {
    setErr('');
    try {
      await apiJson(`/api/guild/${guildId}/emoji-automation`, 'DELETE', { userId: id });
      load();
    } catch (e) { setErr((e as Error).message); }
  };

  if (!rules) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <SectionCard title="⚡ Emoji Automation — 3 custom emojis react when a watched user is mentioned">
      <div className="flex gap-2 mb-2 max-w-xl">
        <input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="Discord user ID (e.g. 1334166827508695082)" className={inputCls} />
        <button onClick={add} className={btnCls}>Add rule</button>
      </div>
      {err && <p className="text-xs text-accent mb-2">{err}</p>}
      {msg && <p className="text-xs text-success mb-2">{msg}</p>}
      {rules.length === 0 ? <p className="text-text-muted text-sm">No rules yet.</p> : rules.map((r) => (
        <div key={r.id} className="grid grid-cols-12 gap-2 items-center py-2 border-b border-border/50 text-sm">
          <code className="col-span-3 text-xs truncate" title={r.userId}>{r.userId}</code>
          <input value={r.emoji1 ?? ''} placeholder="emoji 1" onChange={(e) => updateLocal(r.id, { emoji1: e.target.value })} className="col-span-2 bg-surface border border-border rounded px-2 py-1 text-xs" />
          <input value={r.emoji2 ?? ''} placeholder="emoji 2" onChange={(e) => updateLocal(r.id, { emoji2: e.target.value })} className="col-span-2 bg-surface border border-border rounded px-2 py-1 text-xs" />
          <input value={r.emoji3 ?? ''} placeholder="emoji 3" onChange={(e) => updateLocal(r.id, { emoji3: e.target.value })} className="col-span-2 bg-surface border border-border rounded px-2 py-1 text-xs" />
          <input type="number" min={0} max={300} value={r.cooldownSec} title="cooldown seconds" onChange={(e) => updateLocal(r.id, { cooldownSec: +e.target.value })} className="col-span-1 bg-surface border border-border rounded px-1 py-1 text-xs" />
          <label className="col-span-1 flex items-center gap-1 text-[10px] text-text-muted">
            <input type="checkbox" checked={r.enabled} onChange={(e) => updateLocal(r.id, { enabled: e.target.checked })} /> on
          </label>
          <div className="col-span-1 flex gap-1 justify-end">
            <button onClick={() => save(r)} className="text-xs px-2 py-1 rounded bg-accent/10 text-accent hover:bg-accent/20">save</button>
            <button onClick={() => remove(r.userId)} className="text-xs text-accent hover:underline">×</button>
          </div>
        </div>
      ))}
      <p className="text-xs text-text-muted mt-3">Emoji values accept custom emoji mentions (<code>&lt;:name:id&gt;</code>), unicode emoji, or <code>name:id</code>. Default owner <code>1334166827508695082</code> is seeded automatically on each guild the bot joins.</p>
    </SectionCard>
  );
}

interface TicketPanelRow {
  id: number; name: string; title: string; description: string | null; color: string; channelId: string | null; messageId: string | null;
  useDropdown: boolean; buttonLabel: string; ticketChannelPrefix: string; maxOpenPerUser: number; enabled: boolean;
  categories: { id: number; label: string; description: string | null; emoji: string | null; priority: number }[];
  openTickets: number;
}

function TicketManager({ guildId }: { guildId: string }) {
  const [stats, setStats] = useState<{ total: number; open: number; closed: number; avgRating: number | null } | null>(null);
  const [tickets, setTickets] = useState<{ id: number; userTag: string; status: string; subject: string | null; createdAt: string }[] | null>(null);
  const [panels, setPanels] = useState<TicketPanelRow[] | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [newPanel, setNewPanel] = useState({ name: '', title: 'Support Tickets', description: '', color: '#E31B2F', buttonLabel: 'Open Ticket', useDropdown: true, ticketChannelPrefix: 'ticket' });
  const [catDraft, setCatDraft] = useState<Record<number, { label: string; emoji: string; description: string }>>({});

  const loadPanels = () => fetch(`/api/guild/${guildId}/tickets/panels`).then((r) => r.json()).then((d) => setPanels(d.panels ?? []));
  useEffect(() => {
    fetch(`/api/guild/${guildId}/tickets?view=stats`).then((r) => r.json()).then((d) => setStats(d.stats ?? null));
    fetch(`/api/guild/${guildId}/tickets`).then((r) => r.json()).then((d) => setTickets(d.tickets ?? []));
    loadPanels();
  }, [guildId]);

  const createPanel = async () => {
    if (!newPanel.name.trim()) return;
    setErr(''); setMsg('');
    try {
      await apiJson(`/api/guild/${guildId}/tickets/panels`, 'POST', { ...newPanel, name: newPanel.name.trim() });
      setNewPanel({ name: '', title: 'Support Tickets', description: '', color: '#E31B2F', buttonLabel: 'Open Ticket', useDropdown: true, ticketChannelPrefix: 'ticket' });
      setMsg('✓ Panel created'); setTimeout(() => setMsg(''), 2500);
      loadPanels();
    } catch (e) { setErr((e as Error).message); }
  };
  const patchPanel = async (p: TicketPanelRow, change: Partial<TicketPanelRow>) => {
    setPanels((ps) => ps?.map((x) => (x.id === p.id ? { ...x, ...change } : x)) ?? null);
  };
  const savePanel = async (p: TicketPanelRow) => {
    setErr(''); setMsg('');
    try {
      await apiJson(`/api/guild/${guildId}/tickets/panels`, 'PATCH', {
        id: p.id, title: p.title, description: p.description, color: p.color, useDropdown: p.useDropdown,
        buttonLabel: p.buttonLabel, ticketChannelPrefix: p.ticketChannelPrefix, maxOpenPerUser: p.maxOpenPerUser, enabled: p.enabled,
      });
      setMsg(`✓ Saved panel ${p.name}`); setTimeout(() => setMsg(''), 2500);
    } catch (e) { setErr((e as Error).message); }
  };
  const deletePanel = async (p: TicketPanelRow) => {
    setErr('');
    try {
      await apiJson(`/api/guild/${guildId}/tickets/panels`, 'DELETE', { id: p.id });
      loadPanels();
    } catch (e) { setErr((e as Error).message); }
  };
  const addCategory = async (panelId: number) => {
    const draft = catDraft[panelId];
    if (!draft?.label?.trim()) return;
    setErr('');
    try {
      await apiJson(`/api/guild/${guildId}/tickets`, 'POST', {
        panelId, label: draft.label.trim(), emoji: draft.emoji || null, description: draft.description || null,
      });
      setCatDraft((d) => ({ ...d, [panelId]: { label: '', emoji: '', description: '' } }));
      loadPanels();
    } catch (e) { setErr((e as Error).message); }
  };
  const removeCategory = async (id: number) => {
    setErr('');
    try {
      await apiJson(`/api/guild/${guildId}/tickets`, 'DELETE', { id });
      loadPanels();
    } catch (e) { setErr((e as Error).message); }
  };

  if (!stats || !tickets || !panels) return <p className="text-text-muted text-sm">Loading…</p>;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4 max-w-md">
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

      {err && <p className="text-xs text-accent">{err}</p>}
      {msg && <p className="text-xs text-success">{msg}</p>}

      <SectionCard title="🧱 Panel Builder — create and edit ticket panels">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
          <Field label="Panel name (unique)"><input value={newPanel.name} onChange={(e) => setNewPanel({ ...newPanel, name: e.target.value })} className={inputCls} /></Field>
          <Field label="Embed title"><input value={newPanel.title} onChange={(e) => setNewPanel({ ...newPanel, title: e.target.value })} className={inputCls} /></Field>
          <Field label="Color (hex)"><input value={newPanel.color} onChange={(e) => setNewPanel({ ...newPanel, color: e.target.value })} className={inputCls} /></Field>
          <Field label="Button label"><input value={newPanel.buttonLabel} onChange={(e) => setNewPanel({ ...newPanel, buttonLabel: e.target.value })} className={inputCls} /></Field>
          <Field label="Channel prefix"><input value={newPanel.ticketChannelPrefix} onChange={(e) => setNewPanel({ ...newPanel, ticketChannelPrefix: e.target.value })} className={inputCls} /></Field>
          <label className="flex items-center gap-2 text-sm pt-5"><input type="checkbox" checked={newPanel.useDropdown} onChange={(e) => setNewPanel({ ...newPanel, useDropdown: e.target.checked })} /> Use dropdown menu</label>
        </div>
        <Field label="Description"><textarea value={newPanel.description} onChange={(e) => setNewPanel({ ...newPanel, description: e.target.value })} rows={2} className={inputCls} /></Field>
        <button onClick={createPanel} className={`${btnCls} mt-3`}>Create Panel</button>
        <p className="text-xs text-text-muted mt-2">After saving, deploy in Discord with <code>/ticket panel deploy name</code> (or <code>/ticket setup</code> for a one-step default panel).</p>

        <div className="mt-6 space-y-4">
          {panels.length === 0 ? <p className="text-text-muted text-sm">No panels yet.</p> : panels.map((p) => (
            <div key={p.id} className="border border-border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="font-medium text-sm">{p.name}</span>
                <span className="text-xs text-text-muted">#{p.id}</span>
                {p.messageId ? <span className="text-xs text-success">deployed</span> : <span className="text-xs text-text-muted">not deployed</span>}
                <span className={`ml-auto text-xs ${p.enabled ? 'text-success' : 'text-text-muted'}`}>{p.enabled ? 'enabled' : 'disabled'}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Field label="Title"><input value={p.title} onChange={(e) => patchPanel(p, { title: e.target.value })} className={inputCls} /></Field>
                <Field label="Button label"><input value={p.buttonLabel} onChange={(e) => patchPanel(p, { buttonLabel: e.target.value })} className={inputCls} /></Field>
                <Field label="Color"><input value={p.color} onChange={(e) => patchPanel(p, { color: e.target.value })} className={inputCls} /></Field>
                <Field label="Max open / user"><input type="number" min={1} max={10} value={p.maxOpenPerUser} onChange={(e) => patchPanel(p, { maxOpenPerUser: +e.target.value })} className={inputCls} /></Field>
              </div>
              <div className="flex items-center gap-3 mt-3">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.useDropdown} onChange={(e) => patchPanel(p, { useDropdown: e.target.checked })} /> dropdown</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.enabled} onChange={(e) => patchPanel(p, { enabled: e.target.checked })} /> enabled</label>
                <button onClick={() => savePanel(p)} className="text-xs px-3 py-1.5 rounded bg-accent/10 text-accent hover:bg-accent/20">Save panel</button>
                <button onClick={() => deletePanel(p)} className="text-xs text-accent hover:underline ml-auto">delete panel</button>
              </div>

              <div className="mt-4">
                <div className="text-xs uppercase text-text-muted mb-1">Categories ({p.categories.length})</div>
                {p.categories.map((c) => (
                  <div key={c.id} className="flex items-center gap-2 text-sm py-1 border-b border-border/40">
                    <span className="text-xs">{c.emoji ?? '•'}</span>
                    <span>{c.label}</span>
                    {c.description && <span className="text-xs text-text-muted truncate">{c.description}</span>}
                    <button onClick={() => removeCategory(c.id)} className="ml-auto text-xs text-accent hover:underline">remove</button>
                  </div>
                ))}
                <div className="flex gap-2 mt-2">
                  <input value={catDraft[p.id]?.label ?? ''} placeholder="Label" onChange={(e) => setCatDraft((d) => ({ ...d, [p.id]: { ...(d[p.id] ?? { label: '', emoji: '', description: '' }), label: e.target.value } }))} className="flex-1 bg-surface border border-border rounded px-2 py-1 text-xs" />
                  <input value={catDraft[p.id]?.emoji ?? ''} placeholder="Emoji" onChange={(e) => setCatDraft((d) => ({ ...d, [p.id]: { ...(d[p.id] ?? { label: '', emoji: '', description: '' }), emoji: e.target.value } }))} className="w-20 bg-surface border border-border rounded px-2 py-1 text-xs" />
                  <input value={catDraft[p.id]?.description ?? ''} placeholder="Description" onChange={(e) => setCatDraft((d) => ({ ...d, [p.id]: { ...(d[p.id] ?? { label: '', emoji: '', description: '' }), description: e.target.value } }))} className="flex-1 bg-surface border border-border rounded px-2 py-1 text-xs" />
                  <button onClick={() => addCategory(p.id)} className="text-xs px-3 py-1 rounded bg-accent/10 text-accent hover:bg-accent/20">Add</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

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
