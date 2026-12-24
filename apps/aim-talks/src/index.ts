// language: TypeScript, bot: AIM TALKS — entrypoint
// Conversational AI: mention/reply activation, multilingual, context memory.
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType } from 'discord.js';
import { registerTalksHandlers } from './handlers.js';
import { registerTalksCommands } from './commands.js';

await bootstrapBot({
  name: 'aim-talks',
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Message, Partials.Channel],
  presence: () => ({ name: '🤖 AI CHAT BOT CREATED BY LEGIT AIM', type: ActivityType.Playing, state: '💬 @mention · Reply · DM · Chat-mode | EN / हिंदी / नेपाली trilingual | Roast-back | Dashboard: legit-x-dashboard.vercel.app', status: 'online' as const }),
  heartbeat: { botId: 'aim-talks', name: 'AIM TALKS' },
  setup: async ({ client, log }) => {
    await registerTalksHandlers(client);
    await registerTalksCommands(client);
    log.info('AIM TALKS ready');
  },
});
