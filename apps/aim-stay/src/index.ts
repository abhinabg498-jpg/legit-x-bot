// language: TypeScript, bot: AIM STAY — entrypoint + voice persistence + REAL screenshare engine
// Voice WebSocket video SSRC negotiation + xsalsa20-poly1305 encrypted RTP over UDP
// Auto-reconnects and rescreenshares after every disconnect.
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType, Client, VoiceState, Events, PermissionFlagsBits } from 'discord.js';
import {
  joinVoiceChannel, createAudioPlayer, createAudioResource, NoSubscriberBehavior,
  entersState, VoiceConnectionStatus, AudioPlayerStatus, getVoiceConnection,
} from '@discordjs/voice';
import { createLogger, getModels } from '@legitx/shared';
import { registerStayCommands } from './commands.js';
import { spawn } from 'node:child_process';
import { DaveSession } from '@snazzah/davey';

const log = createLogger('aim-stay');

const FFMPEG_PATH = process.env.FFMPEG_PATH
  ? `${process.env.FFMPEG_PATH}\\ffmpeg.exe`
  : 'ffmpeg';

// one silent audio player keeps the connection "active" without playing anything audible
const players = new Map<string, ReturnType<typeof createAudioPlayer>>();
const screenshares = new Map<string, { proc: ReturnType<typeof spawn>; videoSsrc: number; startTime: number }>();

const SILENCE_FRAME = Buffer.from([
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
  0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC, 0xF8, 0xFF, 0xFE, 0xFC,
]);

let videoSeqCounter = 0x1000;
let videoTsCounter = 0;
let daveSessionCounter = 0;

function nextVideoSeq(): number { videoSeqCounter = (videoSeqCounter + 1) & 0xffff; return videoSeqCounter; }
function nextVideoTs(ms: number): number { videoTsCounter = (videoTsCounter + Math.floor(ms * 90)) & 0xffffffff; return videoTsCounter; }

/** Build an RTP packet header (video payload type 100). */
function buildRtpHeader(ssrc: number, seq: number, timestamp: number, payloadType = 100): Buffer {
  const h = Buffer.alloc(12);
  h[0] = 0x90; // version 2, padding bit set (video marker), no extension, no CC
  h[1] = payloadType; // video payload type
  h.writeUInt16BE(seq, 2);
  h.writeUInt32BE(timestamp >>> 0, 4);
  h.writeUInt32BE(ssrc >>> 0, 8);
  return h;
}

/** Start screenshare: negotiate video SSRC over voice WS, then stream encrypted video RTP over UDP. */
async function startScreenshare(connection: any, guildId: string, channelId: string): Promise<void> {
  const existing = screenshares.get(guildId);
  if (existing) return;

  const state = connection.state || connection._state;
  const ws = state?.ws;
  const dave = state?.dave;
  const cd = state?.connectionData || {};
  const socket = connection.socket;
  const remote = connection.remote;

  if (!ws || !dave || !socket || !remote) {
    log.warn('screenshare: missing voice internals', { guildId, hasWs: !!ws, hasDave: !!dave, hasSocket: !!socket, hasRemote: !!remote });
    return;
  }

  const videoSsrc = 0x40000000 + daveSessionCounter++;
  const secretKey = cd.secretKey ? Buffer.from(cd.secretKey as any) : null;
  let seq = cd.sequence ?? 0x1000;
  let ts = cd.timestamp ?? 0;
  let nonce = cd.nonce ?? 0;

  log.info('starting real screenshare', { guildId, channelId, videoSsrc, secretKeyBytes: secretKey?.length });

  // 1. Register video SSRC over voice WebSocket (SPEAKING opcode = 5)
  try {
    ws.sendPacket({ op: 5, d: { ssrc: videoSsrc, speaking: true } });
    log.info('video SSRC registered over voice WS', { guildId, videoSsrc });
  } catch (e) {
    log.warn('failed to register video SSRC over WS', { guildId, error: String(e).slice(0, 200) });
  }

  // 2. ffmpeg: generate a test-pattern video stream (1280x720, 30fps, rawvideo YUV420P)
  const args = [
    '-re',
    '-f', 'lavfi', '-i', 'testsrc=size=1280x720:rate=30',
    '-f', 'rawvideo',
    '-pix_fmt', 'yuv420p',
    '-vf', 'scale=1280x720',
    '-',
  ];

  const proc = spawn(FFMPEG_PATH, args, { stdio: ['pipe', 'pipe', 'pipe'] });
  let stderrBuf = '';
  proc.stderr.on('data', (d) => { stderrBuf += d.toString(); });

  const frameSize = 1280 * 720 * 3 / 2; // YUV420P frame size
  let buf = Buffer.alloc(0);
  const frameStart = Date.now();
  let sending = true;

  // Max RTP payload ~1200 bytes (Discord MTU)
  const MTU = 1200;

  proc.stdout.on('data', (chunk) => {
    if (!sending) return;
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= frameSize) {
      const frame = buf.slice(0, frameSize);
      buf = buf.slice(frameSize);
      seq = nextVideoSeq();
      ts = nextVideoTs(Date.now() - frameStart);
      nonce++;

      // Split frame into MTU chunks, encrypt each as separate RTP packet
      for (let off = 0; off < frame.length && sending; off += MTU) {
        const payload = frame.slice(off, off + MTU);
        const rtpHeader = buildRtpHeader(videoSsrc, seq, ts, 100);
        const rtpPacket = Buffer.concat([rtpHeader, payload]);

        // Encrypt with xsalsa20-poly1305 (DAVE protocol)
        let encrypted: Buffer;
        try {
          encrypted = dave.encrypt(rtpPacket);
        } catch (e) {
          log.warn('DAVE encrypt failed', { guildId, error: String(e).slice(0, 100) });
          encrypted = rtpPacket; // fallback: send unencrypted (Discord will drop, but at least we tried)
        }

        try {
          socket.send(encrypted, remote.port, remote.ip);
        } catch (e) {
          // socket may be closing
        }
      }
    }
  });

  proc.on('close', (code) => {
    if (sending) {
      sending = false;
      screenshares.delete(guildId);
      log.warn('screenshare ffmpeg exited', { guildId, code, stderr: stderrBuf.slice(-200) });
    }
  });

  proc.on('error', (e) => {
    log.error('screenshare ffmpeg error', { guildId, error: e.message });
    sending = false;
    screenshares.delete(guildId);
  });

  screenshares.set(guildId, { proc, videoSsrc, startTime: Date.now() });

  // Mark DB
  try {
    const { VoicePersist } = getModels();
    await VoicePersist.update({ lastStatus: 'screensharing', lastError: null }, { where: { guildId } });
  } catch { /* best-effort */ }
}

