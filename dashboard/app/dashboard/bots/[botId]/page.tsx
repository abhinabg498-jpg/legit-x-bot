// language: TypeScript, dashboard — individual bot management page with commands & options
'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Music, Users, Bot, Monitor, Server, Activity, Zap, Globe,
  ChevronRight, Play, Terminal, Settings, Lock, Copy, List, Code,
} from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/ui';

const BOT_DETAILS: Record<string, {
  name: string; icon: any; color: string; bg: string; desc: string;
  category: string; version: string; prefix: string;
}> = {
  'secure-aim-x': {
    name: 'SECURE AIM X', icon: ShieldCheck, color: 'text-accent', bg: 'bg-accent/10',
    desc: 'AI-powered server security guard. Mass-mention protection, anti-nuke, auto-mod, moderation, whitelist, lockdown.',
    category: 'Security', version: '2.1.0', prefix: '/security',
  },
  'aim-music': {
    name: 'AIM MUSIC', icon: Music, color: 'text-purple-400', bg: 'bg-purple-400/10',
    desc: '24/7 music player for voice channels. YouTube streaming, queues, DJ mode, volume, filters, loop.',
    category: 'Music', version: '1.4.0', prefix: '/play',
  },
  'aim-stay': {
    name: 'AIM STAY', icon: Users, color: 'text-emerald-400', bg: 'bg-emerald-400/10',
    desc: 'Permanent voice presence. Never leaves your voice channel, infinite reconnect, 24/7 stay mode.',
    category: 'Utility', version: '1.0.0', prefix: '/stay',
  },
  'aim-talks': {
    name: 'AIM TALKS', icon: Bot, color: 'text-blue-400', bg: 'bg-blue-400/10',
    desc: 'AI chatbot (English / Romanized Nepali / नेपाली). Mention, reply, DM, chat-mode channels with roast-back.',
    category: 'AI', version: '1.3.0', prefix: '@mention',
  },
};

const COMMAND_CATALOG: Record<string, { name: string; desc: string; args?: string }[]> = {
  'secure-aim-x': [
    { name: '/security setup', desc: 'Initialize security for this server', args: '—' },
    { name: '/security status', desc: 'Show current security status', args: '—' },
    { name: '/security scan', desc: 'Run a security scan', args: '—' },
    { name: '/security report', desc: 'AI security report for the last 7 days', args: '—' },
    { name: '/security lockdown', desc: 'Engage emergency lockdown', args: 'reason (required)' },
    { name: '/security unlock', desc: 'Lift lockdown', args: '—' },
    { name: '/security whitelist', desc: 'Add a whitelisted role (immune to enforcement)', args: 'role (required)' },
    { name: '/security unwhitelist', desc: 'Remove a whitelisted role', args: 'role (required)' },
    { name: '/security trusted', desc: 'Add a trusted user', args: 'user (required)' },
  ],
  'aim-music': [
    { name: '/play', desc: 'Play a song or playlist from YouTube', args: 'song name / url' },
    { name: '/search', desc: 'Search YouTube for a song', args: 'query' },
    { name: '/skip', desc: 'Skip the current song', args: '—' },
    { name: '/stop', desc: 'Stop playback and clear queue', args: '—' },
    { name: '/queue', desc: 'Show the current queue', args: '—' },
    { name: '/volume', desc: 'Set playback volume', args: '0–100' },
    { name: '/loop', desc: 'Toggle loop mode', args: '—' },
    { name: '/shuffle', desc: 'Shuffle the queue', args: '—' },
    { name: '/nowplaying', desc: 'Show the now-playing song', args: '—' },
  ],
  'aim-stay': [
    { name: '/stay on', desc: 'Enable 24/7 stay in current voice channel', args: '—' },
    { name: '/stay off', desc: 'Disable stay mode', args: '—' },
    { name: '/stay status', desc: 'Show stay status', args: '—' },
    { name: '/stay channel', desc: 'Set the stay voice channel', args: 'channel (required)' },
  ],
  'aim-talks': [
    { name: '@mention', desc: 'Mention AIM TALKS to chat', args: 'your message' },
    { name: 'Reply', desc: 'Reply to AIM TALKS messages', args: 'your message' },
    { name: 'DM', desc: 'Direct message AIM TALKS', args: 'your message' },
    { name: 'Chat-mode channels', desc: 'Set channels where bot auto-responds', args: 'admin only' },
  ],
};

