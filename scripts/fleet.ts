// language: TypeScript, scripts/fleet.ts
// Single-process fleet runner — one Node runtime, one tsx/esbuild pipeline,
// four Discord clients. Cuts RSS from ~290 MB (4 processes) to ~150-190 MB
// so the whole fleet fits a 256 MB free container.
// Failure isolation: each bot import is settled independently; a login/config
// failure in one bot never terminates the other three (FLEET_SINGLE=1).
import { readdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

// Must be set before any bot module imports @legitx/shared/bootstrap.
process.env.FLEET_SINGLE = '1';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const fleet = process.env.BOT_FLEET;
const ids: string[] = fleet && fleet.trim()
  ? fleet.split(',').map((s) => s.trim().split(':')[0]!).filter(Boolean)
  : readdirSync(join(root, 'apps'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .filter((d) => existsSync(join(root, 'apps', d, 'src', 'index.ts')))
      .sort();

if (ids.length === 0) {
  console.error('[fleet] no bot workspaces found');
  process.exit(1);
}

console.log(`[fleet] single-process mode — booting ${ids.length} bots: ${ids.join(', ')}`);

const results = await Promise.allSettled(
  ids.map(async (id) => {
    const entry = join(root, 'apps', id, 'src', 'index.ts');
    if (!existsSync(entry)) throw new Error(`missing entrypoint ${entry}`);
    await import(pathToFileURL(entry).href);
    return id;
  }),
);

for (const [i, r] of results.entries()) {
  if (r.status === 'rejected') {
    console.error(`[fleet] ${ids[i]} failed to boot: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`);
  }
}

// Keep the process alive as long as at least one Discord client is connected.
const alive = results.some((r) => r.status === 'fulfilled');
if (!alive) {
  console.error('[fleet] every bot failed to boot — exiting');
  process.exit(1);
}
console.log('[fleet] boot phase complete — all ready bots are live');

process.on('SIGTERM', () => {
  console.log('[fleet] SIGTERM — shutting down');
  setTimeout(() => process.exit(0), 1500);
});
process.on('SIGINT', () => {
  console.log('[fleet] SIGINT — shutting down');
  setTimeout(() => process.exit(0), 1500);
});
