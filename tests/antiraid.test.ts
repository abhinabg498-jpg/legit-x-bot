// language: TypeScript, tests — anti-raid join detection + account age risk
import { test } from 'node:test';
import assert from 'node:assert';

const { recordJoin, accountAgeRisk } = await import('../apps/secure-aim-x/src/security/antiraid.ts');

test('recordJoin: raid detected at threshold within window', () => {
  const now = Date.now();
  for (let i = 0; i < 9; i++) {
    const r = recordJoin('g1', 10, 30, now + i * 1000);
    if (i < 9) assert.equal(r.raid, false);
  }
  const final = recordJoin('g1', 10, 30, now + 10_000);
  assert.equal(final.count, 10);
  assert.equal(final.raid, true);
});

test('recordJoin: separate guilds independent', () => {
  const now = Date.now();
  recordJoin('gA', 3, 30, now);
  recordJoin('gA', 3, 30, now);
  const r = recordJoin('gB', 3, 30, now);
  assert.equal(r.count, 1);
});

test('accountAgeRisk: old accounts score 0', () => {
  const old = new Date(Date.now() - 90 * 24 * 3600_000);
  assert.equal(accountAgeRisk(old), 0);
});

test('accountAgeRisk: fresh accounts score high', () => {
  const fresh = new Date(Date.now() - 60_000); // 1 minute old
  assert.ok(accountAgeRisk(fresh) >= 80);
  const hour = new Date(Date.now() - 3600_000); // 1 hour
  assert.ok(accountAgeRisk(hour) >= 55);
});

test('accountAgeRisk: 10-day account scores 20', () => {
  const d = new Date(Date.now() - 10 * 24 * 3600_000);
  assert.equal(accountAgeRisk(d), 20);
});
