// language: TypeScript, dashboard — LEGIT X BOTS landing page (real bot status from API, clickable buttons)
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, Bot, Music, Users, Zap, Activity, Globe, Lock, Mail, ArrowRight, Terminal, Wifi } from 'lucide.react';

const botList = [
  { id: 'secure-aim-x', name: 'SECURE AIM X', route: '/dashboard/secure-aim-x', icon: ShieldCheck, color: 'text-accent', desc: 'AI security guard — mass-mention protection, anti-nuke, auto-mod' },
  { id: 'aim-music', name: 'AIM MUSIC', route: '/dashboard/aim-music', icon: Music, color: 'text-purple-400', desc: '24/7 music player — YouTube streaming, queues, DJ controls' },
  { id: 'aim-stay', name: 'AIM STAY', route: '/dashboard/aim-stays', icon: Users, color: 'text-emerald-400', desc: 'Permanent voice presence — never leaves your voice channel' },
  { id: 'aim-talks', name: 'AIM TALKS', route: '/dashboard/aim-talks', icon: Bot, color: 'text-blue-400', desc: 'Trilingual AI chatbot — EN / हिंदी / नेपाली with roast-back' },
];

export default function Home() {
  const [botStatus, setBotStatus] = useState<Record<string, { online: boolean }>>({});

  useEffect(() => {
    let cancelled = false;
    fetch('/api/bots')
      .then((r) => r.json())
      .then((data: any) => {
        if (!cancelled && data.bots) {
          const map: Record<string, { online: boolean }> = {};
          data.bots.forEach((b: any) => { map[b.botId] = { online: b.online }; });
          setBotStatus(map);
        }
      })
      .catch(() => { /* silent — fallback shows cards without status */ });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-text-primary selection:bg-accent/30">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-40 border-b border-white/10 bg-[#0a0a0f]/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <ShieldCheck size={16} className="text-[#0a0a0f]" />
            </div>
            <span className="font-bold text-xl tracking-tight">
              LEGIT X <span className="text-accent">BOTS</span>
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/api/auth/login"
              className="px-4 py-2 rounded-lg border border-white/20 text-white/80 text-[13px] font-medium hover:bg-white/5 transition-colors"
            >
              Login with Discord
            </Link>
            <button
              onClick={() => window.location.href = '/login'}
              className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] text-[13px] font-bold hover:bg-accent-hover transition-colors shadow-accent-glow"
            >
              Admin Login
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 max-w-7xl mx-auto overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(227,27,47,0.15),transparent)]" />
        <div className="text-center max-w-4xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-[11px] font-bold tracking-widest uppercase mb-8 border border-accent/20">
            LEGIT X BOT ECOSYSTEM
          </span>
          <h1 className="font-bold text-5xl md:text-7xl leading-tight tracking-tight mb-6">
            <span className="text-text-primary">All four bots.</span><br />
            <span className="text-accent">One premium dashboard.</span><br />
            <span className="text-white/60">Total control over your server.</span>
          </h1>
          <p className="text-white/60 text-lg md:text-xl max-w-[600px] mx-auto mb-10 leading-relaxed">
            SECURE AIM X, AIM MUSIC, AIM STAY & AIM TALKS — managed from a single professional console.
            Admin commands, bot status, server settings, and live activity. Built for LEGIT AIM.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/api/auth/login"
              className="px-8 py-4 rounded-xl bg-accent text-[#0a0a0f] font-bold text-lg hover:bg-accent-hover transition-all flex items-center justify-center gap-2 shadow-accent-glow"
            >
              <ArrowRight size={18} className="inline-block transition-transform hover:translate-x-1" />
              Get Started — Login with Discord
            </Link>
            <button
              onClick={() => window.location.href = '/login'}
              className="px-8 py-4 rounded-xl border border-white/20 text-white text-lg hover:bg-white/5 transition-all flex items-center justify-center gap-2"
            >
              <Lock size={18} /> Admin Login (Email)
            </button>
          </div>
        </div>

        {/* Bot grid — real status from Neon heartbeat */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {botList.map((b) => {
            const isOnline = botStatus[b.id]?.online ?? false;
            return (
              <a
                key={b.id}
                href={b.route}
                className="card p-5 hover:border-accent/60 transition-colors group block"
              >
                <div className={`w-12 h-12 rounded-xl ${b.color}/20 flex items-center justify-center mb-4 group-hover:${b.color} transition-colors border border-white/10`}>
                  <b.icon size={22} className={`${b.color}`} />
                </div>
                <h3 className="font-bold text-lg mb-1">{b.name}</h3>
                <p className="text-[12px] text-white/60 leading-relaxed mb-4">{b.desc}</p>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-[11px] font-medium text-white/40">API connected</span>
                  <span className="w-px h-3 bg-white/10" />
                  <span className="text-[11px] font-medium text-white/40">Discord gateway</span>
                </div>
                <div className="mt-4 flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-[#30C98B]' : 'bg-[#F04452]'}`} />
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${isOnline ? 'text-[#30C98B]' : 'text-[#F04452]'}`}>
                    {isOnline ? 'Online' : 'Offline'}
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 border-t border-white/10 bg-[#0a0a0f]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="font-bold text-3xl md:text-4xl mb-3">Built for power.</h2>
            <p className="text-white/60">Every command, every setting, every guard — accessible from your browser.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Zap, label: 'Instant deployment', desc: 'Commands register globally the moment you enable them.' },
              { icon: Activity, label: 'Live activity feed', desc: 'Watch security events, moderation actions, and bot health in real time.' },
              { icon: Globe, label: '24/7 fleet monitoring', desc: 'Heartbeat-tracked bots — know exactly which bots are online.' },
              { icon: Terminal, label: 'Command catalog', desc: 'Browse every slash command per bot.' },
              { icon: Globe, label: 'Multi-server support', desc: 'Manage every server where LEGIT X bots are active.' },
              { icon: Mail, label: 'Admin portal', desc: 'Root-level access for the dashboard owner.' },
            ].map((f, i) => (
              <div key={f.label} className="card p-6 hover:border-white/10 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-[#171B22] flex items-center justify-center mb-4 text-accent border border-white/10">
                  <f.icon size={18} />
                </div>
                <h4 className="font-bold text-sm mb-2">{f.label}</h4>
                <p className="text-[13px] text-white/60 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
