// language: TypeScript, dashboard — Aim Talks page (/dashboard/aim-talks)
import Link from 'next/link';
import { ShieldCheck, Bot, Activity, Zap, Monitor, Clock, Key } from 'lucide-react';

export default function AimTalksPage() {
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
            { href: '/dashboard/aim-talks', label: 'Overview', icon: Bot },
            { href: '/dashboard/aim-talks/ai-config', label: 'Groq Config', icon: Key },
            { href: '/dashboard/aim-talks/triggers', label: 'Trigger Rules', icon: Zap },
            { href: '/dashboard/aim-talks/language', label: 'Language Mirroring', icon: Activity },
            { href: '/dashboard/aim-talks/persona', label: 'Persona Presets', icon: Monitor },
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
              <h1 className="font-display font-bold text-xl">Aim Talks</h1>
              <p className="text-text-muted text-sm">Groq-powered AI chatbot — trilingual EN / हिंदी / नेपáli with roast-back</p>
            </div>
            <Link href="/api/auth/login" className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent-hover transition-colors">
              Reconnect Discord
            </Link>
          </div>
        </header>

        <main className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'AI Status', value: 'Online', color: 'text-success', icon: Bot },
              { label: 'Groq Key', value: 'Configured', color: 'text-success', icon: Key },
              { label: 'Language Mirror', value: 'On', color: 'text-success', icon: Activity },
              { label: 'Memory', value: '20 turns', color: 'text-text-secondary', icon: Clock },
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
            {/* Groq Config */}
            <div className="card p-6 lg:col-span-2">
              <div className="flex items-center gap-2 mb-5">
                <Key size={20} className="text-blue-400" />
                <h2 className="font-display font-bold text-lg">Groq API Key Vault</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Primary API Key</p>
                    <p className="text-[11px] text-text-muted">Masked — never exposed to client</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-text-secondary">sk-ant-••••••••</span>
                    <button className="btn btn-secondary text-xs">Rotate</button>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Backup API Key</p>
                    <p className="text-[11px] text-text-muted">Failover when primary hits rate limit</p>
                  </div>
                  <button className="btn btn-secondary text-xs">Add Backup Key</button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Model</p>
                    <p className="text-[11px] text-text-muted">LLM powering responses</p>
                  </div>
                  <select className="w-40 h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary">
                    <option>openai/gpt-oss-120b</option>
                    <option>llama-3.1-8b-instant</option>
                    <option>mixtral-8x7b-32768</option>
                  </select>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Temperature</p>
                    <p className="text-[11px] text-text-muted">Creativity vs consistency</p>
                  </div>
                  <input type="range" className="w-full accent-accent" defaultValue="90" />
                </div>
              </div>
            </div>

            {/* Language */}
            <div className="card p-6 lg:col-span-1">
              <div className="flex items-center gap-2 mb-5">
                <Activity size={20} className="text-blue-400" />
                <h2 className="font-display font-bold text-lg">Language Mirroring</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Strict Mirroring</p>
                    <p className="text-[11px] text-text-muted">Reply in user's exact language/script</p>
                  </div>
                  <button className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-success/10 text-success border border-success/20 text-sm font-medium hover:bg-success/20">
                    Enabled
                  </button>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Supported</p>
                    <p className="text-[11px] text-text-muted">EN · हिंदी · नेपाली · Romanized</p>
                  </div>
                  <span className="badge badge-green">5 locales</span>
                </div>
                <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                  <div>
                    <p className="font-medium text-text-primary">Roast-Back</p>
                    <p className="text-[11px] text-text-muted">Unlimited when insulted first</p>
                  </div>
                  <button className="w-10 h-5 rounded-full bg-elevated relative">
                    <span className="absolute left-1 top-1 w-3 h-3 bg-text-secondary rounded-full transition-all" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Settings */}
          <div className="mt-8 card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Zap size={18} className="text-text-muted" />
              <h3 className="font-display font-bold text-sm">Trigger & Cooldown Settings</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Reply on Mention</p>
                  <p className="text-[11px] text-text-muted">Always answer when @mentioned</p>
                </div>
                <button className="w-10 h-5 rounded-full bg-elevated relative">
                  <span className="absolute left-1 top-1 w-3 h-3 bg-success rounded-full transition-all" />
                </button>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Reply on Reply</p>
                  <p className="text-[11px] text-text-muted">Answer when replying to bot</p>
                </div>
                <button className="w-10 h-5 rounded-full bg-elevated relative">
                  <span className="absolute left-1 top-1 w-3 h-3 bg-success rounded-full transition-all" />
                </button>
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Per-User Cooldown</p>
                  <p className="text-[11px] text-text-muted">Seconds between responses</p>
                </div>
                <input className="w-24 h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary" defaultValue="10" />
              </div>
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div>
                  <p className="font-medium text-text-primary">Memory Length</p>
                  <p className="text-[11px] text-text-muted">Last N conversation turns</p>
                </div>
                <input className="w-24 h-8 bg-[#0a0a0f] border border-border rounded-lg px-2 text-sm text-text-primary" defaultValue="20" />
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
