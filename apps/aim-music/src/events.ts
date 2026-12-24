// language: TypeScript, bot: AIM MUSIC — player events
// Interactive now-playing controls, track end handling, 24/7 reconnect.
import { Client, ActionRowBuilder, ButtonBuilder, ButtonStyle, TextChannel } from 'discord.js';
import { LavalinkManager } from 'lavalink-client';
import { getModels, brandEmbed, createLogger } from '@legitx/shared';
import { fmtDuration, progressBar, QueueManager } from './queue.js';

const log = createLogger('music-events');

export function registerMusicEvents(client: Client, lavalink: LavalinkManager): void {
  client.on('ready', () => {
    lavalink.on('trackStart', async (player, track) => {
      const { MusicSettings } = getModels();
      const settings = await MusicSettings.findOne({ where: { guildId: player.guildId } });
      const chId = settings?.requestChannelId ?? musicTrackerChannel(player.guildId);
      const ch = client.guilds.cache.get(player.guildId)?.channels.cache.get(chId ?? '') as TextChannel | undefined;
      if (!ch) return;
      const em = brandEmbed({
        title: '🎵 Now Playing',
        description: `[${track.info.title}](${track.info.uri})`,
        thumbnail: { url: (track as unknown as { artworkUrl?: string }).artworkUrl },
        fields: [
          { name: 'Author', value: track.info.author ?? '—', inline: true },
          { name: 'Duration', value: fmtDuration(track.info.duration), inline: true },
          { name: 'Requester', value: track.requester ? `<@${(track.requester as { id: string }).id}>` : '—', inline: true },
        ],
      });
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId('music:pause').setLabel('⏯ Pause/Resume').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('music:skip').setLabel('⏭ Skip').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('music:stop').setLabel('⏹ Stop').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('music:loop').setLabel('🔁 Loop').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('music:fav').setLabel('❤ Favorite').setStyle(ButtonStyle.Secondary),
      );
      await ch.send({ embeds: [em], components: [row] }).catch(() => null);
      await QueueManager.persist(player.guildId, player);
    });

    lavalink.on('trackEnd', async (player) => {
      await QueueManager.persist(player.guildId, player);
      const { MusicSettings } = getModels();
      const settings = await MusicSettings.findOne({ where: { guildId: player.guildId } });
      // autoplay: fetch a related track when queue drains
      if (settings?.autoplay && player.queue.tracks.length === 0 && player.queue.previous.length) {
        const last = player.queue.previous[player.queue.previous.length - 1];
        try {
          const res = await (lavalink as any).nodeManager?.getNode('main')?.search(`https://www.youtube.com/watch?v=${last.info?.identifier ?? ''}`, { id: 'autoplay', username: 'AIM MUSIC' });
          if (res && res.tracks.length) {
            player.queue.add(res.tracks[Math.floor(Math.random() * Math.min(5, res.tracks.length))]);
            await player.play({ paused: false });
          }
        } catch { /* autoplay best-effort */ }
      }
    });

    lavalink.on('playerDestroy', async (player) => {
      const { MusicSettings } = getModels();
      const settings = await MusicSettings.findOne({ where: { guildId: player.guildId } });
      if (settings?.stay247) {
        // 24/7: recreate the player after a short delay
        setTimeout(() => {
          try {
            const np = (lavalink as any).createPlayer({ guildId: player.guildId });
            void np.connect({ voiceChannelId: player.voiceChannelId, deafened: true });
          } catch (e) { log.warn('24/7 reconnect failed', { error: String(e) }); }
        }, 3000);
      }
    });

    lavalink.on('queueEnd', async (player) => {
      const { MusicSettings } = getModels();
      const settings = await MusicSettings.findOne({ where: { guildId: player.guildId } });
      if (!settings?.stay247) {
        setTimeout(() => {
          if (player.queue.tracks.length === 0 && !player.queue.current) {
            void player.destroy().catch(() => null);
          }
        }, 60_000); // leave after 60s idle unless 24/7
      }
    });
  });

  // interactive button controls
  client.on('interactionCreate', async (i) => {
    if (!i.isButton() || !i.customId.startsWith('music:')) return;
    const p = (lavalink as any).getPlayer(i.guildId!);
    if (!p) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const action = i.customId.split(':')[1];
    if (action === 'pause') { await p.pause(!p.paused); await i.reply({ content: p.paused ? '⏸️ Paused' : '▶️ Resumed', ephemeral: true }); }
    else if (action === 'skip') { await p.skip(); await i.reply({ content: '⏭️ Skipped', ephemeral: true }); }
    else if (action === 'stop') { p.queue.clear(); await p.stop(); await i.reply({ content: '⏹️ Stopped', ephemeral: true }); }
    else if (action === 'loop') {
      const next = p.repeatMode === 'off' ? 'track' : p.repeatMode === 'track' ? 'queue' : 'off';
      p.setRepeatMode(next);
      await i.reply({ content: `🔁 Loop: ${next}`, ephemeral: true });
    } else if (action === 'fav') {
      const { Favorite } = getModels();
      if (p.queue.current) {
        await Favorite.create({ userId: i.user.id, guildId: i.guildId!, title: p.queue.current.info.title, uri: p.queue.current.uri });
        await i.reply({ content: `❤️ Saved: ${p.queue.current.info.title}`, ephemeral: true });
      }
    }
  });
}

function musicTrackerChannel(guildId: string): string | null {
  return musicTrackerMap.get(guildId) ?? null;
}
const musicTrackerMap = new Map<string, string>();
