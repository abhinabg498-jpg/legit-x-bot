// language: TypeScript, tests — AI threat engine pure logic (heuristic, validation, policy gate)
import { test } from 'node:test';
import assert from 'node:assert';

const { heuristicSuspicion, normalizeAnalysis, decidePolicy } = await import('../apps/secure-aim-x/src/security/threat-engine.ts');

test('heuristic: ordinary message scores low', () => {
  const r = heuristicSuspicion('hello everyone, how are you doing today?');
  assert.ok(r.score < 30, `expected <30, got ${r.score}`);
  assert.equal(r.signals.length, 0);
});

test('heuristic: scam + shortener scores high', () => {
  const r = heuristicSuspicion('FREE NITRO gift claim your reward at https://bit.ly/abc123', { accountAgeDays: 1 });
  assert.ok(r.score >= 60, `expected >=60, got ${r.score}`);
  assert.ok(r.signals.includes('url_shortener'));
  assert.ok(r.signals.includes('scam_keywords'));
});

test('heuristic: mass ping flags', () => {
  const r = heuristicSuspicion('@everyone join now');
  assert.ok(r.signals.includes('mass_ping'));
});

test('normalize: rejects invalid risk level / missing confidence', () => {
  assert.equal(normalizeAnalysis({ riskLevel: 'extreme', confidence: 0.9 }), null);
  assert.equal(normalizeAnalysis({ riskLevel: 'high' }), null);
  assert.equal(normalizeAnalysis(null), null);
});

test('normalize: clamps values and marks high/critical for review', () => {
  const a = normalizeAnalysis({
    category: 'phishing', riskLevel: 'high', riskScore: 250, confidence: 3,
    explanation: 'test', evidence: ['bit.ly'], recommendedAction: 'ban',
  });
  assert.ok(a);
  assert.equal(a!.riskScore, 100);
  assert.equal(a!.confidence, 1);
  assert.equal(a!.recommendedAction, 'review', 'unknown actions map to review, never ban');
  assert.equal(a!.requiresHumanReview, true);
});

const base = { category: 'scam', riskLevel: 'high' as const, riskScore: 70, confidence: 0.9, explanation: 'x', evidence: [], recommendedAction: 'delete' as const, requiresHumanReview: false };

test('policy: safe message ignored', () => {
  const d = decidePolicy({ ...base, riskLevel: 'safe', riskScore: 5 }, {});
  assert.equal(d.action, 'ignore');
});

test('policy: medium risk always human review, never auto action', () => {
  const d = decidePolicy({ ...base, riskLevel: 'medium', confidence: 0.99 }, { autoDelete: true });
  assert.equal(d.action, 'review');
  assert.equal(d.requiresHumanReview, true);
});

test('policy: low confidence high-risk goes to review', () => {
  const d = decidePolicy({ ...base, confidence: 0.5 }, { autoDelete: true });
  assert.equal(d.action, 'review');
});

test('policy: high confidence high risk auto-deletes when enabled', () => {
  const d = decidePolicy({ ...base, confidence: 0.9 }, { autoDelete: true });
  assert.equal(d.action, 'delete_warn');
});

test('policy: timeout requires explicit opt-in and critical + >=0.95 confidence', () => {
  const noOptIn = decidePolicy({ ...base, riskLevel: 'critical', confidence: 0.99 }, {});
  assert.equal(noOptIn.action, 'delete_warn', 'timeout must not fire without opt-in');
  const optIn = decidePolicy({ ...base, riskLevel: 'critical', confidence: 0.99 }, { autoTimeout: true });
  assert.equal(optIn.action, 'delete_timeout');
  const borderline = decidePolicy({ ...base, riskLevel: 'critical', confidence: 0.9 }, { autoTimeout: true });
  assert.notEqual(borderline.action, 'delete_timeout');
});

test('policy: autoDelete=false always defers to review', () => {
  const d = decidePolicy({ ...base, confidence: 0.99 }, { autoDelete: false });
  assert.equal(d.action, 'review');
});
