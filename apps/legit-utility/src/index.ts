// language: TypeScript, bot: LEGIT UTILITY — entrypoint
// Utility commands: ping, info, server-info, user-info, avatar.
// Independently deployable and restartable.
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType } from 'discord.js';
import { registerUtilityCommands } from './commands.js';
import { startHealthServer } from './health.js';

await bootstrapBot({
  name: 'legit-utility',
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Message, Partials.Channel],
  presence: () => ({ name: 'LEGIT UTILITY | /ping /info /server-info', type: ActivityType.Watching, status: 'online' as const }),
  heartbeat: { botId: 'legit-utility', name: 'LEGIT UTILITY' },
  setup: async ({ client, log }) => {
    await registerUtilityCommands(client);
    startHealthServer(log);
    log.info('LEGIT UTILITY ready');
  },
});
