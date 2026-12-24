// language: TypeScript, bot: SECURE AIM X — logging module
// Message edit/delete, member join/leave, voice, role, channel logs.
import { Client, Events, DMChannel, NonThreadGuildBasedChannel, Guild, GuildMember, Role, GuildEmoji, Sticker, TextChannel, EmbedBuilder, Message, PartialMessage, VoiceState, PartialGuildMember } from 'discord.js';
import { createLogger, getModels, brandEmbed, BRAND } from '@legitx/shared';

const log = createLogger('logging');

type LogKind = 'messages' | 'members' | 'voice' | 'roles' | 'channels' | 'moderation';

async function getLogChannel(guildId: string, kind: LogKind): Promise<TextChannel | null> {
  const { GuildConfig } = getModels();
  const cfg = await GuildConfig.findOne({ where: { guildId } });
  const lc = (cfg?.loggingConfig ?? {}) as Record<string, { enabled?: boolean; channelId?: string }>;
  const entry = lc[kind];
  if (!entry?.enabled || !entry.channelId) return null;
  const client = (cfg as unknown as { client?: Client }).client;
  return null; // resolved by caller via client
}

async function sendLog(client: Client, guildId: string, kind: LogKind, embed: EmbedBuilder): Promise<void> {
  try {
    const { GuildConfig } = getModels();
    const cfg = await GuildConfig.findOne({ where: { guildId } });
    const lc = (cfg?.loggingConfig ?? {}) as Record<string, { enabled?: boolean; channelId?: string }>;
    const entry = lc[kind];
    if (!entry?.enabled || !entry.channelId) return;
    const guild = client.guilds.cache.get(guildId);
    const ch = guild?.channels.cache.get(entry.channelId);
    if (ch && ch.isTextBased()) await ch.send({ embeds: [embed] });
  } catch { /* best-effort logging */ }
}

export function registerLogging(client: Client): void {
  // message delete
  client.on(Events.MessageDelete, async (msg: Message | PartialMessage) => {
    if (!msg.guild || msg.author?.bot) return;
    await sendLog(client, msg.guild.id, 'messages', brandEmbed({
      title: '🗑️ Message Deleted',
      fields: [
        { name: 'Author', value: msg.author ? `${msg.author.tag} (${msg.author.id})` : 'unknown', inline: true },
        { name: 'Channel', value: `<#${msg.channelId}>`, inline: true },
        { name: 'Content', value: (msg.content ?? '*not cached*').slice(0, 1000) || '*empty*' },
      ],
      color: BRAND.warning,
      footer: { text: `ID: ${msg.id}` },
    }));
  });

  // message edit
  client.on(Events.MessageUpdate, async (oldM: Message | PartialMessage, newM: Message | PartialMessage) => {
    if (!newM.guild || newM.author?.bot || oldM.content === newM.content) return;
    await sendLog(client, newM.guild.id, 'messages', brandEmbed({
      title: '✏️ Message Edited',
      fields: [
        { name: 'Author', value: newM.author ? `${newM.author.tag} (${newM.author.id})` : 'unknown', inline: true },
        { name: 'Channel', value: `<#${newM.channelId}>`, inline: true },
        { name: 'Before', value: (oldM.content ?? '*not cached*').slice(0, 500) || '*empty*' },
        { name: 'After', value: (newM.content ?? '').slice(0, 500) || '*empty*' },
      ],
      footer: { text: `ID: ${newM.id}` },
    }));
  });

  // member join/leave
  client.on(Events.GuildMemberAdd, async (member) => {
    await sendLog(client, member.guild.id, 'members', brandEmbed({
      title: '📥 Member Joined',
      description: `${member.user.tag} (${member.id})\nAccount created: <t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
      color: BRAND.success,
      thumbnail: { url: member.user.displayAvatarURL() },
    }));
  });
  client.on(Events.GuildMemberRemove, async (member) => {
    if (member.partial) return;
    await sendLog(client, member.guild.id, 'members', brandEmbed({
      title: '📤 Member Left',
      description: `${member.user.tag} (${member.id})\nJoined: <t:${Math.floor((member.joinedTimestamp ?? Date.now()) / 1000)}:R>`,
      color: BRAND.warning,
      thumbnail: { url: member.user.displayAvatarURL() },
    }));
  });

  // voice
  client.on(Events.VoiceStateUpdate, async (oldS: VoiceState, newS: VoiceState) => {
    if (!newS.guild) return;
    const lines: string[] = [];
    if (oldS.channelId !== newS.channelId) {
      if (!oldS.channelId && newS.channelId) lines.push(`Joined <#${newS.channelId}>`);
      else if (oldS.channelId && !newS.channelId) lines.push(`Left <#${oldS.channelId}>`);
      else lines.push(`Moved <#${oldS.channelId}> → <#${newS.channelId}>`);
    }
    if (oldS.selfMute !== newS.selfMute) lines.push(newS.selfMute ? 'Muted self' : 'Unmuted self');
    if (oldS.selfDeaf !== newS.selfDeaf) lines.push(newS.selfDeaf ? 'Deafened self' : 'Undeafened self');
    if (oldS.serverMute !== newS.serverMute) lines.push(newS.serverMute ? 'Server muted' : 'Server unmuted');
    if (oldS.streaming !== newS.streaming) lines.push(newS.streaming ? 'Started streaming' : 'Stopped streaming');
    if (!lines.length) return;
    await sendLog(client, newS.guild.id, 'voice', brandEmbed({
      title: '🔊 Voice Activity',
      description: `${newS.member?.user.tag ?? 'unknown'}\n${lines.join('\n')}`,
      color: BRAND.info,
    }));
  });

  // role changes
  client.on(Events.GuildMemberUpdate, async (oldM, newM) => {
    const added = newM.roles.cache.filter((r) => !oldM.roles.cache.has(r.id));
    const removed = oldM.roles.cache.filter((r) => !newM.roles.cache.has(r.id));
    if (!added.size && !removed.size) return;
    await sendLog(client, newM.guild.id, 'roles', brandEmbed({
      title: '👤 Roles Changed',
      description: `${newM.user.tag}\n${added.size ? `➕ ${added.map((r) => `<@&${r.id}>`).join(', ')}` : ''}${removed.size ? `\n➖ ${removed.map((r) => `<@&${r.id}>`).join(', ')}` : ''}`,
      color: BRAND.info,
    }));
  });

  // channel changes
  client.on(Events.ChannelUpdate, async (oldC: DMChannel | NonThreadGuildBasedChannel, newC: DMChannel | NonThreadGuildBasedChannel) => {
    const og = (oldC as unknown as { guild?: Guild }).guild;
    const ng = (newC as unknown as { guild?: Guild }).guild;
    if (!ng) return;
    const o = oldC as unknown as { name?: string; rawPosition?: number; topic?: string };
    const n = newC as unknown as { name?: string; rawPosition?: number; topic?: string };
    const changes: string[] = [];
    if (o.name !== n.name) changes.push(`Name: **${o.name}** → **${n.name}**`);
    if (o.rawPosition !== n.rawPosition) changes.push('Position changed');
    if (o.topic !== n.topic) changes.push('Topic changed');
    if (!changes.length) return;
    await sendLog(client, ng.id, 'channels', brandEmbed({
      title: '📢 Channel Updated',
      description: `<#${newC.id}>\n${changes.join('\n')}`,
      color: BRAND.info,
    }));
    void og;
  });

  log.info('logging module registered');
}
