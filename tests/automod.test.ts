// language: TypeScript, tests — automod content inspection (phishing, scam, invite)
import { test } from 'node:test';
import assert from 'node:assert';

const { inspectMessage } = await import('../apps/secure-aim-x/src/security/automod.ts');

const defaultCfg = {
  antiLink: false, antiInvite: true, antiPhishing: true, antiScam: true,
  allowlistedDomains: ['discord.com', 'github.com'], allowlistedInvites: [],
};

test('detects discord invite', async () => {
  const r = await inspectMessage('join my server discord.gg/abc123', defaultCfg);
  assert.equal(r.violation, 'invite');
});

test('allows allowlisted invite', async () => {
  const r = await inspectMessage('join discord.gg/myserver', { ...defaultCfg, allowlistedInvites: ['myserver'] });
  assert.equal(r.violation, null);
});

test('detects phishing lookalike domain', async () => {
  const r = await inspectMessage('free nitro at https://dlscord.gift/claim', defaultCfg);
  assert.equal(r.violation, 'phishing');
});

test('detects scam pattern', async () => {
  const r = await inspectMessage('get free nitro here!!', defaultCfg);
  assert.equal(r.violation, 'scam');
});

test('normal message passes', async () => {
  const r = await inspectMessage('hey check out https://github.com/example/repo', defaultCfg);
  assert.equal(r.violation, null);
});

test('anti-link blocks non-allowlisted domain', async () => {
  const r = await inspectMessage('visit https://randomsite.com', { ...defaultCfg, antiLink: true });
  assert.equal(r.violation, 'link');
});

test('anti-link allows allowlisted domain', async () => {
  const r = await inspectMessage('see https://github.com/test', { ...defaultCfg, antiLink: true });
  assert.equal(r.violation, null);
});