export default function BotPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const botId = (params.botId as string) ?? 'secure-aim-x';
  const detail = BOT_DETAILS[botId];
  const [live, setLive] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/bots')
      .then((r) => r.json())
      .then((d) => { setLive((d.bots ?? []).find((b: any) => b.botId === botId) ?? null); setLoading(false); })
      .catch(() => setLoading(false));
  }, [botId]);

  const commands = COMMAND_CATALOG[botId] ?? [];
  const isOnline = live?.online && (Date.now() - new Date(live.lastSeen).getTime() < 90000);

  if (!detail) {
    return (
      <div className="flex items-center justify-center py-20">
        <EmptyState icon={Lock} title="Bot not found" desc={`No bot with id "${botId}" exists.`} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={detail.name}
        desc={`${detail.category} · v${detail.version} · ${detail.desc}`}
        actions={
          <div className="flex gap-2">
            <Link
              href={`/dashboard/servers`}
              className="px-4 py-2 rounded-lg bg-surface border border-border text-[12px] font-medium hover:bg-elevated transition-colors"
            >
              <Server size={14} /> Servers
            </Link>
            <button className="px-4 py-2 rounded-lg bg-[#0a0a0f] border border-border text-[12px] font-medium hover:bg-elevated transition-colors">
              <Code size={14} /> Dev Mode
            </button>
          </div>
        }
      />

      {/* Bot status card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl ${detail.bg} flex items-center justify-center shadow-${detail.color.replace('text-', '')}-glow`}>
            <detail.icon size={28} className={detail.color} />
          </div>
          <div>
            <h2 className="font-display font-bold text-xl">{detail.name}</h2>
            <p className="text-[12px] text-text-secondary">{detail.category} · v${detail.version}</p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-success' : 'bg-border-strong'} ${isOnline ? 'animate-pulse' : ''}`} />
            <span className="font-medium">{isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Monitor size={14} className="text-text-muted" />
            <span className="font-medium text-text-muted">{live?.guildCount ?? 0} servers</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Activity size={14} className="text-text-muted" />
            <span className="font-medium text-text-muted">{live?.latency ?? 0}ms</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap size={14} className="text-accent" />
            <span className="font-medium text-text-muted">API v2</span>
          </div>
        </div>
      </motion.div>

      {/* Commands section */}
      <div className="grid md:grid-cols-3 gap-5">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <List size={16} className={detail.color} />
            <h3 className="font-display font-bold text-lg">Commands</h3>
          </div>
          <div className="space-y-2">
            {commands.map((cmd) => (
              <div key={cmd.name} className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0f] border border-border/50 hover:bg-elevated transition-colors group">
                <div className="flex items-center gap-3">
                  <Terminal size={14} className="text-text-muted shrink-0" />
                  <span className="font-display font-medium text-[13px]">{cmd.name}</span>
                </div>
                <div className="hidden md:flex flex-1 justify-end gap-4 text-xs text-text-muted">
                  <span>{cmd.desc}</span>
                  <span className="bg-[#0a0a0f] px-2 py-0.5 rounded text-accent font-bold border border-accent/30">{cmd.args}</span>
                </div>
                <div className="md:hidden">
                  <ChevronRight size={14} className="text-text-muted" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-display font-bold text-lg mb-4">Bot Options</h3>
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-[13px]">Enable Bot</span>
                <button className="w-9 h-5 rounded-full bg-accent relative" />
              </div>
              <p className="text-[12px] text-text-secondary">Bot is active and responding to commands.</p>
            </div>
            <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-[13px]">Auto-Reconnect</span>
                <button className="w-9 h-5 rounded-full bg-accent relative" />
              </div>
              <p className="text-[12px] text-text-secondary">Reconnects automatically on disconnect.</p>
            </div>
            <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-[13px]">Command Logging</span>
                <button className="w-9 h-5 rounded-full bg-[#1a1a1f] relative" />
              </div>
              <p className="text-[12px] text-text-secondary">Log all command usage to mod channel.</p>
            </div>
            <div className="flex gap-2 mt-4">
              <button className="flex-1 py-2.5 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm uppercase tracking-wider hover:bg-accent/90 transition-colors">
                Restart Bot
              </button>
              <button className="flex-1 py-2.5 rounded-lg bg-surface border border-border text-text-primary text-sm hover:bg-elevated transition-colors">
                View Logs
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 card p-6 border-t-0">
        <h3 className="font-display font-bold text-lg mb-4">About {detail.name}</h3>
        <p className="text-text-secondary leading-relaxed mb-4">{detail.desc}</p>
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Bot ID</span>
            <div className="mt-1 font-mono text-xs text-text-primary break-all">{botId}</div>
          </div>
          <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Category</span>
            <div className="mt-1 font-medium text-accent">{detail.category}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
