// language: TypeScript, bot: LEGIT MANAGEMENT — entrypoint
// Server management: config, role info, channel info, mod log.
// Independently deployable and restartable.
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType } from 'discord.js';
import { registerManagementCommands } from './commands.js';
import { startHealthServer } from './health.js';

await bootstrapBot({
  name: 'legit-management',
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel],
  presence: () => ({ name: 'LEGIT MANAGEMENT | /server-config /role-info /channel-info', type: ActivityType.Watching, status: 'online' as const }),
  heartbeat: { botId: 'legit-management', name: 'LEGIT MANAGEMENT' },
  setup: async ({ client, log }) => {
    await registerManagementCommands(client);
    startHealthServer(log);
    log.info('LEGIT MANAGEMENT ready');
  },
});
