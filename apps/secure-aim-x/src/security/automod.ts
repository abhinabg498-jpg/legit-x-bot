// language: TypeScript, bot: SECURE AIM X — content automod
// Anti-link, anti-invite, anti-phishing, anti-malware-link, anti-scam patterns,
// anti-impersonation. Configurable allowlists; staff exempt.
import { Client, Events, Message } from 'discord.js';
import { createLogger, getModels } from '@legitx/shared';

const log = createLogger('automod');

interface AutoModConfig {
  antiLink: boolean;
  antiInvite: boolean;
  antiPhishing: boolean;
  antiScam: boolean;
  allowlistedDomains: string[];
  allowlistedInvites: string[];
}

const DEFAULTS: AutoModConfig = {
  antiLink: false,
  antiInvite: true,
  antiPhishing: true,
  antiScam: true,
  allowlistedDomains: ['discord.com', 'github.com', 'youtube.com', 'youtu.be', 'openai.com'],
  allowlistedInvites: [],
};

const INVITE_RE = /(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]+)/i;
const URL_RE = /https?:\/\/([^\s/:?#]+)[^\s]*/gi;

// Well-known phishing/malware patterns (heuristic — real-time lists would need an API)
const PHISHING_PATTERNS = [
  /st[e3]amc[o0]mmun[il1]ty/i, /d[il1]sc[o0]rd-?n[il1]tro/i, /free-?nitro/i,
  /dlscord/i, /d1scord/i, /discorcl/i, /steamcomunity/i,
  /\.ru\/gift/i, /airdrop-claim/i, /verify-metamask/i, /app-?metamask/i,
];
const SCAM_PATTERNS = [
  /\bfree\s*nitro\b/i, /\bgift\s*nitro\b/i, /\bfree\s*robux\b/i, /\bcoin\s*double\b/i,
  /\b1x1\.?bet\b/i, /\bselling\s*cheap\s*accounts\b/i, /\bsend\s*(?:me\s*)?your\s*(?:password|token)\b/i,
  /\bsteamcommunity\.com\/gift\b/i, /\bplease\s*vote\s*for\s*me\b.*\blogin\b/i,
];

export async function inspectMessage(content: string, cfg: AutoModConfig): Promise<{ violation: string | null; detail: string }> {
  // allowlisted domains always pass for links
  const urls = [...content.matchAll(URL_RE)].map((m) => m[1].toLowerCase());

  if (cfg.antiInvite) {
    const inv = content.match(INVITE_RE);
    if (inv && !cfg.allowlistedInvites.includes(inv[1])) {
      return { violation: 'invite', detail: `discord invite: ${inv[0]}` };
    }
  }
  if (cfg.antiPhishing) {
    for (const p of PHISHING_PATTERNS) {
      if (p.test(content)) return { violation: 'phishing', detail: `phishing pattern: ${p}` };
    }
    // discord lookalike domains
    const lookalike = urls.find((d) => /d(i|1|l|!|i̇)sc(o|0)rd/.test(d) && d !== 'discord.com' && d !== 'discord.gg' && !d.endsWith('.discord.com'));
    if (lookalike) return { violation: 'phishing', detail: `discord lookalike domain: ${lookalike}` };
  }
  if (cfg.antiScam) {
    for (const p of SCAM_PATTERNS) {
      if (p.test(content)) return { violation: 'scam', detail: `scam pattern: ${p.source}` };
    }
  }
  if (cfg.antiLink) {
    const bad = urls.find((d) => !cfg.allowlistedDomains.some((a) => d === a || d.endsWith('.' + a)));
    if (bad) return { violation: 'link', detail: `non-allowlisted domain: ${bad}` };
  }
  return { violation: null, detail: '' };
}

export function registerAutoMod(client: Client): void {
  client.on(Events.MessageCreate, async (msg: Message) => {
    try {
      if (!msg.guild || !msg.member || msg.author?.bot || !msg.content) return;
      const { GuildConfig, SecurityEvent } = getModels();
      const cfgRow = await GuildConfig.findOne({ where: { guildId: msg.guild.id } });
      const amcfg = ((cfgRow?.antispamConfig ?? {}) as Record<string, unknown>).automod ?? {};
      const cfg = { ...DEFAULTS, ...(amcfg as object) } as AutoModConfig;
      if (msg.member.permissions.has('ManageMessages')) return; // staff exempt

      // --- mass mention guard: @everyone/@here from normal users = instant delete + report ---
      if (msg.mentions.everyone) {
        await msg.delete().catch(() => null);
        await SecurityEvent.create({
          guildId: msg.guild.id, type: 'automod_mass_mention', severity: 'high',
          actorId: msg.author.id, actorTag: msg.author.tag,
          targetType: 'message', targetId: msg.id,
          details: { detail: 'mass mention (@everyone/@here) by non-staff', channel: msg.channelId },
          riskScore: 65, actionTaken: 'message_deleted',
        }).catch(() => null);
        await reportToModChannel(msg.guild, `🚨 **Mass mention removed** — ${msg.author.tag} (\`${msg.author.id}\`) used @everyone/@here in <#${msg.channelId}>:\n> ${msg.content.slice(0, 300)}`);
        await (msg.channel as import('discord.js').TextChannel).send(`🛡️ ${msg.author}, mass mentions are not allowed here.`)
          .then((m) => setTimeout(() => m.delete().catch(() => null), 5000)).catch(() => null);
        return;
      }

      const { violation, detail } = await inspectMessage(msg.content, cfg);
      if (!violation) return;

      await msg.delete().catch(() => null);
      await SecurityEvent.create({
        guildId: msg.guild.id, type: `automod_${violation}`, severity: violation === 'phishing' ? 'high' : 'medium',
        actorId: msg.author.id, actorTag: msg.author.tag,
        targetType: 'message', targetId: msg.id,
        details: { detail, channel: msg.channelId }, riskScore: 55, actionTaken: 'message_deleted',
      });
      await (msg.channel as import('discord.js').TextChannel).send(`🛡️ ${msg.author}, your message was removed (${violation}).`).then((m) => setTimeout(() => m.delete().catch(() => null), 5000)).catch(() => null);
    } catch (e) {
      log.warn('automod error', { error: String(e) });
    }
  });

  // Also check message edits for edited-in links/scams
  client.on(Events.MessageUpdate, async (_old, newMsg) => {
    try {
      if (!newMsg.guild || !newMsg.member || newMsg.author?.bot || !newMsg.content) return;
      const { GuildConfig, SecurityEvent } = getModels();
      const cfgRow = await GuildConfig.findOne({ where: { guildId: newMsg.guild.id } });
      const amcfg = ((cfgRow?.antispamConfig ?? {}) as Record<string, unknown>).automod ?? {};
      const cfg = { ...DEFAULTS, ...(amcfg as object) } as AutoModConfig;
      if (newMsg.member.permissions.has('ManageMessages')) return;

      // mass mention guard on edits too
      if (newMsg.mentions.everyone) {
        await newMsg.delete().catch(() => null);
        await SecurityEvent.create({
          guildId: newMsg.guild.id, type: 'automod_mass_mention_edit', severity: 'high',
          actorId: newMsg.author.id, actorTag: newMsg.author.tag,
          targetType: 'message', targetId: newMsg.id,
          details: { detail: 'mass mention edited in', channel: newMsg.channelId },
          riskScore: 65, actionTaken: 'edited_message_deleted',
        }).catch(() => null);
        await reportToModChannel(newMsg.guild, `🚨 **Mass mention removed (edit)** — ${newMsg.author.tag} (\`${newMsg.author.id}\`) edited @everyone/@here into a message in <#${newMsg.channelId}>.`);
        return;
      }

      const { violation, detail } = await inspectMessage(newMsg.content, cfg);
      if (violation) {
        await newMsg.delete().catch(() => null);
        await SecurityEvent.create({
          guildId: newMsg.guild.id, type: `automod_${violation}_edit`, severity: 'medium',
          actorId: newMsg.author.id, actorTag: newMsg.author.tag,
          targetType: 'message', targetId: newMsg.id,
          details: { detail }, riskScore: 55, actionTaken: 'edited_message_deleted',
        });
      }
    } catch { /* non-fatal */ }
  });
}

/** Report a security action to the guild's configured mod/alert channel (best effort). */
async function reportToModChannel(
  guild: import('discord.js').Guild,
  text: string,
): Promise<void> {
  try {
    const { GuildConfig } = getModels();
    const cfg = await GuildConfig.findOne({ where: { guildId: guild.id } });
    const notif = (cfg?.notificationConfig ?? {}) as { alertChannelId?: string | null };
    const channelId = notif.alertChannelId ?? (cfg as { alertChannelId?: string | null } | null)?.alertChannelId ?? null;
    if (!channelId) return; // no mod channel configured — event still logged to DB
    const ch = await guild.channels.fetch(channelId).catch(() => null);
    if (ch && ch.isTextBased() && 'send' in ch) await ch.send(text).catch(() => null);
  } catch { /* never let reporting crash automod */ }
}
