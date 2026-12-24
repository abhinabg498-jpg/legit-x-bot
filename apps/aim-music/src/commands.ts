// language: TypeScript, bot: AIM MUSIC — commands (DisTube player, no Lavalink)
import { Client, ChatInputCommandInteraction, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, GuildMember } from 'discord.js';
import { DisTube, Queue } from 'distube';
import { getModels, brandEmbed, successEmbed, errorEmbed, createLogger } from '@legitx/shared';

const log = createLogger('music-cmds');

/** Raw command builders (for one-shot REST registration without a live client). */
export function buildMusicCommandData() {
  return [
    new SlashCommandBuilder().setName('play').setDescription('Play a track or playlist (URL or search)')
      .addStringOption((o) => o.setName('query').setDescription('Song name or URL').setRequired(true)),
    new SlashCommandBuilder().setName('search').setDescription('Search YouTube and pick a result')
      .addStringOption((o) => o.setName('query').setDescription('Search term').setRequired(true)),
    new SlashCommandBuilder().setName('pause').setDescription('Pause playback'),
    new SlashCommandBuilder().setName('resume').setDescription('Resume playback'),
    new SlashCommandBuilder().setName('skip').setDescription('Skip the current track'),
    new SlashCommandBuilder().setName('previous').setDescription('Play the previous track'),
    new SlashCommandBuilder().setName('stop').setDescription('Stop and clear the queue'),
    new SlashCommandBuilder().setName('queue').setDescription('Show the queue'),
    new SlashCommandBuilder().setName('nowplaying').setDescription('Show the current track'),
    new SlashCommandBuilder().setName('clear').setDescription('Clear the queue'),
    new SlashCommandBuilder().setName('shuffle').setDescription('Shuffle the queue'),
    new SlashCommandBuilder().setName('loop').setDescription('Toggle loop (off / track / queue)')
      .addStringOption((o) => o.setName('mode').setDescription('Loop mode').addChoices(
        { name: 'off', value: 'off' }, { name: 'track', value: 'track' }, { name: 'queue', value: 'queue' })),
    new SlashCommandBuilder().setName('volume').setDescription('Set volume (0-150)')
      .addIntegerOption((o) => o.setName('percent').setDescription('Volume %').setRequired(true).setMinValue(0).setMaxValue(150)),
    new SlashCommandBuilder().setName('seek').setDescription('Seek to a position (mm:ss or seconds)')
      .addStringOption((o) => o.setName('time').setDescription('e.g. 1:23 or 83').setRequired(true)),
    new SlashCommandBuilder().setName('remove').setDescription('Remove a queue item by position')
      .addIntegerOption((o) => o.setName('position').setDescription('Queue position').setRequired(true).setMinValue(1)),
    new SlashCommandBuilder().setName('autoplay').setDescription('Toggle autoplay of related tracks')
      .addBooleanOption((o) => o.setName('enabled').setDescription('Enabled').setRequired(true)),
    new SlashCommandBuilder().setName('247').setDescription('Toggle 24/7 voice stay'),
      new SlashCommandBuilder().setName('favorite').setDescription('Favorite the current track'),
    new SlashCommandBuilder().setName('playlist').setDescription('List your favorites'),
    new SlashCommandBuilder().setName('dj').setDescription('Set the DJ role (only DJ can control music)')
      .addRoleOption((o) => o.setName('role').setDescription('DJ role').setRequired(true)),
    new SlashCommandBuilder().setName('filter').setDescription('Audio filters')
      .addStringOption((o) => o.setName('filter').setDescription('Filter').addChoices(
        { name: 'bassboost', value: 'bassboost' }, { name: 'nightcore', value: 'nightcore' },
        { name: 'vaporwave', value: 'vaporwave' }, { name: 'off', value: 'off' })),
    new SlashCommandBuilder().setName('settings').setDescription('Music settings for this server'),
    new SlashCommandBuilder().setName('help').setDescription('Music bot help'),
  ].map((c) => c.toJSON());
}

type Cmd = { data: unknown; execute: (i: ChatInputCommandInteraction, dt: DisTube) => Promise<void> };

