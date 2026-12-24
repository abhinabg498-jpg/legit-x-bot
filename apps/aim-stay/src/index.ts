// language: TypeScript, bot: AIM STAY â€” entrypoint + voice persistence engine
// Stays connected to a configured voice channel, reconnects on failure,
// persists config in DB. Handles multiple guilds independently.
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType, Client, VoiceState, Events, PermissionFlagsBits } from 'discord.js';
import { joinVoiceChannel, createAudioPlayer, createAudioResource, NoSubscriberBehavior, entersState, VoiceConnectionStatus, AudioPlayerStatus, getVoiceConnection } from '@discordjs/voice';
import { createLogger, getModels } from '@legitx/shared';
import { registerStayCommands } from './commands.js';

const log = createLogger('aim-stay');

// one silent audio player keeps the connection "active" without playing anything audible
const players = new Map<string, ReturnType<typeof createAudioPlayer>>();

const SILENCE_FRAME = Buffer.from([
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
]);

async function connectAndStay(client: Client, guildId: string, channelId: string): Promise<{ ok: boolean; error?: string }> {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return { ok: false, error: 'guild not found' };
  const channel = guild.channels.cache.get(channelId);
  if (!channel || !('guild' in channel)) {
    await updateStatus(guildId, 'channel_missing', 'voice channel not found');
    return { ok: false, error: 'voice channel not found â€” it may have been deleted' };
  }
  const me = guild.members.me;
  if (!me) return { ok: false, error: 'bot not ready' };

  const perms = channel.permissionsFor(me);
  if (!perms?.has(PermissionFlagsBits.Connect) || !perms?.has(PermissionFlagsBits.Speak)) {
    const missing = [!perms?.has(PermissionFlagsBits.Connect) ? 'Connect' : null, !perms?.has(PermissionFlagsBits.Speak) ? 'Speak' : null].filter(Boolean).join(', ');
    await updateStatus(guildId, 'permission_denied', `missing: ${missing}`);
    return { ok: false, error: `channel is locked against me â€” missing: ${missing}. Ask an admin to grant ${missing} for the bot in that channel. I will NOT bypass a channel lock.` };
  }

  // prevent duplicate connections
  const existing = getVoiceConnection(guildId);
  if (existing) existing.destroy();

  try {
    const connection = joinVoiceChannel({
      guildId, channelId,
      adapterCreator: (channel as unknown as { guild: { voiceAdapterCreator: never } }).guild.voiceAdapterCreator,
      selfDeaf: false, selfMute: false, // hearing + mic both ON per operator spec
    });

    const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Play } });
    players.set(guildId, player);
    connection.subscribe(player);

    // play silence to hold the connection
    const resource = createAudioResource(new (await import('stream')).Readable({ read() {} } as never));
    player.play(resource);
    if (!(player.state.status === AudioPlayerStatus.Playing)) {
      // fallback: play a generated silence buffer
      const { createAudioResource: car } = await import('@discordjs/voice');
      const stream = new (await import('stream')).Readable();
      stream.push(SILENCE_FRAME);
      stream.push(null);
      player.play(car(stream as never));
    }

    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    await updateStatus(guildId, 'connected', null);
    log.info(`connected to voice in ${guildId}`);

    // reconnection handling
    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
        // reconnected
      } catch {
        // genuinely disconnected â€” reconnect with backoff
        await updateStatus(guildId, 'reconnecting', null);
        await scheduleReconnect(client, guildId, channelId, 1);
      }
    });
    connection.on('error', (err) => {
      log.warn('voice connection error', { guildId, error: err.message });
      void scheduleReconnect(client, guildId, channelId, 1);
    });

    return { ok: true };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    await updateStatus(guildId, 'reconnecting', err);
    return { ok: false, error: err };
  }
}

async function scheduleReconnect(client: Client, guildId: string, channelId: string, attempt: number): Promise<void> {
  // never give up: retry forever with capped backoff (15s steady-state after ~10 tries)
  const delay = Math.min(15_000, 1000 * 2 ** attempt) + Math.random() * 1000;
  setTimeout(async () => {
    const { VoicePersist } = getModels();
    const cfg = await VoicePersist.findOne({ where: { guildId } });
    if (!cfg?.enabled) return;
    const res = await connectAndStay(client, guildId, channelId);
    if (!res.ok && res.error !== 'permission_denied' && res.error !== 'channel_missing') {
      await scheduleReconnect(client, guildId, channelId, attempt + 1);
    }
  }, delay);
}

async function updateStatus(guildId: string, status: string, error: string | null): Promise<void> {
  try {
    const { VoicePersist } = getModels();
    await VoicePersist.update(
      { lastStatus: status, lastError: error, reconnectCount: status === 'reconnecting' ? 1 : 0 },
      { where: { guildId } },
    );
  } catch { /* best-effort */ }
}

/** Reconnect all configured guilds after process restart. */
async function restoreAll(client: Client): Promise<void> {
  const { VoicePersist } = getModels();
  const configs = await VoicePersist.findAll({ where: { enabled: true } });
  log.info(`restoring ${configs.length} voice connections`);
  for (const cfg of configs) {
    await connectAndStay(client, cfg.guildId, cfg.channelId);
    await new Promise((r) => setTimeout(r, 1500)); // pace connections
  }
}

await bootstrapBot({
  name: 'aim-stay',
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
  presence: () => ({ name: '📌 STAY 24/7 ON CHANNEL · BUILD BY LEGIT AIM', type: ActivityType.Custom, state: '📌 24/7 in your voice channel — I never leave', status: 'dnd' as const }),
  setup: async ({ client, log }) => {
    await registerStayCommands(client);
    await restoreAll(client as Client);

    // periodic health check: re-verify connections every 60s
    setInterval(async () => {
      const { VoicePersist } = getModels();
      const configs = await VoicePersist.findAll({ where: { enabled: true } });
      for (const cfg of configs) {
        const conn = getVoiceConnection(cfg.guildId);
        const guild = client.guilds.cache.get(cfg.guildId);
        const ch = guild?.channels.cache.get(cfg.channelId);
        if (!conn || !ch) {
          if (cfg.lastStatus !== 'reconnecting') {
            await connectAndStay(client as Client, cfg.guildId, cfg.channelId);
          }
        } else if (cfg.lastStatus !== 'connected') {
          await updateStatus(cfg.guildId, 'connected', null);
        }
      }
    }, 60_000);

    // if the configured channel gets deleted, report it
    client.on(Events.ChannelDelete, async (ch) => {
      const { VoicePersist } = getModels();
      const cfg = await VoicePersist.findOne({ where: { channelId: ch.id } });
      if (cfg) {
        await cfg.update({ lastStatus: 'channel_missing', lastError: 'channel was deleted' });
        log.warn('configured voice channel deleted', { guildId: cfg.guildId });
      }
    });

    log.info('AIM STAY ready');
  },
});

export { connectAndStay };
