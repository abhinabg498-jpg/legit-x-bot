// language: TypeScript, tests — music queue helpers (pure functions)
import { test } from 'node:test';
import assert from 'node:assert';

const { fmtDuration, progressBar } = await import('../apps/aim-music/src/queue.ts');

test('fmtDuration: seconds', () => {
  assert.equal(fmtDuration(0), '0:00');
  assert.equal(fmtDuration(65_000), '1:05');
});

test('fmtDuration: hours', () => {
  assert.equal(fmtDuration(3_661_000), '1:01:01');
});

test('progressBar: empty duration', () => {
  assert.equal(progressBar(0, 0), '▬'.repeat(12));
});

test('progressBar: partial progress', () => {
  const bar = progressBar(50, 100, 10);
  assert.ok(bar.includes('🔘'));
  assert.ok(bar.length >= 10);
});
