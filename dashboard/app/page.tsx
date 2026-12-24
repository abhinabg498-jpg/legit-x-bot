// language: TypeScript, dashboard — LEGIT X BOTS premium landing page with animated hero
'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  ShieldCheck, Bot, Music, Users, Zap, Activity, Globe, Lock, Mail,
  ArrowRight, Monitor, Terminal,
} from 'lucide-react';

const botList = [
  { id: 'secure-aim-x', name: 'SECURE AIM X', icon: ShieldCheck, color: 'text-accent', desc: 'AI security guard — mass-mention protection, anti-nuke, auto-mod' },
  { id: 'aim-music', name: 'AIM MUSIC', icon: Music, color: 'text-purple-400', desc: '24/7 music player — YouTube streaming, queues, DJ controls' },
  { id: 'aim-stay', name: 'AIM STAY', icon: Users, color: 'text-emerald-400', desc: 'Permanent voice presence — never leaves your voice channel' },
  { id: 'aim-talks', name: 'AIM TALKS', icon: Bot, color: 'text-blue-400', desc: 'Trilingual AI chatbot — EN / हिंदी / नेपाली with roast-back' },
];

export default function Home() {
  const [openAdmin, setOpenAdmin] = useState(false);
  const [loginError, setLoginError] = useState('');

  const backdropAnimate = {
    initial: { opacity: 0 },
    animate: { opacity: openAdmin ? 1 : 0 },
    exit: { opacity: 0 },
  };
  const modalAnimate = {
    initial: { opacity: 0, scale: 0.95, y: 20 },
    animate: openAdmin ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.95, y: 20 },
    transition: { type: 'spring' as const, damping: 25, stiffness: 300 },
  } as const;

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const email = (form.elements.namedItem('email') as HTMLInputElement).value;
    const pass = (form.elements.namedItem('pass') as HTMLInputElement).value;
    const r = await fetch('/api/auth/admin-login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, pass }),
    });
    if (r.ok) { window.location.href = '/dashboard'; }
    else { setLoginError('Invalid email or password'); }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-text-primary selection:bg-accent/30">
      {/* Animated nav */}
      <nav className="fixed top-0 left-0 right-0 z-[60] border-b border-border/50 bg-[#0a0a0f]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-display font-bold text-xl tracking-tight">
            <ShieldCheck size={20} className="text-accent" />
            <span className="text-text-primary">LEGIT X <span className="text-accent">BOTS</span></span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/api/auth/login" className="px-4 py-2 rounded-lg bg-surface border border-border text-[13px] font-medium hover:bg-accent/10 transition-colors">
              Login with Discord
            </Link>
            <button onClick={() => setOpenAdmin(true)} className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] text-[13px] font-bold hover:bg-accent/90 transition-colors shadow-accent-glow">
              Admin Portal
            </button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 max-w-7xl mx-auto overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,rgba(227,27,47,0.15),transparent)]" />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto"
        >
          <span className="inline-block px-3 py-1 rounded-full bg-accent/10 text-accent text-[11px] font-bold tracking-widest uppercase mb-6 animate-bounce-slow">
            LEGIT X BOT ECOSYSTEM
          </span>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="font-display font-bold text-5xl md:text-7xl leading-tight tracking-tight mb-6"
          >
            <span className="text-text-primary">All four bots.</span><br />
            <span className="text-accent">One premium dashboard.</span><br />
            <span className="text-text-secondary">Total control over your server.</span>
          </motion.h1>
          <p className="text-text-secondary text-lg md:text-xl max-w-[600px] mx-auto mb-10 leading-relaxed">
            SECURE AIM X, AIM MUSIC, AIM STAY & AIM TALKS — managed from a single professional console.
            Admin commands, bot status, server settings, and live activity. Built for LEGIT AIM.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/api/auth/login" className="px-8 py-4 rounded-xl bg-accent text-[#0a0a0f] font-bold text-lg hover:bg-accent/90 transition-all shadow-accent-glow flex items-center justify-center gap-2">
              <ArrowRight size={18} /> Get Started — Login with Discord
            </Link>
            <button onClick={() => setOpenAdmin(true)} className="px-8 py-4 rounded-xl bg-surface border border-border text-text-primary text-lg hover:bg-elevated transition-all flex items-center justify-center gap-2">
              <Lock size={18} /> Admin Login (Email)
            </button>
          </div>
        </motion.div>

        {/* Bot grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {botList.map((b) => (
            <motion.div
              key={b.id}
              whileHover={{ y: -6 }}
              className="card p-5 hover:border-accent/50 transition-all group"
            >
              <div className={`w-11 h-11 rounded-xl ${b.color}/20 flex items-center justify-center mb-4 group-hover:${b.color} transition-colors`}>
                <b.icon size={20} className={`${b.color}`} />
              </div>
              <h3 className="font-display font-bold text-lg mb-1">{b.name}</h3>
              <p className="text-[12px] text-text-secondary leading-relaxed mb-4">{b.desc}</p>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[11px] font-medium text-text-muted">API connected</span>
                <span className="w-px h-3 bg-border" />
                <span className="text-[11px] font-medium text-text-muted">Discord gateway</span>
              </div>
              <div className="mt-4 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full text-[10px] bg-text-muted" />
                <span className="text-[10px] text-text-muted uppercase tracking-wider">online</span>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 border-t border-border/50 bg-[#0a0a0f]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display font-bold text-3xl md:text-4xl mb-3">Built for power.</h2>
            <p className="text-text-secondary">Every command, every setting, every guard — accessible from your browser.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { icon: Zap, label: 'Instant deployment', desc: 'Commands register globally the moment you enable them.' },
              { icon: Activity, label: 'Live activity feed', desc: 'Watch security events, moderation actions, and bot health in real time.' },
              { icon: Monitor, label: '24/7 fleet monitoring', desc: 'Heartbeat-tracked bots — know exactly which bots are online, per server.' },
              { icon: Terminal, label: 'Command catalog', desc: 'Browse every slash command per bot, with descriptions and required permissions.' },
              { icon: Globe, label: 'Multi-server support', desc: 'Manage every server where LEGIT X bots are active from one account.' },
              { icon: Mail, label: 'Admin portal', desc: 'Root-level access for the owner — full control across all guilds.' },
            ].map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + i * 0.1, duration: 0.5 }}
                className="card p-6 hover:border-accent/30 transition-all"
              >
                <div className="w-10 h-10 rounded-lg bg-elevated flex items-center justify-center mb-4 text-accent">
                  <f.icon size={18} />
                </div>
                <h4 className="font-display font-bold text-sm mb-2">{f.label}</h4>
                <p className="text-[13px] text-text-secondary leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Admin login modal */}
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <motion.div {...backdropAnimate} className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpenAdmin(false)} />
        <motion.div {...modalAnimate} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md card !bg-elevated shadow-pop p-6 border border-border/50">
          <div className="flex items-center gap-2 mb-5">
            <Lock size={18} className="text-accent" />
            <h3 className="font-display font-bold text-lg">Admin Portal</h3>
          </div>
          <p className="text-[12px] text-text-secondary mb-5">Root access for the dashboard owner. Full control across all servers.</p>
          <form onSubmit={handleAdminLogin} className="space-y-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-text-secondary">Email</label>
              <input name="email" type="email" placeholder="aayussh560@gmail.com" required
                className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-text-secondary">Password</label>
              <input name="pass" type="password" placeholder="••••••••" required
                className="w-full px-3 py-2.5 rounded-lg bg-[#0a0a0f] border border-border text-text-primary focus:border-accent focus:outline-none transition-colors" />
            </div>
            {loginError && <p className="text-[11px] text-danger">{loginError}</p>}
            <button type="submit" className="w-full py-3 rounded-lg bg-accent text-[#0a0a0f] font-bold uppercase tracking-wider text-[11px] hover:bg-accent/90 transition-colors shadow-accent-glow">
              Sign in as Admin
            </button>
          </form>
          <p className="mt-4 text-[11px] text-text-muted text-center">Not the owner? <a href="/api/auth/login" className="text-accent hover:underline">Log in with Discord</a> instead.</p>
          <button onClick={() => setOpenAdmin(false)} className="mt-3 w-full py-2 rounded-lg bg-surface border border-border text-text-secondary text-sm hover:bg-elevated transition-colors">
            Close
          </button>
        </motion.div>
      </div>
    </div>
  );
}
