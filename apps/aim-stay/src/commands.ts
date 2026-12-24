// language: TypeScript, bot: AIM STAY — commands
import { Client, ChatInputCommandInteraction, SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder, VoiceChannel } from 'discord.js';
import { getModels, brandEmbed, successEmbed, errorEmbed, BRAND, createLogger } from '@legitx/shared';
// NOTE: ./index.js is imported lazily inside handlers — a top-level import makes
// the module graph circular (index.ts imports commands.ts) and any live-client
// bootstrap that lands mid-evaluation TDZs the module constants below.

const log = createLogger('stay-cmds');

const adminOnly = (b: any): any => b.setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

/** Raw command builders (for one-shot REST registration without a live client). */
export function buildStayCommandData() {
  return [
    adminOnly(new SlashCommandBuilder()
      .setName('stay')
      .setDescription('AIM STAY — persistent voice channel')
      .addSubcommand((s) => s.setName('setup').setDescription('Configure the voice channel')
        .addChannelOption((o) => o.setName('channel').setDescription('Voice channel to occupy').setRequired(true).addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice))
        .addBooleanOption((o) => o.setName('enable').setDescription('Enable immediately').setRequired(false)))
      .addSubcommand((s) => s.setName('join').setDescription('Join the configured channel now'))
      .addSubcommand((s) => s.setName('leave').setDescription('Leave voice (disables persistence)'))
      .addSubcommand((s) => s.setName('status').setDescription('Connection status'))
      .addSubcommand((s) => s.setName('channel').setDescription('Change the voice channel')
        .addChannelOption((o) => o.setName('channel').setDescription('New channel').setRequired(true).addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice)))
      .addSubcommand((s) => s.setName('enable').setDescription('Enable persistence'))
      .addSubcommand((s) => s.setName('disable').setDescription('Disable persistence (leaves voice)'))
      .addSubcommand((s) => s.setName('reconnect').setDescription('Force a reconnect'))
      .addSubcommand((s) => s.setName('screenshare').setDescription('Screenshare mode')
        .addStringOption((o) => o.setName('mode').setDescription('on or off').setRequired(true).addChoices(
          { name: 'on', value: 'on' },
          { name: 'off', value: 'off' },
        )))
      .addSubcommand((s) => s.setName('config').setDescription('Show configuration'))),
  ].map((c) => c.toJSON());
}

