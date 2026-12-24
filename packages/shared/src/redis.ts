// language: TypeScript, package: @legitx/shared
// Redis with in-memory fallback. If REDIS_URL is unset, every op works
// against a local Map so single-process dev runs without infrastructure.
import { optionalEnv } from './config.js';

type Entry = { value: string; expiresAt: number | null };

class MemoryBackend {
  private map = new Map<string, Entry>();
  async get(k: string): Promise<string | null> {
    const e = this.map.get(k);
    if (!e) return null;
    if (e.expiresAt && e.expiresAt < Date.now()) { this.map.delete(k); return null; }
    return e.value;
  }
  async set(k: string, v: string, ttlSec?: number): Promise<void> {
    this.map.set(k, { value: v, expiresAt: ttlSec ? Date.now() + ttlSec * 1000 : null });
  }
  async del(k: string): Promise<void> { this.map.delete(k); }
  async incrTtl(k: string, windowSec: number): Promise<number> {
    const cur = await this.get(k);
    const n = (cur ? parseInt(cur, 10) : 0) + 1;
    const existing = this.map.get(k);
    const expiresAt = existing?.expiresAt ?? Date.now() + windowSec * 1000;
    this.map.set(k, { value: String(n), expiresAt });
    return n;
  }
}

type RedisLike = {
  get(k: string): Promise<string | null>;
  set(k: string, v: string, mode?: string, ttl?: number): Promise<unknown>;
  del(k: string): Promise<unknown>;
  incr(key: string): Promise<number>;
  expire(key: string, s: number): Promise<unknown>;
  on(ev: string, fn: (...args: unknown[]) => void): unknown;
  ping(): Promise<string>;
};

let backend: MemoryBackend | RedisLike | null = null;
let usingRedis = false;

export async function getCache(): Promise<MemoryBackend | RedisLike> {
  if (backend) return backend;
  const url = optionalEnv.redisUrl();
  if (url) {
    try {
      const mod = await import('ioredis') as unknown as { default: new (url: string, opts?: Record<string, unknown>) => RedisLike };
      const Redis = mod.default;
      const client = new Redis(url, { maxRetriesPerRequest: 2, lazyConnect: false });
      client.on('error', () => { /* logged by caller; fall back silently per-op */ });
      await client.ping();
      backend = client as unknown as RedisLike;
      usingRedis = true;
      return backend;
    } catch {
      // fall through to memory
    }
  }
  backend = new MemoryBackend();
  return backend;
}

export const isRedis = () => usingRedis;

export async function cacheGet(key: string): Promise<string | null> {
  return (await getCache()).get(key);
}

export async function cacheSet(key: string, value: string, ttlSec?: number): Promise<void> {
  const c = await getCache();
  if (usingRedis) {
    if (ttlSec) await (c as RedisLike).set(key, value, 'EX', ttlSec);
    else await (c as RedisLike).set(key, value);
  } else {
    await (c as MemoryBackend).set(key, value, ttlSec);
  }
}

export async function cacheDel(key: string): Promise<void> {
  await (await getCache()).del(key);
}

/** Sliding-window counter: returns count in the current window. */
export async function rateHit(key: string, windowSec: number): Promise<number> {
  const c = await getCache();
  if (usingRedis) {
    const n = await (c as RedisLike).incr(key);
    if (n === 1) await (c as RedisLike).expire(key, windowSec);
    return n;
  }
  return (c as MemoryBackend).incrTtl(key, windowSec);
}
