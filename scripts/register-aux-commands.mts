// language: TypeScript, file: scripts/register-aux-commands.mts
// One-shot global slash-command registration for AIM MUSIC / STAY / TALKS.
// Usage: npx tsx scripts/register-aux-commands.mts
import 'dotenv/config';
import { REST, Routes } from 'discord.js';

const jobs: Array<[string, string | undefined, string | undefined, () => Promise<unknown[]>]> = [
  ['AIM MUSIC', process.env.AIM_MUSIC_TOKEN, process.env.AIM_MUSIC_CLIENT_ID, async () => {
    const m = await import('../apps/aim-music/src/commands.ts');
    // registerMusicCommands wires handlers; the raw builders live inside. Rebuild here via a temp client-free path:
    const { buildMusicCommandData } = await import('../apps/aim-music/src/commands.ts').catch(() => ({ buildMusicCommandData: null })) as never as { buildMusicCommandData?: () => unknown[] };
    if (buildMusicCommandData) return buildMusicCommandData();
    return [];
  }],
  ['AIM STAY', process.env.AIM_STAY_TOKEN, process.env.AIM_STAY_CLIENT_ID, async () => {
    const m = await import('../apps/aim-stay/src/commands.ts');
    const { buildStayCommandData } = await import('../apps/aim-stay/src/commands.ts').catch(() => ({ buildStayCommandData: null })) as never as { buildStayCommandData?: () => unknown[] };
    if (buildStayCommandData) return buildStayCommandData();
    return [];
  }],
  ['AIM TALKS', process.env.AIM_TALKS_TOKEN, process.env.AIM_TALKS_CLIENT_ID, async () => {
    const { buildTalksCommandData } = await import('../apps/aim-talks/src/commands.ts').catch(() => ({ buildTalksCommandData: null })) as never as { buildTalksCommandData?: () => unknown[] };
    if (buildTalksCommandData) return buildTalksCommandData();
    return [];
  }],
];

for (const [name, token, clientId, build] of jobs) {
  if (!token || !clientId) { console.log(`${name}: missing token/client id in env`); continue; }
  try {
    const body = await build();
    if (!body.length) { console.log(`${name}: no command data exported — needs builder export`); continue; }
    const rest = new REST().setToken(token);
    const res = (await rest.put(Routes.applicationCommands(clientId), { body })) as unknown[];
    console.log(`${name}: registered ${res.length} global commands`);
  } catch (e) {
    console.log(`${name}: FAILED ${String(e).slice(0, 160)}`);
  }
}
