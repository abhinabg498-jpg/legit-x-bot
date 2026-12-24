// language: TypeScript, dashboard — app shell with sidebar
import Link from 'next/link';
import './globals.css';

const NAV = [
  { section: 'Overview', items: [
    { href: '/dashboard', label: 'Overview', icon: '🏠' },
    { href: '/dashboard/servers', label: 'Servers', icon: '🌐' },
  ]},
  { section: 'Security', items: [
    { href: '/dashboard/security', label: 'Security Center', icon: '🛡️' },
    { href: '/dashboard/security/antinuke', label: 'Anti-Nuke', icon: '☢️' },
    { href: '/dashboard/security/antiraid', label: 'Anti-Raid', icon: '⚔️' },
    { href: '/dashboard/security/antispam', label: 'Anti-Spam', icon: '📢' },
    { href: '/dashboard/trust', label: 'Trusted Users', icon: '🤝' },
    { href: '/dashboard/incidents', label: 'Incidents', icon: '🚨' },
    { href: '/dashboard/logs', label: 'Live Logs', icon: '📊' },
  ]},
  { section: 'Intelligence', items: [
    { href: '/dashboard/ai', label: 'AI Security', icon: '🤖' },
    { href: '/dashboard/ai/config', label: 'AI Provider', icon: '⚙️' },
  ]},
  { section: 'Features', items: [
    { href: '/dashboard/emoji', label: 'Emoji Manager', icon: '😀' },
    { href: '/dashboard/emoji/automation', label: 'Emoji Automation', icon: '⚡' },
    { href: '/dashboard/tickets', label: 'Tickets', icon: '🎫' },
    { href: '/dashboard/tickets/builder', label: 'Panel Builder', icon: '🛠️' },
  ]},
  { section: 'Settings', items: [
    { href: '/dashboard/settings', label: 'Settings', icon: '⚙️' },
  ]},
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-border bg-surface flex flex-col">
        <div className="p-4 border-b border-border">
          <Link href="/" className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center font-bold text-white text-sm">LX</span>
            <div>
              <div className="font-semibold text-sm">LEGIT X</div>
              <div className="text-[10px] text-text-muted uppercase tracking-wider">Security Console</div>
            </div>
          </Link>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          {NAV.map((section) => (
            <div key={section.section} className="mb-4">
              <div className="text-[10px] uppercase tracking-wider text-text-muted px-2 mb-1.5">{section.section}</div>
              {section.items.map((item) => (
                <Link key={item.href} href={item.href}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm text-text-muted hover:text-text-primary hover:bg-card transition-colors">
                  <span className="text-sm">{item.icon}</span> {item.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-border">
          <a href="/api/auth/logout" className="text-xs text-text-muted hover:text-accent px-2 py-1 block rounded transition-colors">Sign out</a>
        </div>
      </aside>
      {/* Main */}
      <main className="flex-1 p-6 max-w-7xl">{children}</main>
    </div>
  );
}
