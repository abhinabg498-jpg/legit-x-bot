// language: TypeScript, bot: AIM MUSIC — commands (all 24+)
import { Client, ChatInputCommandInteraction, SlashCommandBuilder, PermissionFlagsBits, TextChannel, EmbedBuilder } from 'discord.js';
import { LavalinkManager, Player } from 'lavalink-client';
import { getModels, brandEmbed, successEmbed, errorEmbed, BRAND, createLogger } from '@legitx/shared';
import { fmtDuration, progressBar, QueueManager } from './queue.js';

const log = createLogger('music-cmds');

type Cmd = { data: any; execute: (i: ChatInputCommandInteraction, player: Player | null) => Promise<void> };
function getAnyPlayer(lavalink: LavalinkManager, guildId: string): any { return getAnyPlayer(getL(), guildId); }

function getPlayer(lavalink: LavalinkManager, guildId: string): Player | null {
  return (getL() as unknown as { getPlayer: (g: string) => Player | null }).getPlayer(guildId) ?? null;
}

async function ensurePlayer(interaction: ChatInputCommandInteraction, lavalink: LavalinkManager): Promise<Player | null> {
  if (!interaction.guild || !interaction.member) return null;
  const voiceChannelId = (interaction.member as { voice?: { channelId?: string } }).voice?.channelId;
  if (!voiceChannelId) {
    await interaction.reply({ embeds: [errorEmbed('Join a Voice Channel', 'You need to be in a voice channel first.')], ephemeral: true });
    return null;
  }
  const player = (getL() as unknown as { createPlayer: (o: unknown) => Player }).createPlayer({ guildId: interaction.guild.id });
  if (!player.connected) {
    await (player as unknown as { connect: (o: unknown) => Promise<void> }).connect({ voiceChannelId, deafened: true });
  }
  return player;
}

const musicTracker = new Map<string, TextChannel | null>();

/** Raw command builders (for one-shot REST registration without a live client). */
export function buildMusicCommandData() {
  return cmds.map((c) => c.data.toJSON());
}

// set by registerMusicCommands; execute closures read it at interaction time
let lavalinkRef: LavalinkManager | null = null;
const getL = () => lavalinkRef as LavalinkManager;

