// language: TypeScript, bot: AIM MUSIC — entrypoint
// Requires a Lavalink v4 server (see infra/docker-compose.yml).
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType } from 'discord.js';
import { LavalinkManager } from 'lavalink-client';
import { registerMusicCommands } from './commands.js';
import { registerMusicEvents } from './events.js';
import { QueueManager } from './queue.js';

export let lavalink: LavalinkManager;

await bootstrapBot({
  name: 'aim-music',
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel],
  presence: () => ({ name: '🎧 /play', type: ActivityType.Listening }),
  setup: async ({ client, log, env }) => {
    const { optionalEnv } = await import('@legitx/shared');
    const lc = optionalEnv.lavalink();

    lavalink = new LavalinkManager({
      nodes: [{
        authorization: lc.password,
        host: new URL(lc.url).hostname,
        port: parseInt(new URL(lc.url).port || '2333', 10),
        secure: lc.secure,
      }],
      sendToShard: (guildId, payload) => client.guilds.cache.get(guildId)?.shard?.send(payload),
      client: { id: env.clientId, username: 'AIM MUSIC' },
      autoMove: true,
    });

    client.on('raw', (d) => lavalink.sendRawData(d));
    (lavalink.nodeManager as unknown as { on: (e: string, fn: (...a: unknown[]) => void) => void }).on('connect', () => log.info('lavalink connected'));
    (lavalink.nodeManager as unknown as { on: (e: string, fn: (...a: unknown[]) => void) => void }).on('error', (...a: unknown[]) => log.error('lavalink error', { error: String(a[1] ?? a[0]) }));

    await lavalink.init({ id: env.clientId });
    registerMusicCommands(client, lavalink);
    registerMusicEvents(client, lavalink);
    await QueueManager.restoreAll(client, lavalink);
    log.info('AIM MUSIC ready');
  },
});
