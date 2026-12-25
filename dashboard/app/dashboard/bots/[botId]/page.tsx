// language: TypeScript, dashboard — individual bot management page, guild-scoped
// Admin sees every server the bot joined and picks one; a normal Discord user
// only sees servers they own or hold MANAGE_GUILD/Administrator on.
'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Music, Users, Bot, Monitor, Server, Activity, Zap, Globe,
  ChevronRight, Terminal, Settings, Lock, Copy, List, Code, ChevronDown,
} from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/ui';

type Guild = {
  id: string;
  name: string;
  icon: string | null;
  owner?: boolean;
  isBotPresent?: boolean;
};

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
    desc: 'AI chatbot (English / Romanized Nepali / Devanagari). Mention, reply, DM, chat-mode channels with roast-back.',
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
  const botId = (params.botId as string) ?? 'secure-aim-x';
  const detail = BOT_DETAILS[botId];

  const [guilds, setGuilds] = useState<Guild[] | null>(null);
  const [selectedGuild, setSelectedGuild] = useState<Guild | null>(null);
  const [live, setLive] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchGuilds = useCallback(async () => {
    try {
      const r = await fetch('/api/guilds', { cache: 'no-store' });
      if (!r.ok) { setGuilds([]); return; }
      const d = await r.json();
      setGuilds(d.guilds ?? []);
    } catch { setGuilds([]); }
  }, []);

  useEffect(() => {
    fetchGuilds();
  }, [fetchGuilds]);

  // Auto-select when exactly one guild is available; restore last pick otherwise.
  useEffect(() => {
    if (!guilds) return;
    if (guilds.length === 1) {
      setSelectedGuild(guilds[0]);
      return;
    }
    const saved = localStorage.getItem(`legitx:guild:${botId}`);
    if (saved) {
      const g = guilds.find((x) => x.id === saved);
      if (g) setSelectedGuild(g);
    }
  }, [guilds, botId]);

  useEffect(() => {
    if (!selectedGuild) return;
    localStorage.setItem(`legitx:guild:${botId}`, selectedGuild.id);
    fetch('/api/bots')
      .then((r) => r.json())
      .then((d) => { setLive((d.bots ?? []).find((b: any) => b.botId === botId) ?? null); setLoading(false); })
      .catch(() => setLoading(false));
  }, [selectedGuild, botId]);

  const isOnline = live?.online && (Date.now() - new Date(live.lastSeen).getTime() < 90000);
  const commands = COMMAND_CATALOG[botId] ?? [];

  if (!detail) {
    return (
      <div className="flex items-center justify-center py-20">
        <EmptyState icon={Lock} title="Bot not found" desc={`No bot with id "${botId}" exists.`} />
      </div>
    );
  }

  // No guilds available yet — ask the user to pick one (or they have none).
  if (guilds === null) {
    return (
      <div className="flex items-center justify-center py-20">
        <EmptyState icon={Monitor} title="Loading servers…" desc="Fetching your Discord servers." />
      </div>
    );
  }

  if (guilds.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <EmptyState icon={Server} title="No servers available" desc={
          selectedGuild === null
            ? (sessionIsAdmin() ? "This bot isn't in any server you can administer yet." : "You don't own or manage any server where this bot is present.")
            : "Select a server above to manage this bot."
        } />
        <div className="mt-6 flex gap-3">
          <Link href="/dashboard/bots" className="px-4 py-2 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm hover:bg-accent/90 transition-colors">
            Back to Bot Fleet
          </Link>
        </div>
      </div>
    );
  }

  if (!selectedGuild) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <EmptyState icon={Globe} title="Select a server" desc="Choose the server you want to manage this bot in." />
        <div className="mt-8 w-full max-w-md grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {guilds.map((g) => (
            <button key={g.id} onClick={() => setSelectedGuild(g)} className="card-hover bg-card border border-border rounded-xl p-4 flex flex-col items-center gap-3 hover:bg-elevated transition-colors">
              {g.icon ? <img src={g.icon} className="w-12 h-12 rounded-lg object-cover" alt="" />
                : <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center text-accent font-bold">{g.name[0]}</div>}
              <span className="font-medium text-[13px] leading-snug">{g.name}</span>
              {g.isBotPresent && <span className="text-[10px] font-bold text-success uppercase tracking-wider">bot present</span>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // The server already filters guilds per role (admin = all bot servers;
  // normal user = only owner/manage-server guilds), so any selected guild is
  // manageable by the viewer. Flag admin for the "access" badge only.
  const [isAdmin, setIsAdmin] = useState(false);
  const canManage = true;

  useEffect(() => {
    try {
      const m = document.querySelector('meta[name="admin"]');
      setIsAdmin(m ? m.getAttribute('content') === 'true' : false);
    } catch { setIsAdmin(false); }
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title={detail.name}
        desc={`${detail.category} · v${detail.version} · ${selectedGuild.name}`}
        actions={
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Server</label>
              <button
                onClick={() => setSelectedGuild(null)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface text-[12px] font-medium hover:bg-elevated transition-colors"
              >
                {selectedGuild.icon ? <img src={selectedGuild.icon} className="w-5 h-5 rounded-md object-cover" alt="" />
                  : <div className="w-5 h-5 rounded-md bg-elevated flex items-center justify-center text-[10px] font-bold text-text-secondary">{selectedGuild.name[0]}</div>}
                <span className="truncate max-w-[140px]">{selectedGuild.name}</span>
                <ChevronDown size={12} className="text-text-muted ml-1" />
              </button>
            </div>
            <Link
              href={`/dashboard/servers`}
              className="px-4 py-2 rounded-lg bg-surface border border-border text-[12px] font-medium hover:bg-elevated transition-colors"
            >
              <Server size={14} /> Servers
            </Link>
          </div>
        }
      />

      {/* Bot status card — scoped to selected guild */}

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
            <p className="text-[12px] text-text-secondary">{detail.category} · v${detail.version} · {selectedGuild.name}</p>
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
            {!canManage && (
              <span className="ml-2 px-2 py-0.5 rounded bg-danger/10 text-danger text-[10px] font-bold border border-danger/30">
                view only
              </span>
            )}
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
                <button className="w-9 h-5 rounded-full bg-accent relative" disabled={!canManage} />
              </div>
              <p className="text-[12px] text-text-secondary">Bot is active and responding to commands in {selectedGuild.name}.</p>
            </div>
            <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-[13px]">Auto-Reconnect</span>
                <button className="w-9 h-5 rounded-full bg-accent relative" disabled={!canManage} />
              </div>
              <p className="text-[12px] text-text-secondary">Reconnects automatically on disconnect.</p>
            </div>
            <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-[13px]">Command Logging</span>
                <button className="w-9 h-5 rounded-full bg-[#1a1a1f] relative" disabled={!canManage} />
              </div>
              <p className="text-[12px] text-text-secondary">Log all command usage to mod channel.</p>
            </div>
            <div className="flex gap-2 mt-4">
              <button className="flex-1 py-2.5 rounded-lg bg-accent text-[#0a0a0f] font-bold text-sm uppercase tracking-wider hover:bg-accent/90 transition-colors" disabled={!canManage}>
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
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Server</span>
            <div className="mt-1 font-medium text-accent break-all">{selectedGuild.name}</div>
          </div>
          <div className="p-4 rounded-lg bg-[#0a0a0f] border border-border/50">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Access</span>
            <div className="mt-1 font-medium">{isAdmin ? 'Admin (all servers)' : 'Owner / Manager'}</div>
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

// Reads the admin flag from server-rendered page props via a small meta check.
// Falls back to false; the server already filters guilds per role, so this only
// gates write actions in the UI.
function sessionIsAdmin(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const m = document.querySelector('meta[name="admin"]');
    return m ? m.getAttribute('content') === 'true' : false;
  } catch { return false; }
}
