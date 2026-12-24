// language: TypeScript, tests — anti-nuke detection, trusted-user auth, thresholds
import { test } from 'node:test';
import assert from 'node:assert';

// Import pure functions (no DB or Discord connection needed)
const { recordEvent } = await import('../apps/secure-aim-x/src/security/antinuke.ts');

test('recordEvent: triggers at threshold', () => {
  const now = Date.now();
  const r1 = recordEvent('g1', 'u1', 'channel_delete', 3, 10, now);
  assert.equal(r1.violated, false);
  const r2 = recordEvent('g1', 'u1', 'channel_delete', 3, 10, now + 1000);
  assert.equal(r2.violated, false);
  const r3 = recordEvent('g1', 'u1', 'channel_delete', 3, 10, now + 2000);
  assert.equal(r3.violated, true);
  assert.equal(r3.count, 3);
});

test('recordEvent: window expiry resets count', () => {
  const now = Date.now();
  recordEvent('g2', 'u2', 'ban_add', 3, 10, now);
  recordEvent('g2', 'u2', 'ban_add', 3, 10, now + 500);
  // 20s later — outside the 10s window
  const r = recordEvent('g2', 'u2', 'ban_add', 3, 10, now + 20_000);
  assert.equal(r.count, 1);
  assert.equal(r.violated, false);
});

test('recordEvent: separate actors tracked independently', () => {
  const now = Date.now();
  recordEvent('g3', 'a', 'role_delete', 2, 10, now);
  const r = recordEvent('g3', 'b', 'role_delete', 2, 10, now);
  assert.equal(r.count, 1);
  assert.equal(r.violated, false);
});

test('recordEvent: separate events tracked independently', () => {
  const now = Date.now();
  recordEvent('g4', 'u', 'channel_delete', 2, 10, now);
  const r = recordEvent('g4', 'u', 'role_delete', 2, 10, now);
  assert.equal(r.count, 1);
});
