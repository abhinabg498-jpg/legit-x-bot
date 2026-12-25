// language: JavaScript (ESM), scripts/start-all.mjs
// Process supervisor: runs all bot workspaces, restarts any that die,
// forwards logs with prefixes. Ctrl+C stops everything.
// Bot list is dynamic: BOT_FLEET env var ("id:name" comma-separated) or
// auto-discovered from apps/*/src/index.ts workspaces.
import { spawn } from 'node:child_process';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import 'dotenv/config';

function discoverBots() {
  const fleet = process.env.BOT_FLEET;
  if (fleet && fleet.trim()) {
    return fleet.split(',').map((s) => {
      const [id, ...rest] = s.trim().split(':');
      return { name: id, script: `apps/${id}/src/index.ts` };
    }).filter((b) => b.name);
  }
  const appsDir = join(process.cwd(), 'apps');
  const dirs = readdirSync(appsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  return dirs.filter((d) => existsSync(join(appsDir, d, 'src', 'index.ts')))
    .map((d) => ({ name: d, script: `apps/${d}/src/index.ts` }));
}

const BOTS = discoverBots();

if (BOTS.length === 0) {
  console.error('[start-all] No bot workspaces found. Set BOT_FLEET env var or create apps/*/src/index.ts');
  process.exit(1);
}

console.log(`[start-all] Supervising ${BOTS.length} bots: ${BOTS.map((b) => b.name).join(', ')}`);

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
