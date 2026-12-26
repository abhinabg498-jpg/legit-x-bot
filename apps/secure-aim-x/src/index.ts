// language: TypeScript, bot: SECURE AIM X â€” entrypoint
import { bootstrapBot, GatewayIntentBits } from '@legitx/shared';
import { Partials, ActivityType } from 'discord.js';
import { registerCommands } from './commands/index.js';
import { registerSecurityListeners } from './security/listeners.js';
import { registerAntiRaid } from './security/antiraid.js';
import { registerAntiSpam } from './security/antispam.js';
import { registerAutoMod } from './security/automod.js';
import { registerEmojiAutomation } from './modules/emojiAutomation.js';
import { registerTicketHandlers } from './modules/tickets/handlers.js';
import { registerLogging } from './security/logging.js';
import { registerAiThreatEngine } from './security/threat-engine.js';
import { startHealthServer } from './health.js';

await bootstrapBot({
  name: 'secure-aim-x',
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildEmojisAndStickers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.GuildMember],
  presence: () => ({ name: '🛡️ THE BEST AI SECURITY IN THE WORLD', type: ActivityType.Watching, state: '🛡️ Mass-mention guard · Anti-nuke · Anti-raid · Auto-mod · Admin-mention auto-react · Ticket system · Emoji steal | Dashboard: legit-x-dashboard.vercel.app', status: 'dnd' as const }),
  heartbeat: { botId: 'secure-aim-x', name: 'SECURE AIM X' },
  setup: async ({ client, log }) => {
    await registerCommands(client);
    await registerSecurityListeners(client);
    registerAntiRaid(client);
    registerAntiSpam(client);
    registerAutoMod(client);
    registerAiThreatEngine(client);
    registerEmojiAutomation(client);
    await registerTicketHandlers(client);
    registerLogging(client);
    startHealthServer(log);
    log.info('SECURE AIM X fully armed');
  },
});
