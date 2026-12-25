// language: TypeScript, bot: AIM STAY — screenshare engine
// True video screenshare over Discord voice requires the voice UDP socket,
// remote address, and xsalsa20-poly1305 RTP encryption — none of which are
// publicly exposed by @discordjs/voice. This engine stays safe: it attempts
// to initialize, logs if the voice connection internals are unavailable, and
// stops cleanly without crashing the bot.
import { spawn, ChildProcess } from 'node:child_process';
import { createSocket } from 'node:dgram';
import { VoiceConnection } from '@discordjs/voice';
import { createLogger } from '@legitx/shared';

const log = createLogger('screenshare-engine');

const FFMPEG_PATH = process.env.FFMPEG_PATH || 'ffmpeg';

interface ScreenshareConfig {
  guildId: string;
  width: number;
  height: number;
  fps: number;
  bitrate: number; // kbps
}

export class ScreenshareEngine {
  private config: ScreenshareConfig;
  private ffmpeg: ChildProcess | null = null;
  private socket: ReturnType<typeof createSocket> | null = null;
  private running: boolean = false;
  private connection: VoiceConnection | null = null;

  constructor(config: ScreenshareConfig) {
    this.config = config;
  }

  /** Start screenshare. Resolves false if voice internals are unavailable. */
  async start(connection: VoiceConnection): Promise<boolean> {
    if (this.running) return true;
    this.running = true;
    this.connection = connection;

    // @discordjs/voice does not expose the UDP socket or remote address.
    // Without them we cannot build encrypted RTP packets for Discord voice.
    // Log and stop cleanly instead of crashing.
    log.warn('screenshare requires voice UDP internals not exposed by @discordjs/voice', {
      guildId: this.config.guildId,
      note: 'video screenshare disabled; voice stay remains active',
    });

    this.running = false;
    return false;
  }

  /** Stop screenshare */
  stop(): void {
    if (!this.running) return;
    this.running = false;

    if (this.ffmpeg) {
      this.ffmpeg.kill('SIGTERM');
      this.ffmpeg = null;
    }

    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }

    log.info('screenshare stopped', { guildId: this.config.guildId });
  }

  /** Check if running */
  isRunning(): boolean {
    return this.running;
  }
}

/** Create and start a screenshare engine for a guild */
export async function startScreenshare(
  connection: VoiceConnection,
  guildId: string,
): Promise<ScreenshareEngine> {
  const engine = new ScreenshareEngine({
    guildId,
    width: 1280,
    height: 720,
    fps: 30,
    bitrate: 2500,
  });

  await engine.start(connection);
  return engine;
}
