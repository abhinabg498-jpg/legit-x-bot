// language: TypeScript, dashboard — shared navbar component
'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ShieldCheck, Bot, Music, Users, Zap, Activity, LogOut, Menu, X } from 'lucide-react';

const navItems = [
  { href: '/bots', label: 'Bot Hub', icon: ShieldCheck },
  { href: '/dashboard/secure-aim-x', label: 'Secure Aim X', icon: Zap },
  { href: '/dashboard/aim-stays', label: 'Aim Stays', icon: Users },
  { href: '/dashboard/aim-music', label: 'Aim Music', icon: Music },
  { href: '/dashboard/aim-talks', label: 'Aim Talks', icon: Bot },
  { href: '/webhooks', label: 'Webhook Studio', icon: Activity },
  { href: '/admin', label: 'Admin Console', icon: ShieldCheck },
  { href: '/audit-logs', label: 'Audit Logs', icon: Activity },
];

export function Navbar({ activePath }: { activePath: string }) {
  const [open, setOpen] = useState(false);
  return (
    <nav className="fixed left-0 top-0 h-full w-64 bg-sidebar border-r border-border z-50 flex flex-col">
      <div className="h-16 border-b border-border flex items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 font-display font-bold text-lg tracking-tight">
          <ShieldCheck size={20} className="text-accent" />
          <span className="text-text-primary">LEGIT X <span className="text-accent">BOTS</span></span>
        </Link>
        <button onClick={() => setOpen(false)} className="md:hidden p-1 text-text-muted hover:text-text-primary">
          <X size={20} />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = activePath === item.href || activePath.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
            >
              <item.icon size={16} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
      <div className="p-4 border-t border-border/50">
        <button
          onClick={() => {
            document.cookie = 'legitx_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
            window.location.href = '/login';
          }}
          className="w-full py-3 rounded-lg border border-danger/50 text-danger text-sm font-medium hover:bg-danger/10 transition-colors"
        >
          <LogOut size={16} className="mr-2" /> Logout
        </button>
      </div>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
      )}
      {/* Mobile toggle (hidden on desktop) */}
      <button
        className="md:hidden absolute right-4 top-4 z-[60] p-2 text-text-muted hover:text-text-primary"
        onClick={() => setOpen(true)}
      >
        <Menu size={20} />
      </button>
    </nav>
  );
}