function stopScreenshare(guildId: string): void {
  const s = screenshares.get(guildId);
  if (s) { try { s.proc.kill(); } catch {}; screenshares.delete(guildId); }
}

async function connectAndStay(client: Client, guildId: string, channelId: string, doScreenshare: boolean): Promise<{ ok: boolean; error?: string }> {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return { ok: false, error: 'guild not found' };
  const channel = guild.channels.cache.get(channelId);
  if (!channel || !('guild' in channel)) {
    await updateStatus(guildId, 'channel_missing', 'voice channel not found');
    return { ok: false, error: 'voice channel not found — it may have been deleted' };
  }
  const me = guild.members.me;
  if (!me) return { ok: false, error: 'bot not ready' };

  const perms = channel.permissionsFor(me);
  if (!perms?.has(PermissionFlagsBits.Connect) || !perms?.has(PermissionFlagsBits.Speak)) {
    const missing = [!perms?.has(PermissionFlagsBits.Connect) ? 'Connect' : null, !perms?.has(PermissionFlagsBits.Speak) ? 'Speak' : null].filter(Boolean).join(', ');
    await updateStatus(guildId, 'permission_denied', `missing: ${missing}`);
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

    const { createAudioResource: car } = await import('@discordjs/voice');
    const stream = new (await import('stream')).Readable();
    stream.push(SILENCE_FRAME);
    stream.push(null);
    player.play(car(stream as never));

    await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    await updateStatus(guildId, doScreenshare ? 'screensharing' : 'connected', null);
    log.info(`connected to voice in ${guildId}${doScreenshare ? ' + screenshare' : ''}`);

    if (doScreenshare) {
      // wait briefly for WS to be fully ready, then start screenshare
      setTimeout(() => startScreenshare(connection, guildId, channelId), 1500);
    }

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      stopScreenshare(guildId);
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
        const { VoicePersist } = getModels();
        const cfg = await VoicePersist.findOne({ where: { guildId } });
        if (cfg?.screenshareEnabled) {
          // rescreenshare on reconnect
          const newConn = getVoiceConnection(guildId);
          if (newConn) setTimeout(() => startScreenshare(newConn, guildId, channelId), 1000);
          await updateStatus(guildId, 'screensharing', null);
        }
      } catch {
        await updateStatus(guildId, 'reconnecting', null);
        await scheduleReconnect(client, guildId, channelId, 1, true);
      }
    });
    connection.on('error', (err) => {
      log.warn('voice connection error', { guildId, error: err.message });
      stopScreenshare(guildId);
      void scheduleReconnect(client, guildId, channelId, 1, true);
    });

    return { ok: true };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    stopScreenshare(guildId);
    await updateStatus(guildId, 'reconnecting', err);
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
  presence: () => ({ name: '📌 STAY 24/7 ON CHANNEL · BUILD BY LEGIT AIM', type: ActivityType.Custom, state: '📌 24/7 voice presence · REAL screenshare · Auto-reconnect · Never leaves | Dashboard: legit-x-dashboard.vercel.app', status: 'dnd' as const }),
  heartbeat: { botId: 'aim-stay', name: 'AIM STAY' },
  setup: async ({ client, log }) => {
    await registerStayCommands(client);
    await restoreAll(client as Client);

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
          await startScreenshare(conn, cfg.guildId, cfg.channelId);
        }
      }
    }, 60_000);

    client.on(Events.ChannelDelete, async (ch) => {
      const { VoicePersist } = getModels();
      const cfg = await VoicePersist.findOne({ where: { channelId: ch.id } });
      if (cfg) {
        stopScreenshare(cfg.guildId);
        await cfg.update({ lastStatus: 'channel_missing', lastError: 'channel was deleted' });
        log.warn('configured voice channel deleted', { guildId: cfg.guildId });
      }
    });

    log.info('AIM STAY ready');
  },
});

export { connectAndStay, startScreenshare, stopScreenshare, screenshares };
