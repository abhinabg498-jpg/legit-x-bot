// language: TypeScript, dashboard — Audit Logs (/audit-logs)
import Link from 'next/link';
import { ShieldCheck, Activity, Search, Filter, Clock } from 'lucide-react';

export default function AuditLogsPage() {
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
          <Link href="/audit-logs" className="nav-item nav-item-active flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-text-primary bg-elevated">
            <Activity size={16} />
            <span className="font-medium">Audit Logs</span>
          </Link>
        </div>
      </nav>
      <div className="ml-64">
        <header className="border-b border-border bg-surface sticky top-0 z-20">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h1 className="font-display font-bold text-xl">Audit Logs</h1>
              <p className="text-text-muted text-sm">Unified cross-bot activity feed — every action, every bot, every server</p>
            </div>
            <div className="flex items-center gap-2">
              <input type="text" placeholder="Search actions..." className="w-48 h-8 bg-[#0a0a0f] border border-border rounded-lg px-3 text-sm text-text-primary focus:border-accent focus:outline-none" />
              <button className="px-3 py-1.5 rounded-lg border border-border text-text-secondary hover:bg-elevated text-sm">
                <Filter size={16} />
              </button>
            </div>
          </div>
        </header>

        <main className="p-6">
          <div className="card p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-text-muted text-[10px] uppercase border-b border-border">
                    <th className="text-left py-2.5 px-3">Time</th>
                    <th className="text-left py-2.5 px-3">Actor</th>
                    <th className="text-left py-2.5 px-3">Server</th>
                    <th className="text-left py-2.5 px-3">Action</th>
                    <th className="text-left py-2.5 px-3">Target</th>
                    <th className="text-left py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { time: 'Just now', actor: 'Admin', server: 'Secure Aim X Hub', action: 'config_change', target: 'Mass Mention Threshold', details: '5 → 7' },
                    { time: '5 min ago', actor: 'AIM TALKS', server: 'Community Lounge', action: 'groq_rate_limit', target: 'openai/gpt-oss-120b', details: 'backup key engaged' },
                    { time: '12 min ago', actor: 'AIM STAY', server: 'Voice Corner', action: 'vc_reconnect', target: 'general', details: 'gateway close 4006' },
                    { time: '30 min ago', actor: 'SECURE AIM X', server: 'Trade Hub', action: 'mass_mention_strike', target: 'User#1234', details: '2nd strike — 24h timeout' },
                    { time: '1 hour ago', actor: 'AIM MUSIC', server: 'Chill Zone', action: 'music_error', target: 'queue', details: 'unavailable region' },
                  ].map((row, i) => (
                    <tr key={i} className="border-b border-border/50">
                      <td className="py-2.5 px-3 text-text-secondary">{row.time}</td>
                      <td className="py-2.5 px-3 font-medium text-text-primary">{row.actor}</td>
                      <td className="py-2.5 px-3 text-text-secondary">{row.server}</td>
                      <td className="py-2.5 px-3">
                        <span className="badge badge-gray">{row.action}</span>
                      </td>
                      <td className="py-2.5 px-3 text-text-secondary">{row.target}</td>
                      <td className="py-2.5 px-3 text-[11px] text-text-muted">{row.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
