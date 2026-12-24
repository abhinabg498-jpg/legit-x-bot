// language: TypeScript, dashboard — AI configuration (keys write-only, never returned)
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { apiJson } from '@/lib/client';

interface AiCfg {
  configured: boolean; baseUrl?: string; model?: string; hasApiKey?: boolean; apiKeyPreview?: string | null;
  hasFallback?: boolean; fallbackBaseUrl?: string | null; maxContextMessages?: number; requestsPerMinute?: number;
  analysisIntensity?: string; temperature?: number; systemPrompt?: string | null; enabled?: boolean;
}

export default function AiConfigPage() {
  const { guildId } = useParams<{ guildId: string }>();
  const [cfg, setCfg] = useState<AiCfg | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { fetch(`/api/guild/${guildId}/ai`).then(r => r.json()).then(setCfg); }, [guildId]);

  const save = async () => {
    setSaving(true);
    let ok = true;
    try {
      await apiJson(`/api/guild/${guildId}/ai`, 'PATCH', {
        baseUrl: cfg?.baseUrl, model: cfg?.model,
        ...(apiKey ? { apiKey } : {}),
        maxContextMessages: cfg?.maxContextMessages,
        requestsPerMinute: cfg?.requestsPerMinute,
        analysisIntensity: cfg?.analysisIntensity,
        temperature: cfg?.temperature,
        systemPrompt: cfg?.systemPrompt,
        enabled: cfg?.enabled,
      });
    } catch (e) { ok = false; setMsg((e as Error).message); setTimeout(() => setMsg(null), 4000); }
    setSaving(false);
    setApiKey('');
    if (ok) { setMsg('✓ Saved — key stored encrypted'); setTimeout(() => setMsg(null), 3000); }
    // refresh
    fetch(`/api/guild/${guildId}/ai`).then(r => r.json()).then(setCfg);
  };

  if (!cfg) return <div className="text-text-muted">Loading…</div>;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold mb-1">AI Configuration</h1>
      <p className="text-text-muted text-sm mb-6">OpenAI-compatible endpoints work. Keys are stored AES-256-GCM encrypted and are never returned by the API — only a masked preview.</p>

      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div>
          <label className="text-sm font-medium block mb-1">API Key</label>
          <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)}
            placeholder={cfg.hasApiKey ? `Saved: ${cfg.apiKeyPreview}` : 'sk-...'}
            className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus-accent" />
          <p className="text-xs text-text-muted mt-1">Leave blank to keep the existing key.</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Endpoint</label>
            <input value={cfg.baseUrl ?? ''} onChange={(e) => setCfg({ ...cfg!, baseUrl: e.target.value })}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus-accent" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Model</label>
            <input value={cfg.model ?? ''} onChange={(e) => setCfg({ ...cfg!, model: e.target.value })}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus-accent" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-sm font-medium block mb-1">Analysis Intensity</label>
            <select value={cfg.analysisIntensity ?? 'medium'} onChange={(e) => setCfg({ ...cfg!, analysisIntensity: e.target.value })}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm">
              <option value="off">Off</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Requests/min</label>
            <input type="number" value={cfg.requestsPerMinute ?? 10} onChange={(e) => setCfg({ ...cfg!, requestsPerMinute: +e.target.value })}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus-accent" />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Max Context</label>
            <input type="number" value={cfg.maxContextMessages ?? 20} onChange={(e) => setCfg({ ...cfg!, maxContextMessages: +e.target.value })}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus-accent" />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">Custom Personality Prompt (AIM TALKS)</label>
          <textarea value={cfg.systemPrompt ?? ''} onChange={(e) => setCfg({ ...cfg!, systemPrompt: e.target.value })}
            rows={3} className="w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm focus-accent" />
        </div>
        <button onClick={save} disabled={saving}
          className="bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
          {saving ? 'Saving…' : 'Save Configuration'}
        </button>
        {msg && <span className="text-sm ml-3">{msg}</span>}
      </div>
    </div>
  );
}
