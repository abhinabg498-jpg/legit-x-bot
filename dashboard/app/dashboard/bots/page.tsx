// language: TypeScript, dashboard — bot fleet overview page
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Music, Users, Bot, Play, Server,
} from 'lucide-react';
import { PageHeader } from '@/components/ui';

const BOT_CATALOG = [
  {
    botId: 'secure-aim-x', name: 'SECURE AIM X', icon: ShieldCheck, color: 'text-accent', bg: 'bg-accent/10',
    desc: 'AI security guard for your server — mass-mention guard, anti-nuke, auto-mod, moderation.',
    commands: ['/security setup', '/security status', '/security scan', '/security report', '/security lockdown', '/security unlock', '/security whitelist', '/security trusted'],
  },
  {
    botId: 'aim-music', name: 'AIM MUSIC', icon: Music, color: 'text-purple-400', bg: 'bg-purple-400/10',
    desc: '24/7 music player — YouTube streaming, queues, DJ mode, volume and filters.',
    commands: ['/play', '/search', '/skip', '/stop', '/queue', '/volume', '/loop', '/shuffle', '/nowplaying'],
  },
  {
    botId: 'aim-stay', name: 'AIM STAY', icon: Users, color: 'text-emerald-400', bg: 'bg-emerald-400/10',
    desc: 'Permanent voice presence — never leaves your voice channel, infinite reconnect, 24/7 stay.',
    commands: ['/stay on', '/stay off', '/stay status', '/stay channel'],
  },
  {
    botId: 'aim-talks', name: 'AIM TALKS', icon: Bot, color: 'text-blue-400', bg: 'bg-blue-400/10',
    desc: 'AI chatbot — English / Romanized Nepali / नेपाली. Mention, reply, DM, chat-mode channels with roast-back.',
    commands: ['@mention', 'reply to messages', 'DM chat', 'chat-mode channels'],
  },
];

export default function BotsPage() {
  const [bots, setBots] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetch('/api/bots')
      .then((r) => r.json())
      .then((d) => { if (mounted) setBots(d.bots ?? []); })
      .catch(() => { if (mounted) setBots([]); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bot Fleet"
        desc="Manage all LEGIT X bots from one console. Click a bot to open its commands and settings."
      />

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="card p-8 flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full border-4 border-accent border-t-transparent animate-spin" />
            <p className="text-text-muted text-sm">Loading fleet status…</p>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {BOT_CATALOG.map((bot) => {
            const live = bots.find((b) => b.botId === bot.botId);
            const online = live?.online ?? false;
            const lastSeen = live?.lastSeen ? new Date(live.lastSeen).getTime() : 0;
            const stale = Date.now() - lastSeen > 90000;
            const isOnline = online && !stale;
            return (
              <motion.div
                key={bot.botId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * BOT_CATALOG.indexOf(bot) }}
                whileHover={{ y: -4 }}
                className={`card p-5 hover:border-${bot.color.replace('text-', '')}/50 transition-all group`}
              >
                <div className={`w-11 h-11 rounded-xl ${bot.bg} flex items-center justify-center mb-4 group-hover:${bot.color} transition-colors`}>
                  <bot.icon size={20} className={bot.color} />
                </div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-display font-bold text-lg truncate">{bot.name}</h3>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${isOnline ? 'bg-success/20 text-success' : 'bg-border-strong text-text-muted'}`}>
                    {isOnline ? '● LIVE' : '○ OFFLINE'}
                  </span>
                </div>
                <p className="text-[12px] text-text-secondary leading-relaxed mb-4">{bot.desc}</p>
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-[11px] font-medium text-text-muted">{live?.guildCount ?? 0} servers</span>
                  <span className="w-px h-3 bg-border" />
                  <span className="text-[11px] font-medium text-text-muted">{live?.latency ?? 0}ms</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={`/dashboard/bots/${bot.botId}`}
                    className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-surface border border-border text-[12px] font-medium text-text-primary hover:bg-elevated hover:border-accent/50 transition-colors"
                  >
                    <Play size={14} className={bot.color} /> Commands
                  </Link>
                  <button className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#0a0a0f] border border-border text-[12px] font-medium text-text-secondary hover:bg-elevated transition-colors" disabled={!isOnline}
                    onClick={() => {}}
                  >
                    <Server size={14} className={bot.color} /> Servers
                  </button>
                </div>
                <div className="mt-4 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full text-[10px] bg-text-muted" />
                  <span className="text-[10px] text-text-muted uppercase tracking-wider">API connected</span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Quick command reference */}
      <div className="mt-12 card p-6 border-t-0">
        <h3 className="font-display font-bold text-lg mb-4">Command Catalog</h3>
        <div className="grid md:grid-cols-2 gap-4">
          {BOT_CATALOG.map((bot) => (
            <div key={bot.botId} className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
              <h4 className={`font-display font-bold text-sm ${bot.color} mb-2`}>{bot.name} commands</h4>
              <div className="flex flex-wrap gap-2">
                {bot.commands.map((cmd) => (
                  <span key={cmd} className="px-2 py-1 rounded text-[10px] font-medium bg-border/50 border border-border/30 text-text-muted">
                    {cmd}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
