// language: TypeScript, dashboard — Webhook Studio (/webhooks)
import Link from 'next/link';
import { ShieldCheck, Activity, Zap, Mail, Trash2, Save, Play } from 'lucide-react';

const EVENTS = [
  { key: 'securityAlerts', label: 'Security Alerts', desc: 'Anti-nuke, raid, quarantine events' },
  { key: 'massMentionStrikes', label: 'Mass Mention Strikes', desc: '2-strike escalation notifications' },
  { key: 'ticketTranscripts', label: 'Ticket Transcripts', desc: 'Closed ticket HTML transcripts' },
  { key: 'vcReconnects', label: 'VC Reconnects', desc: 'Aim Stays voice reconnect incidents' },
  { key: 'screenShareDrops', label: 'Screen Share Drops', desc: 'Stream drop / auto-restart events' },
  { key: 'musicErrors', label: 'Music Errors', desc: 'Playback failures, queue errors' },
  { key: 'groqRateLimits', label: 'Groq Rate Limits', desc: 'AI provider throttling alerts' },
];

export default function WebhooksPage() {
  return (
    <div className="min-h-screen bg-bg">
      <nav className="ml-64 fixed left-64 top-0 h-full w-64 bg-sidebar border-r border-border z-40 flex flex-col hidden md:flex">
        <div className="p-4 border-b border-border">
          <Link href="/" className="flex items-center gap-2 font-display font-bold text-lg tracking-tight">
            <ShieldCheck size={20} className="text-accent" />
            <span className="text-text-primary">LEGIT X <span className="text-accent">BOTS</span></span>
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          <Link href="/webhooks" className="nav-item nav-item-active flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-text-primary bg-elevated">
            <Activity size={16} />
            <span className="font-medium">Webhook Studio</span>
          </Link>
        </div>
      </nav>
      <div className="ml-64">
        <header className="border-b border-border bg-surface sticky top-0 z-20">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h1 className="font-display font-bold text-xl">Webhook Studio</h1>
              <p className="text-text-muted text-sm">Global & per-bot Discord webhooks with encrypted URLs, event routing, and test dispatch</p>
            </div>
            <button className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
              <Play size={16} className="mr-2" /> New Webhook
            </button>
          </div>
        </header>

        <main className="p-6">
          {/* Webhook list */}
          <div className="card p-6 mb-8">
            <h2 className="font-display font-bold text-lg mb-4">Configured Webhooks</h2>
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="p-4 border border-border rounded-lg bg-[#0a0a0f]">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center text-accent">
                        <Mail size={14} />
                      </div>
                      <div>
                        <p className="font-medium text-text-primary">Security Alerts Webhook #{i}</p>
                        <p className="text-[10px] text-text-muted">https://discord.com/api/webhooks/••••••••</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button className="p-1.5 text-text-muted hover:text-text-primary"><Save size={14} /></button>
                      <button className="p-1.5 text-danger hover:bg-danger/10 rounded"><Trash2 size={14} /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-[11px]">
                    {EVENTS.slice(0, 4).map((e) => (
                      <div key={e.key} className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-success" />
                        <span className="text-text-secondary">{e.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Event routing */}
          <div className="card p-6">
            <h2 className="font-display font-bold text-lg mb-4">Event Routing Toggles</h2>
            <div className="space-y-3">
              {EVENTS.map((e) => (
                <div key={e.key} className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">{e.label}</p>
                    <p className="text-[11px] text-text-muted">{e.desc}</p>
                  </div>
                  <button className="w-10 h-5 rounded-full bg-elevated relative">
                    <span className="absolute left-1 top-1 w-3 h-3 bg-success rounded-full transition-all" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Test fire */}
          <div className="mt-8 card p-6 border-t-0">
            <h2 className="font-display font-bold text-lg mb-4">Test Fire</h2>
            <p className="text-text-secondary text-sm mb-4">Send a test payload to verify webhook delivery before enabling events.</p>
            <div className="space-y-3">
              <select className="w-full h-9 bg-[#0a0a0f] border border-border rounded-lg px-3 text-sm text-text-primary">
                <option>Security Alerts</option>
                <option>Mass Mention Strike</option>
                <option>Ticket Transcript</option>
                <option>VC Reconnect</option>
              </select>
              <button className="w-full py-3 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
                Send Test Payload
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
