// language: TypeScript, dashboard — security center (module toggles, functional)
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

interface Cfg { antinukeEnabled: boolean; antiraidEnabled: boolean; antispamEnabled: boolean; notificationConfig: Record<string, unknown>; }

function Toggle({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs text-text-muted">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`w-11 h-6 rounded-full transition-colors relative ${value ? 'bg-accent' : 'bg-border'}`}
        aria-label={label}
      >
        <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${value ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

export default function SecurityCenter() {
  const params = useParams<{ guildId: string }>();
  const guildId = params.guildId;
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`/api/guild/${guildId}/security`).then((r) => r.json()).then(setCfg);
  }, [guildId]);

  const save = async (patch: Partial<Cfg>) => {
    setSaving(true);
    const res = await fetch(`/api/guild/${guildId}/security`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': document.cookie.match(/legitx_csrf=([^;]+)/)?.[1] ?? localStorage.getItem('csrf') ?? '' },
      body: JSON.stringify(patch),
    });
    setSaving(false);
    if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
  };

  if (!cfg) return <div className="text-text-muted">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-1">Security Center</h1>
      <p className="text-text-muted text-sm mb-6">Master switches for each protection module.</p>

      <div className="bg-card border border-border rounded-xl p-5 max-w-2xl">
        <Toggle label="☢️ Anti-Nuke" desc="Blocks mass channel/role/ban/webhook destruction with automated response."
          value={cfg.antinukeEnabled} onChange={(v) => { setCfg({ ...cfg, antinukeEnabled: v }); save({ antinukeEnabled: v }); }} />
        <Toggle label="⚔️ Anti-Raid" desc="Detects mass joins, auto-timeouts suspicious accounts, optional auto-lockdown."
          value={cfg.antiraidEnabled} onChange={(v) => { setCfg({ ...cfg, antiraidEnabled: v }); save({ antiraidEnabled: v }); }} />
        <Toggle label="📢 Anti-Spam" desc="Message-rate and duplicate detection with automatic cleanup."
          value={cfg.antispamEnabled} onChange={(v) => { setCfg({ ...cfg, antispamEnabled: v }); save({ antispamEnabled: v }); }} />
      </div>

      <div className="mt-4 text-sm">
        {saving && <span className="text-text-muted">Saving…</span>}
        {saved && <span className="text-success">✓ Saved</span>}
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl">
        <a href={`/dashboard/guild/${guildId}/security/antinuke`} className="card-hover bg-card border border-border rounded-xl p-4">
          <div className="font-medium text-sm">☢️ Anti-Nuke Config</div>
          <div className="text-xs text-text-muted mt-1">Per-event thresholds and punishments</div>
        </a>
        <a href={`/dashboard/guild/${guildId}/trust`} className="card-hover bg-card border border-border rounded-xl p-4">
          <div className="font-medium text-sm">🤝 Trusted Users</div>
          <div className="text-xs text-text-muted mt-1">Exempt users, bots and roles</div>
        </a>
        <a href={`/dashboard/guild/${guildId}/incidents`} className="card-hover bg-card border border-border rounded-xl p-4">
          <div className="font-medium text-sm">🚨 Incidents</div>
          <div className="text-xs text-text-muted mt-1">Review and resolve incidents</div>
        </a>
      </div>
    </div>
  );
}
