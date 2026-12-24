// language: TypeScript, bot: SECURE AIM X — anti-spam engine
// Per-user message-rate detection with escalation: warn → timeout.
import { Client, Events, Message } from 'discord.js';
import { createLogger, getModels, rateLimit } from '@legitx/shared';

const log = createLogger('antispam');

interface SpamConfig {
  msgThreshold: number;     // messages
  windowSec: number;
  duplicateThreshold: number;
  timeoutMinutes: number;
  action: 'delete' | 'timeout' | 'both';
}

const DEFAULTS: SpamConfig = {
  msgThreshold: 7,
  windowSec: 5,
  duplicateThreshold: 4,
  timeoutMinutes: 10,
  action: 'both',
};

// In-memory ring buffers per user
const bufs = new Map<string, { times: number[]; contents: string[] }>();

export function checkSpam(userId: string, content: string, cfg: SpamConfig, nowMs = Date.now()): { spam: boolean; reason: string | null } {
  const key = userId;
  const buf = bufs.get(key) ?? { times: [], contents: [] };
  buf.times = buf.times.filter((t) => t > nowMs - cfg.windowSec * 1000);
  buf.times.push(nowMs);
  buf.contents = buf.contents.slice(-(cfg.duplicateThreshold - 1));
  buf.contents.push(content);
  bufs.set(key, buf);

  if (buf.times.length >= cfg.msgThreshold) return { spam: true, reason: `rate: ${buf.times.length} msgs/${cfg.windowSec}s` };
  const dupes = buf.contents.filter((c) => c === content).length;
  if (dupes >= cfg.duplicateThreshold) return { spam: true, reason: `duplicate: ${dupes}x same message` };
  return { spam: false, reason: null };
}

export function registerAntiSpam(client: Client): void {
  client.on(Events.MessageCreate, async (msg: Message) => {
    try {
      if (!msg.guild || !msg.member || msg.author?.bot) return;
      if (!('bulkDelete' in msg.channel)) return;
      const { GuildConfig, SecurityEvent } = getModels();
      const cfgRow = await GuildConfig.findOne({ where: { guildId: msg.guild.id } });
      if (!cfgRow?.antispamEnabled) return;
      const cfg = { ...DEFAULTS, ...(cfgRow.antispamConfig ?? {}) } as unknown as SpamConfig;

      const { spam, reason } = checkSpam(msg.author.id, msg.content, cfg);
      if (!spam) return;

      // Staff and admins are exempt
      if (msg.member.permissions.has('ManageMessages')) return;

      await msg.channel.bulkDelete(
        (await msg.channel.messages.fetch({ limit: 20 })).filter((m) => m.author.id === msg.author.id && Date.now() - m.createdTimestamp < 14 * 24 * 3600_000).first(cfg.msgThreshold),
      ).catch(() => null);

      if (cfg.action === 'timeout' || cfg.action === 'both') {
        await msg.member.timeout(cfg.timeoutMinutes * 60_000, `SECURE AIM X anti-spam: ${reason}`).catch(() => null);
      }

      await SecurityEvent.create({
        guildId: msg.guild.id, event: 'spam_detected', severity: 'medium',
        actorId: msg.author.id, actorTag: msg.author.tag,
        targetType: 'message', targetId: msg.id,
        details: { reason, channel: msg.channelId }, riskScore: 40, actionTaken: cfg.action,
      });
      log.info('spam handled', { guildId: msg.guild.id, userId: msg.author.id, reason });
    } catch (e) {
      log.warn('antispam error', { error: String(e) });
    }
  });
}
