// language: TypeScript, dashboard — Aim Music page (/dashboard/aim-music)
import Link from 'next/link';
import { ShieldCheck, Music, Activity, Zap, Volume2, Shuffle, Repeat, SkipForward, SkipBack } from 'lucide-react';

export default function AimMusicPage() {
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
            { href: '/dashboard/aim-music', label: 'Overview', icon: Music },
            { href: '/dashboard/aim-music/queue', label: 'Queue Manager', icon: Activity },
            { href: '/dashboard/aim-music/filters', label: 'Audio Filters', icon: Zap },
            { href: '/dashboard/aim-music/channels', label: 'Allowed Channels', icon: Volume2 },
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
              <h1 className="font-display font-bold text-xl">Aim Music</h1>
              <p className="text-text-muted text-sm">Boogie-style playback — queues, filters, DJ controls, 24/7 radio</p>
            </div>
            <Link href="/api/auth/login" className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
              Reconnect Discord
            </Link>
          </div>
        </header>

        <main className="p-6">
          {/* Now Playing Card */}
          <div className="card p-6 mb-8 border border-accent/30 shadow-accent-glow">
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 rounded-lg bg-[#0a0a0f] border border-border overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-br from-accent/20 to-transparent" />
                <Music size={48} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-accent/40" />
              </div>
              <div className="flex-1">
                <h3 className="font-display font-bold text-lg">Lo-fi Hip Hop Radio</h3>
                <p className="text-text-secondary text-sm">Beats to relax/study to · 24/7 Radio</p>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-[10px] text-text-muted mb-1">
                    <span>0:45</span>
                    <span>3:20</span>
                  </div>
                  <div className="w-full h-1 bg-[#171B22] rounded-full overflow-hidden">
                    <div className="h-full bg-accent w-[20%]" />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="w-10 h-10 rounded-full bg-accent text-[#0a0a0f] flex items-center justify-center hover:bg-accent-hover transition-colors">
                  <SkipBack size={18} />
                </button>
                <button className="w-12 h-12 rounded-full bg-[#5865F2] text-white flex items-center justify-center hover:bg-[#4752c4] transition-colors shadow-lg">
                  <SkipForward size={20} />
                </button>
                <button className="w-10 h-10 rounded-full bg-accent text-[#0a0a0f] flex items-center justify-center hover:bg-accent-hover transition-colors">
                  <Repeat size={18} />
                </button>
                <input type="range" className="w-24 accent-accent" defaultValue="60" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Queue Manager */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <Activity size={20} className="text-accent" />
                  <h2 className="font-display font-bold text-lg">Queue Manager</h2>
                </div>
                <button className="btn btn-secondary text-xs">Export Queue</button>
              </div>
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-3 p-3 border border-border/50 rounded-lg bg-[#0a0a0f]">
                    <span className="w-6 h-6 rounded-full bg-elevated flex items-center justify-center text-[10px] font-bold text-text-muted">
                      {i}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-text-primary text-sm">Track {i} — Artist Name</p>
                      <p className="text-[10px] text-text-muted">3:45 · Added by User</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-1.5 text-text-muted hover:text-text-primary">
                        <Shuffle size={14} />
                      </button>
                      <button className="p-1.5 text-danger hover:bg-danger/10 rounded">
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Controls */}
            <div className="card p-6 lg:col-span-1">
              <h2 className="font-display font-bold text-lg mb-5">Playback Controls</h2>
              <div className="space-y-3">
                <button className="w-full py-3 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
                  ⏯ Play / Pause
                </button>
                <button className="w-full py-3 rounded-lg border border-border text-text-primary text-sm hover:bg-elevated transition-colors">
                  ⏭ Skip
                </button>
                <button className="w-full py-3 rounded-lg border border-border text-text-primary text-sm hover:bg-elevated transition-colors">
                  ⏮ Previous
                </button>
                <button className="w-full py-3 rounded-lg border border-border text-text-primary text-sm hover:bg-elevated transition-colors">
                  🔀 Shuffle
                </button>
                <button className="w-full py-3 rounded-lg border border-border text-text-primary text-sm hover:bg-elevated transition-colors">
                  🔁 Loop: Off
                </button>
                <div className="mt-4 p-3 border border-border rounded-lg bg-[#0a0a0f]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2">Volume</p>
                  <input type="range" className="w-full accent-accent" defaultValue="60" />
                </div>
              </div>
            </div>
          </div>

          {/* Settings */}
          <div className="mt-8 card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Volume2 size={18} className="text-text-muted" />
              <h3 className="font-display font-bold text-sm">Channel Restrictions</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Allowed Voice Channels</p>
                  <p className="text-[11px] text-text-muted">Bot only joins these VCs</p>
                </div>
                <button className="btn btn-secondary text-xs">Manage</button>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Allowed Text Channels</p>
                  <p className="text-[11px] text-text-muted">Command usage restricted here</p>
                </div>
                <button className="btn btn-secondary text-xs">Manage</button>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">DJ Mode</p>
                    <p className="text-[11px] text-text-muted">Require DJ role to skip/stop</p>
                  </div>
                  <button className="w-10 h-5 rounded-full bg-elevated relative">
                    <span className="absolute left-1 top-1 w-3 h-3 bg-text-secondary rounded-full transition-all" />
                  </button>
                </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
