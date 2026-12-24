// language: TypeScript, dashboard — app shell: collapsible sidebar + top nav + content area
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard, ShieldCheck, Activity, Brain, Bomb, Users, Bot, Server,
  Smile, Wand2, Ticket, ScrollText, Sparkles, FileBarChart, History,
  Plug, Bell, KeyRound, Settings, Terminal, ChevronLeft, ChevronDown,
  Search, Menu, X, LogOut, ExternalLink,
} from 'lucide-react';
import { apiJson } from '@/lib/client';

type NavItem = { tab?: string; href?: string; label: string; icon: typeof LayoutDashboard };
type NavSection = { title: string; items: NavItem[] };

// tab = deep-link into the guild workspace's tab engine; href = standalone page
const NAV: NavSection[] = [
  {
    title: 'Overview',
    items: [
      { tab: 'overview', label: 'Overview', icon: LayoutDashboard },
      { tab: 'security', label: 'Security Center', icon: ShieldCheck },
      { tab: 'events', label: 'Live Activity', icon: Activity },
      { tab: 'incidents', label: 'Threat Intelligence', icon: Brain },
    ],
  },
  {
    title: 'Protection',
    items: [
      { tab: 'antinuke', label: 'Anti-Nuke', icon: Bomb },
      { tab: 'antiraid', label: 'Anti-Raid', icon: Users },
      { tab: 'antispam', label: 'Anti-Spam', icon: ShieldCheck },
      { tab: 'trust', label: 'Trusted Users', icon: KeyRound },
      { tab: 'trust', label: 'Trusted Bots', icon: Bot },
    ],
  },
  {
    title: 'Management',
    items: [
      { tab: 'emoji', label: 'Emoji Manager', icon: Smile },
      { tab: 'emoji', label: 'Emoji Automation', icon: Wand2 },
      { tab: 'tickets', label: 'Ticket System', icon: Ticket },
      { tab: 'events', label: 'Logging', icon: ScrollText },
    ],
  },
  {
    title: 'Intelligence',
    items: [
      { tab: 'ai', label: 'AI Security', icon: Sparkles },
      { tab: 'incidents', label: 'Security Reports', icon: FileBarChart },
      { tab: 'incidents', label: 'Incident History', icon: History },
    ],
  },
  {
    title: 'Configuration',
    items: [
      { tab: 'ai', label: 'Integrations', icon: Plug },
      { tab: 'security', label: 'Notifications', icon: Bell },
      { tab: 'trust', label: 'Permissions', icon: KeyRound },
      { tab: 'overview', label: 'General Settings', icon: Settings },
      { tab: 'ai', label: 'API Configuration', icon: Terminal },
    ],
  },
];

export interface ShellGuild { id: string; name: string; iconUrl: string | null }

