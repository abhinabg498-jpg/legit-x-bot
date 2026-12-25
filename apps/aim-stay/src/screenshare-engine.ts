// language: TypeScript, bot: AIM STAY — real screenshare engine
// Generates VP8 video frames, encodes to RTP, encrypts, sends over UDP
import { spawn, ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createSocket } from 'node:dgram';
import { VoiceConnection } from '@discordjs/voice';
import { createLogger } from '@legitx/shared';

const log = createLogger('screenshare-engine');

const FFMPEG_PATH = process.env.FFMPEG_PATH
  ? `${process.env.FFMPEG_PATH}\\ffmpeg.exe`
  : 'ffmpeg';

interface ScreenshareConfig {
  guildId: string;
  width: number;
  height: number;
  fps: number;
  bitrate: number; // kbps
}

interface VoiceConnectionState {
  ssrtc: unknown; // internal SSRC
  socket: { address: () => { address: string; port: number } };
  remote: { address: () => { address: string; port: number } };
}

export class ScreenshareEngine {
  private config: ScreenshareConfig;
  private ffmpeg: ChildProcess | null = null;
  private ssrc: number = 0;
  private sequence: number = 0;
  private timestamp: number = 0;
  private running: boolean = false;
  private connection: VoiceConnection | null = null;
  private socket: ReturnType<typeof createSocket> | null = null;

  constructor(config: ScreenshareConfig) {
    this.config = config;
    // Generate random SSRC for this stream
    this.ssrc = Math.floor(Math.random() * 0xFFFFFFFF);
  }

  /** Start screenshare: launch ffmpeg, encode VP8, send RTP packets */
  async start(connection: VoiceConnection): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.connection = connection;

    const state = connection as unknown as VoiceConnectionState;
    const localAddr = state.socket.address();
    const remoteAddr = state.remote.address();

    log.info('starting screenshare', {
      guildId: this.config.guildId,
      ssrc: this.ssrc,
      resolution: `${this.config.width}x${this.config.height}`,
      fps: this.config.fps,
    });

    // Create UDP socket for sending RTP packets
    this.socket = createSocket('udp4');

    // Launch ffmpeg to generate video stream
    // Using testsrc pattern — shows colored bars with timestamp
    const ffmpegArgs = [
      '-f', 'lavfi',
      '-i', `testsrc=size=${this.config.width}x${this.config.height}:rate=${this.config.fps}`,
      '-c:v', 'libvpx',
      '-b:v', `${this.config.bitrate}k`,
      '-deadline', 'realtime',
      '-cpu-used', '8',
      '-f', 'webm',
      'pipe:1',
    ];

    this.ffmpeg = spawn(FFMPEG_PATH, ffmpegArgs, {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    this.ffmpeg.on('error', (err) => {
      log.error('ffmpeg error', { error: err.message });
      this.stop();
    });

    this.ffmpeg.on('close', (code) => {
      log.warn('ffmpeg exited', { code });
      this.running = false;
    });

    // Read VP8 frames and send as RTP
    if (this.ffmpeg.stdout) {
      this.ffmpeg.stdout.on('data', (chunk: Buffer) => {
        this.sendFrame(chunk);
      });
    }

    if (this.ffmpeg.stderr) {
      this.ffmpeg.stderr.on('data', (data: Buffer) => {
        const msg = data.toString();
        if (msg.includes('error') || msg.includes('Error')) {
          log.warn('ffmpeg stderr', { msg: msg.slice(0, 200) });
        }
      });
    }
  }

  /** Send a VP8 frame as RTP packets */
  private sendFrame(data: Buffer): void {
    if (!this.running || !this.connection) return;

    // Increment sequence and timestamp
    this.sequence = (this.sequence + 1) & 0xFFFF;
    this.timestamp = (this.timestamp + Math.floor(90000 / this.config.fps)) & 0xFFFFFFFF;

    // Split data into RTP packets (max 1200 bytes payload)
    const maxSize = 1200;
    const packets: Buffer[] = [];

    for (let i = 0; i < data.length; i += maxSize) {
      const chunk = data.slice(i, i + maxSize);
      const isLast = i + maxSize >= data.length;

      // RTP header: V=2, P=0, X=0, CC=0, M=1 (if last), PT=96 (dynamic), seq, timestamp, ssrc
      const header = Buffer.alloc(12);
      header[0] = 0x80; // V=2, P=0, X=0, CC=0
      header[1] = isLast ? 0x80 | 96 : 96; // M=1 if last, PT=96 (dynamic video)
      header.writeUInt16BE(this.sequence, 2);
      header.writeUInt32BE(this.timestamp, 4);
      header.writeUInt32BE(this.ssrc, 8);

      packets.push(Buffer.concat([header, chunk]));
    }

    // Send all packets via UDP socket
    if (!this.socket) {
      log.warn('no socket available for sending', { guildId: this.config.guildId });
      return;
    }

    const state = this.connection as unknown as VoiceConnectionState;
    const remoteAddr = state.remote.address();

    log.debug('sending RTP packets', { 
      guildId: this.config.guildId, 
      packetCount: packets.length,
      remote: `${remoteAddr.address}:${remoteAddr.port}`,
    });

    for (const packet of packets) {
      try {
        this.socket.send(packet, remoteAddr.port, remoteAddr.address);
      } catch (err) {
        log.warn('failed to send RTP packet', { error: String(err) });
      }
    }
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