const cmds: Cmd[] = [
    {
      data: new SlashCommandBuilder().setName('play').setDescription('Play a track or playlist (URL or search)')
        .addStringOption((o) => o.setName('query').setDescription('Song name or URL').setRequired(true)),
      execute: async (interaction) => {
        await interaction.deferReply();
        const query = interaction.options.getString('query', true);
        const player = await ensurePlayer(interaction, lavalinkRef);
        if (!player) return;

        const res: any = await (getL().nodeManager.getNode('main') as unknown as { search: (q: string, u: unknown) => Promise<any> }).search(query, interaction.user).catch(() => null);
        if (!res || res.loadType === 'empty') {
          return void interaction.editReply({ content: '❌ No results found.' });
        }
        const { MusicSettings } = getModels();
        const settings = await MusicSettings.findOne({ where: { guildId: interaction.guild!.id } });
        const maxQueue = settings?.maxQueueLength ?? 200;

        if (res.loadType === 'playlist') {
          const tracks = res.tracks.slice(0, maxQueue - player.queue.tracks.length);
          player.queue.add(tracks);
          await interaction.editReply({ embeds: [brandEmbed({
            title: '📃 Playlist Queued',
            description: `**${res.playlistName}** — ${tracks.length} tracks added`,
            footer: { text: `Position in queue: ${player.queue.tracks.length - tracks.length + 1}` },
          })] });
        } else {
          const track = res.tracks[0];
          player.queue.add(track);
          await interaction.editReply({ embeds: [brandEmbed({
            title: '➕ Queued',
            description: `[${track.info.title}](${track.info.uri})`,
            thumbnail: { url: track.info.artworkUrl ?? undefined },
            fields: [
              { name: 'Duration', value: fmtDuration(track.info.duration), inline: true },
              { name: 'Position', value: `${player.queue.tracks.length}`, inline: true },
              { name: 'Author', value: track.info.author ?? '—', inline: true },
            ],
          })] });
        }
        if (!player.playing) await player.play({ paused: false });
        await QueueManager.persist(interaction.guild!.id, player);
      },
    },
    {
      data: new SlashCommandBuilder().setName('search').setDescription('Search for tracks')
        .addStringOption((o) => o.setName('query').setDescription('Search').setRequired(true)),
      execute: async (interaction) => {
        await interaction.deferReply();
        const res: any = await (getL().nodeManager.getNode('main') as unknown as { search: (q: string, u: unknown) => Promise<any> }).search(interaction.options.getString('query', true), interaction.user).catch(() => null);
        if (!res || !res.tracks.length) return void interaction.editReply({ content: '❌ No results.' });
        const top = res.tracks.slice(0, 10);
        await interaction.editReply({ embeds: [brandEmbed({
          title: '🔍 Search Results',
          description: top.map((t, i) => `**${i + 1}.** [${t.info.title}](${t.info.uri}) — \`${fmtDuration(t.info.duration)}\``).join('\n'),
          footer: { text: 'Use /play with the URL to play' },
        })] });
      },
    },
    { data: new SlashCommandBuilder().setName('pause').setDescription('Pause playback'), execute: async (i) => { const p = getAnyPlayer(getL(), i.guildId!); if (!p?.playing) return void i.reply({ content: 'Nothing is playing.', ephemeral: true }); await p.pause(); await i.reply({ embeds: [successEmbed('⏸️ Paused')] }); } },
    { data: new SlashCommandBuilder().setName('resume').setDescription('Resume playback'), execute: async (i) => { const p = getAnyPlayer(getL(), i.guildId!); if (!p?.paused) return void i.reply({ content: 'Not paused.', ephemeral: true }); await p.resume(); await i.reply({ embeds: [successEmbed('▶️ Resumed')] }); } },
    { data: new SlashCommandBuilder().setName('skip').setDescription('Skip the current track'), execute: async (i) => { const p = getAnyPlayer(getL(), i.guildId!); if (!p) return void i.reply({ content: 'Nothing playing.', ephemeral: true }); await p.skip(); await i.reply({ embeds: [successEmbed('⏭️ Skipped')] }); } },
    {
      data: new SlashCommandBuilder().setName('previous').setDescription('Play the previous track'),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p?.queue.previous.length) return void i.reply({ content: 'No previous track.', ephemeral: true });
        const prev = p.queue.previous[p.queue.previous.length - 1];
        p.queue.splice(0, 0, prev);
        await p.skip();
        await i.reply({ embeds: [successEmbed('⏮️ Playing Previous', prev.info.title)] });
      },
    },
    { data: new SlashCommandBuilder().setName('stop').setDescription('Stop and clear the queue'), execute: async (i) => { const p = getAnyPlayer(getL(), i.guildId!); if (!p) return void i.reply({ content: 'Nothing playing.', ephemeral: true }); await (p as unknown as { stopPlaying: () => Promise<void> }).stopPlaying(); (p.queue as unknown as { tracks: unknown[] }).tracks.length = 0; await i.reply({ embeds: [successEmbed('⏹️ Stopped')] }); } },
    {
      data: new SlashCommandBuilder().setName('queue').setDescription('Show the queue'),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p || (!p.queue.current && !p.queue.tracks.length)) return void i.reply({ content: 'Queue is empty.', ephemeral: true });
        const current = p.queue.current;
        const upNext = (p.queue.tracks as unknown[]).slice(0, 10) as { info: { title: string; uri: string; duration: number } }[];
        const em = brandEmbed({
          title: '📃 Queue',
          fields: [
            ...(current ? [{ name: 'Now Playing', value: `[${current.info.title}](${current.info.uri})\n${progressBar(p.position, current.info.duration)} \`${fmtDuration(p.position)} / ${fmtDuration(current.info.duration)}\`` }] : []),
            { name: `Up Next (${p.queue.tracks.length})`, value: upNext.map((t, ix) => `**${ix + 1}.** [${t.info.title}](${t.info.uri}) \`${fmtDuration(t.info.duration)}\``).join('\n') || '*empty*' },
          ],
          footer: { text: `Total duration: ${fmtDuration((p.queue.tracks as unknown as { duration: number }[]).reduce((a, t) => a + t.duration, 0))}` },
        });
        await i.reply({ embeds: [em] });
      },
    },
    { data: new SlashCommandBuilder().setName('clear').setDescription('Clear the queue'), execute: async (i) => { const p = getAnyPlayer(getL(), i.guildId!); if (!p) return; const n = p.queue.tracks.length; p.queue.tracks.length = 0;; await i.reply({ embeds: [successEmbed('🧹 Queue Cleared', `${n} tracks removed`)] }); } },
    {
      data: new SlashCommandBuilder().setName('shuffle').setDescription('Shuffle the queue'),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p || p.queue.tracks.length < 2) return void i.reply({ content: 'Not enough tracks to shuffle.', ephemeral: true });
        (p.queue.tracks as unknown[]).sort(() => Math.random() - 0.5);
        await i.reply({ embeds: [successEmbed('🔀 Queue Shuffled', `${p.queue.tracks.length} tracks`)] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('loop').setDescription('Set loop mode')
        .addStringOption((o) => o.setName('mode').setDescription('Loop mode').setRequired(true)
          .addChoices({ name: 'off', value: 'off' }, { name: 'track', value: 'track' }, { name: 'queue', value: 'queue' })),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
        const mode = i.options.getString('mode', true);
        p.setRepeatMode(mode as 'off' | 'track' | 'queue');
        await i.reply({ embeds: [successEmbed('🔁 Loop', `Mode: **${mode}**`)] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('volume').setDescription('Set volume (1-150)')
        .addIntegerOption((o) => o.setName('level').setDescription('Volume').setRequired(true).setMinValue(1).setMaxValue(150)),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
        const level = i.options.getInteger('level', true);
        await p.setVolume(level);
        await i.reply({ embeds: [successEmbed('🔊 Volume', `**${level}%**`)] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('seek').setDescription('Seek to a position')
        .addStringOption((o) => o.setName('time').setDescription('mm:ss or hh:mm:ss').setRequired(true)),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p?.queue.current) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
        const parts = i.options.getString('time', true).split(':').map(Number).reverse();
        const ms = (parts[0] || 0) * 1000 + (parts[1] || 0) * 60000 + (parts[2] || 0) * 3600000;
        if (ms > p.queue.current.info.duration) return void i.reply({ content: 'Beyond track duration.', ephemeral: true });
        await p.seek(ms);
        await i.reply({ embeds: [successEmbed('⏩ Seeked', fmtDuration(ms))] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('nowplaying').setDescription('Show the current track'),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p?.queue.current) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
        const t = p.queue.current;
        await i.reply({ embeds: [brandEmbed({
          title: '🎵 Now Playing',
          description: `[${t.info.title}](${t.info.uri})`,
          thumbnail: { url: t.artworkUrl ?? undefined },
          fields: [
            { name: 'Author', value: t.author ?? '—', inline: true },
            { name: 'Requester', value: t.requester ? `<@${(t.requester as { id: string }).id}>` : '—', inline: true },
            { name: 'Progress', value: `${progressBar(p.position, t.duration)}\n\`${fmtDuration(p.position)} / ${fmtDuration(t.info.duration)}\``, inline: false },
          ],
        })] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('autoplay').setDescription('Toggle autoplay (similar tracks when queue ends)')
        .addBooleanOption((o) => o.setName('state').setDescription('On/off').setRequired(true)),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        const state = i.options.getBoolean('state', true);
        if (p) (p as unknown as { setAutoPlay: (b: boolean) => void }).setAutoPlay(state);
        const { MusicSettings } = getModels();
        await MusicSettings.upsert({ guildId: i.guildId!, autoplay: state } as never);
        await i.reply({ embeds: [successEmbed('▶️ Autoplay', state ? 'Enabled — similar tracks play when the queue ends.' : 'Disabled.')] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('lyrics').setDescription('Get lyrics for the current track'),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p?.queue.current) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
        await i.deferReply();
        // lyrics require a provider plugin (getL() lyrics plugin or external API)
        const title = p.queue.current.info.title;
        try {
          const { lyrics } = (p as unknown as { lyrics?: () => Promise<{ text?: string } | null> });
          const res = typeof lyrics === 'function' ? await lyrics.call(p) : null;
          if (!res?.text) throw new Error('no provider');
          await i.editReply({ embeds: [brandEmbed({ title: `🎤 Lyrics — ${title}`, description: res.text.slice(0, 4000) })] });
        } catch {
          await i.editReply({ content: `⚠️ Lyrics unavailable. Enable the getL() lyrics plugin (see infra/README.md) or configure a lyrics provider. Searching: "${title}"` });
        }
      },
    },
    {
      data: new SlashCommandBuilder().setName('playlist').setDescription('Manage playlists')
        .addSubcommand((s) => s.setName('create').setDescription('Create a playlist').addStringOption((o) => o.setName('name').setDescription('Name').setRequired(true)))
        .addSubcommand((s) => s.setName('add').setDescription('Add current track to a playlist').addStringOption((o) => o.setName('name').setDescription('Playlist').setRequired(true)))
        .addSubcommand((s) => s.setName('play').setDescription('Play a saved playlist').addStringOption((o) => o.setName('name').setDescription('Playlist').setRequired(true)))
        .addSubcommand((s) => s.setName('list').setDescription('List your playlists'))
        .addSubcommand((s) => s.setName('delete').setDescription('Delete a playlist').addStringOption((o) => o.setName('name').setDescription('Playlist').setRequired(true))),
      execute: async (interaction) => {
        const { Playlist, PlaylistItem } = getModels();
        const sub = interaction.options.getSubcommand();
        const name = interaction.options.getString('name');
        if (sub === 'list') {
          const lists = await Playlist.findAll({ where: { userId: interaction.user.id } });
          return void interaction.reply({ content: lists.length ? lists.map((l) => `🎵 **${l.name}**`).join('\n') : 'No playlists. Create one with `/playlist create`.', ephemeral: true });
        }
        if (!name) return void interaction.reply({ content: 'Playlist name required.', ephemeral: true });
        if (sub === 'create') {
          const [pl] = await Playlist.findOrCreate({ where: { userId: interaction.user.id, name }, defaults: { guildId: interaction.guildId } });
          await interaction.reply({ embeds: [successEmbed('✅ Playlist Created', pl.name)] });
        } else if (sub === 'delete') {
          const pl = await Playlist.findOne({ where: { userId: interaction.user.id, name } });
          if (!pl) return void interaction.reply({ content: 'Not found.', ephemeral: true });
          await PlaylistItem.destroy({ where: { playlistId: pl.id } });
          await pl.destroy();
          await interaction.reply({ embeds: [successEmbed('🗑️ Playlist Deleted', name)] });
        } else if (sub === 'add') {
          const p = getAnyPlayer(getL(), interaction.guildId!);
          if (!p?.queue.current) return void interaction.reply({ content: 'Nothing playing to add.', ephemeral: true });
          const pl = await Playlist.findOne({ where: { userId: interaction.user.id, name } });
          if (!pl) return void interaction.reply({ content: 'Playlist not found.', ephemeral: true });
          const t = p.queue.current;
          const pos = await PlaylistItem.count({ where: { playlistId: pl.id } });
          await PlaylistItem.create({ playlistId: pl.id, title: t.info.title, uri: t.uri, identifier: t.info.identifier ?? null, durationMs: t.info.duration, addedBy: interaction.user.id, position: pos });
          await interaction.reply({ embeds: [successEmbed('➕ Added to Playlist', `${t.info.title} → **${name}**`)] });
        } else if (sub === 'play') {
          const player = await ensurePlayer(interaction, lavalinkRef);
          if (!player) return;
          const pl = await Playlist.findOne({ where: { userId: interaction.user.id, name } });
          if (!pl) return void interaction.reply({ content: 'Playlist not found.', ephemeral: true });
          const items = await PlaylistItem.findAll({ where: { playlistId: pl.id }, order: [['position', 'ASC']] });
          if (!items.length) return void interaction.reply({ content: 'Playlist is empty.', ephemeral: true });
          await interaction.deferReply();
          const results = await Promise.all(items.map((it) => (getL().nodeManager.getNode('main') as any).search(it.uri, interaction.user).catch(() => null)));
          const tracks = results.filter((r) => r && r.tracks.length).flatMap((r) => r!.tracks.slice(0, 1));
          player.queue.add(tracks);
          if (!player.playing) await player.play({ paused: false });
          await interaction.editReply({ embeds: [successEmbed('📃 Playlist Queued', `${name} — ${tracks.length} tracks`)] });
        }
      },
    },
    {
      data: new SlashCommandBuilder().setName('favorite').setDescription('Save the current track as a favorite'),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p?.queue.current) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
        const { Favorite } = getModels();
        const t = p.queue.current;
        await Favorite.create({ userId: i.user.id, guildId: i.guildId!, title: t.info.title, uri: t.uri });
        await i.reply({ embeds: [successEmbed('❤️ Favorite Saved', t.info.title)] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('remove').setDescription('Remove a track from the queue')
        .addIntegerOption((o) => o.setName('position').setDescription('Queue position').setRequired(true).setMinValue(1)),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p) return;
        const pos = i.options.getInteger('position', true);
        const tracks = p.queue.tracks as unknown[];
        if (pos > tracks.length) return void i.reply({ content: 'Invalid position.', ephemeral: true });
        const removed = tracks.splice(pos - 1, 1)[0] as { info: { title: string } };
        await i.reply({ embeds: [successEmbed('🗑️ Removed', removed.info.title)] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('move').setDescription('Move a track in the queue')
        .addIntegerOption((o) => o.setName('from').setDescription('From position').setRequired(true).setMinValue(1))
        .addIntegerOption((o) => o.setName('to').setDescription('To position').setRequired(true).setMinValue(1)),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p) return;
        const from = i.options.getInteger('from', true) - 1;
        const to = i.options.getInteger('to', true) - 1;
        const tracks = p.queue.tracks as unknown[];
        if (from >= tracks.length || to >= tracks.length) return void i.reply({ content: 'Invalid position.', ephemeral: true });
        const [moved] = tracks.splice(from, 1);
        tracks.splice(to, 0, moved);
        await i.reply({ embeds: [successEmbed('↕️ Moved', `Position ${from + 1} → ${to + 1}`)] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('247').setDescription('Toggle 24/7 mode (bot stays in voice)')
        .addBooleanOption((o) => o.setName('state').setDescription('On/off').setRequired(true)),
      execute: async (i) => {
        const { MusicSettings } = getModels();
        const state = i.options.getBoolean('state', true);
        await MusicSettings.upsert({ guildId: i.guildId!, stay247: state } as never);
        await i.reply({ embeds: [successEmbed('♾️ 24/7 Mode', state ? 'Enabled — I will stay connected (and reconnect after restarts when someone plays).' : 'Disabled.')] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('dj').setDescription('DJ mode settings')
        .addSubcommand((s) => s.setName('enable').setDescription('Enable DJ mode — only DJ role can control music'))
        .addSubcommand((s) => s.setName('disable').setDescription('Disable DJ mode'))
        .addSubcommand((s) => s.setName('setrole').setDescription('Set the DJ role').addRoleOption((o) => o.setName('role').setDescription('DJ role').setRequired(true)))
        .addSubcommand((s) => s.setName('setchannel').setDescription('Restrict requests to a channel').addChannelOption((o) => o.setName('channel').setDescription('Request channel').setRequired(true))),
      execute: async (i) => {
        const { MusicSettings } = getModels();
        const sub = i.options.getSubcommand();
        if (sub === 'enable' || sub === 'disable') {
          await MusicSettings.upsert({ guildId: i.guildId!, djMode: sub === 'enable' } as never);
          await i.reply({ embeds: [successEmbed('🎧 DJ Mode', sub === 'enable' ? 'Enabled' : 'Disabled')] });
        } else if (sub === 'setrole') {
          const role = i.options.getRole('role', true);
          await MusicSettings.upsert({ guildId: i.guildId!, djRoleId: role.id, djMode: true } as never);
          await i.reply({ embeds: [successEmbed('🎧 DJ Role Set', `<@&${role.id}> — DJ mode enabled`)] });
        } else {
          const ch = i.options.getChannel('channel', true);
          await MusicSettings.upsert({ guildId: i.guildId!, requestChannelId: ch.id } as never);
          await i.reply({ embeds: [successEmbed('🎧 Request Channel Set', `<#${ch.id}>`)] });
        }
      },
    },
    {
      data: new SlashCommandBuilder().setName('filter').setDescription('Audio filters')
        .addStringOption((o) => o.setName('filter').setDescription('Filter').setRequired(true)
          .addChoices({ name: 'nightcore', value: 'nightcore' }, { name: 'vaporwave', value: 'vaporwave' }, { name: 'bassboost', value: 'bassboost' }, { name: 'reset', value: 'reset' })),
      execute: async (i) => {
        const p = getAnyPlayer(getL(), i.guildId!);
        if (!p) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
        const f = i.options.getString('filter', true);
        if (f === 'reset') p.filters.clear();
        else if (f === 'nightcore') p.filters.setTimes({ rate: 1.15 });
        else if (f === 'vaporwave') p.filters.setTimes({ rate: 0.85 });
        else if (f === 'bassboost') p.filters.setEqualizer(Array.from({ length: 6 }, (_, i) => ({ band: i, gain: 0.5 })));
        await p.filters.updateFilters();
        await i.reply({ embeds: [successEmbed('🎚️ Filter', f)] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('settings').setDescription('Music settings for this server'),
      execute: async (i) => {
        const { MusicSettings } = getModels();
        const s = await MusicSettings.findOne({ where: { guildId: i.guildId } });
        await i.reply({ embeds: [brandEmbed({
          title: '⚙️ Music Settings',
          fields: [
            { name: 'Default Volume', value: `${s?.defaultVolume ?? 60}%`, inline: true },
            { name: 'DJ Mode', value: s?.djMode ? `On (<@&${s.djRoleId}>)` : 'Off', inline: true },
            { name: 'Autoplay', value: s?.autoplay ? 'On' : 'Off', inline: true },
            { name: '24/7', value: s?.stay247 ? 'On' : 'Off', inline: true },
            { name: 'Max Queue', value: String(s?.maxQueueLength ?? 200), inline: true },
            { name: 'Request Channel', value: s?.requestChannelId ? `<#${s.requestChannelId}>` : 'Any', inline: true },
          ],
        })] });
      },
    },
    {
      data: new SlashCommandBuilder().setName('help').setDescription('AIM MUSIC help'),
      execute: async (i) => {
        await i.reply({ embeds: [brandEmbed({
          title: '🎧 AIM MUSIC — Commands',
          description:
            '`/play` `/search` `/pause` `/resume` `/skip` `/previous` `/stop` `/queue` `/clear` `/shuffle` `/loop` `/volume` `/seek` `/nowplaying` `/autoplay` `/lyrics` `/playlist` `/favorite` `/remove` `/move` `/247` `/dj` `/filter` `/settings` `/help`',
        })] });
      },
    },
  ];

/** Wire command handlers + registration onto a live client. */
export function registerMusicCommands(client: Client, lavalink: LavalinkManager): void {
  lavalinkRef = lavalink;

  /** register commands on ready + per-guild instantly on join */
  client.once('ready', async (c) => {
    const { REST, Routes } = await import('discord.js');
    const rest = new REST().setToken(c.token);
    try {
      await rest.put(Routes.applicationCommands(c.user.id), { body: cmds.map((c) => c.data) });
      log.info(`registered ${cmds.length} music commands`);
    } catch (e) { log.error('music command registration failed', { error: String(e) }); }
  });

  client.on('GuildCreate', async (guild) => {
    try {
      const { REST, Routes } = await import('discord.js');
      const rest = new REST().setToken(guild.client.token!);
      await rest.put(Routes.applicationGuildCommands(guild.client.user!.id, guild.id), { body: cmds.map((c) => c.data) });
      log.info(`music commands registered for guild ${guild.name}`);
    } catch (e) { log.warn('guild music registration failed', { error: String(e) }); }
  });

  client.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand()) return;
    const cmd = cmds.find((c) => (c.data as { name: string }).name === i.commandName);
    if (!cmd) return;
    try {
      await cmd.execute(i, getAnyPlayer(getL(), i.guildId!));
      const p = getAnyPlayer(getL(), i.guildId!);
      if (p) await QueueManager.persist(i.guildId!, p);
    } catch (e) {
      log.error(`/music ${i.commandName} failed`, { error: String(e) });
      const msg = { content: '⚠️ Music command failed.', ephemeral: true } as const;
      if (i.deferred || i.replied) await i.editReply({ content: msg.content }).catch(() => null);
      else await i.reply(msg).catch(() => null);
    }
  });
}
