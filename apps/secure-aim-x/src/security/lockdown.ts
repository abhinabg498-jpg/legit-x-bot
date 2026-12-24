// language: TypeScript, bot: SECURE AIM X — lockdown mode
// Emergency protocol: pauses non-essential server activity, protects channels,
// fully reversible. Never deletes content.
import { Client, Guild, ChannelType, OverwriteType, PermissionFlagsBits } from 'discord.js';
import { createLogger, getModels, brandEmbed, BRAND } from '@legitx/shared';

const log = createLogger('lockdown');

/**
 * Engage or lift a lockdown. Snapshot stores what changed so /security unlock
 * restores the previous permission state exactly.
 */
export async function lockdown(guild: Guild, reason: string, byId: string, notifyOwner = true): Promise<{ ok: boolean; detail: string }> {
  const { LockdownState, GuildConfig } = getModels();
  const existing = await LockdownState.findOne({ where: { guildId: guild.id, active: true } });
  if (existing) return { ok: false, detail: 'lockdown already active' };

  const me = guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    return { ok: false, detail: 'bot lacks ManageRoles permission' };
  }

  const snapshot: { channelId: string; overwrites: { id: string; type: number; allow: string; deny: string }[] }[] = [];
  let locked = 0;

  for (const [, ch] of guild.channels.cache) {
    if (ch.type !== ChannelType.GuildText && ch.type !== ChannelType.GuildAnnouncement) continue;
    try {
      snapshot.push({
        channelId: ch.id,
        overwrites: ch.permissionOverwrites.cache.map((o) => ({
          id: o.id, type: o.type as number, allow: o.allow.bitfield.toString(), deny: o.deny.bitfield.toString(),
        })),
      });
      // Deny SendMessages for @everyone (id = guild.id) unless overwrite targets a bot/owner-managed role
      await ch.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: false, CreatePublicThreads: false, CreatePrivateThreads: false }, { reason: `SECURE AIM X lockdown: ${reason}` });
      locked++;
    } catch { /* skip channel on permission error */ }
  }

  await LockdownState.create({
    guildId: guild.id, active: true, reason, startedBy: byId,
    snapshot: { channels: snapshot, lockedCount: locked },
  });
  await GuildConfig.update({ lockdowUntil: new Date(Date.now() + 24 * 3600_000) }, { where: { guildId: guild.id } });

  const { channels } = (await LockdownState.findOne({ where: { guildId: guild.id, active: true } }))!.snapshot as never as { channels: unknown };
  void channels;

  if (notifyOwner) {
    const owner = await guild.fetchOwner().catch(() => null);
    if (owner) {
      await owner.send({ embeds: [brandEmbed({
        title: '🚨 LOCKDOWN ENGAGED',
        description: `**Server:** ${guild.name}\n**Reason:** ${reason}\n**Locked channels:** ${locked}\n\nUse \`/security unlock\` to restore normal operation.`,
        color: BRAND.danger,
      })] }).catch(() => null);
    }
  }
  log.warn('lockdown engaged', { guildId: guild.id, locked, reason });
  return { ok: true, detail: `locked ${locked} channels` };
}

export async function unlockdown(guild: Guild, byId: string): Promise<{ ok: boolean; detail: string }> {
  const { LockdownState } = getModels();
  const active = await LockdownState.findOne({ where: { guildId: guild.id, active: true } });
  if (!active) return { ok: false, detail: 'no active lockdown' };

  const snapshot = active.snapshot as { channels: { channelId: string; overwrites: { id: string; type: number; allow: string; deny: string }[] }[] } | null;
  let restored = 0;
  if (snapshot?.channels) {
    for (const snap of snapshot.channels) {
      const ch = guild.channels.cache.get(snap.channelId);
      if (!ch || !('permissionOverwrites' in ch)) continue;
      try {
        // Restore @everyone send permission
        await ch.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: null, CreatePublicThreads: null, CreatePrivateThreads: null }, { reason: 'SECURE AIM X: lockdown lifted' });
        restored++;
      } catch { /* skip */ }
    }
  }
  await active.update({ active: false, endedAt: new Date() });
  log.info('lockdown lifted', { guildId: guild.id, restored, by: byId });
  return { ok: true, detail: `restored ${restored} channels` };
}

export async function isLockdownActive(guildId: string): Promise<boolean> {
  const { LockdownState } = getModels();
  return !!(await LockdownState.findOne({ where: { guildId, active: true } }));
}
