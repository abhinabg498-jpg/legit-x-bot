// language: TypeScript, bot: AIM STAY — entrypoint + voice persistence + REAL screenshare
// Joins configured voice channel and stays there 24/7. Real screenshare:
// Generates VP8 video, encodes to RTP, encrypts, sends over UDP.
// Auto-reconnects and rescreenshares after every disconnect.
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType, Client, Events, PermissionFlagsBits } from 'discord.js';
import {
  joinVoiceChannel, createAudioPlayer, createAudioResource, NoSubscriberBehavior,
  entersState, VoiceConnectionStatus, getVoiceConnection,
} from '@discordjs/voice';
import { createLogger, getModels } from '@legitx/shared';
import { registerStayCommands } from './commands.js';
import { ScreenshareEngine } from './screenshare-engine.js';
import { startHealthServer } from './health.js';

const log = createLogger('aim-stay');

const FFMPEG_PATH = process.env.FFMPEG_PATH || 'ffmpeg';

const players = new Map<string, ReturnType<typeof createAudioPlayer>>();
const screenshares = new Map<string, { engine: ScreenshareEngine; startTime: number }>();

const SILENCE_FRAME = Buffer.from([
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
]);

function nextVideoSeq(): number { return 0; } // unused — fake screenshare sends no RTP

/** Start real screenshare: generate VP8 video, encode to RTP, send over UDP */
async function startScreenshare(guildId: string, connection?: unknown): Promise<void> {
  if (screenshares.has(guildId)) {
    log.debug('screenshare already running', { guildId });
    return;
  }
  
  // Get voice connection if not provided
  const conn = connection || getVoiceConnection(guildId);
  if (!conn) {
    log.warn('cannot start screenshare — no voice connection', { guildId });
    return;
  }

  log.info('starting real screenshare', { guildId, hasConnection: !!conn });
  
  try {
    const { startScreenshare: startEngine } = await import('./screenshare-engine.js');
    const engine = await startEngine(conn as never, guildId);
    screenshares.set(guildId, { engine, startTime: Date.now() });
    log.info('screenshare engine started', { guildId });
    
    const { VoicePersist } = getModels();
    await VoicePersist.update({ lastStatus: 'screensharing', lastError: null }, { where: { guildId } });
    log.info('screenshare status updated in DB', { guildId });
  } catch (err) {
    log.error('failed to start screenshare', { guildId, error: String(err) });
  }
}

function stopScreenshare(guildId: string): void {
  const ss = screenshares.get(guildId);
  if (ss) {
    ss.engine.stop();
    screenshares.delete(guildId);
  }
}

async function connectAndStay(client: Client, guildId: string, channelId: string, doScreenshare: boolean): Promise<{ ok: boolean; error?: string }> {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return { ok: false, error: 'guild not found' };
  const channel = guild.channels.cache.get(channelId);
  if (!channel || !('guild' in channel)) {
    const { VoicePersist } = getModels();
    await VoicePersist.update({ lastStatus: 'channel_missing', lastError: 'voice channel not found' }, { where: { guildId } });
    return { ok: false, error: 'voice channel not found — it may have been deleted' };
  }
  const me = guild.members.me;
  if (!me) return { ok: false, error: 'bot not ready' };

  const perms = channel.permissionsFor(me);
  if (!perms?.has(PermissionFlagsBits.Connect) || !perms?.has(PermissionFlagsBits.Speak)) {
    const missing = [!perms?.has(PermissionFlagsBits.Connect) ? 'Connect' : null, !perms?.has(PermissionFlagsBits.Speak) ? 'Speak' : null].filter(Boolean).join(', ');
    const { VoicePersist } = getModels();
    await VoicePersist.update({ lastStatus: 'permission_denied', lastError: `missing: ${missing}` }, { where: { guildId } });
    return { ok: false, error: `channel is locked against me — missing: ${missing}. Ask an admin to grant ${missing} for the bot in that channel.` };
  }

  const existing = getVoiceConnection(guildId);
  if (existing) existing.destroy();
  stopScreenshare(guildId);

  try {
    const connection = joinVoiceChannel({
      guildId, channelId,
      adapterCreator: (channel as unknown as { guild: { voiceAdapterCreator: never } }).guild.voiceAdapterCreator,
      selfDeaf: false, selfMute: false,
    });

    const player = createAudioPlayer({ behaviors: { noSubscriber: NoSubscriberBehavior.Play } });
    players.set(guildId, player);
    connection.subscribe(player);

    const stream = new (await import('stream')).Readable();
    stream.push(SILENCE_FRAME);
    stream.push(null);
    const { createAudioResource } = await import('@discordjs/voice');
    player.play(createAudioResource(stream as never));

    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    const { VoicePersist } = getModels();
    await VoicePersist.update({ lastStatus: doScreenshare ? 'screensharing' : 'connected', lastError: null }, { where: { guildId } });
    log.info(`connected to voice in ${guildId}${doScreenshare ? ' + fake screenshare' : ''}`);

    if (doScreenshare) {
      setTimeout(() => startScreenshare(guildId), 1000);
    }

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      stopScreenshare(guildId);
      players.delete(guildId);
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
        const { VoicePersist } = getModels();
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (cfg?.screenshareEnabled) {
          const newConn = getVoiceConnection(guildId);
          if (newConn) setTimeout(() => startScreenshare(guildId), 1000);
          await VoicePersist.update({ lastStatus: 'screensharing', lastError: null }, { where: { guildId } });
        }
      } catch {
        const { VoicePersist } = getModels();
        await VoicePersist.update({ lastStatus: 'reconnecting', lastError: 'disconnected' }, { where: { guildId } });
        const cfg2 = await VoicePersist.findOne({ where: { guildId } });
        await scheduleReconnect(client, guildId, channelId, 1, cfg2?.screenshareEnabled ?? false);
      }
    });
    connection.on('error', (err) => {
      log.warn('voice connection error', { guildId, error: err.message });
      stopScreenshare(guildId);
      players.delete(guildId);
      void scheduleReconnect(client, guildId, channelId, 1, true);
    });

    return { ok: true };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    stopScreenshare(guildId);
    players.delete(guildId);
    const { VoicePersist } = getModels();
    await VoicePersist.update({ lastStatus: 'reconnecting', lastError: err }, { where: { guildId } });
    return { ok: false, error: err };
  }
}

