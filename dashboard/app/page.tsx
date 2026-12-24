// language: TypeScript, dashboard — LEGIT X BOTS landing page (inline SVGs, clickable buttons)
'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

const ICON_SVG: Record<string, string> = {
  shield: `<svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>`,
  zap: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>`,
  music: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2" /></svg>`,
  users: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>`,
  bot: `<svg className="w-22 h-22" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>`,
  lock: `<svg className="w-18 h-18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>`,
  arrowRight: `<svg className="w-18 h-18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>`,
  zap2: `<svg className="w-18 h-18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>`,
  activity: `<svg className="w-18 h-18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2m0 0h12a2 2 0 012 2v1a2 2 0 012 2v0" /></svg>`,
  globe: `<svg className="w-18 h-18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 019-9" /></svg>`,
  mail: `<svg className="w-18 h-18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22-2L11 8H3zm10.89 0L7.11 13.74a2 2 0 00-2.22 2L3 18h18l-2.89-1.79a2 2 0 00-2.22-2H13z" /></svg>`,
  terminal: `<svg className="w-18 h-18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>`,
  wifi: `<svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12.364a3.544 3.544 0 013.458-3.458L10.071 8h3.858L15.458 8.906A3.544 3.544 0 0119 12.364A3.544 3.544 0 0115.458 15.82L13.929 17h3.858l1.387-1.456A5.544 5.544 0 0019 6.364A5.544 5.544 0 0013.458.91l-1.386 1.456L9.543 4H5.686L4.272 5.454A5.544 5.544 0 005 12.364z" /></svg>`,
};

const botList = [
  { id: 'secure-aim-x', name: 'SECURE AIM X', route: '/dashboard/secure-aim-x', iconKey: 'shield', color: 'text-accent', desc: 'AI security guard — mass-mention protection, anti-nuke, auto-mod' },
  { id: 'aim-music', name: 'AIM MUSIC', route: '/dashboard/aim-music', iconKey: 'music', color: 'text-purple-400', desc: '24/7 music player — YouTube streaming, queues, DJ controls' },
  { id: 'aim-stay', name: 'AIM STAY', route: '/dashboard/aim-stays', iconKey: 'users', color: 'text-emerald-400', desc: 'Permanent voice presence — never leaves your voice channel' },
  { id: 'aim-talks', name: 'AIM TALKS', route: '/dashboard/aim-talks', iconKey: 'bot', color: 'text-blue-400', desc: 'Trilingual AI chatbot — EN / हिंदी / नेपाली with roast-back' },
];

export default function Home() {
  const [botStatus, setBotStatus] = useState<Record<string, { online: boolean }>>({});
  const [openAdmin, setOpenAdmin] = useState(false);
  const [loginError, setLoginError] = useState('');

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

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const email = (form.elements.namedItem('email') as HTMLInputElement).value;
    const pass = (form.elements.namedItem('pass') as HTMLInputElement).value;
    setLoginError('');
    const r = await fetch('/api/auth/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, pass }),
    });
    if (r.ok) {
      window.location.href = '/bots';
    } else {
      setLoginError('Invalid email or password');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-text-primary selection:bg-accent/30">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-40 border-b border-white/10 bg-[#0a0a0f]/90 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <div dangerouslySetInnerHTML={{ __html: ICON_SVG.shield }} />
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
              onClick={() => setOpenAdmin(true)}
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
              <div dangerouslySetInnerHTML={{ __html: ICON_SVG.arrowRight }} className="inline-block transition-transform hover:translate-x-1" />
              Get Started — Login with Discord
            </Link>
            <button
              onClick={() => setOpenAdmin(true)}
              className="px-8 py-4 rounded-xl border border-white/20 text-white text-lg hover:bg-white/5 transition-all flex items-center justify-center gap-2"
            >
              <div dangerouslySetInnerHTML={{ __html: ICON_SVG.lock }} />
              Admin Login (Email)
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
                  <div dangerouslySetInnerHTML={{ __html: ICON_SVG[b.iconKey] }} />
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
              { iconKey: 'zap2', label: 'Instant deployment', desc: 'Commands register globally the moment you enable them.' },
              { iconKey: 'activity', label: 'Live activity feed', desc: 'Watch security events, moderation actions, and bot health in real time.' },
              { iconKey: 'globe', label: '24/7 fleet monitoring', desc: 'Heartbeat-tracked bots — know exactly which bots are online.' },
              { iconKey: 'terminal', label: 'Command catalog', desc: 'Browse every slash command per bot.' },
              { iconKey: 'globe', label: 'Multi-server support', desc: 'Manage every server where LEGIT X bots are active.' },
              { iconKey: 'mail', label: 'Admin portal', desc: 'Root-level access for the dashboard owner.' },
            ].map((f, i) => (
              <div key={f.label} className="card p-6 hover:border-white/10 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-[#171B22] flex items-center justify-center mb-4 text-accent border border-white/10">
                  <div dangerouslySetInnerHTML={{ __html: ICON_SVG[f.iconKey] }} />
                </div>
                <h4 className="font-bold text-sm mb-2">{f.label}</h4>
                <p className="text-[13px] text-white/60 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Admin login modal */}
      {openAdmin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setOpenAdmin(false)} />
          <div className="relative top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-[#11141A] border border-white/20 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center gap-2 mb-5">
              <div dangerouslySetInnerHTML={{ __html: ICON_SVG.lock }} className="text-accent" />
              <h3 className="font-bold text-lg">Admin Portal</h3>
            </div>
            <p className="text-[12px] text-white/60 mb-5">Root access for the dashboard owner. Full control across all servers.</p>
            <form onSubmit={handleAdminLogin} className="space-y-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-white/60">Email</label>
                <input name="email" type="email" placeholder="aayussh560@gmail.com" required
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0f] border border-white/20 text-white focus:border-accent focus:outline-none transition-colors" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium text-white/60">Password</label>
                <input name="pass" type="password" placeholder="••••••••" required
                  className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0f] border border-white/20 text-white focus:border-accent focus:outline-none transition-colors" />
              </div>
              {loginError && <p className="text-[11px] text-danger">{loginError}</p>}
              <button type="submit" className="w-full py-3 rounded-lg bg-accent text-[#0a0a0f] font-bold uppercase tracking-wider text-[11px] hover:bg-accent-hover transition-colors shadow-accent-glow">
                Sign in as Admin
              </button>
            </form>
            <p className="mt-4 text-[11px] text-white/60 text-center">
              Not the owner? <a href="/api/auth/login" className="text-accent hover:underline">Log in with Discord</a> instead.
            </p>
            <button onClick={() => setOpenAdmin(false)} className="mt-3 w-full py-2 rounded-lg border border-white/20 text-white/60 text-sm hover:bg-white/5 transition-colors">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
