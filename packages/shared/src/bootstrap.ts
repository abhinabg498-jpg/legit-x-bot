// language: TypeScript, package: @legitx/shared
// Shared bot bootstrap: client creation, graceful shutdown, process
// supervision concerns (unhandled rejection logging), health self-check.
import { Client, GatewayIntentBits, Partials, ActivityType, Events } from 'discord.js';
import { createLogger, Logger } from './logger.js';
import { loadBotEnv, BotEnv } from './config.js';
import { connectDb, closeDb } from './db/index.js';
import { getModels } from './db/models/index.js';

export interface BootstrapOptions {
  name: string;
  intents: GatewayIntentBits[];
  partials?: Partials[];
  /** Called once DB is ready and client is logged in. Register listeners here. */
  setup: (ctx: { client: Client; log: Logger; env: BotEnv }) => Promise<void>;
  presence?: () => { name: string; type: ActivityType; state?: string; status?: 'online' | 'dnd' | 'idle' | 'invisible'; }
  /** Fleet heartbeat identity — when set, the bot posts online status to Neon every 30s. */
  heartbeat?: { botId: string; name: string };
}

// In single-process fleet mode four bots share one Node process; install the
// process-level safety nets once instead of once per bot (avoids 4x duplicate logs).
let processHandlersInstalled = false;

export async function bootstrapBot(opts: BootstrapOptions): Promise<void> {
  const log = createLogger(opts.name);
  // In single-process fleet mode one bot's failure must not kill the others:
  // throw (so Promise.allSettled in scripts/fleet.ts isolates it) instead of exit.
  const SINGLE = process.env.FLEET_SINGLE === '1';
  const fatal = (msg: string): never => {
    log.error(msg);
    if (SINGLE) throw new Error(msg);
    process.exit(1);
  };

  if (!processHandlersInstalled) {
    processHandlersInstalled = true;
    process.on('unhandledRejection', (r) => log.error('unhandledRejection', { reason: String(r) }));
    process.on('uncaughtException', (e) => log.error('uncaughtException', { error: e.stack ?? String(e) }));
  }

  // 1. env â€” fail loudly with variable names
  let env: BotEnv;
  try {
    env = loadBotEnv(opts.name);
  } catch (e) {
    return fatal(String(e instanceof Error ? e.message : e));
  }

  // 2. db
  try {
    await connectDb();
    getModels(); // register models
    log.info('database connected');
  } catch (e) {
    return fatal(`database connection failed: ${e instanceof Error ? e.message : String(e)}`);
  }

  // 3. discord client — message sweeper keeps the cache bounded on 256 MB hosts
  const client = new Client({
    intents: opts.intents,
    partials: opts.partials ?? [Partials.Message, Partials.Channel, Partials.Reaction],
    sweepers: {
      messages: { interval: 180, lifetime: 600 },
    },
  });

  client.once(Events.ClientReady, async (c) => {
    log.info(`logged in as ${c.user.tag} (${c.user.id}) â€” ${c.guilds.cache.size} guilds`);
    if (opts.presence) {
      const p = opts.presence();
      c.user.setPresence({ activities: [{ name: p.name, type: p.type, state: p.state }], status: p.status ?? 'online' });
    }
    try {
      await opts.setup({ client, log, env });
    } catch (e) {
      log.error('setup failed', { error: e instanceof Error ? e.stack : String(e) });
      if (!SINGLE) process.exit(1);
    }

    // fleet heartbeat — report online status to dashboard
    if (opts.heartbeat) {
      const { startHeartbeat } = await import('./heartbeat.js');
      const hb = startHeartbeat(opts.heartbeat.botId, opts.heartbeat.name, () => ({
        guildCount: client.guilds.cache.size,
        latency: client.ws.ping ?? 0,
      }));
      client.once(Events.ShardDisconnect, () => clearInterval(hb));
    }
  });

  const shutdown = async (sig: string) => {
    log.info(`${sig} received â€” shutting down`);
    try { await client.destroy(); } catch { /* already down */ }
    try { await closeDb(); } catch { /* best effort */ }
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await client.login(env.token);
  } catch (e) {
    return fatal(`discord login failed — check token: ${e instanceof Error ? e.message : String(e)}`);
  }
}

export { GatewayIntentBits };
