// language: JavaScript (ESM), scripts/start-all.mjs
// Process supervisor: runs all four bots, restarts any that die,
// forwards logs with prefixes. Ctrl+C stops everything.
import { spawn } from 'node:child_process';
import 'dotenv/config';

const BOTS = [
  { name: 'secure-aim-x', script: 'apps/secure-aim-x/src/index.ts' },
  { name: 'aim-music', script: 'apps/aim-music/src/index.ts' },
  { name: 'aim-stay', script: 'apps/aim-stay/src/index.ts' },
  { name: 'aim-talks', script: 'apps/aim-talks/src/index.ts' },
];

const procs = new Map();
let shuttingDown = false;

function start(bot) {
  if (shuttingDown) return;
  const p = spawn('npx', ['tsx', bot.script], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
    shell: process.platform === 'win32',
  });
  const tag = `[${bot.name}]`;
  p.stdout.on('data', (d) => d.toString().split('\n').filter(Boolean).forEach((l) => console.log(`${tag} ${l}`)));
  p.stderr.on('data', (d) => d.toString().split('\n').filter(Boolean).forEach((l) => console.error(`${tag} ${l}`)));
  p.on('exit', (code) => {
    if (shuttingDown) return;
    console.error(`${tag} exited (code ${code}) — restarting in 5s`);
    setTimeout(() => start(bot), 5000);
  });
  procs.set(bot.name, p);
  console.log(`${tag} started (pid ${p.pid})`);
}

for (const b of BOTS) start(b);

const shutdown = () => {
  shuttingDown = true;
  console.log('\nshutting down all bots…');
  for (const [, p] of procs) { try { p.kill('SIGTERM'); } catch { /* already dead */ } }
  setTimeout(() => process.exit(0), 2000);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
