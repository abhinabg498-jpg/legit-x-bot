// language: TypeScript, dashboard — Aim Stays page (/dashboard/aim-stays)
import Link from 'next/link';
import { ShieldCheck, Users, Zap, Activity, Monitor, TrendingUp, Clock } from 'lucide-react';

export default function AimStaysPage() {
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
          {[
            { href: '/dashboard/aim-stays', label: 'Overview', icon: Users },
            { href: '/dashboard/aim-stays/voice', label: 'Voice Anchor', icon: Zap },
            { href: '/dashboard/aim-stays/screenshare', label: 'Screen Share', icon: Monitor },
            { href: '/dashboard/aim-stays/schedule', label: 'Schedule & Failsafes', icon: Clock },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="nav-item flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-text-secondary hover:text-text-primary hover:bg-elevated transition-colors">
              <item.icon size={16} />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
      <div className="ml-64">
        <header className="border-b border-border bg-surface sticky top-0 z-20">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h1 className="font-display font-bold text-xl">Aim Stays</h1>
              <p className="text-text-muted text-sm">24/7 voice persistence & screen share — never leaves your voice channel</p>
            </div>
            <Link href="/api/auth/login" className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
              Reconnect Discord
            </Link>
          </div>
        </header>

        <main className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Voice Status', value: 'Connected', color: 'text-success', icon: Users },
              { label: 'Screen Share', value: 'Active', color: 'text-success', icon: Monitor },
              { label: 'Auto-Reconnect', value: 'On', color: 'text-success', icon: Zap },
              { label: 'Uptime', value: '99.8%', color: 'text-text-secondary', icon: Activity },
            ].map((card) => (
              <div key={card.label} className="card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">{card.label}</p>
                    <p className="font-display font-bold text-2xl {card.color}">{card.value}</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-elevated flex items-center justify-center text-accent">
                    <card.icon size={18} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Voice Anchor */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center gap-2 mb-5">
                <Zap size={20} className="text-emerald-400" />
                <h2 className="font-display font-bold text-lg">24/7 Voice Anchor</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Voice Channel</p>
                    <p className="text-[11px] text-text-muted">The VC the bot permanently occupies</p>
                  </div>
                  <button className="btn btn-secondary text-xs">Select Channel</button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Self-Deafen</p>
                    <p className="text-[11px] text-text-muted">Bot stays muted to avoid audio</p>
                  </div>
                  <button className="w-10 h-5 rounded-full bg-elevated relative">
                    <span className="absolute left-1 top-1 w-3 h-3 bg-text-secondary rounded-full transition-all" />
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Auto-Reconnect</p>
                    <p className="text-[11px] text-text-muted">Exponential backoff on disconnect</p>
                  </div>
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 text-success border border-success/20 text-sm font-medium hover:bg-success/20">
                    Enabled
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Max Retries</p>
                    <p className="text-[11px] text-text-muted">Before giving up on a VC</p>
                  </div>
                  <input className="w-20 h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary" defaultValue="10" />
                </div>
              </div>
            </div>

            {/* Screen Share */}
            <div className="card p-6 lg:col-span-1">
              <div className="flex items-center gap-2 mb-5">
                <Monitor size={20} className="text-emerald-400" />
                <h2 className="font-display font-bold text-lg">Screen Share / Go Live</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Persistent Stream</p>
                    <p className="text-[11px] text-text-muted">Auto-restart on stream drop</p>
                  </div>
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 text-success border border-success/20 text-sm font-medium hover:bg-success/20">
                    Streaming
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Source</p>
                    <p className="text-[11px] text-text-muted">Looping canvas / idle banner</p>
                  </div>
                  <select className="w-full h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary">
                    <option>Idle Banner</option>
                    <option>Looping Canvas</option>
                    <option>RTMP Ingest</option>
                    <option>Audio Visualizer</option>
                  </select>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Resolution</p>
                    <p className="text-[11px] text-text-muted">Stream output quality</p>
                  </div>
                  <select className="w-full h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary">
                    <option>720p</option>
                    <option>1080p</option>
                    <option>Source</option>
                  </select>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">FPS</p>
                    <p className="text-[11px] text-text-muted">Frames per second</p>
                  </div>
                  <select className="w-full h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary">
                    <option>30</option>
                    <option>15</option>
                    <option>60</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Incident Log */}
          <div className="mt-8 card p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} className="text-text-muted" />
              <h3 className="font-display font-bold text-sm">Stream & Voice Incident Log</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-text-muted text-[10px] uppercase border-b border-border">
                    <th className="text-left py-2.5 px-3">Time</th>
                    <th className="text-left py-2.5 px-3">Type</th>
                    <th className="text-left py-2.5 px-3">Channel</th>
                    <th className="text-left py-2.5 px-3">Severity</th>
                    <th className="text-left py-2.5 px-3">Message</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border/50">
                    <td className="py-2.5 px-3 text-text-secondary">Just now</td>
                    <td className="py-2.5 px-3">Stream Drop</td>
                    <td className="py-2.5 px-3 text-text-secondary">General</td>
                    <td className="py-2.5 px-3"><span className="badge badge-amber">low</span></td>
                    <td className="py-2.5 px-3 text-text-secondary">Auto-restarted successfully</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-2.5 px-3 text-text-secondary">2 min ago</td>
                    <td className="py-2.5 px-3">Voice Reconnect</td>
                    <td className="py-2.5 px-3 text-text-secondary">General</td>
                    <td className="py-2.5 px-3"><span className="badge badge-green">low</span></td>
                    <td className="py-2.5 px-3 text-text-secondary">Reconnected after gateway close</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