export function registerStayCommands(client: Client): void {
  const cmds = [
    adminOnly(new SlashCommandBuilder()
      .setName('stay')
      .setDescription('AIM STAY — persistent voice channel')
      .addSubcommand((s) => s.setName('setup').setDescription('Configure the voice channel')
        .addChannelOption((o) => o.setName('channel').setDescription('Voice channel to occupy').setRequired(true).addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice))
        .addBooleanOption((o) => o.setName('enable').setDescription('Enable immediately').setRequired(false)))
      .addSubcommand((s) => s.setName('join').setDescription('Join the configured channel now'))
      .addSubcommand((s) => s.setName('leave').setDescription('Leave voice (disables persistence)'))
      .addSubcommand((s) => s.setName('status').setDescription('Connection status'))
      .addSubcommand((s) => s.setName('channel').setDescription('Change the voice channel')
        .addChannelOption((o) => o.setName('channel').setDescription('New channel').setRequired(true).addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice)))
      .addSubcommand((s) => s.setName('enable').setDescription('Enable persistence'))
      .addSubcommand((s) => s.setName('disable').setDescription('Disable persistence (leaves voice)'))
      .addSubcommand((s) => s.setName('reconnect').setDescription('Force a reconnect'))
      .addSubcommand((s) => s.setName('screenshare').setDescription('Screenshare mode')
        .addStringOption((o) => o.setName('mode').setDescription('on or off').setRequired(true).addChoices(
          { name: 'on', value: 'on' },
          { name: 'off', value: 'off' },
        )))
      .addSubcommand((s) => s.setName('config').setDescription('Show configuration'))),
  ];

  client.once('ready', async (c) => {
    const { REST, Routes } = await import('discord.js');
    const rest = new REST().setToken(c.token);
    try {
      await rest.put(Routes.applicationCommands(c.user.id), { body: cmds });
      log.info('stay commands registered');
    } catch (e) { log.error('stay command registration failed', { error: String(e) }); }
  });

  client.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand() || i.commandName !== 'stay') return;
    if (!i.guild) return;
    const { VoicePersist } = getModels();
    const { connectAndStay, startScreenshare, stopScreenshare } = await import('./index.js');
    const sub = i.options.getSubcommand();
    const guildId = i.guild.id;

    // every subcommand except status requires admin (enforced by default perms, double-check)
    if (i.memberPermissions?.has(PermissionFlagsBits.Administrator) === false && sub !== 'status') {
      return void i.reply({ embeds: [errorEmbed('⛔ Administrator permission required.')], ephemeral: true });
    }

    switch (sub) {
      case 'setup': {
        const ch = i.options.getChannel('channel', true) as VoiceChannel;
        const enable = i.options.getBoolean('enable') ?? true;
        // verify bot can connect — never bypass a locked channel
        const perms = ch.permissionsFor(i.guild.members.me!);
        const canConnect = perms?.has(PermissionFlagsBits.Connect);
        const canSpeak = perms?.has(PermissionFlagsBits.Speak);
        if (!canConnect || !canSpeak) {
          return void i.reply({ embeds: [errorEmbed(
            '🔒 Channel Locked',
            `I cannot connect to <#${ch.id}> — missing: ${[!canConnect && 'Connect', !canSpeak && 'Speak'].filter(Boolean).join(', ')}.\nGrant those permissions to my role first. I will not bypass a channel lock.`,
          )], ephemeral: true });
        }
        await VoicePersist.upsert({ guildId, channelId: ch.id, enabled: enable, configuredBy: i.user.id } as never);
        if (enable) {
          const res = await connectAndStay(i.client as never, guildId, ch.id, enable);
          await i.reply({ embeds: [res.ok
            ? successEmbed('📞 AIM STAY Configured', `Channel: <#${ch.id}>\nStatus: connected. I will stay here and reconnect after disconnects/restarts.`)
            : errorEmbed('Setup Saved, Connection Failed', `${res.error}`)], ephemeral: true });
        } else {
          await i.reply({ embeds: [successEmbed('📞 AIM STAY Configured', `Channel: <#${ch.id}>\nPersistence saved but **disabled**. Enable with \`/stay enable\`.`)], ephemeral: true });
        }
        break;
      }
      case 'join': {
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (!cfg) return void i.reply({ embeds: [errorEmbed('Not Configured', 'Run `/stay setup` first.')], ephemeral: true });
        const res = await connectAndStay(i.client as never, guildId, cfg.channelId, cfg.screenshareEnabled);
        await i.reply({ embeds: [res.ok ? successEmbed('📞 Joined', `<#${cfg.channelId}>`) : errorEmbed('Failed', res.error ?? '')], ephemeral: true });
        break;
      }
      case 'leave': {
        const { getVoiceConnection } = await import('@discordjs/voice');
        getVoiceConnection(guildId)?.destroy();
        await VoicePersist.update({ enabled: false, lastStatus: 'disabled' }, { where: { guildId } });
        await i.reply({ embeds: [successEmbed('👋 Left', 'Persistence disabled.')], ephemeral: true });
        break;
      }
      case 'status': {
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (!cfg) return void i.reply({ content: 'Not configured. `/stay setup` first.', ephemeral: true });
        const { getVoiceConnection } = await import('@discordjs/voice');
        const conn = getVoiceConnection(guildId);
        const statusEmoji: Record<string, string> = {
          connected: '🟢', reconnecting: '🟡', channel_missing: '🔴', permission_denied: '🔒', disabled: '⚫',
        };
        await i.reply({ embeds: [brandEmbed({
          title: '📞 AIM STAY Status',
          fields: [
            { name: 'Channel', value: `<#${cfg.channelId}>`, inline: true },
            { name: 'Enabled', value: cfg.enabled ? '✅' : '❌', inline: true },
            { name: 'Connection', value: `${statusEmoji[cfg.lastStatus] ?? '⚪'} ${cfg.lastStatus}`, inline: true },
            { name: 'Screenshare', value: cfg.screenshareEnabled ? '🎥 ON' : '⏹️ OFF', inline: true },
            ...(cfg.lastError ? [{ name: 'Last Error', value: cfg.lastError.slice(0, 500) }] : []),
          ],
        })], ephemeral: true });
        void conn;
        break;
      }
      case 'channel': {
        const ch = i.options.getChannel('channel', true) as VoiceChannel;
        const perms = ch.permissionsFor(i.guild.members.me!);
        if (!perms?.has(PermissionFlagsBits.Connect) || !perms?.has(PermissionFlagsBits.Speak)) {
          return void i.reply({ embeds: [errorEmbed('🔒 Channel Locked', `Missing Connect/Speak for <#${ch.id}>. Grant them first.`)], ephemeral: true });
        }
        await VoicePersist.update({ channelId: ch.id }, { where: { guildId } });
        const res = await connectAndStay(i.client as never, guildId, ch.id, true);
        await i.reply({ embeds: [res.ok ? successEmbed('📞 Channel Changed', `<#${ch.id}>`) : errorEmbed('Failed', res.error ?? '')], ephemeral: true });
        break;
      }
      case 'enable': {
        await VoicePersist.update({ enabled: true }, { where: { guildId } });
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (cfg) {
          const res = await connectAndStay(i.client as never, guildId, cfg.channelId, cfg.screenshareEnabled);
          await i.reply({ embeds: [res.ok ? successEmbed('✅ Enabled', `Connected to <#${cfg.channelId}>`) : errorEmbed('Failed', res.error ?? '')], ephemeral: true });
        }
        break;
      }
      case 'disable': {
        const { getVoiceConnection } = await import('@discordjs/voice');
        getVoiceConnection(guildId)?.destroy();
        await VoicePersist.update({ enabled: false, lastStatus: 'disabled' }, { where: { guildId } });
        await i.reply({ embeds: [successEmbed('⏹️ Disabled')], ephemeral: true });
        break;
      }
      case 'reconnect': {
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (!cfg) return void i.reply({ embeds: [errorEmbed('Not Configured')], ephemeral: true });
        const res = await connectAndStay(i.client as never, guildId, cfg.channelId, cfg.screenshareEnabled);
        await i.reply({ embeds: [res.ok ? successEmbed('🔄 Reconnected') : errorEmbed('Failed', res.error ?? '')], ephemeral: true });
        break;
      }
      case 'screenshare': {
        const mode = i.options.getString('mode', true);
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (!cfg) return void i.reply({ embeds: [errorEmbed('Not Configured', 'Run `/stay setup` first.')], ephemeral: true });
        await VoicePersist.update({ screenshareEnabled: mode === 'on' }, { where: { guildId } });
        if (mode === 'on') {
          const conn = (await import('@discordjs/voice')).getVoiceConnection(guildId);
          if (conn) {
            await startScreenshare(conn, guildId, cfg.channelId);
            await VoicePersist.update({ lastStatus: 'screensharing', lastError: null }, { where: { guildId } });
          }
          await i.reply({ embeds: [successEmbed('🎥 Screenshare Enabled', `Screen sharing started in <#${cfg.channelId}>`)], ephemeral: true });
        } else {
          stopScreenshare(guildId);
          await VoicePersist.update({ lastStatus: 'connected', lastError: null }, { where: { guildId } });
          await i.reply({ embeds: [successEmbed('⏹️ Screenshare Disabled', 'Screen sharing stopped. Voice connection remains.')], ephemeral: true });
        }
        break;
      }
      case 'config': {
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (!cfg) return void i.reply({ content: 'Not configured.', ephemeral: true });
        await i.reply({ embeds: [brandEmbed({
          title: '⚙️ AIM STAY Configuration',
          fields: [
            { name: 'Channel', value: `<#${cfg.channelId}>`, inline: true },
            { name: 'Enabled', value: cfg.enabled ? 'Yes' : 'No', inline: true },
            { name: 'Status', value: cfg.lastStatus, inline: true },
            { name: 'Configured By', value: `<@${cfg.configuredBy}>`, inline: true },
          ],
        })], ephemeral: true });
        break;
      }
    }
  });
}
