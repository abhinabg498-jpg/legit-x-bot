// language: TypeScript, bot: SECURE AIM X — anti-nuke engine
// Deterministic rules + time-window risk scoring. AI assists classification
// only; enforcement is always deterministic.
import { Client, Guild, GuildMember, AuditLogEvent, GuildAuditLogsEntry, PermissionsBitField } from 'discord.js';
import { createLogger } from '@legitx/shared';

const log = createLogger('antinuke');

/** Every monitored guild event mapped to its audit-log type. */
export const MONITORED_EVENTS = {
  channel_delete: AuditLogEvent.ChannelDelete,
  channel_create: AuditLogEvent.ChannelCreate,
  category_delete: AuditLogEvent.ChannelDelete,
  role_delete: AuditLogEvent.RoleDelete,
  role_create: AuditLogEvent.RoleCreate,
  role_update: AuditLogEvent.RoleUpdate,
  permission_update: AuditLogEvent.ChannelOverwriteUpdate,
  admin_grant: AuditLogEvent.RoleUpdate, // special-cased: role update adding Administrator
  webhook_create: AuditLogEvent.WebhookCreate,
  webhook_delete: AuditLogEvent.WebhookDelete,
  webhook_update: AuditLogEvent.WebhookUpdate,
  bot_add: AuditLogEvent.BotAdd,
  ban_add: AuditLogEvent.MemberBanAdd,
  kick_add: AuditLogEvent.MemberKick,
  prune_add: AuditLogEvent.MemberPrune,
  guild_update: AuditLogEvent.GuildUpdate,
  vanity_update: AuditLogEvent.GuildUpdate, // vanity change comes through guild update
  integration_create: AuditLogEvent.IntegrationCreate,
  integration_delete: AuditLogEvent.IntegrationDelete,
  emoji_delete: AuditLogEvent.EmojiDelete,
  sticker_delete: AuditLogEvent.StickerDelete,
} as const;

export type MonitoredEvent = keyof typeof MONITORED_EVENTS;

