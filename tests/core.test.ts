// language: TypeScript, tests — emoji parsing, ticket customId, crypto, permissions
import { test } from 'node:test';
import assert from 'node:assert';

// ---- emoji reference parsing ----
const { parseTicketCustomId, ticketCustomId } = await import('../apps/secure-aim-x/src/modules/tickets/engine.ts');

test('ticket customId roundtrip', () => {
  const id = ticketCustomId(5, 12, 'create');
  const parsed = parseTicketCustomId(id);
  assert.deepEqual(parsed, { panelId: 5, categoryId: 12, action: 'create' });
});

test('ticket customId: null category serializes as any', () => {
  const id = ticketCustomId(1, null, 'create');
  assert.ok(id.includes(':any:'));
  const parsed = parseTicketCustomId(id);
  assert.equal(parsed?.categoryId, null);
});

test('ticket customId: rejects foreign prefixes', () => {
  assert.equal(parseTicketCustomId('random-id:1:2:create'), null);
});

// ---- crypto roundtrip ----
process.env.ENCRYPTION_KEY = 'a'.repeat(64);
const { encryptSecret, decryptSecret, maskSecret } = await import('../packages/shared/src/crypto.ts');

test('encryptSecret/decryptSecret roundtrip', () => {
  const enc = encryptSecret('sk-test-abc123');
  assert.ok(enc.startsWith('v1:'));
  assert.equal(decryptSecret(enc), 'sk-test-abc123');
});

test('decryptSecret: tampered blob returns null', () => {
  const enc = encryptSecret('secret');
  const tampered = enc.slice(0, -5) + 'XXXXX';
  assert.equal(decryptSecret(tampered), null);
});

test('maskSecret: hides middle', () => {
  const m = maskSecret('sk-1234567890abcdef');
  assert.ok(m.startsWith('sk-1'));
  assert.ok(m.endsWith('cdef'));
  assert.ok(m.includes('…'));
});

// ---- antispam pure check ----
const { checkSpam } = await import('../apps/secure-aim-x/src/security/antispam.ts');

test('checkSpam: no spam under threshold', () => {
  const cfg = { msgThreshold: 5, windowSec: 5, duplicateThreshold: 4, timeoutMinutes: 10, action: 'both' as const };
  const r = checkSpam('u1', 'hello', cfg);
  assert.equal(r.spam, false);
});

test('checkSpam: rate spam detected', () => {
  const cfg = { msgThreshold: 3, windowSec: 5, duplicateThreshold: 4, timeoutMinutes: 10, action: 'both' as const };
  const now = Date.now();
  checkSpam('u2', 'a', cfg, now);
  checkSpam('u2', 'b', cfg, now + 100);
  const r = checkSpam('u2', 'c', cfg, now + 200);
  assert.equal(r.spam, true);
  assert.ok(r.reason?.startsWith('rate'));
});

test('checkSpam: duplicate spam detected', () => {
  const cfg = { msgThreshold: 100, windowSec: 5, duplicateThreshold: 3, timeoutMinutes: 10, action: 'both' as const };
  const now = Date.now();
  checkSpam('u3', 'same', cfg, now);
  checkSpam('u3', 'same', cfg, now + 100);
  const r = checkSpam('u3', 'same', cfg, now + 200);
  assert.equal(r.spam, true);
  assert.ok(r.reason?.startsWith('duplicate'));
});
