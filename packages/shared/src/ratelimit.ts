// language: TypeScript, package: @legitx/shared
// Simple token-bucket rate limiter on top of the cache backend.
import { rateHit } from './redis.js';

export interface RateResult { ok: boolean; count: number; remaining: number; }

/** Allow `limit` hits per `windowSec` per key. Returns ok=false when over. */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<RateResult> {
  const count = await rateHit(key, windowSec);
  return { ok: count <= limit, count, remaining: Math.max(0, limit - count) };
}

/** Discord-interaction scoped helper: per-user-per-guild command limiter. */
export async function interactionRate(guildId: string, userId: string, command: string, limit = 5, windowSec = 10): Promise<RateResult> {
  return rateLimit(`rl:${guildId}:${userId}:${command}`, limit, windowSec);
}
