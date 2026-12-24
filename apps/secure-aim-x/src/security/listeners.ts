// language: TypeScript, bot: SECURE AIM X — security event listeners
// Bridges raw Discord gateway events into the antinuke engine + logging.
import { Client, Events, DMChannel, NonThreadGuildBasedChannel, Role, GuildEmoji, Sticker, GuildMember, Guild } from 'discord.js';
import { createLogger, getModels } from '@legitx/shared';
import { MONITORED_EVENTS, isActorProtected, enforce, recordEvent, findExecutor, isAdminGrant, DEFAULT_THRESHOLDS, Punishment } from './antinuke.js';

const log = createLogger('security');

interface Ctx { client: Client }

/** Record a security event to DB and optionally alert. */
export async function recordSecurityEvent(
  guild: Guild, event: string, severity: string,
  actorId: string | null, actorTag: string | null,
  targetType: string | null, targetId: string | null,
  details: Record<string, unknown>, riskScore: number, actionTaken: string | null,
): Promise<void> {
  try {
    const { SecurityEvent } = getModels();
    await SecurityEvent.create({
      guildId: guild.id, type: event, severity, actorId, actorTag,
      targetType, targetId, details, riskScore, actionTaken,
    });
  } catch (e) {
    log.warn('failed to persist security event', { error: String(e) });
  }
}

/** Notify the configured alert channel (or owner DM as fallback). */
async function notify(guild: Guild, embed: unknown): Promise<void> {
  try {
    const { GuildConfig } = getModels();
    const cfg = await GuildConfig.findOne({ where: { guildId: guild.id } });
    const notif = (cfg?.notificationConfig ?? {}) as { alertChannelId?: string };
    const ch = notif.alertChannelId
      ? guild.channels.cache.get(notif.alertChannelId)
      : guild.channels.cache.find((c) => c.name === 'secure-aim-x-logs');
    if (ch && ch.isTextBased() && 'send' in ch) await ch.send({ embeds: [embed as never] });
  } catch { /* best-effort */ }
}

async function handleMonitored(
  client: Client, guild: Guild, event: keyof typeof MONITORED_EVENTS,
  targetId: string | null, extra: Record<string, unknown> = {},
): Promise<void> {
  const cfgMod = await import('@legitx/shared');
  const { GuildConfig, AntinukeRule, SecurityIncident } = cfgMod.getModels();
  const gcfg = await GuildConfig.findOne({ where: { guildId: guild.id } });
  if (!gcfg?.antinukeEnabled) return;

  const rule = await AntinukeRule.findOne({ where: { guildId: guild.id, event } });
  const defaults = DEFAULT_THRESHOLDS[event];
  const threshold = rule?.threshold ?? defaults.threshold;
  const windowSec = rule?.windowSec ?? defaults.windowSec;
  const punishment = (rule?.punishment ?? defaults.punishment) as Punishment;
  const enabled = rule?.enabled ?? true;
  if (!enabled) return;

  // Fetch the audit-log executor
  const { executorId, entry } = await findExecutor(guild, MONITORED_EVENTS[event], targetId);
  const severity = defaults.severity;

  // Special case: admin grant detection on role update
  const adminGrant = event === 'admin_grant' || (event === 'role_update' && entry && isAdminGrant(entry));

  const protectedActor = await isActorProtected(guild, executorId);

  // Always record the event
  await recordSecurityEvent(
    guild, adminGrant ? 'admin_grant' : event, severity,
    executorId, null, null, targetId,
    { ...extra, auditReason: entry?.reason ?? null, protected: protectedActor },
    severity === 'critical' ? 80 : severity === 'high' ? 60 : severity === 'medium' ? 35 : 10,
    null,
  );

  if (protectedActor) return; // trusted/owner — log only

  const verdict = recordEvent(guild.id, executorId ?? 'unknown', event, threshold, windowSec);

  if (verdict.violated) {
    let actionTaken = 'none';
    if (executorId && punishment !== 'none') {
      actionTaken = await enforce(guild, executorId, punishment, verdict.reason);
    }
    // Open an incident
    await SecurityIncident.create({
      guildId: guild.id,
      kind: `nuke_${event}`,
      severity,
      actorId: executorId,
      summary: `Anti-nuke triggered: ${verdict.reason} by <@${executorId ?? 'unknown'}>`,
      timeline: [{ ts: Date.now(), event: verdict.reason, action: actionTaken }],
    });
    const { brandEmbed, BRAND } = cfgMod as typeof import('@legitx/shared');
    await notify(guild, brandEmbed({
      title: '🛡️ Anti-Nuke Triggered',
      description: `**Event:** ${event}\n**Actor:** <@${executorId ?? 'unknown'}>\n**Detection:** ${verdict.reason}\n**Action:** ${actionTaken}`,
      color: BRAND.danger,
    }));
    log.warn('antinuke enforcement', { guildId: guild.id, event, executorId, actionTaken });
  } else if (verdict.count >= Math.max(1, Math.ceil(threshold / 2))) {
    // Early warning at half threshold
    const { warnEmbed } = cfgMod as typeof import('@legitx/shared');
    await notify(guild, warnEmbed(
      '⚠️ Suspicious Activity',
      `**${event}** — ${verdict.count}/${threshold} in ${windowSec}s by <@${executorId ?? 'unknown'}>`,
    ));
  }
}

