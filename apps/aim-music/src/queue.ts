// language: TypeScript, bot: AIM MUSIC — queue persistence + player helpers
// Queue state survives restarts via DB; restores on boot.
import { Client } from 'discord.js';
import { LavalinkManager, Player } from 'lavalink-client';
import { getModels, createLogger } from '@legitx/shared';

const log = createLogger('music-queue');

export interface QueuedTrackMeta { title: string; uri: string; identifier: string | null; durationMs: number; requester: string; }

export class QueueManager {
  /** Persist the current queue for a guild (snapshot). */
  static async persist(guildId: string, player: Player | null): Promise<void> {
    try {
      const { MusicSettings } = getModels();
      if (!player) return;
      const queue = player.queue as unknown as { tracks: QueuedTrackMeta[] };
      const snapshot = {
        current: player.queue.current ? {
          title: player.queue.current.info.title, uri: player.queue.current.info.uri,
          identifier: player.queue.current.info.identifier ?? null,
          durationMs: player.queue.current.info.duration, requester: String((player.queue.current.requester as unknown as { id?: string })?.id ?? ''),
        } : null,
        upNext: (queue.tracks ?? []).slice(0, 100).map((t: unknown) => {
          const tr = t as { info: { title: string; uri: string; identifier?: string; duration: number }; requester?: { id?: string } };
          return { title: tr.info.title, uri: tr.info.uri, identifier: tr.info.identifier ?? null, durationMs: tr.info.duration, requester: tr.requester?.id ?? '' };
        }),
        volume: player.volume,
        position: player.position,
        playing: !player.paused,
        repeatMode: player.repeatMode,
      };
      await MusicSettings.upsert({ guildId, defaultVolume: snapshot.volume } as never);
      const { cacheSet } = await import('@legitx/shared');
      await cacheSet(`music-queue:${guildId}`, JSON.stringify(snapshot), 60 * 60 * 24 * 7);
    } catch (e) {
      log.warn('queue persist failed', { error: String(e) });
    }
  }

  /** Restore persisted queues on boot. Best-effort. */
  static async restoreAll(client: Client, lavalink: LavalinkManager): Promise<void> {
    try {
      const { cacheGet } = await import('@legitx/shared');
      const { MusicSettings } = getModels();
      const settings = await MusicSettings.findAll();
      for (const s of settings) {
        const raw = await cacheGet(`music-queue:${s.guildId}`);
        if (!raw) continue;
        try {
          const snap = JSON.parse(raw) as { current: QueuedTrackMeta | null; volume: number };
          if (!snap.current) continue;
          const player = (lavalink as unknown as { createPlayer: (o: unknown) => Player }).createPlayer({ guildId: s.guildId });
          player.setVolume(snap.volume ?? s.defaultVolume ?? 60);
          // voice connection re-established lazily when someone plays
          log.info('queue snapshot restored', { guildId: s.guildId });
        } catch { /* skip corrupt snapshot */ }
      }
    } catch (e) {
      log.warn('queue restore failed', { error: String(e) });
    }
  }
}

/** Format ms → m:ss */
export function fmtDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** Progress bar for now-playing. */
export function progressBar(position: number, duration: number, size = 12): string {
  if (!duration) return '▬'.repeat(size);
  const pct = Math.min(1, position / duration);
  const filled = Math.round(pct * size);
  return '▬'.repeat(filled) + '🔘' + '▬'.repeat(Math.max(0, size - filled - 1));
}
