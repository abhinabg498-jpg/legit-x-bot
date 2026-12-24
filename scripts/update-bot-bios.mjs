// language: JavaScript — update all 4 bot application descriptions (bios) with dashboard link
// Reads .env manually to avoid ESM/CJS dotenv issues.
import * as fs from 'node:fs';

const BASE = 'https://discord.com/api/v10';
const DASHBOARD = 'https://legit-x-dashboard.vercel.app';

function loadEnv() {
  const raw = fs.readFileSync('.env', 'utf8');
  const env = {};
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (m) env[m[1]] = m[2].replace(/^"|"$|^'|'$/g, '');
  }
  return env;
}

const env = loadEnv();

const bots = [
  { name: 'SECURE AIM X', token: env.SECURE_AIM_X_TOKEN, clientId: env.SECURE_AIM_X_CLIENT_ID },
  { name: 'AIM MUSIC', token: env.AIM_MUSIC_TOKEN, clientId: env.AIM_MUSIC_CLIENT_ID },
  { name: 'AIM STAY', token: env.AIM_STAY_TOKEN, clientId: env.AIM_STAY_CLIENT_ID },
  { name: 'AIM TALKS', token: env.AIM_TALKS_TOKEN, clientId: env.AIM_TALKS_CLIENT_ID },
];

const bio = (name) => `LEGIT X BOTS · ${name} · Dashboard: ${DASHBOARD} · Built by LEGIT AIM`;

async function main() {
  for (const b of bots) {
    if (!b.token || !b.clientId) {
      console.log(`${b.name}: SKIP (missing env)`);
      continue;
    }
    try {
      const res = await fetch(`${BASE}/applications/${b.clientId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bot ${b.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ description: bio(b.name) }),
      });
      const txt = await res.text();
      if (res.ok) {
        console.log(`${b.name}: BIO UPDATED → ${bio(b.name)}`);
      } else {
        console.log(`${b.name}: FAILED ${res.status} ${txt.slice(0, 200)}`);
      }
    } catch (e) {
      console.log(`${b.name}: ERROR ${e.message}`);
    }
  }
  process.exit(0);
}
main();
