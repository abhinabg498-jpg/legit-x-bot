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

export async function bootstrapBot(opts: BootstrapOptions): Promise<void> {
  const log = createLogger(opts.name);

  process.on('unhandledRejection', (r) => log.error('unhandledRejection', { reason: String(r) }));
  process.on('uncaughtException', (e) => log.error('uncaughtException', { error: e.stack ?? String(e) }));

  // 1. env â€” fail loudly with variable names
  let env: BotEnv;
  try {
    env = loadBotEnv(opts.name);
  } catch (e) {
    log.error(String(e instanceof Error ? e.message : e));
    process.exit(1);
  }

  // 2. db
  try {
    await connectDb();
    getModels(); // register models
    log.info('database connected');
  } catch (e) {
    log.error('database connection failed', { error: e instanceof Error ? e.message : String(e) });
    process.exit(1);
  }

  // 3. discord client
  const client = new Client({
    intents: opts.intents,
    partials: opts.partials ?? [Partials.Message, Partials.Channel, Partials.Reaction],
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
      process.exit(1);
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
    log.error('discord login failed â€” check token', { error: e instanceof Error ? e.message : String(e) });
    process.exit(1);
  }
}

export { GatewayIntentBits };