function q(dt: DisTube, guildId: string): Queue | undefined {
  return dt.getQueue(guildId);
}

function needVoice(i: ChatInputCommandInteraction): GuildMember | null {
  const m = i.member as GuildMember | null;
  if (!m?.voice?.channelId) return null;
  return m;
}

async function joinAndPlay(i: ChatInputCommandInteraction, dt: DisTube, query: string) {
  const member = needVoice(i);
  if (!member) return void i.reply({ embeds: [errorEmbed('Join a Voice Channel', 'You need to be in a voice channel first.')], ephemeral: true });
  await i.deferReply();
  try {
    await dt.play(member.voice.channel!, query, { member: i.member as GuildMember, textChannel: i.channel as never });
    const queue = q(dt, i.guildId!);
    const song = queue?.songs[0];
    await i.editReply({ embeds: [successEmbed('🎵 Added to queue', song ? `[${song.name}](${song.url})` : 'Playing')] });
  } catch (e) {
    log.error('play failed', { error: String(e) });
    await i.editReply({ embeds: [errorEmbed('Playback failed', String(e).slice(0, 200))] }).catch(() => null);
  }
}

function registerDefs(cmds: Cmd[]): Cmd[] { return cmds; }

const cmds: Cmd[] = registerDefs([
  { data: null, execute: async (i, dt) => { await joinAndPlay(i, dt, i.options.getString('query', true)); } },
  { data: null, execute: async (i, dt) => {
    const query = i.options.getString('query', true);
    await i.deferReply();
    const results = await dt.search(query).catch(() => []);
    if (!results.length) return void i.editReply({ embeds: [errorEmbed('No results', `Nothing found for "${query}"`)] });
    const lines = results.slice(0, 10).map((v: { name?: string; url: string; formattedDuration?: string }, n: number) =>
      `**${n + 1}.** [${v.name ?? 'Unknown'}](${v.url}) \`${v.formattedDuration ?? ''}\``);
    await i.editReply({ embeds: [brandEmbed({ title: '🔎 Results', description: lines.join('\n') })] });
  } },
  { data: null, execute: async (i, dt) => { const queue = q(dt, i.guildId!); if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true }); queue.pause(); await i.reply({ embeds: [successEmbed('⏸ Paused')] }); } },
  { data: null, execute: async (i, dt) => { const queue = q(dt, i.guildId!); if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true }); queue.resume(); await i.reply({ embeds: [successEmbed('▶ Resumed')] }); } },
  { data: null, execute: async (i, dt) => { const queue = q(dt, i.guildId!); if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true }); try { await queue.skip(); await i.reply({ embeds: [successEmbed('⏭ Skipped')] }); } catch { await i.reply({ content: 'Nothing to skip to.', ephemeral: true }); } } },
  { data: null, execute: async (i, dt) => { const queue = q(dt, i.guildId!); if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true }); try { await queue.previous(); await i.reply({ embeds: [successEmbed('⏮ Previous')] }); } catch { await i.reply({ content: 'No previous track.', ephemeral: true }); } } },
  { data: null, execute: async (i, dt) => { const queue = q(dt, i.guildId!); if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true }); queue.stop(); await i.reply({ embeds: [successEmbed('⏹ Stopped')] }); } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    if (!queue || !queue.songs.length) return void i.reply({ content: 'Queue is empty.', ephemeral: true });
    const songs = queue.songs.slice(0, 15).map((s, n) =>
      `**${n + 1}.** [${s.name ?? 'Unknown'}](${s.url ?? ''}) \`${s.formattedDuration ?? ''}\` ${(s as unknown as { user?: { id: string } }).user ? `<@${(s as unknown as { user: { id: string } }).user.id}>` : ''}`);
    await i.reply({ embeds: [brandEmbed({ title: `📋 Queue — ${queue.songs.length} track(s)`, description: songs.join('\n') })] });
  } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    const song = queue?.songs[0];
    if (!song) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const em = brandEmbed({
      title: '🎵 Now Playing',
      description: `[${song.name}](${song.url})`,
      thumbnail: { url: song.thumbnail ?? undefined },
      fields: [
        { name: 'Author', value: song.uploader?.name ?? '—', inline: true },
        { name: 'Duration', value: song.formattedDuration ?? '—', inline: true },
        { name: 'Requested by', value: song.user ? `<@${song.user.id}>` : '—', inline: true },
      ],
    });
    await i.reply({ embeds: [em] });
  } },
  { data: null, execute: async (i, dt) => { const queue = q(dt, i.guildId!); if (!queue) return void i.reply({ content: 'Queue is empty.', ephemeral: true }); const n = queue.songs.length; queue.songs = [] as never; await i.reply({ embeds: [successEmbed('🗑 Queue Cleared', `${n - 1} track(s) removed`)] }); } },
  { data: null, execute: async (i, dt) => { const queue = q(dt, i.guildId!); if (!queue) return void i.reply({ content: 'Queue is empty.', ephemeral: true }); queue.shuffle(); await i.reply({ embeds: [successEmbed('🔀 Shuffled')] }); } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const mode = i.options.getString('mode');
    if (mode === 'off') { queue.setRepeatMode(0); await i.reply({ content: '🔁 Loop: off', ephemeral: true }); }
    else if (mode === 'queue') { queue.setRepeatMode(2); await i.reply({ content: '🔁 Loop: queue', ephemeral: true }); }
    else { queue.setRepeatMode(1); await i.reply({ content: '🔁 Loop: track', ephemeral: true }); }
  } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const vol = i.options.getInteger('percent', true);
    await queue.setVolume(vol);
    const { MusicSettings } = getModels();
    await MusicSettings.upsert({ guildId: i.guildId!, defaultVolume: vol } as never);
    await i.reply({ embeds: [successEmbed('🔊 Volume', `Set to ${vol}%`)] });
  } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const t = i.options.getString('time', true);
    const parts = t.split(':').map(Number);
    const secs = parts.length === 2 ? parts[0] * 60 + parts[1] : parts[0];
    await queue.seek(Number.isFinite(secs) ? secs : 0);
    await i.reply({ embeds: [successEmbed('⏩ Seeked', t)] });
  } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    if (!queue || queue.songs.length < 2) return void i.reply({ content: 'Nothing to remove.', ephemeral: true });
    const pos = i.options.getInteger('position', true);
    if (pos >= queue.songs.length) return void i.reply({ content: 'Invalid position.', ephemeral: true });
    const removed = queue.songs.splice(pos, 1)[0];
    await i.reply({ embeds: [successEmbed('🗑 Removed', removed?.name ?? '')] });
  } },
  { data: null, execute: async (i, dt) => {
    const enabled = i.options.getBoolean('enabled', true);
    const { MusicSettings } = getModels();
    await MusicSettings.upsert({ guildId: i.guildId!, autoplay: enabled } as never);
    const queue = q(dt, i.guildId!);
    if (queue) await dt.toggleAutoplay(i.channel as never);
    await i.reply({ embeds: [successEmbed('♾ Autoplay', enabled ? 'Enabled — related tracks play when the queue drains.' : 'Disabled.')] });
  } },
  { data: null, execute: async (i, dt) => {
    const { MusicSettings } = getModels();
    const cur = await MusicSettings.findOne({ where: { guildId: i.guildId! } });
    const next = !cur?.stay247;
    await MusicSettings.upsert({ guildId: i.guildId!, stay247: next } as never);
    const queue = q(dt, i.guildId!);
    if (queue && !next) { /* leave happens on idle */ }
    await i.reply({ embeds: [successEmbed('📌 24/7 Mode', next ? 'On — I will stay in voice even when idle.' : 'Off.')] });
  } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    const song = queue?.songs[0];
    if (!song) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const { Favorite } = getModels();
    await Favorite.create({ userId: i.user.id, guildId: i.guildId!, title: song.name ?? '', uri: song.url });
    await i.reply({ embeds: [successEmbed('❤ Saved', song.name ?? '')] });
  } },
  { data: null, execute: async (i) => {
    const { Favorite } = getModels();
    const favs = await Favorite.findAll({ where: { userId: i.user.id }, limit: 25 });
    if (!favs.length) return void i.reply({ content: 'No favorites yet. Use /favorite while a track plays.', ephemeral: true });
    const lines = favs.map((f: { title: string; uri: string }, n: number) => `**${n + 1}.** [${f.title}](${f.uri})`);
    await i.reply({ embeds: [brandEmbed({ title: '❤ Your Favorites', description: lines.join('\n') })] });
  } },
  { data: null, execute: async (i) => {
    const role = i.options.getRole('role', true);
    const { MusicSettings } = getModels();
    await MusicSettings.upsert({ guildId: i.guildId!, djRoleId: role.id } as never);
    await i.reply({ embeds: [successEmbed('🎙 DJ Role', `Set to <@&${role.id}>`)] });
  } },
  { data: null, execute: async (i, dt) => {
    const queue = q(dt, i.guildId!);
    if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const f = i.options.getString('filter', true);
    if (f === 'off') { queue.filters.clear(); await i.reply({ content: 'Filters off.', ephemeral: true }); }
    else {
      if (queue.filters.has(f)) { queue.filters.remove(f); await i.reply({ embeds: [successEmbed('🎛 Filter', `${f} off`)] }); }
      else { queue.filters.add(f); await i.reply({ embeds: [successEmbed('🎛 Filter', `${f} on`)] }); }
    }
  } },
  { data: null, execute: async (i) => {
    const { MusicSettings } = getModels();
    const s = await MusicSettings.findOne({ where: { guildId: i.guildId! } });
    await i.reply({ embeds: [brandEmbed({
      title: '⚙ Music Settings',
      description: [
        `Default volume: **${s?.defaultVolume ?? 60}%**`,
        `Autoplay: **${s?.autoplay ? 'on' : 'off'}**`,
        `24/7: **${s?.stay247 ? 'on' : 'off'}**`,
        `DJ role: ${s?.djRoleId ? `<@&${s.djRoleId}>` : '—'}`,
        `Max queue length: **${s?.maxQueueLength ?? 200}**`,
      ].join('\n'),
    })] });
  } },
  { data: null, execute: async (i) => {
    await i.reply({ embeds: [brandEmbed({
      title: '🎧 AIM MUSIC — Commands',
      description: '`/play` `/search` `/pause` `/resume` `/skip` `/previous` `/stop` `/queue` `/nowplaying` `/clear` `/shuffle` `/loop` `/volume` `/seek` `/remove` `/autoplay` `/247` `/favorite` `/playlist` `/dj` `/filter` `/settings`',
    })] });
  } },
].map((c, idx) => c as Cmd));