/** Default thresholds: count within windowSec before enforcement. */
export const DEFAULT_THRESHOLDS: Record<MonitoredEvent, { threshold: number; windowSec: number; punishment: Punishment; severity: string }> = {
  channel_delete: { threshold: 2, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  channel_create: { threshold: 5, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  category_delete: { threshold: 2, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  role_delete: { threshold: 2, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  role_create: { threshold: 5, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  role_update: { threshold: 4, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  permission_update: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  admin_grant: { threshold: 1, windowSec: 10, punishment: 'strip_roles', severity: 'critical' },
  webhook_create: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  webhook_delete: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  webhook_update: { threshold: 3, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  bot_add: { threshold: 1, windowSec: 10, punishment: 'kick', severity: 'critical' },
  ban_add: { threshold: 4, windowSec: 10, punishment: 'strip_roles', severity: 'critical' },
  kick_add: { threshold: 4, windowSec: 10, punishment: 'strip_roles', severity: 'high' },
  prune_add: { threshold: 1, windowSec: 10, punishment: 'strip_roles', severity: 'critical' },
  guild_update: { threshold: 3, windowSec: 30, punishment: 'strip_roles', severity: 'high' },
  vanity_update: { threshold: 1, windowSec: 30, punishment: 'strip_roles', severity: 'high' },
  integration_create: { threshold: 2, windowSec: 30, punishment: 'strip_roles', severity: 'high' },
  integration_delete: { threshold: 2, windowSec: 30, punishment: 'strip_roles', severity: 'medium' },
  emoji_delete: { threshold: 6, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
  sticker_delete: { threshold: 6, windowSec: 10, punishment: 'strip_roles', severity: 'medium' },
};

export type Punishment = 'none' | 'strip_roles' | 'timeout' | 'kick' | 'ban';

/** In-memory sliding windows per guild+actor+event. Rebuilt cheaply after restart. */
const windows = new Map<string, number[]>(); // key → timestamps

export interface Verdict {
  violated: boolean;
  count: number;
  threshold: number;
  windowSec: number;
  event: MonitoredEvent;
  reason: string;
}

/**
 * Record an event occurrence and return whether the threshold is violated.
 * Pure function over the window map — unit-testable.
 */
export function recordEvent(guildId: string, actorId: string, event: MonitoredEvent, threshold: number, windowSec: number, nowMs = Date.now()): Verdict {
  const key = `${guildId}:${actorId}:${event}`;
  const nowSec = Math.floor(nowMs / 1000);
  const arr = (windows.get(key) ?? []).filter((t) => t > nowSec - windowSec);
  arr.push(nowSec);
  windows.set(key, arr);
  const violated = arr.length >= threshold;
  return {
    violated, count: arr.length, threshold, windowSec, event,
    reason: `${arr.length}/${threshold} ${event} events in ${windowSec}s`,
  };
}

/** Check whether an actor is protected from enforcement (owner, trusted, whitelist role). */
export async function isActorProtected(guild: Guild, actorId: string | null): Promise<boolean> {
  if (!actorId) return true; // no actor identified — cannot punish, but still log
  if (actorId === guild.ownerId) return true;
  const { TrustedUser, TrustedBot, WhitelistedRole, GuildConfig } = await import('@legitx/shared');
  const trusted = await TrustedUser.findOne({ where: { guildId: guild.id, userId: actorId } });
  if (trusted) return true;
  const bot = await TrustedBot.findOne({ where: { guildId: guild.id, botId: actorId } });
  if (bot) return true;
  try {
    const member = await guild.members.fetch(actorId).catch(() => null);
    if (!member) return false;
    const roles: any[] = await (WhitelistedRole as any).findAll({ where: { guildId: guild.id } });
    if (roles.some((r) => member.roles.cache.has(r.roleId))) return true;
  } catch { /* member left — treat as unprotected */ }
  return false;
}

/** Apply the configured punishment to a violating actor. Reversible first. */
export async function enforce(guild: Guild, actorId: string, punishment: Punishment, reason: string): Promise<string> {
  const me = guild.members.me;
  if (!me) return 'bot_not_ready';
  try {
    const actor = await guild.members.fetch(actorId).catch(() => null);
    if (!actor) return 'actor_left';
    if (actor.id === guild.ownerId) return 'skip_owner';
    // Never act on someone with a higher role position than the bot
    if (actor.roles.highest.comparePositionTo(me.roles.highest) >= 0) return 'skip_hierarchy';

    switch (punishment) {
      case 'strip_roles': {
        const removable = actor.roles.cache.filter(
          (r) => !r.managed && r.id !== guild.id && r.comparePositionTo(me.roles.highest) < 0,
        );
        await actor.roles.set([], `SECURE AIM X anti-nuke: ${reason}`).catch(() => null);
        return `stripped ${removable.size} roles`;
      }
      case 'timeout': {
        await actor.timeout(60 * 60 * 1000, `SECURE AIM X anti-nuke: ${reason}`).catch(() => null);
        return 'timeout 1h';
      }
      case 'kick': {
        await actor.kick(`SECURE AIM X anti-nuke: ${reason}`).catch(() => null);
        return 'kicked';
      }
      case 'ban': {
        await actor.ban({ reason: `SECURE AIM X anti-nuke: ${reason}` }).catch(() => null);
        return 'banned';
      }
      default:
        return 'none';
    }
  } catch (e) {
    log.warn('enforcement failed', { guildId: guild.id, actorId, error: String(e) });
    return 'enforcement_error';
  }
}

/**
 * Find the executor of an audit-log action. Discord's audit log entries carry
 * the executor; we look back up to 5 entries to survive burst lag.
 */
export async function findExecutor(
  guild: Guild, event: AuditLogEvent, targetId: string | null,
): Promise<{ executorId: string | null; entry: GuildAuditLogsEntry | null }> {
  try {
    const logs = await guild.fetchAuditLogs({ type: event, limit: 5 });
    for (const entry of logs.entries.values()) {
      if (targetId && entry.targetId === targetId) {
        return { executorId: entry.executorId ?? null, entry };
      }
    }
    const first = logs.entries.first();
    return { executorId: first?.executorId ?? null, entry: first ?? null };
  } catch {
    return { executorId: null, entry: null };
  }
}

/** Detect an Administrator permission grant in a role-update audit entry. */
export function isAdminGrant(entry: GuildAuditLogsEntry): boolean {
  if (entry.actionType !== 'Update' || entry.changes == null) return false;
  return entry.changes.some((c) => {
    if (c.key !== 'permissions') return false;
    const nv = c.new as string | number | undefined;
    if (nv == null) return false;
    try {
      const bits = typeof nv === 'bigint' ? nv : typeof nv === 'string' ? (/^\d+$/.test(nv) ? BigInt(nv) : 0n) : BigInt(nv);
      return (bits & PermissionsBitField.Flags.Administrator) !== 0n;
    } catch { return false; }
  });
}
