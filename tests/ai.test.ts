// language: TypeScript, tests — AI provider (mocked HTTP), rate limiter
import { test } from 'node:test';
import assert from 'node:assert';

// AI provider with no key → returns error, doesn't crash
const { AiProvider } = await import('../packages/shared/src/ai/provider.ts');

test('AiProvider: no key returns error gracefully', async () => {
  const p = new AiProvider({ baseUrl: 'http://localhost:1', apiKey: null, model: 'test' }, 'test', null);
  const r = await p.chat([{ role: 'user', content: 'hi' }]);
  assert.equal(r.ok, false);
  assert.ok(r.error);
});

test('AiProvider: unreachable endpoint returns error not throw', async () => {
  const p = new AiProvider({ baseUrl: 'http://127.0.0.1:1', apiKey: 'k', model: 'test' }, 'test', null);
  const r = await p.chat([{ role: 'user', content: 'hi' }]);
  assert.equal(r.ok, false);
});

// rate limiter (memory backend when REDIS_URL unset)
test('rateLimit: allows under limit, blocks over', async () => {
  const { rateLimit } = await import('../packages/shared/src/ratelimit.ts');
  const key = `test-${Date.now()}`;
  const r1 = await rateLimit(key, 2, 5);
  assert.equal(r1.ok, true);
  const r2 = await rateLimit(key, 2, 5);
  assert.equal(r2.ok, true);
  const r3 = await rateLimit(key, 2, 5);
  assert.equal(r3.ok, false);
});
