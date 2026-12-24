// language: TypeScript, dashboard — security center: mass-mention protection, admin mention auto-react, module toggles
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiJson } from '@/lib/client';
import { motion } from 'framer-motion';
import { ShieldCheck, Users, Zap, AlertTriangle, ShieldAlert, Clock, List, Video, Eye, Lock } from 'lucide-react';

interface Cfg {
  antinukeEnabled: boolean; antirakeEnabled: boolean; antiraidEnabled: boolean; antispamEnabled: boolean;
  massMentionEnabled: boolean; massMentionThreshold: number; massMentionTimeoutHours: number;
  massMentionWhitelistRoles: string[]; massMentionWhitelistChannels: string[];
  strikes: { userId: string; count: number }[];
  watches: { userId: string; emoji: string; enabled: boolean }[];
}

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

  useEffect(() => {
    fetch(`/api/guild/${guildId}/security`).then((r) => r.json()).then(setCfg);
  }, [guildId]);

  const save = async (patch: Partial<Cfg>, prev: Cfg) => {
    setSaving(true);
    try {
      await apiJson(`/api/guild/${guildId}/security`, 'PATCH', patch);
    } catch {
      setCfg(prev);
    }
    setSaving(false);
  };

  if (!cfg) return <div className="text-text-muted">Loading…</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold mb-1">Security Center</h1>
      <p className="text-text-muted text-sm mb-6">Master switches and enforcement rules for all protection modules.</p>

      {/* Module toggles */}
      <div className="bg-card border border-border rounded-xl p-5 max-w-3xl">
        <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
          <ShieldCheck className="text-accent" /> Protection Modules
        </h3>
        <Toggle label="☢️ Anti-Nuke" desc="Blocks mass channel/role/ban/webhook destruction with automated response."
          value={cfg.antinukeEnabled} onChange={(v) => { const prev = cfg; setCfg({ ...cfg, antinukeEnabled: v }); save({ antinukeEnabled: v }, prev); }} />
        <Toggle label="⚔️ Anti-Raid" desc="Detects mass joins, auto-timeouts suspicious accounts."
          value={cfg.antirakeEnabled} onChange={(v) => { const prev = cfg; setCfg({ ...cfg, antirakeEnabled: v }); save({ antirakeEnabled: v }, prev); }} />
        <Toggle label="📢 Anti-Spam" desc="Message-rate and duplicate detection with automatic cleanup."
          value={cfg.antispamEnabled} onChange={(v) => { const prev = cfg; setCfg({ ...cfg, antispamEnabled: v }); save({ antispamEnabled: v }, prev); }} />
        <Toggle label="👁️ Mass Mention Guard" desc="Deletes mass-mention messages; repeat offenders get 1-day timeout."
          value={cfg.massMentionEnabled} onChange={(v) => { const prev = cfg; setCfg({ ...cfg, massMentionEnabled: v }); save({ massMentionEnabled: v }, prev); }} />
      </div>

      {/* Mass mention enforcement */}
      <div className="bg-card border border-border rounded-xl p-5 max-w-3xl">
        <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
          <AlertTriangle className="text-accent" /> Mass Mention Protection
        </h3>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-text-primary block mb-2">Mention threshold</label>
            <div className="flex items-center gap-3">
              <input
                type="number" min="2" max="50" value={cfg.massMentionThreshold}
                onChange={(e) => { const prev = cfg; setCfg({ ...cfg, massMentionThreshold: Math.max(2, Math.min(50, Number(e.target.value) || 2)) }); save({ massMentionThreshold: Math.max(2, Math.min(50, Number(e.target.value) || 2)) }, prev); }}
                className="w-24 px-3 py-2 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors" />
              <span className="text-xs text-text-muted">unique user/role mentions per message</span>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-text-primary block mb-2">Timeout duration</label>
            <div className="flex items-center gap-3">
              <input
                type="number" min="1" max="168" value={cfg.massMentionTimeoutHours}
                onChange={(e) => { const prev = cfg; setCfg({ ...cfg, massMentionTimeoutHours: Math.max(1, Math.min(168, Number(e.target.value) || 24)) }); save({ massMentionTimeoutHours: Math.max(1, Math.min(168, Number(e.target.value) || 24)) }, prev); }}
                className="w-24 px-3 py-2 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors" />
              <span className="text-xs text-text-muted">hours for 2nd+ offense (default 24h)</span>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-text-primary block mb-2">Whitelisted Roles</label>
              <div className="flex flex-wrap gap-2">
                {cfg.massMentionWhitelistRoles.map((r) => (
                  <span key={r} className="px-2.5 py-1 rounded text-[11px] font-medium bg-accent/10 text-accent border border-accent/20">@{r}</span>
                ))}
                <span className="text-[10px] text-text-muted">add role IDs here</span>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-text-primary block mb-2">Whitelisted Channels</label>
              <div className="flex flex-wrap gap-2">
                {cfg.massMentionWhitelistChannels.map((c) => (
                  <span key={c} className="px-2.5 py-1 rounded text-[11px] font-medium bg-accent/10 text-accent border border-accent/20">#{c}</span>
                ))}
                <span className="text-[10px] text-text-muted">add channel IDs here</span>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-border/50">
            <p className="text-xs text-text-secondary mb-2">Enforcement:</p>
            <div className="flex gap-3 text-xs text-text-muted">
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span>1st offense → message deleted + mod-log embed</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-danger" />
                <span>2nd+ offense → message deleted + 1-day timeout</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Admin mention auto-react */}
      <div className="bg-card border border-border rounded-xl p-5 max-w-3xl">
        <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
          <Users className="text-accent" /> Admin Mention Auto-React
        </h3>
        <p className="text-[12px] text-text-secondary mb-4">When a watched admin is @mentioned, AIM STAY auto-reacts with the configured emoji. Protected IDs bypass mass-mention enforcement.</p>
        <div className="space-y-3">
          {cfg.watches.map((w) => (
            <div key={w.userId} className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0f] border border-border/50">
              <div className="flex items-center gap-3">
                <span className="text-lg">{w.emoji}</span>
                <span className="font-medium text-[13px]">@<@{w.userId}></span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${w.enabled ? 'bg-success/20 text-success' : 'bg-border-strong text-text-muted'}`}>
                  {w.enabled ? 'ON' : 'OFF'}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { const prev = cfg; setCfg({ ...cfg, watches: cfg.watches.map((x) => x.userId === w.userId ? { ...x, enabled: !x.enabled } : x) }); save({ watches: cfg.watches.map((x) => x.userId === w.userId ? { ...x, enabled: !x.enabled } : x) }, prev); }}
                  className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-elevated transition-colors"
                >
                  {w.enabled ? 'Disable' : 'Enable'}
                </button>
                <button
                  onClick={() => { const prev = cfg; setCfg({ ...cfg, watches: cfg.watches.filter((x) => x.userId !== w.userId) }); save({ watches: cfg.watches.filter((x) => x.userId !== w.userId) }, prev); }}
                  className="p-2 rounded-lg text-danger hover:bg-danger/10 transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          {cfg.watches.length === 0 && (
            <div className="text-center py-6 text-text-muted">
              <p>No watched admins yet.</p>
            </div>
          )}
          <div className="pt-3 flex gap-2">
            <input id="newWatchUser" placeholder="User ID" className="flex-1 px-3 py-2 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors text-sm" />
            <input id="newWatchEmoji" placeholder="🛡️" className="w-12 px-3 py-2 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors text-sm" />
            <button
              onClick={() => {
                const uid = (document.getElementById('newWatchUser') as HTMLInputElement).value.trim();
                const emoji = (document.getElementById('newWatchEmoji') as HTMLInputElement).value.trim() || '🛡️';
                if (!uid) return;
                const prev = cfg;
                setCfg({ ...cfg, watches: [...cfg.watches, { userId: uid, emoji, enabled: true }] });
                save({ watches: [...cfg.watches, { userId: uid, emoji, enabled: true }] }, prev);
                (document.getElementById('newWatchUser') as HTMLInputElement).value = '';
                (document.getElementById('newWatchEmoji') as HTMLInputElement).value = '';
              }}
              className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent/90 transition-colors"
            >
              Add Watch
            </button>
          </div>
        </div>
      </div>

      {/* Strike log */}
      <div className="bg-card border border-border rounded-xl p-5 max-w-3xl">
        <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
          <List className="text-accent" /> Mass Mention Strikes
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50">
                <th className="text-left text-xs text-text-muted font-medium py-2">User ID</th>
                <th className="text-right text-xs text-text-muted font-medium py-2">Strikes</th>
                <th className="text-left text-xs text-text-muted font-medium py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {cfg.strikes.length === 0 ? (
                <tr><td colSpan="3" className="text-center py-6 text-text-muted">No strikes recorded.</td></tr>
              ) : (
                cfg.strikes.map((s) => (
                  <tr key={s.userId} className="border-b border-border/50 hover:bg-[#0a0a0f]/30 transition-colors">
                    <td className="py-3 text-text-primary">{s.userId}</td>
                    <td className="text-right py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.count >= 2 ? 'bg-danger/20 text-danger' : 'bg-accent/20 text-accent'}`}>
                        {s.count}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-text-muted">
                      {s.count >= 2 ? 'Timeout eligible' : 'Warning'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {saving && (
        <div className="fixed bottom-6 right-6 z-[60] flex items-center gap-2 px-3 py-2 rounded-lg bg-accent text-[#0a0a0f] text-xs font-bold shadow-accent-glow">
          <Zap size={14} className="animate-spin" /> Saving…
        </div>
      )}
    </div>
  );
}
