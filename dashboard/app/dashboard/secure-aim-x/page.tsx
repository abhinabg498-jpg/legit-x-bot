// language: TypeScript, dashboard — Secure Aim X page (/dashboard/secure-aim-x)
import Link from 'next/link';
import { ShieldCheck, Zap, Ticket, Image, Users, Lock, TrendingUp, BarChart3 } from 'lucide-react';

export default function SecureAimXPage() {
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
            { href: '/dashboard/secure-aim-x', label: 'Overview', icon: ShieldCheck },
            { href: '/dashboard/secure-aim-x/antinuke', label: 'Anti-Nuke', icon: Zap },
            { href: '/dashboard/secure-aim-x/mass-mention', label: 'Mass Mention', icon: TrendingUp },
            { href: '/dashboard/secure-aim-x/tickets', label: 'Tickets', icon: Ticket },
            { href: '/dashboard/secure-aim-x/emoji', label: 'Emoji Steal', icon: Image },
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
              <h1 className="font-display font-bold text-xl">Secure Aim X</h1>
              <p className="text-text-muted text-sm">AI security guard — anti-nuke, mass-mention protection, tickets, emoji automation</p>
            </div>
            <Link href="/api/auth/login" className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
              Reconnect Discord
            </Link>
          </div>
        </header>

        <main className="p-6">
          {/* Status cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Protection Score', value: '98%', color: 'text-success', icon: ShieldCheck },
              { label: 'Mass Mention Strikes', value: '0', color: 'text-text-secondary', icon: TrendingUp },
              { label: 'Open Tickets', value: '3', color: 'text-warning', icon: Ticket },
              { label: 'Admin Watch List', value: '2', color: 'text-info', icon: Users },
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
            {/* Anti-Nuke */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center gap-2 mb-5">
                <Zap size={20} className="text-accent" />
                <h2 className="font-display font-bold text-lg">AI Security & Anti-Nuke</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Anti-Nuke Protection</p>
                    <p className="text-[11px] text-text-muted">Prevent mass channel/role/webhook deletion</p>
                  </div>
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 text-success border border-success/20 text-sm font-medium hover:bg-success/20">
                    Enabled
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Account Age Gate</p>
                    <p className="text-[11px] text-text-muted">Block accounts younger than 7 days</p>
                  </div>
                  <button className="w-10 h-5 rounded-full bg-elevated relative">
                    <span className="absolute left-1 top-1 w-3 h-3 bg-text-secondary rounded-full transition-all" />
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Avatar Verification</p>
                    <p className="text-[11px] text-text-muted">Require server avatar on join</p>
                  </div>
                  <button className="w-10 h-5 rounded-full bg-elevated relative">
                    <span className="absolute left-1 top-1 w-3 h-3 bg-text-secondary rounded-full transition-all" />
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Mod Log Channel</p>
                    <p className="text-[11px] text-text-muted">Not set — security events post here</p>
                  </div>
                  <button className="btn btn-secondary text-xs">Set Channel</button>
                </div>
                <button className="mt-4 w-full py-3 rounded-lg border border-danger/50 text-danger text-sm font-medium hover:bg-danger/10 transition-colors">
                  🛡️ Lockdown Panic Button
                </button>
              </div>
            </div>

            {/* Mass Mention */}
            <div className="card p-6 lg:col-span-1">
              <div className="flex items-center gap-2 mb-5">
                <BarChart3 size={20} className="text-accent" />
                <h2 className="font-display font-bold text-lg">Mass Mention Protection</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">2-Strike Escalation</p>
                    <p className="text-[11px] text-text-muted">1st = delete + mod log · 2nd = 24h timeout</p>
                  </div>
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 text-success border border-success/20 text-sm font-medium hover:bg-success/20">
                    Active
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Mention Threshold</p>
                    <p className="text-[11px] text-text-muted">@everyone/@here per message</p>
                  </div>
                  <input className="w-20 h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary" defaultValue="5" />
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Strike Reset</p>
                    <p className="text-[11px] text-text-muted">Manual reset of user strike count</p>
                  </div>
                  <button className="btn btn-secondary text-xs w-full">Reset Strikes</button>
                </div>
              </div>
            </div>

            {/* Tickets */}
            <div className="card p-6 lg:col-span-1">
              <div className="flex items-center gap-2 mb-5">
                <Ticket size={20} className="text-accent" />
                <h2 className="font-display font-bold text-lg">Ticket System</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Ticket Panels</p>
                    <p className="text-[11px] text-text-muted">Multi-panel builder with categories</p>
                  </div>
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 text-success border border-success/20 text-sm font-medium hover:bg-success/20">
                    Configured
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Staff Roles</p>
                    <p className="text-[11px] text-text-muted">Who can claim and close tickets</p>
                  </div>
                  <button className="btn btn-secondary text-xs w-full">Manage Roles</button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Auto-Close</p>
                    <p className="text-[11px] text-text-muted">48 hours of inactivity</p>
                  </div>
                  <button className="w-10 h-5 rounded-full bg-elevated relative">
                    <span className="absolute left-1 top-1 w-3 h-3 bg-text-secondary rounded-full transition-all" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
