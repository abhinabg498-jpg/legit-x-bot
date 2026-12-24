// language: TypeScript, bot: AIM MUSIC — DisTube player events + button controls
import { Client, ActionRowBuilder, ButtonBuilder, ButtonStyle, TextChannel, Interaction } from 'discord.js';
import { DisTube, Events, Queue } from 'distube';
import { getModels, brandEmbed, successEmbed, errorEmbed, createLogger } from '@legitx/shared';
import { fmtDuration } from './queue.js';

const log = createLogger('music-events');

export function registerMusicEvents(client: Client, dt: DisTube): void {
  // ---- now-playing announce ----
  dt.on(Events.PLAY_SONG, async (queue, song) => {
    const { MusicSettings } = getModels();
    const settings = await MusicSettings.findOne({ where: { guildId: queue.textChannel?.guildId ?? '' } });
    if (settings?.requestChannelId) {
      const ch = client.channels.cache.get(settings.requestChannelId) as TextChannel | undefined;
      if (ch) {
        const em = brandEmbed({
          title: '🎵 Now Playing',
          description: `[${song.name}](${song.url})`,
          thumbnail: song.thumbnail ? { url: song.thumbnail } : undefined,
          fields: [
            { name: 'Author', value: song.uploader?.name ?? '—', inline: true },
            { name: 'Duration', value: song.formattedDuration ?? '—', inline: true },
            { name: 'Requested by', value: song.user ? `<@${song.user.id}>` : '—', inline: true },
          ],
        });
        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder().setCustomId('music:pause').setLabel('⏯ Pause').setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId('music:skip').setLabel('⏭ Skip').setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId('music:stop').setLabel('⏹ Stop').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId('music:loop').setLabel('🔁 Loop').setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId('music:shuffle').setLabel('🔀 Shuffle').setStyle(ButtonStyle.Secondary),
        );
        await ch.send({ embeds: [em], components: [row] }).catch(() => null);
      }
    }
  });

  // ---- finish / empty ----
  dt.on(Events.FINISH, async (queue: Queue) => {
    // NEVER leave voice channel — stay 24/7 per user demand
    const guildId = queue.textChannel?.guildId ?? '';
    const q = dt.getQueue(guildId);
    if (q && !q.playing) {
      // keep connection alive even when nothing is playing
      try { q.pause(false); } catch { /* keep connected */ }
    }
  });

  dt.on(Events.ERROR, (channel, err) => {
    log.error('distube error', { error: String(err) });
    if (channel && 'send' in channel) {
      (channel as unknown as TextChannel).send({ embeds: [errorEmbed(`Playback error: ${String(err).slice(0, 180)}`)] }).catch(() => null);
    }
  });

  // ---- interactive button controls ----
  client.on('interactionCreate', async (i: Interaction) => {
    if (!i.isButton() || !i.customId.startsWith('music:')) return;
    const queue = dt.getQueue(i.guildId!);
    if (!queue) return void i.reply({ content: 'Nothing playing.', ephemeral: true });
    const action = i.customId.split(':')[1];
    try {
      if (action === 'pause') {
        if (queue.paused) { queue.resume(); await i.reply({ content: '▶ Resumed', ephemeral: true }); }
        else { queue.pause(); await i.reply({ content: '⏸ Paused', ephemeral: true }); }
      } else if (action === 'skip') {
        await queue.skip(); await i.reply({ content: '⏭ Skipped', ephemeral: true });
      } else if (action === 'stop') {
        queue.stop(); await i.reply({ content: '⏹ Stopped', ephemeral: true });
      } else if (action === 'loop') {
        const next = queue.repeatMode === 0 ? 1 : queue.repeatMode === 1 ? 2 : 0;
        queue.setRepeatMode(next);
        await i.reply({ content: `🔁 Loop: ${next === 0 ? 'off' : next === 1 ? 'track' : 'queue'}`, ephemeral: true });
      } else if (action === 'shuffle') {
        queue.shuffle(); await i.reply({ content: '🔀 Shuffled', ephemeral: true });
      }
    } catch (e) { log.warn('button handler failed', { error: String(e) }); }
  });
}

// helper used by commands.ts

// ---- voice persistence: auto-rejoin if kicked/disconnected ----
client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
  if (newState.member?.id !== client.user?.id) return;
  const queue = dt.getQueue(newState.guild.id);
  if (!queue || !newState.channelId) return;
  if (oldState.channelId && !newState.channelId && queue.connection) {
    setTimeout(async () => {
      try {
        const ch = newState.guild.channels.cache.get(oldState.channelId);
        if (ch && ch.isVoiceBased()) {
          await queue.node.connect(ch as any);
        }
      } catch { /* rejoin will retry on next state change */ }
    }, 5_000);
  }
});
