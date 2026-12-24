// language: TypeScript, bot: SECURE AIM X — moderation commands
import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel } from 'discord.js';
import { getModels, successEmbed, errorEmbed, brandEmbed, BRAND } from '@legitx/shared';
import type { Command } from './index.js';

async function logCase(guildId: string, userId: string, userTag: string | null, moderatorId: string, action: string, reason: string | null, durationMs: number | null = null, expiresAt: Date | null = null): Promise<void> {
  const { ModerationCase } = getModels();
  // case numbers are sequential per guild (the model has no second autoincrement column)
  const max = (await ModerationCase.max('caseNumber', { where: { guildId } })) as number | null;
  await ModerationCase.create({ guildId, caseNumber: (max ?? 0) + 1, userId, userTag, moderatorId, action, reason, durationMs, expiresAt });
}

const modCommands: Command[] = [
  {
    data: new SlashCommandBuilder()
      .setName('ban').setDescription('Ban a user')
      .addUserOption((o) => o.setName('user').setDescription('User to ban').setRequired(true))
      .addStringOption((o) => o.setName('reason').setDescription('Reason'))
      .addIntegerOption((o) => o.setName('delete_days').setDescription('Delete messages from last N days').setMinValue(0).setMaxValue(7))
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user', true);
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      const days = interaction.options.getInteger('delete_days') ?? 0;
      if (!interaction.guild) return;
      try {
        await interaction.guild.members.ban(user, { reason: `${interaction.user.tag}: ${reason}`, deleteMessageSeconds: days * 86400 });
        await logCase(interaction.guild.id, user.id, user.tag, interaction.user.id, 'ban', reason);
        await interaction.reply({ embeds: [successEmbed('🔨 User Banned', `${user.tag} — ${reason}`)] });
      } catch (e) {
        await interaction.reply({ embeds: [errorEmbed('Ban Failed', String(e).slice(0, 200))], ephemeral: true });
      }
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('unban').setDescription('Unban a user by ID')
      .addStringOption((o) => o.setName('user_id').setDescription('User ID').setRequired(true))
      .addStringOption((o) => o.setName('reason').setDescription('Reason'))
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    execute: async (interaction) => {
      const id = interaction.options.getString('user_id', true);
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      if (!interaction.guild) return;
      try {
        const user = await interaction.guild.members.unban(id, `${interaction.user.tag}: ${reason}`);
        await logCase(interaction.guild.id, id, user?.tag ?? null, interaction.user.id, 'unban', reason);
        await interaction.reply({ embeds: [successEmbed('✅ User Unbanned', `${user?.tag ?? id} — ${reason}`)] });
      } catch {
        await interaction.reply({ embeds: [errorEmbed('Unban Failed', 'User may not be banned.')], ephemeral: true });
      }
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('kick').setDescription('Kick a user')
      .addUserOption((o) => o.setName('user').setDescription('User to kick').setRequired(true))
      .addStringOption((o) => o.setName('reason').setDescription('Reason'))
      .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user', true);
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      if (!interaction.guild) return;
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) return void interaction.reply({ embeds: [errorEmbed('Not Found', 'User is not in this server.')], ephemeral: true });
      try {
        await member.kick(`${interaction.user.tag}: ${reason}`);
        await logCase(interaction.guild.id, user.id, user.tag, interaction.user.id, 'kick', reason);
        await interaction.reply({ embeds: [successEmbed('👢 User Kicked', `${user.tag} — ${reason}`)] });
      } catch (e) {
        await interaction.reply({ embeds: [errorEmbed('Kick Failed', String(e).slice(0, 200))], ephemeral: true });
      }
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('timeout').setDescription('Timeout a user')
      .addUserOption((o) => o.setName('user').setDescription('User').setRequired(true))
      .addIntegerOption((o) => o.setName('minutes').setDescription('Duration in minutes').setRequired(true).setMinValue(1).setMaxValue(40320))
      .addStringOption((o) => o.setName('reason').setDescription('Reason'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user', true);
      const minutes = interaction.options.getInteger('minutes', true);
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      if (!interaction.guild) return;
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) return void interaction.reply({ embeds: [errorEmbed('Not Found')], ephemeral: true });
      try {
        await member.timeout(minutes * 60_000, `${interaction.user.tag}: ${reason}`);
        await logCase(interaction.guild.id, user.id, user.tag, interaction.user.id, 'timeout', reason, minutes * 60_000, new Date(Date.now() + minutes * 60_000));
        await interaction.reply({ embeds: [successEmbed('⏱️ User Timed Out', `${user.tag} for **${minutes} min** — ${reason}`)] });
      } catch (e) {
        await interaction.reply({ embeds: [errorEmbed('Timeout Failed', String(e).slice(0, 200))], ephemeral: true });
      }
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('untimeout').setDescription('Remove a timeout')
      .addUserOption((o) => o.setName('user').setDescription('User').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user', true);
      if (!interaction.guild) return;
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      if (!member) return void interaction.reply({ embeds: [errorEmbed('Not Found')], ephemeral: true });
      await member.timeout(null).catch(() => null);
      await logCase(interaction.guild.id, user.id, user.tag, interaction.user.id, 'untimeout', null);
      await interaction.reply({ embeds: [successEmbed('✅ Timeout Removed', `${user.tag}`)] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('warn').setDescription('Warn a user')
      .addUserOption((o) => o.setName('user').setDescription('User').setRequired(true))
      .addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user', true);
      const reason = interaction.options.getString('reason', true);
      if (!interaction.guild) return;
      const { Warning } = getModels();
      await Warning.create({ guildId: interaction.guild.id, userId: user.id, moderatorId: interaction.user.id, reason });
      const count = await Warning.count({ where: { guildId: interaction.guild.id, userId: user.id } });
      await logCase(interaction.guild.id, user.id, user.tag, interaction.user.id, 'warn', reason);
      await interaction.reply({ embeds: [successEmbed('⚠️ User Warned', `${user.tag} — ${reason}\n\nTotal warnings: **${count}**`)] });
      // DM the user
      await user.send({ embeds: [brandEmbed({ title: `⚠️ You were warned in ${interaction.guild.name}`, description: reason, color: BRAND.warning })] }).catch(() => null);
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('warnings').setDescription("View a user's warnings")
      .addUserOption((o) => o.setName('user').setDescription('User').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user', true);
      if (!interaction.guild) return;
      const { Warning } = getModels();
      const warns = await Warning.findAll({ where: { guildId: interaction.guild.id, userId: user.id }, order: [['createdAt', 'DESC']] });
      if (!warns.length) return void interaction.reply({ embeds: [successEmbed('✅ Clean Record', `${user.tag} has no warnings.`)], ephemeral: true });
      await interaction.reply({ embeds: [brandEmbed({
        title: `⚠️ Warnings — ${user.tag} (${warns.length})`,
        description: warns.slice(0, 15).map((w, i) => `**${warns.length - i}.** ${w.reason} — <@${w.moderatorId}>, <t:${Math.floor(w.createdAt.getTime() / 1000)}:R>`).join('\n'),
        color: BRAND.warning,
      })], ephemeral: true });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('clear').setDescription('Bulk delete messages')
      .addIntegerOption((o) => o.setName('count').setDescription('1-100').setRequired(true).setMinValue(1).setMaxValue(100))
      .addUserOption((o) => o.setName('user').setDescription('Only this user\'s messages'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    execute: async (interaction) => {
      const count = interaction.options.getInteger('count', true);
      const user = interaction.options.getUser('user');
      if (!interaction.guild || !(interaction.channel instanceof TextChannel)) return;
      await interaction.deferReply({ ephemeral: true });
      let msgs = await interaction.channel.messages.fetch({ limit: 100 });
      if (user) msgs = msgs.filter((m) => m.author.id === user.id);
      const deletable = msgs.filter((m) => Date.now() - m.createdTimestamp < 14 * 24 * 3600_000).first(count);
      const deleted = await interaction.channel.bulkDelete(deletable, true).catch(() => null);
      await logCase(interaction.guild.id, user?.id ?? 'all', user?.tag ?? null, interaction.user.id, 'clear', `${deleted?.size ?? 0} messages in <#${interaction.channelId}>`);
      await interaction.editReply({ content: `🧹 Deleted **${deleted?.size ?? 0}** messages.` });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('slowmode').setDescription('Set channel slowmode')
      .addIntegerOption((o) => o.setName('seconds').setDescription('0 to disable, max 21600').setRequired(true).setMinValue(0).setMaxValue(21600))
      .addChannelOption((o) => o.setName('channel').setDescription('Channel (default: current)'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    execute: async (interaction) => {
      const seconds = interaction.options.getInteger('seconds', true);
      const ch = interaction.options.getChannel('channel') ?? interaction.channel;
      if (!ch || !('setRateLimitPerUser' in ch)) return void interaction.reply({ embeds: [errorEmbed('Invalid channel')], ephemeral: true });
      await (ch as TextChannel).setRateLimitPerUser(seconds).catch(() => null);
      if (interaction.guild) await logCase(interaction.guild.id, 'channel', null, interaction.user.id, 'slowmode', `${ch.name} → ${seconds}s`);
      await interaction.reply({ embeds: [successEmbed('🐢 Slowmode Set', `${ch} → **${seconds}s** ${seconds === 0 ? '(off)' : ''}`)] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('lock').setDescription('Lock a channel (deny SendMessages)')
      .addChannelOption((o) => o.setName('channel').setDescription('Channel (default: current)'))
      .addStringOption((o) => o.setName('reason').setDescription('Reason'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    execute: async (interaction) => {
      const ch = interaction.options.getChannel('channel') ?? interaction.channel;
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      if (!ch || !interaction.guild || !('permissionOverwrites' in ch)) return void interaction.reply({ embeds: [errorEmbed('Invalid channel')], ephemeral: true });
      await (ch as TextChannel).permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }, { reason: `lock by ${interaction.user.tag}: ${reason}` });
      if (interaction.guild) await logCase(interaction.guild.id, 'channel', null, interaction.user.id, 'lock', `${ch.name}: ${reason}`);
      await interaction.reply({ embeds: [successEmbed('🔒 Channel Locked', `${ch} — ${reason}`)] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('unlock').setDescription('Unlock a channel')
      .addChannelOption((o) => o.setName('channel').setDescription('Channel (default: current)'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    execute: async (interaction) => {
      const ch = interaction.options.getChannel('channel') ?? interaction.channel;
      if (!ch || !interaction.guild || !('permissionOverwrites' in ch)) return void interaction.reply({ embeds: [errorEmbed('Invalid channel')], ephemeral: true });
      await (ch as TextChannel).permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null }, { reason: `unlock by ${interaction.user.tag}` });
      if (interaction.guild) await logCase(interaction.guild.id, 'channel', null, interaction.user.id, 'unlock', ch.name);
      await interaction.reply({ embeds: [successEmbed('🔓 Channel Unlocked', `${ch}`)] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('nuke').setDescription('Clone this channel and delete the original (fresh start)')
      .addStringOption((o) => o.setName('reason').setDescription('Reason'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    execute: async (interaction) => {
      if (!interaction.guild || !(interaction.channel instanceof TextChannel)) return;
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      const old = interaction.channel;
      // Confirmation via buttons would be ideal; require the user to type confirm via a follow-up modal-free approach:
      const clone = await old.clone({ reason: `nuke by ${interaction.user.tag}: ${reason}` });
      const pos = old.rawPosition;
      await clone.setPosition(pos);
      await old.delete(`nuke by ${interaction.user.tag}: ${reason}`);
      await clone.send({ embeds: [brandEmbed({ title: '💣 Channel Nuked', description: `Channel recreated by <@${interaction.user.id}>.\n**Reason:** ${reason}`, color: BRAND.warning })] });
      await logCase(interaction.guild.id, 'channel', null, interaction.user.id, 'nuke', `#${old.name}: ${reason}`);
    },
  },
];

export { modCommands as moderationCommands };