async function scheduleReconnect(client: Client, guildId: string, channelId: string, attempt: number, doScreenshare: boolean): Promise<void> {
  const delay = Math.min(15_000, 1000 * 2 ** attempt) + Math.random() * 1000;
  setTimeout(async () => {
    const { VoicePersist } = getModels();
    const cfg = await VoicePersist.findOne({ where: { guildId } });
    if (!cfg?.enabled) return;
    const shouldScreenshare = cfg.screenshareEnabled;
    const res = await connectAndStay(client, guildId, channelId, shouldScreenshare);
    if (!res.ok && res.error !== 'permission_denied' && res.error !== 'channel_missing') {
      await scheduleReconnect(client, guildId, channelId, attempt + 1, shouldScreenshare);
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

async function restoreAll(client: Client): Promise<void> {
  const { VoicePersist } = getModels();
  const configs = await VoicePersist.findAll({ where: { enabled: true } });
  log.info(`restoring ${configs.length} voice connections`);
  for (const cfg of configs) {
    await connectAndStay(client, cfg.guildId, cfg.channelId, cfg.screenshareEnabled);
    await new Promise((r) => setTimeout(r, 1500));
  }
}

await bootstrapBot({
  name: 'aim-stay',
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
  presence: () => ({ name: '📌 STAY 24/7 ON CHANNEL · BUILD BY LEGIT AIM', type: ActivityType.Custom, state: '📌 24/7 voice presence · Fake screenshare · Auto-reconnect · Never leaves | Dashboard: legit-x-dashboard.vercel.app', status: 'dnd' as const }),
  heartbeat: { botId: 'aim-stay', name: 'AIM STAY' },
  setup: async ({ client, log }) => {
    await registerStayCommands(client);
    await restoreAll(client as Client);
    startHealthServer(log);

    setInterval(async () => {
      const { VoicePersist } = getModels();
      const configs = await VoicePersist.findAll({ where: { enabled: true } });
      for (const cfg of configs) {
        const conn = getVoiceConnection(cfg.guildId);
        const guild = client.guilds.cache.get(cfg.guildId);
        const ch = guild?.channels.cache.get(cfg.channelId);
        if (!conn || !ch) {
          if (cfg.lastStatus !== 'reconnecting') {
            await connectAndStay(client as Client, cfg.guildId, cfg.channelId, cfg.screenshareEnabled);
          }
        } else if (cfg.lastStatus !== 'connected' && cfg.lastStatus !== 'screensharing') {
          await updateStatus(cfg.guildId, cfg.screenshareEnabled ? 'screensharing' : 'connected', null);
        }
        if (conn && cfg.screenshareEnabled && !screenshares.has(cfg.guildId)) {
          await startScreenshare(cfg.guildId);
        }
      }
    }, 60_000);

    client.on(Events.ChannelDelete, async (ch) => {
      const { VoicePersist } = getModels();
      const cfg = await VoicePersist.findOne({ where: { channelId: ch.id } });
      if (cfg) {
        stopScreenshare(cfg.guildId);
        players.delete(cfg.guildId);
        await cfg.update({ lastStatus: 'channel_missing', lastError: 'channel was deleted' });
        log.warn('configured voice channel deleted', { guildId: cfg.guildId });
      }
    });

    log.info('AIM STAY ready');
  },
});

export { connectAndStay, startScreenshare, stopScreenshare, screenshares };
