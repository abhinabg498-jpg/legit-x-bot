// language: TypeScript, dashboard â€” LEGIT X BOTS premium landing page
// High-end design with animations, glassmorphism, dynamic elements, premium fonts
'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

// Premium SVG Logo Component
const Logo = ({ className = '' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 200 50" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#E31B2F" />
        <stop offset="50%" stopColor="#FF3347" />
        <stop offset="100%" stopColor="#FF6B35" />
      </linearGradient>
      <filter id="glow">
        <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
        <feMerge>
          <feMergeNode in="coloredBlur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    {/* Shield icon */}
    <path d="M25 8L10 15v10c0 11 6.5 18.5 15 21 8.5-2.5 15-10 15-21V15L25 8z" 
          fill="url(#logoGrad)" filter="url(#glow)" opacity="0.9"/>
    <path d="M25 12l-10 4.5v7c0 8 4.5 13.5 10 15.5 5.5-2 10-7.5 10-15.5v-7L25 12z" 
          fill="#0a0a0f" opacity="0.3"/>
    {/* LX text */}
    <text x="55" y="32" fontFamily="var(--font-display), sans-serif" fontSize="24" fontWeight="700" 
          fill="url(#logoGrad)" letterSpacing="-0.5">LX</text>
    {/* BOTS text */}
    <text x="95" y="32" fontFamily="var(--font-display), sans-serif" fontSize="24" fontWeight="700" 
          fill="#FFFFFF" letterSpacing="-0.5">BOTS</text>
    {/* Accent line */}
    <rect x="55" y="38" width="85" height="2" rx="1" fill="url(#logoGrad)" opacity="0.6"/>
  </svg>
);

const botList = [
  { id: 'secure-aim-x', name: 'SECURE AIM X', route: '/dashboard/secure-aim-x', color: 'from-red-500 to-orange-500', desc: 'AI security guard â€” mass-mention protection, anti-nuke, auto-mod', stats: '24/7 Protection' },
  { id: 'aim-music', name: 'AIM MUSIC', route: '/dashboard/aim-music', color: 'from-purple-500 to-pink-500', desc: '24/7 music player â€” YouTube streaming, queues, DJ controls', stats: 'Unlimited Music' },
  { id: 'aim-stay', name: 'AIM STAY', route: '/dashboard/aim-stays', color: 'from-emerald-500 to-teal-500', desc: 'Permanent voice presence â€” never leaves your voice channel', stats: 'Always Online' },
  { id: 'aim-talks', name: 'AIM TALKS', route: '/dashboard/aim-talks', color: 'from-blue-500 to-cyan-500', desc: 'AI chatbot â€” English, Romanized Nepali & à¤¨à¥‡à¤ªà¤¾à¤²à¥€ with roast-back', stats: 'Smart AI' },
];

const features = [
  { icon: 'ðŸ›¡ï¸', title: 'Advanced Security', desc: 'AI-powered threat detection with real-time protection' },
  { icon: 'âš¡', title: 'Instant Deployment', desc: 'Commands register globally the moment you enable them' },
  { icon: 'ðŸ“Š', title: 'Live Analytics', desc: 'Real-time bot health, security events, and activity feeds' },
  { icon: 'ðŸŽµ', title: 'Music Streaming', desc: 'YouTube integration with queue management and filters' },
  { icon: 'ðŸŒ', title: 'Multi-Server', desc: 'Manage every server from one unified dashboard' },
  { icon: 'ðŸ¤–', title: 'Bilingual AI', desc: 'English and Nepali (Romanized + Devanagari) with cultural context awareness' },
];

export default function Home() {
  const [botStatus, setBotStatus] = useState<Record<string, { online: boolean }>>({});
  const [openAdmin, setOpenAdmin] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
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
      .catch(() => { /* silent */ });
    return () => { cancelled = true; };
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const email = (form.elements.namedItem('email') as HTMLInputElement).value;
    const password = (form.elements.namedItem('pass') as HTMLInputElement).value;
    setLoginError('');
    const r = await fetch('/api/auth/admin-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (r.ok) {
      window.location.href = '/bots';
    } else {
      setLoginError('Invalid email or password');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-text-primary selection:bg-[#090909]ccent/30 overflow-x-hidden">
      {/* Animated background gradient */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(227,27,47,0.15),transparent)]" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#090909]ccent/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Nav */}
      <motion.nav 
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-[#0a0a0f]/80 backdrop-blur-xl"
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <Logo className="h-10 w-auto group-hover:scale-105 transition-transform duration-300" />
          </Link>
          <div className="flex items-center gap-3">
            <a
              href="https://discord.gg/xc4vCKXdUN"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5865F2]/15 border border-[#5865F2]/50 text-[#a5b4fc] text-[13px] font-semibold hover:bg-[#5865F2]/25 hover:border-[#5865F2] transition-all duration-300"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.51 13.78 13.78 0 0 0-.64 1.28 18.27 18.27 0 0 0-5.5 0 12.64 12.64 0 0 0-.64-1.28h-.05A19.74 19.74 0 0 0 3.64 4.4 20.15 20.15 0 0 0 .11 18.06a19.9 19.9 0 0 0 6.04 3.03c.46-.62.87-1.28 1.22-1.97a12.8 12.8 0 0 1-1.93-.92c.16-.12.32-.24.47-.37a14.17 14.17 0 0 0 12.18 0c.15.13.31.25.47.37-.6.36-1.25.67-1.93.92.35.69.76 1.35 1.22 1.97a19.84 19.84 0 0 0 6.04-3.03 20.1 20.1 0 0 0-3.57-13.66ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>
              Discord Server
            </a>
            <Link
              href="/api/auth/login"
              className="px-5 py-2.5 rounded-xl border border-white/20 text-white/90 text-[13px] font-medium hover:bg-white/5 hover:border-white/30 transition-all duration-300"
            >
              Login with Discord
            </Link>
            <button
              onClick={() => setOpenAdmin(true)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-accent to-red-600 text-white text-[13px] font-bold hover:from-accent/90 hover:to-red-600/90 transition-all duration-300 shadow-lg shadow-accent/25 hover:shadow-accent/40"
            >
              Admin Login
            </button>
          </div>
        </div>
      </motion.nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-center max-w-5xl mx-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#090909]ccent/10 border border-accent/20 text-accent text-[11px] font-bold tracking-widest uppercase mb-8"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#090909]ccent opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#090909]ccent"></span>
            </span>
            LEGIT X BOT ECOSYSTEM â€” LIVE
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="font-bold text-6xl md:text-8xl leading-[1.1] tracking-tight mb-8"
            style={{ fontFamily: 'var(--font-display), sans-serif' }}
          >
            <span className="bg-gradient-to-r from-white via-white to-white/60 bg-clip-text text-transparent">All four bots.</span>
            <br />
            <span className="bg-gradient-to-r from-accent via-red-400 to-orange-400 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(227,27,47,0.5)]">One premium dashboard.</span>
            <br />
            <span className="bg-gradient-to-r from-white/60 via-white/40 to-white/20 bg-clip-text text-transparent">Total control over your server.</span>
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="text-white/60 text-xl md:text-2xl max-w-3xl mx-auto mb-12 leading-relaxed"
          >
            SECURE AIM X, AIM MUSIC, AIM STAY & AIM TALKS â€” managed from a single professional console.
            Admin commands, bot status, server settings, and live activity. Built for LEGIT AIM.
          </motion.p>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link
              href="/api/auth/login"
              className="group px-8 py-4 rounded-2xl bg-gradient-to-r from-accent to-red-600 text-white font-bold text-lg hover:from-accent/90 hover:to-red-600/90 transition-all duration-300 shadow-2xl shadow-accent/30 hover:shadow-accent/50 flex items-center justify-center gap-3"
            >
              <span>Get Started â€” Login with Discord</span>
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
            <button
              onClick={() => setOpenAdmin(true)}
              className="px-8 py-4 rounded-2xl border-2 border-white/20 text-white text-lg font-bold hover:bg-white/5 hover:border-white/30 transition-all duration-300 flex items-center justify-center gap-3"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              Admin Login (Email)
            </button>
            <a
              href="https://discord.gg/xc4vCKXdUN"
              target="_blank"
              rel="noopener noreferrer"
              className="px-8 py-4 rounded-2xl bg-[#5865F2]/15 border-2 border-[#5865F2]/50 text-[#c7d2fe] text-lg font-bold hover:bg-[#5865F2]/25 hover:border-[#5865F2] transition-all duration-300 flex items-center justify-center gap-3"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.93-1.51 13.78 13.78 0 0 0-.64 1.28 18.27 18.27 0 0 0-5.5 0 12.64 12.64 0 0 0-.64-1.28h-.05A19.74 19.74 0 0 0 3.64 4.4 20.15 20.15 0 0 0 .11 18.06a19.9 19.9 0 0 0 6.04 3.03c.46-.62.87-1.28 1.22-1.97a12.8 12.8 0 0 1-1.93-.92c.16-.12.32-.24.47-.37a14.17 14.17 0 0 0 12.18 0c.15.13.31.25.47.37-.6.36-1.25.67-1.93.92.35.69.76 1.35 1.22 1.97a19.84 19.84 0 0 0 6.04-3.03 20.1 20.1 0 0 0-3.57-13.66ZM8.02 15.33c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Zm7.96 0c-1.18 0-2.16-1.08-2.16-2.42 0-1.33.95-2.42 2.16-2.42 1.21 0 2.18 1.1 2.16 2.42 0 1.34-.95 2.42-2.16 2.42Z"/></svg>
              <span>Join Discord Server</span>
            </a>
          </motion.div>
        </motion.div>

        {/* Bot grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1 }}
          className="mt-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {botList.map((b, i) => {
            const isOnline = botStatus[b.id]?.online ?? false;
            return (
              <motion.a
                key={b.id}
                href={b.route}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 1.2 + i * 0.1 }}
                whileHover={{ y: -8, scale: 1.02 }}
                className="group relative card p-6 hover:border-accent/60 transition-all duration-300 block overflow-hidden"
              >
                {/* Gradient overlay on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${b.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300`} />
                
                <div className="relative">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${b.color} p-0.5 mb-5`}>
                    <div className="w-full h-full rounded-2xl bg-[#0a0a0f] flex items-center justify-center">
                      <span className="text-2xl">{b.id === 'secure-aim-x' ? 'ðŸ›¡ï¸' : b.id === 'aim-music' ? 'ðŸŽµ' : b.id === 'aim-stay' ? 'ðŸ‘¥' : 'ðŸ¤–'}</span>
                    </div>
                  </div>
                  
                  <h3 className="font-bold text-xl mb-2 group-hover:text-accent transition-colors">{b.name}</h3>
                  <p className="text-[13px] text-white/60 leading-relaxed mb-4">{b.desc}</p>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">{b.stats}</span>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isOnline ? 'text-emerald-400' : 'text-red-400'}`}>
                        {isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.a>
            );
          })}
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 border-t border-white/10 bg-[#0a0a0f]/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="font-bold text-4xl md:text-5xl mb-4 bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent"
                style={{ fontFamily: 'var(--font-display), sans-serif' }}>
              Built for power.
            </h2>
            <p className="text-white/60 text-lg">Every command, every setting, every guard â€” accessible from your browser.</p>
          </motion.div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                whileHover={{ y: -4 }}
                className="card p-6 hover:border-white/20 transition-all duration-300 group"
              >
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">{f.icon}</div>
                <h4 className="font-bold text-lg mb-2 group-hover:text-accent transition-colors">{f.title}</h4>
                <p className="text-[13px] text-white/60 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Admin login modal */}
      <AnimatePresence>
        {openAdmin && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm"
              onClick={() => setOpenAdmin(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[101] w-full max-w-md"
            >
              <div className="bg-[#11141A] border border-white/20 rounded-3xl p-8 shadow-2xl">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#090909]ccent/20 flex items-center justify-center">
                    <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <h3 className="font-bold text-2xl">Admin Portal</h3>
                </div>
                <p className="text-[13px] text-white/60 mb-6">Root access for the dashboard owner. Full control across all servers.</p>
                <form onSubmit={handleAdminLogin} className="space-y-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-white/60">Email</label>
                    <input name="email" type="email" placeholder="you@example.com" required
                      className="w-full px-4 py-3 rounded-xl bg-[#0a0a0f] border border-white/20 text-white focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all" />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-white/60">Password</label>
                    <input name="pass" type="password" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" required
                      className="w-full px-4 py-3 rounded-xl bg-[#0a0a0f] border border-white/20 text-white focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all" />
                  </div>
                  {loginError && <p className="text-[12px] text-red-400 font-medium">{loginError}</p>}
                  <button type="submit" className="w-full py-3.5 rounded-xl bg-gradient-to-r from-accent to-red-600 text-white font-bold uppercase tracking-wider text-[12px] hover:from-accent/90 hover:to-red-600/90 transition-all shadow-lg shadow-accent/25">
                    Sign in as Admin
                  </button>
                </form>
                <p className="mt-6 text-[12px] text-white/60 text-center">
                  Not the owner? <a href="/api/auth/login" className="text-accent hover:underline font-medium">Log in with Discord</a> instead.
                </p>
                <button onClick={() => setOpenAdmin(false)} className="mt-4 w-full py-2.5 rounded-xl border border-white/20 text-white/60 text-sm hover:bg-white/5 transition-colors">
                  Close
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