export function DashboardShell({
  user, guilds, activeGuild, children,
}: {
  user: { username: string; avatar?: string | null };
  guilds: ShellGuild[];
  activeGuild: ShellGuild | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [guildMenu, setGuildMenu] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);

  const guildBase = activeGuild ? `/dashboard/guild/${activeGuild.id}` : null;
  const activeTab = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') ?? 'overview' : 'overview';

  const logout = async () => { await apiJson('/api/auth/logout', 'POST', {}); router.push('/'); };

  const sidebar = (
    <aside className={`${collapsed ? 'w-[64px]' : 'w-[236px]'} transition-[width] duration-200 ease-out shrink-0 h-screen sticky top-0 flex flex-col bg-sidebar border-r border-border max-lg:hidden`}>
      {/* brand */}
      <div className="h-14 flex items-center gap-2.5 px-3.5 border-b border-border">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0 shadow-accent-glow">
          <ShieldCheck size={17} className="text-white" strokeWidth={2.2} />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="font-display font-bold text-[13px] leading-tight tracking-tight truncate">SECURE AIM X</div>
            <div className="text-2xs text-text-muted leading-tight">Security Console</div>
          </div>
        )}
      </div>

      {/* nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV.map((section) => (
          <div key={section.title}>
            {!collapsed && <div className="section-title px-2.5 pb-1.5">{section.title}</div>}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const href = item.tab && guildBase ? `${guildBase}?tab=${item.tab}` : (item.href ?? guildBase ?? '/dashboard');
                const active = !!item.tab && item.tab === activeTab && pathname.startsWith('/dashboard/guild');
                const Icon = item.icon;
                return (
                  <Link key={section.title + item.label} href={href} title={collapsed ? item.label : undefined}
                    className={active ? 'nav-item-active' : 'nav-item'}>
                    <Icon size={16} strokeWidth={active ? 2.2 : 1.8} className={active ? 'text-accent' : ''} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* collapse */}
      <button onClick={() => setCollapsed(!collapsed)}
        className="h-10 border-t border-border text-text-muted hover:text-text-primary hover:bg-elevated transition-colors flex items-center justify-center gap-2 text-xs">
        <ChevronLeft size={14} className={`transition-transform duration-200 ${collapsed ? 'rotate-180' : ''}`} />
        {!collapsed && 'Collapse'}
      </button>
    </aside>
  );

  return (
    <div className="flex min-h-screen">
      {sidebar}

      {/* mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-[260px] bg-sidebar border-r border-border animate-fade-in overflow-y-auto">
            <div className="h-14 flex items-center justify-between px-4 border-b border-border">
              <div className="font-display font-bold text-sm">SECURE AIM X</div>
              <button onClick={() => setMobileOpen(false)} className="p-1.5 text-text-secondary hover:text-text-primary"><X size={16} /></button>
            </div>
            <nav className="p-2 space-y-3">
              {NAV.map((s) => (
                <div key={s.title}>
                  <div className="section-title px-2.5 pb-1">{s.title}</div>
                  {s.items.map((i) => {
                    const href = i.tab && guildBase ? `${guildBase}?tab=${i.tab}` : (i.href ?? guildBase ?? '/dashboard');
                    return (
                      <Link key={s.title + i.label} href={href} onClick={() => setMobileOpen(false)} className={i.tab === activeTab ? 'nav-item-active' : 'nav-item'}>
                        <i.icon size={16} /><span>{i.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* top nav */}
        <header className="h-14 sticky top-0 z-40 bg-bg/95 backdrop-blur border-b border-border flex items-center gap-2 px-3 sm:px-4">
          <button className="lg:hidden p-1.5 text-text-secondary hover:text-text-primary" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={18} /></button>

          {/* guild selector */}
          <div className="relative">
            <button onClick={() => setGuildMenu(!guildMenu)}
              className="flex items-center gap-2 h-8 pl-1 pr-2 rounded-lg border border-border bg-surface hover:border-border-strong transition-colors">
              {activeGuild?.iconUrl
                ? <img src={activeGuild.iconUrl} alt="" className="w-6 h-6 rounded-md object-cover" />
                : <div className="w-6 h-6 rounded-md bg-elevated flex items-center justify-center text-[10px] font-bold text-text-secondary">{(activeGuild?.name ?? 'S')[0]}</div>}
              <span className="text-[13px] font-medium max-w-[140px] truncate hidden sm:block">{activeGuild?.name ?? 'Select server'}</span>
              <ChevronDown size={13} className="text-text-muted" />
            </button>
            {guildMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setGuildMenu(false)} />
                <div className="absolute top-10 left-0 z-50 w-60 card p-1.5 shadow-pop animate-scale-in max-h-80 overflow-y-auto">
                  <div className="section-title px-2 py-1.5">Your servers</div>
                  {guilds.length === 0 && <div className="px-2 py-3 text-xs text-text-muted">No servers found.</div>}
                  {guilds.map((g) => (
                    <Link key={g.id} href={`/dashboard/guild/${g.id}`}
                      onClick={() => setGuildMenu(false)}
                      className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-elevated transition-colors">
                      {g.iconUrl ? <img src={g.iconUrl} alt="" className="w-6 h-6 rounded-md object-cover" />
                        : <div className="w-6 h-6 rounded-md bg-elevated flex items-center justify-center text-[10px] font-bold text-text-secondary">{g.name[0]}</div>}
                      <span className="text-[13px] truncate flex-1">{g.name}</span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* connection status */}
          <div className="hidden md:flex items-center gap-1.5 ml-1">
            <span className="w-1.5 h-1.5 rounded-full bg-success" />
            <span className="text-2xs text-text-muted">Connected</span>
          </div>

          <div className="flex-1" />

          {/* search */}
          <div className="relative hidden sm:block">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input placeholder="Search…" className="input !h-8 !w-52 !pl-8 text-[13px]" />
          </div>

          {/* docs */}
          <a href="https://discord.com/developers/docs" target="_blank" rel="noreferrer"
            className="p-2 text-text-secondary hover:text-text-primary hover:bg-elevated rounded-md transition-colors" title="Documentation">
            <ExternalLink size={16} />
          </a>

          {/* notifications */}
          <Link href="/dashboard/guild/notifications"
            className="p-2 text-text-secondary hover:text-text-primary hover:bg-elevated rounded-md transition-colors" title="Notifications">
            <Bell size={16} />
          </Link>

          {/* profile */}
          <div className="relative">
            <button onClick={() => setProfileMenu(!profileMenu)}
              className="flex items-center gap-2 h-8 pl-1 pr-2 rounded-lg hover:bg-elevated transition-colors">
              {user.avatar
                ? <img src={`https://cdn.discordapp.com/avatars/${user.avatar}.png`} alt="" className="w-6 h-6 rounded-full" />
                : <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center text-[10px] font-bold text-white">{user.username[0]}</div>}
              <span className="text-[13px] font-medium max-w-[100px] truncate hidden sm:block">{user.username}</span>
              <ChevronDown size={13} className="text-text-muted" />
            </button>
            {profileMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileMenu(false)} />
                <div className="absolute top-10 right-0 z-50 w-52 card p-1.5 shadow-pop animate-scale-in">
                  <div className="px-2 py-2 border-b border-border mb-1">
                    <div className="text-[13px] font-medium truncate">{user.username}</div>
                    <div className="text-2xs text-text-muted">Discord account</div>
                  </div>
                  <button onClick={logout} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[13px] text-danger hover:bg-danger/10 transition-colors">
                    <LogOut size={14} /> Log out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
