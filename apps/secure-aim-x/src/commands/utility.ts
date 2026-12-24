// language: TypeScript, bot: SECURE AIM X — utility commands
import {
  SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits,
  EmbedBuilder, ChannelType, ActivityType, version as djsVersion,
} from 'discord.js';
import { getModels, brandEmbed, successEmbed, BRAND } from '@legitx/shared';
import type { Command } from './index.js';

export const utilityCommands: Command[] = [
  {
    data: new SlashCommandBuilder().setName('serverinfo').setDescription('Server information'),
    execute: async (interaction) => {
      if (!interaction.guild) return;
      const g = interaction.guild;
      await interaction.reply({ embeds: [brandEmbed({
        title: g.name,
        thumbnail: { url: g.iconURL({ size: 256 }) ?? undefined },
        fields: [
          { name: 'Owner', value: `<@${g.ownerId}>`, inline: true },
          { name: 'Members', value: String(g.memberCount), inline: true },
          { name: 'Created', value: `<t:${Math.floor(g.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'Channels', value: `${g.channels.cache.size}`, inline: true },
          { name: 'Roles', value: String(g.roles.cache.size), inline: true },
          { name: 'Emojis', value: `${g.emojis.cache.size}`, inline: true },
          { name: 'Boosts', value: `${g.premiumSubscriptionCount ?? 0} (Tier ${g.premiumTier})`, inline: true },
          { name: 'Verification', value: g.verificationLevel.toString(), inline: true },
          { name: 'Bots', value: String(g.members.cache.filter((m) => m.user.bot).size), inline: true },
        ],
      })] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('userinfo').setDescription('User information')
      .addUserOption((o) => o.setName('user').setDescription('User (default: you)')),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user') ?? interaction.user;
      const member = interaction.guild ? await interaction.guild.members.fetch(user.id).catch(() => null) : null;
      const { Warning } = getModels();
      const warnCount = interaction.guild ? await Warning.count({ where: { guildId: interaction.guild.id, userId: user.id } }) : 0;
      await interaction.reply({ embeds: [brandEmbed({
        title: user.tag,
        thumbnail: { url: user.displayAvatarURL({ size: 256 }) },
        fields: [
          { name: 'ID', value: user.id, inline: true },
          { name: 'Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
          ...(member ? [
            { name: 'Joined', value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : '—', inline: true },
            { name: 'Roles', value: `${member.roles.cache.size - 1}`, inline: true },
            { name: 'Warnings', value: String(warnCount), inline: true },
            { name: 'Highest Role', value: member.roles.highest.name, inline: true },
          ] : []),
          { name: 'Bot', value: user.bot ? 'Yes' : 'No', inline: true },
        ],
      })] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('avatar').setDescription("Show a user's avatar")
      .addUserOption((o) => o.setName('user').setDescription('User (default: you)')),
    execute: async (interaction) => {
      const user = interaction.options.getUser('user') ?? interaction.user;
      await interaction.reply({ embeds: [brandEmbed({
        title: `${user.tag}'s avatar`,
        image: { url: user.displayAvatarURL({ size: 1024 }) },
      })] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('roleinfo').setDescription('Role information')
      .addRoleOption((o) => o.setName('role').setDescription('Role').setRequired(true)),
    execute: async (interaction) => {
      const role = interaction.options.getRole('role', true);
      const r = interaction.guild?.roles.cache.get(role.id);
      if (!r) return void interaction.reply({ content: 'Role not found.', ephemeral: true });
      await interaction.reply({ embeds: [brandEmbed({
        title: `@${r.name}`,
        color: r.color,
        fields: [
          { name: 'ID', value: r.id, inline: true },
          { name: 'Members', value: String(r.members.size), inline: true },
          { name: 'Position', value: String(r.position), inline: true },
          { name: 'Mentionable', value: r.mentionable ? 'Yes' : 'No', inline: true },
          { name: 'Managed', value: r.managed ? 'Yes' : 'No', inline: true },
          { name: 'Created', value: `<t:${Math.floor(r.createdTimestamp / 1000)}:R>`, inline: true },
        ],
      })] });
    },
  },
  {
    data: new SlashCommandBuilder()
      .setName('channelinfo').setDescription('Channel information')
      .addChannelOption((o) => o.setName('channel').setDescription('Channel (default: current)')),
    execute: async (interaction) => {
      const ch = interaction.options.getChannel('channel') ?? interaction.channel;
      if (!ch) return;
      const chInfo = ch as unknown as { name: string; id: string; type: never; createdTimestamp: number; rawPosition: number; topic?: string };
      await interaction.reply({ embeds: [brandEmbed({
        title: `#${chInfo.name}`,
        fields: [
          { name: 'ID', value: chInfo.id, inline: true },
          { name: 'Type', value: String(chInfo.type), inline: true },
          { name: 'Created', value: `<t:${Math.floor(chInfo.createdTimestamp / 1000)}:R>`, inline: true },
          { name: 'Position', value: String(chInfo.rawPosition), inline: true },
          ...(chInfo.topic ? [{ name: 'Topic', value: chInfo.topic.slice(0, 500) }] : []),
        ],
      })] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('botinfo').setDescription('Bot information'),
    execute: async (interaction) => {
      const c = interaction.client;
      const uptimeS = Math.floor(process.uptime());
      await interaction.reply({ embeds: [brandEmbed({
        title: '🛡️ SECURE AIM X',
        thumbnail: { url: c.user?.displayAvatarURL() },
        fields: [
          { name: 'Servers', value: String(c.guilds.cache.size), inline: true },
          { name: 'Users (cached)', value: String(c.users.cache.size), inline: true },
          { name: 'Uptime', value: `${Math.floor(uptimeS / 3600)}h ${Math.floor((uptimeS % 3600) / 60)}m`, inline: true },
          { name: 'Memory', value: `${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(0)} MB`, inline: true },
          { name: 'discord.js', value: `v${djsVersion}`, inline: true },
          { name: 'Node', value: process.version, inline: true },
        ],
        footer: { text: 'LEGIT X BOT — SECURE AIM X' },
      })] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('ping').setDescription('Bot latency'),
    execute: async (interaction) => {
      const sent = await interaction.reply({ content: '🏓 Pinging...', fetchReply: true });
      const rt = sent instanceof Object && 'createdTimestamp' in sent ? Date.now() - (sent as { createdTimestamp: number }).createdTimestamp : 0;
      await interaction.editReply({ content: `🏓 **Pong!**\nRoundtrip: ${rt}ms\nWebSocket: ${interaction.client.ws.ping}ms` });
    },
  },
  {
    data: new SlashCommandBuilder().setName('help').setDescription('List all commands'),
    execute: async (interaction) => {
      await interaction.reply({ embeds: [brandEmbed({
        title: '🛡️ SECURE AIM X — Commands',
        fields: [
          { name: 'Security', value: '`/security` `/antinuke` `/antiraid` `/antispam`' },
          { name: 'Moderation', value: '`/ban` `/unban` `/kick` `/timeout` `/untimeout` `/warn` `/warnings` `/clear` `/slowmode` `/lock` `/unlock` `/nuke`' },
          { name: 'Emoji', value: '`/emoji copy` `/emoji masscopy` `/emoji add` `/emoji remove` `/emoji rename` `/emoji list` `/emoji search` `/emoji info` `/emoji export` `/emoji import`' },
          { name: 'Tickets', value: '`/ticket setup` `/ticket panel` `/ticket close` `/ticket claim` … `/ticket stats`' },
          { name: 'Utility', value: '`/serverinfo` `/userinfo` `/avatar` `/roleinfo` `/channelinfo` `/botinfo` `/ping` `/help` `/invite`' },
        ],
        footer: { text: 'Use /security setup to arm protection' },
      })] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('invite').setDescription('Get the invite link'),
    execute: async (interaction) => {
      const clientId = process.env.SECURE_AIM_X_CLIENT_ID;
      const perms = '1099780063494'; // admin-level perms for security ops
      await interaction.reply({ embeds: [successEmbed('Invite SECURE AIM X', `[Click here to invite](https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=${perms}&scope=bot%20applications.commands)]`)] });
    },
  },
];
