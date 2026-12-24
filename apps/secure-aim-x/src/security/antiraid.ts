// language: TypeScript, bot: SECURE AIM X — anti-raid engine
// Join-rate detection, account-age heuristics, mention-spam, lockdown + verification mode.
import { Client, Events, GuildMember, Collection } from 'discord.js';
import { createLogger, getModels, rateLimit } from '@legitx/shared';

const log = createLogger('antiraid');

interface RaidConfig {
  joinThreshold: number;        // joins
  joinWindowSec: number;
  minAccountAgeDays: number;    // flag younger accounts
  mentionSpamCount: number;     // mentions per message
  timeoutMinutes: number;
  autoLockdown: boolean;
}

const DEFAULTS: RaidConfig = {
  joinThreshold: 10,
  joinWindowSec: 30,
  minAccountAgeDays: 7,
  mentionSpamCount: 6,
  timeoutMinutes: 60,
  autoLockdown: true,
};

/** Sliding join window per guild — pure state for tests. */
const joinWindows = new Map<string, number[]>();

export function recordJoin(guildId: string, threshold: number, windowSec: number, nowMs = Date.now()): { count: number; raid: boolean } {
  const nowSec = Math.floor(nowMs / 1000);
  const arr = (joinWindows.get(guildId) ?? []).filter((t) => t > nowSec - windowSec);
  arr.push(nowSec);
  joinWindows.set(guildId, arr);
  return { count: arr.length, raid: arr.length >= threshold };
}

/** Account-age risk: 0 (old) … 100 (seconds old). */
export function accountAgeRisk(createdAt: Date): number {
  const ageDays = (Date.now() - createdAt.getTime()) / 86_400_000;
  if (ageDays >= 30) return 0;
  if (ageDays >= 7) return 20;
  if (ageDays >= 1) return 55;
  if (ageDays >= 0.04) return 80;
  return 100;
}

export function registerAntiRaid(client: Client): void {
  client.on(Events.GuildMemberAdd, async (member: GuildMember) => {
    try {
      const { GuildConfig, SecurityEvent, SecurityIncident } = getModels();
      const cfgRow = await GuildConfig.findOne({ where: { guildId: member.guild.id } });
      if (!cfgRow?.antiraidEnabled) return;
      const cfg = { ...DEFAULTS, ...(cfgRow.antiraidConfig ?? {}) } as unknown as RaidConfig;

      const { count, raid } = recordJoin(member.guild.id, cfg.joinThreshold, cfg.joinWindowSec);
      const risk = accountAgeRisk(member.user.createdAt);

      // Log the join event with risk score
      await SecurityEvent.create({
        guildId: member.guild.id, event: 'member_join',
        severity: risk >= 80 ? 'high' : risk >= 50 ? 'medium' : 'low',
        actorId: member.id, actorTag: member.user.tag,
        targetType: 'user', targetId: member.id,
        details: { accountAgeDays: Math.floor((Date.now() - member.user.createdAt.getTime()) / 86_400_000), riskScore: risk, joinWindowCount: count },
        riskScore: risk, actionTaken: null,
      });

      if (raid) {
        // Raid in progress: mass-timeout young accounts and lockdown if configured
        const recent = member.guild.members.cache.filter((m) => !m.user.bot && accountAgeRisk(m.user.createdAt) >= 70);
        for (const [, m] of recent) {
          await m.timeout(cfg.timeoutMinutes * 60_000, 'SECURE AIM X anti-raid: raid in progress').catch(() => null);
        }
        if (cfg.autoLockdown) {
          const { lockdown } = await import('./lockdown.js');
          await lockdown(member.guild, `raid detected: ${count} joins in ${cfg.joinWindowSec}s`, client.user?.id ?? 'auto', false);
        }
        await SecurityIncident.create({
          guildId: member.guild.id, kind: 'raid', severity: 'critical',
          actorId: null,
          summary: `Raid pattern: ${count} joins in ${cfg.joinWindowSec}s; ${recent.size} suspicious accounts timed out`,
          timeline: [{ ts: Date.now(), joins: count, timedOut: recent.size, lockdown: cfg.autoLockdown }],
        });
        log.warn('raid detected', { guildId: member.guild.id, count });
      } else if (risk >= 80 && cfg.minAccountAgeDays > 0) {
        // Auto-timeout very young accounts joining during elevated risk
        const { count: hits } = await rateLimit(`antiraid:young:${member.guild.id}`, cfg.joinThreshold * 2, 60);
        if (hits > cfg.joinThreshold) {
          await member.timeout(cfg.timeoutMinutes * 60_000, 'SECURE AIM X anti-raid: suspicious account age').catch(() => null);
        }
      }
    } catch (e) {
      log.warn('antiraid error', { error: String(e) });
    }
  });

  // Mention-spam detection
  client.on(Events.MessageCreate, async (msg) => {
    try {
      if (!msg.guild || msg.author?.bot) return;
      const { GuildConfig } = getModels();
      const cfgRow = await GuildConfig.findOne({ where: { guildId: msg.guild.id } });
      if (!cfgRow?.antiraidEnabled) return;
      const cfg = { ...DEFAULTS, ...(cfgRow.antiraidConfig ?? {}) } as unknown as RaidConfig;
      if (msg.mentions.users.size >= cfg.mentionSpamCount || msg.mentions.roles.size + msg.mentions.users.size >= cfg.mentionSpamCount + 2) {
        const { count } = await rateLimit(`mention-spam:${msg.guild.id}:${msg.author.id}`, 1, 60);
        if (count > 2) {
          const member = await msg.guild.members.fetch(msg.author.id).catch(() => null);
          if (member) {
            await member.timeout(cfg.timeoutMinutes * 60_000, 'SECURE AIM X: mention spam').catch(() => null);
            await msg.channel.send(`⚠️ ${msg.author} — mass-mentioning is not cool. Timed out.`).catch(() => null);
          }
        }
      }
    } catch { /* non-fatal */ }
  });
}