/** Wire command handlers + registration onto a live client. */
export function registerMusicCommands(client: Client, dt: DisTube): void {
  client.once('ready', async (c) => {
    const { REST, Routes } = await import('discord.js');
    const rest = new REST().setToken(c.token!);
    try {
      await rest.put(Routes.applicationCommands(c.user.id), { body: buildMusicCommandData() });
      log.info(`registered ${buildMusicCommandData().length} music commands`);
    } catch (e) { log.error('music command registration failed', { error: String(e) }); }
  });

  client.on('GuildCreate', async (guild) => {
    try {
      const { REST, Routes } = await import('discord.js');
      const rest = new REST().setToken(guild.client.token!);
      await rest.put(Routes.applicationGuildCommands(guild.client.user!.id, guild.id), { body: buildMusicCommandData() });
      log.info(`music commands registered for guild ${guild.name}`);
    } catch (e) { log.warn('guild music registration failed', { error: String(e) }); }
  });

  client.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand()) return;
    const cmd = cmds.find((c, idx) => ((buildMusicCommandData()[idx] as { name?: string })?.name) === i.commandName);
    if (!cmd) return;
    try {
      await cmd.execute(i, dt);
    } catch (e) {
      log.error(`/music ${i.commandName} failed`, { error: String(e) });
      const msg = { content: '⚠️ Music command failed.', ephemeral: true } as const;
      if (i.deferred || i.replied) await i.editReply({ content: msg.content }).catch(() => null);
      else await i.reply(msg).catch(() => null);
    }
  });
}