export async function registerSecurityListeners(client: Client): Promise<void> {
  const ctx: Ctx = { client };

  // ---- channel events ----
  client.on(Events.ChannelDelete, async (channel: DMChannel | NonThreadGuildBasedChannel) => {
    const g = (channel as unknown as { guild?: Guild }).guild;
    if (!g) return;
    await handleMonitored(client, g, 'channel_delete', channel.id, { name: (channel as unknown as { name?: string }).name });
  });
  client.on(Events.ChannelCreate, async (channel: DMChannel | NonThreadGuildBasedChannel) => {
    const g = (channel as unknown as { guild?: Guild }).guild;
    if (!g) return;
    await handleMonitored(client, g, 'channel_create', channel.id, { name: (channel as unknown as { name?: string }).name });
  });
  client.on(Events.ChannelUpdate, async (oldC, newC) => {
    const g = (newC as unknown as { guild?: Guild }).guild;
    if (!g) return;
    // permission overwrite changes
    const oldOverwrites = JSON.stringify((oldC as unknown as { permissionOverwrites?: { cache: { map: (f: (o: unknown) => unknown) => unknown[] } } }).permissionOverwrites?.cache.map((o: unknown) => { const w = o as { id: string; allow: { bitfield: bigint }; deny: { bitfield: bigint } }; return { id: w.id, allow: w.allow.bitfield.toString(), deny: w.deny.bitfield.toString() }; }) ?? []);
    const newOverwrites = JSON.stringify((newC as unknown as { permissionOverwrites?: { cache: { map: (f: (o: unknown) => unknown) => unknown[] } } }).permissionOverwrites?.cache.map((o: unknown) => { const w = o as { id: string; allow: { bitfield: bigint }; deny: { bitfield: bigint } }; return { id: w.id, allow: w.allow.bitfield.toString(), deny: w.deny.bitfield.toString() }; }) ?? []);
    if (oldOverwrites !== newOverwrites) {
      await handleMonitored(client, g, 'permission_update', newC.id, { channel: (newC as unknown as { name?: string }).name });
    }
  });

  // ---- role events ----
  client.on(Events.GuildRoleDelete, async (role: Role) => {
    await handleMonitored(client, role.guild, 'role_delete', role.id, { name: role.name });
  });
  client.on(Events.GuildRoleCreate, async (role: Role) => {
    await handleMonitored(client, role.guild, 'role_create', role.id, { name: role.name });
  });
  client.on(Events.GuildRoleUpdate, async (oldR: Role, newR: Role) => {
    const permsChanged = oldR.permissions.bitfield !== newR.permissions.bitfield;
    const adminAdded = !oldR.permissions.has('Administrator') && newR.permissions.has('Administrator');
    if (adminAdded) {
      await handleMonitored(client, newR.guild, 'admin_grant', newR.id, { role: newR.name });
    } else if (permsChanged) {
      await handleMonitored(client, newR.guild, 'role_update', newR.id, { role: newR.name });
    }
  });

  // ---- webhook events (gateway gives create/delete/update on some setups; fall back to audit polling) ----
  client.on(Events.WebhooksUpdate, async (channel) => {
    // WebhooksUpdate only says "webhooks changed in this channel" — pull audit log
    const { executorId } = await findExecutor(channel.guild, 50 /* WebhookCreate */, null);
    await handleMonitored(client, channel.guild, 'webhook_create', channel.id, { executorHint: executorId });
  });

  // ---- member events ----
  client.on(Events.GuildBanAdd, async (ban) => {
    await handleMonitored(client, ban.guild, 'ban_add', ban.user.id, { user: ban.user.tag });
  });
  client.on(Events.GuildMemberRemove, async (member: GuildMember) => {
    // mass-kick detection: if not a ban, could be kick or leave — audit log disambiguates
    if (member.partial) return;
    const { GuildConfig } = getModels();
    const cfg = await GuildConfig.findOne({ where: { guildId: member.guild.id } });
    if (!cfg?.antinukeEnabled) return;
    const entry = await member.guild.fetchAuditLogs({ type: 20 /* MemberKick */, limit: 5 }).catch(() => null);
    const kick = entry?.entries.find((e) => e.targetId === member.id && Date.now() - Number(e.createdAt) < 10_000);
    if (kick) {
      await handleMonitored(client, member.guild, 'kick_add', member.id, { user: member.user.tag, executor: kick.executorId });
    }
  });
  client.on(Events.GuildMemberAdd, async (member: GuildMember) => {
    if (member.user.bot) {
      await handleMonitored(client, member.guild, 'bot_add', member.id, { bot: member.user.tag });
    }
  });

  // ---- guild settings ----
  client.on(Events.GuildUpdate, async (oldG: Guild, newG: Guild) => {
    const changedVanity = oldG.vanityURLCode !== newG.vanityURLCode;
    const changedSettings =
      oldG.name !== newG.name ||
      oldG.verificationLevel !== newG.verificationLevel ||
      oldG.explicitContentFilter !== newG.explicitContentFilter ||
      oldG.defaultMessageNotifications !== newG.defaultMessageNotifications;
    if (changedVanity) await handleMonitored(client, newG, 'vanity_update', null, { old: oldG.vanityURLCode, new: newG.vanityURLCode });
    if (changedSettings) await handleMonitored(client, newG, 'guild_update', null, { name: newG.name });
  });

  // ---- integrations / emoji / stickers ----
  client.on(Events.GuildIntegrationsUpdate, async (guild) => {
    await handleMonitored(client, guild, 'integration_create', null, {});
  });
  client.on(Events.GuildEmojiDelete, async (emoji: GuildEmoji) => {
    await handleMonitored(client, emoji.guild, 'emoji_delete', emoji.id, { name: emoji.name });
  });
  client.on(Events.GuildStickerDelete, async (sticker: Sticker) => {
    if (sticker.guild) await handleMonitored(client, sticker.guild, 'sticker_delete', sticker.id, { name: sticker.name });
  });

  log.info('security listeners registered');
}


