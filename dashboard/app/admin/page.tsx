// language: TypeScript, dashboard — Admin Console (/admin)
import Link from 'next/link';
import { ShieldCheck, Users, Zap, Activity, Globe, Lock, Mail } from 'lucide-react';

export default function AdminPage() {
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
            { href: '/admin', label: 'Overview', icon: ShieldCheck },
            { href: '/admin/guilds', label: 'All Servers', icon: Globe },
            { href: '/admin/users', label: 'Admin Users', icon: Users },
            { href: '/admin/settings', label: 'Global Settings', icon: Zap },
            { href: '/admin/webhooks', label: 'Global Webhooks', icon: Activity },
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
              <h1 className="font-display font-bold text-xl">Admin Console</h1>
              <p className="text-text-muted text-sm">Root access — manage every server where LEGIT X bots exist</p>
            </div>
            <Link href="/api/auth/logout" className="px-4 py-2 rounded-lg bg-danger text-white font-bold text-sm hover:bg-danger/90 transition-colors">
              Logout
            </Link>
          </div>
        </header>

        <main className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total Servers', value: '12', color: 'text-blue-400', icon: Globe },
              { label: 'Active Admins', value: '1', color: 'text-success', icon: Users },
              { label: 'Security Events', value: '0', color: 'text-text-secondary', icon: Zap },
              { label: 'Webhooks', value: '4', color: 'text-info', icon: Mail },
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
            {/* Server Access */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center gap-2 mb-5">
                <Globe size={20} className="text-blue-400" />
                <h2 className="font-display font-bold text-lg">All Servers (Admin Access)</h2>
              </div>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center justify-between p-3 border border-border rounded-lg bg-[#0a0a0f]">
                    <div>
                      <p className="font-medium text-text-primary">Server {i}</p>
                      <p className="text-[11px] text-text-muted">guild_00000000000000000{i}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="badge badge-green">Admin</span>
                      <button className="btn btn-secondary text-xs">Open</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Admin Users */}
            <div className="card p-6 lg:col-span-1">
              <div className="flex items-center gap-2 mb-5">
                <Users size={20} className="text-blue-400" />
                <h2 className="font-display font-bold text-lg">Admin Users</h2>
              </div>
              <div className="space-y-3">
                <div className="p-3 border border-border rounded-lg bg-[#0a0a0f]">
                  <p className="font-medium text-text-primary">aayussh560@gmail.com</p>
                  <p className="text-[11px] text-text-muted">discord_id: admin_owner_001 · Owner</p>
                </div>
              </div>
            </div>
          </div>

          {/* Global Settings */}
          <div className="mt-8 card p-6 border-t-0">
            <h2 className="font-display font-bold text-lg mb-4">Global Configuration</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Default Bot Status</p>
                  <p className="text-[11px] text-text-muted">Online/offline threshold for heartbeat</p>
                </div>
                <select className="w-32 h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary">
                  <option>90 seconds</option>
                  <option>60 seconds</option>
                  <option>120 seconds</option>
                </select>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Session Timeout</p>
                  <p className="text-[11px] text-text-muted">Cookie expiry for dashboard logins</p>
                </div>
                <input className="w-32 h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary" defaultValue="24h" />
              </div>
              <button className="w-full py-3 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
                Save Global Settings
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
