// language: TypeScript, dashboard — premium Overview page (all real API data)
'use client';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  Activity, ShieldCheck, Ticket, Gavel, Sparkles, Users, AlertTriangle,
  ShieldAlert, Clock, CheckCircle2,
} from 'lucide-react';
import { apiJson } from '@/lib/client';
import {
  PageHeader, StatCard, Skeleton, EmptyState, ErrorState, SeverityBadge, timeAgo, useToast,
} from '@/components/ui';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';

interface OverviewData {
  guild: { id: string; name: string; memberCount: number; protectionScore: number; iconUrl: string | null };
  modules: { antinuke: boolean; antiraid: boolean; antispam: boolean };
  stats: { events24h: number; incidents7d: number; openIncidents: number; openTickets: number; moderationActions: number; aiCalls7d: number };
  recentEvents: { id: number; type: string; severity: string; actor: string | null; risk: number; action: string | null; at: string }[];
  recentModActions: { id: number; action: string; user: string; mod: string; reason: string | null; at: string }[];
}

const MODULES = [
  { key: 'antinuke' as const, label: 'Anti-Nuke', href: '/dashboard/guild/antinuke' },
  { key: 'antiraid' as const, label: 'Anti-Raid', href: '/dashboard/guild/antiraid' },
  { key: 'antispam' as const, label: 'Anti-Spam', href: '/dashboard/guild/antispam' },
];

export default function OverviewPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const { push } = useToast();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const r = await fetch(`/api/guild/${guildId}/overview`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
      setData(j);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setLoading(false); }
  }, [guildId]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <OverviewSkeleton />;
  if (error) return <ErrorState message={error} retry={load} />;
  if (!data) return null;

  const s = data.stats;
  const health = data.guild.protectionScore ?? 0;
  const healthTone = health >= 80 ? 'text-success' : health >= 50 ? 'text-warning' : 'text-danger';
  const activeModules = Object.values(data.modules).filter(Boolean).length;

  // derive a 12-bucket 24h activity sparkline from recent events (real timestamps)
  const buckets = Array.from({ length: 12 }, (_, i) => {
    const start = Date.now() - (12 - i) * 2 * 3600_000;
    const end = start + 2 * 3600_000;
    const count = data.recentEvents.filter((e) => { const t = new Date(e.at).getTime(); return t >= start && t < end; }).length;
    return { t: `${new Date(start).getHours()}:00`, events: count };
  });

  return (
    <div>
      <PageHeader
        title="Security Overview"
        desc={`Monitor and manage security for ${data.guild.name}.`}
      />

      {/* stat row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        <StatCard label="Incidents 7d" value={s.incidents7d} icon={AlertTriangle} tone={s.incidents7d > 0 ? 'warning' : 'default'} sub={`${s.openIncidents} open`} />
        <StatCard label="Events 24h" value={s.events24h} icon={Activity} sub="security events" />
        <StatCard label="Protection" value={`${activeModules}/3`} icon={ShieldCheck} tone={activeModules === 3 ? 'success' : 'warning'} sub="modules active" />
        <StatCard label="Open Tickets" value={s.openTickets} icon={Ticket} sub="awaiting staff" />
        <StatCard label="Mod Actions" value={s.moderationActions} icon={Gavel} sub="recent" />
        <StatCard label="AI Calls 7d" value={s.aiCalls7d} icon={Sparkles} sub="threat analyses" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        {/* protection health */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="section-title">Security Health</span>
            <ShieldCheck size={15} className={healthTone} />
          </div>
          <div className="flex items-end gap-2 mb-3">
            <span className={`font-display font-bold text-4xl leading-none tabular-nums ${healthTone}`}>{health}</span>
            <span className="text-xs text-text-muted mb-1">/ 100</span>
          </div>
          <div className="h-1.5 rounded-full bg-elevated overflow-hidden mb-4">
            <div className={`h-full rounded-full transition-all duration-500 ${health >= 80 ? 'bg-success' : health >= 50 ? 'bg-warning' : 'bg-danger'}`}
              style={{ width: `${Math.min(100, health)}%` }} />
          </div>
          <div className="space-y-2">
            {MODULES.map((m) => (
              <div key={m.key} className="flex items-center justify-between text-[13px]">
                <span className="text-text-secondary">{m.label}</span>
                {data.modules[m.key]
                  ? <span className="badge-green"><CheckCircle2 size={10} /> active</span>
                  : <span className="badge-gray">off</span>}
              </div>
            ))}
          </div>
        </div>

        {/* threat activity chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <span className="section-title">Threat Activity — last 24h</span>
            <span className="text-2xs text-text-muted">{s.events24h} events</span>
          </div>
          {data.recentEvents.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="No security events" desc="Nothing hostile detected in the last 24 hours. Modules are watching." />
          ) : (
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={buckets} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                  <defs>
                    <linearGradient id="evGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#E31B2F" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#E31B2F" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#242933" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="t" tick={{ fill: '#626A78', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#626A78', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: '#171B22', border: '1px solid #242933', borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: '#969DAA' }} itemStyle={{ color: '#F5F6F8' }} />
                  <Area type="monotone" dataKey="events" stroke="#E31B2F" strokeWidth={1.8} fill="url(#evGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* recent incidents */}
        <div className="card">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="section-title">Recent Security Events</span>
            <a href="/dashboard/guild/logs" className="text-xs text-text-secondary hover:text-text-primary transition-colors">View all →</a>
          </div>
          {data.recentEvents.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="All quiet" desc="No security events recorded yet." />
          ) : (
            <div className="divide-y divide-border/50 max-h-[340px] overflow-y-auto">
              {data.recentEvents.slice(0, 8).map((e) => (
                <div key={e.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-elevated/50 transition-colors">
                  <SeverityBadge severity={e.severity} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium truncate">{e.type.replace(/_/g, ' ')}</div>
                    <div className="text-2xs text-text-muted truncate">{e.actor ? `by ${e.actor}` : 'unknown actor'}{e.action ? ` · ${e.action}` : ''}</div>
                  </div>
                  <span className="text-2xs text-text-muted shrink-0 flex items-center gap-1"><Clock size={10} />{timeAgo(e.at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* recent mod actions */}
        <div className="card">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="section-title">Recent Moderation</span>
            <span className="text-2xs text-text-muted flex items-center gap-1"><Gavel size={10} />{s.moderationActions} actions</span>
          </div>
          {data.recentModActions.length === 0 ? (
            <EmptyState icon={Gavel} title="No moderation actions" desc="No bans, kicks, timeouts or warnings recorded yet." />
          ) : (
            <div className="divide-y divide-border/50 max-h-[340px] overflow-y-auto">
              {data.recentModActions.slice(0, 8).map((m) => (
                <div key={m.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-elevated/50 transition-colors">
                  <span className="badge-gray shrink-0">{m.action}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium truncate">{m.user}</div>
                    <div className="text-2xs text-text-muted truncate">{m.reason ?? 'no reason given'}</div>
                  </div>
                  <span className="text-2xs text-text-muted shrink-0">{timeAgo(m.at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div>
      <div className="mb-6"><Skeleton className="h-6 w-56 mb-2" /><Skeleton className="h-4 w-72" /></div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-6">
        {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[92px]" />)}
      </div>
      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Skeleton className="h-[240px]" /><Skeleton className="h-[240px] lg:col-span-2" />
      </div>
      <div className="grid lg:grid-cols-2 gap-4"><Skeleton className="h-[300px]" /><Skeleton className="h-[300px]" /></div>
    </div>
  );
}
