// language: TypeScript, dashboard — LEGIT X BOTS landing page (stylish, animated, working buttons)
'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ShieldCheck, Bot, Music, Users, Zap, Activity, Globe, Lock, Mail, ArrowRight, Terminal } from 'lucide-react';

const botList = [
  { id: 'secure-aim-x', name: 'SECURE AIM X', icon: ShieldCheck, color: 'text-accent', desc: 'AI security guard — mass-mention protection, anti-nuke, auto-mod' },
  { id: 'aim-music', name: 'AIM MUSIC', icon: Music, color: 'text-purple-400', desc: '24/7 music player — YouTube streaming, queues, DJ controls' },
  { id: 'aim-stay', name: 'AIM STAY', icon: Users, color: 'text-emerald-400', desc: 'Permanent voice presence — never leaves your voice channel' },
  { id: 'aim-talks', name: 'AIM TALKS', icon: Bot, color: 'text-blue-400', desc: 'Trilingual AI chatbot — EN / हिंदी / नेपाली with roast-back' },
];

// Stylish LEGIT X BOTS text logo (SVG)
const Logo = () => (
  <svg width="200" height="48" viewBox="0 0 200 48" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#E31B2F" />
        <stop offset="100%" stopColor="#FF3347" />
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>
    <text x="10" y="34" fontFamily="var(--font-manrope), Manrope, sans-serif" fontSize="26" fontWeight="900" letterSpacing="-1" fill="url(#grad)" filter="url(#glow)">LEGIT X</text>
    <text x="108" y="34" fontFamily="var(--font-manrope), Manrope, sans-serif" fontSize="26" fontWeight="900" letterSpacing="-1" fill="#F5F6F8" filter="url(#glow)">BOTS</text>
    <rect x="10" y="40" width="150" height="2" fill="#E31B2F" opacity="0.4" />
  </svg>
);

export default function Home() {
  const [openAdmin, setOpenAdmin] = useState(false);
  const [loginError, setLoginError] = useState('');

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
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-[#0a0a0f]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Logo />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/api/auth/login"
              className="px-4 py-2 rounded-lg border border-white/20 text-white/80 text-[13px] font-medium hover:bg-white/5 transition-colors"
            >
              Login with Discord
            </Link>
            <button onClick={() => setOpenAdmin(true)} className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] text-[13px] font-bold hover:bg-accent-hover transition-colors shadow-accent-glow">
              Admin Login
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 max-w-7xl mx-auto overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(227,27,47,0.18),transparent)]" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-4xl mx-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-[11px] font-bold tracking-widest uppercase mb-8 border border-accent/20"
          >
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            LEGIT X BOT ECOSYSTEM
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.7 }}
            className="font-bold text-5xl md:text-7xl leading-tight tracking-tight mb-6"
          >
            <span className="text-text-primary">All four bots.</span><br />
            <span className="text-accent">One premium dashboard.</span><br />
            <span className="text-white/60">Total control over your server.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.7 }}
            className="text-white/60 text-lg md:text-xl max-w-[600px] mx-auto mb-10 leading-relaxed"
          >
            SECURE AIM X, AIM MUSIC, AIM STAY & AIM TALKS — managed from a single professional console.
            Admin commands, bot status, server settings, and live activity. Built for LEGIT AIM.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Link
              href="/api/auth/login"
              className="px-8 py-4 rounded-xl bg-accent text-[#0a0a0f] font-bold text-lg hover:bg-accent-hover transition-all flex items-center justify-center gap-2 shadow-accent-glow group"
            >
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              Get Started — Login with Discord
            </Link>
            <button onClick={() => setOpenAdmin(true)} className="px-8 py-4 rounded-xl border border-white/20 text-white text-lg hover:bg-white/5 transition-all flex items-center justify-center gap-2">
              <Lock size={18} /> Admin Login (Email)
            </button>
          </motion.div>
        </motion.div>

        {/* Bot grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {botList.map((b) => (
            <motion.div
              key={b.id}
              whileHover={{ y: -8 }}
              className="card p-5 hover:border-accent/60 transition-colors group cursor-pointer"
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
                <span className="w-1.5 h-1.5 rounded-full bg-[#30C98B] animate-pulse" />
                <span className="text-[10px] text-[#30C98B] font-bold uppercase tracking-wider">Online</span>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-20 px-6 border-t border-white/10 bg-[#0a0a0f]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-bold text-3xl md:text-4xl mb-3"
            >
              Built for power.
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-white/60"
            >
              Every command, every setting, every guard — accessible from your browser.
            </motion.p>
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
              <motion.div
                key={f.label}
                whileHover={{ y: -6 }}
                className="card p-6 hover:border-white/10 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[#171B22] flex items-center justify-center mb-4 text-accent border border-white/10">
                  <f.icon size={18} />
                </div>
                <h4 className="font-bold text-sm mb-2">{f.label}</h4>
                <p className="text-[13px] text-white/60 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Admin login modal */}
      {openAdmin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setOpenAdmin(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-[#11141A] border border-white/20 rounded-2xl p-6 shadow-2xl"
          >
            <div className="flex items-center gap-2 mb-5">
              <Lock size={18} className="text-accent" />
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
          </motion.div>
        </div>
      )}
    </div>
  );
}
