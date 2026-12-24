// language: JavaScript (ESM), scripts/deploy-commands.mjs
// Manually deploy slash commands for a specific bot (useful when tokens
// change or you want to force-refresh without a restart).
// Usage: node scripts/deploy-commands.mjs <bot-name>
// bot-name: secure-aim-x | aim-music | aim-stay | aim-talks
import 'dotenv/config';

const bot = process.argv[2];
if (!bot) {
  console.error('Usage: node scripts/deploy-commands.mjs <bot-name>');
  process.exit(1);
}

const TOKEN = process.env[`${bot.toUpperCase().replace(/-/g, '_')}_TOKEN`];
const CLIENT_ID = process.env[`${bot.toUpperCase().replace(/-/g, '_')}_CLIENT_ID`];
if (!TOKEN || !CLIENT_ID) {
  console.error(`❌ ${bot.toUpperCase().replace(/-/g, '_')}_TOKEN or _CLIENT_ID not set in .env`);
  process.exit(1);
}

const shared = await import('../packages/shared/dist/index.js').catch(() => import('../packages/shared/src/index.js'));
const { createLogger } = shared;
const log = createLogger('deploy-commands');

// import the command modules from the right bot
let commands = [];
try {
  if (bot === 'secure-aim-x') {
    const m = await import('../apps/secure-aim-x/src/commands/index.js');
    // registry is built internally; pull raw exports
    const { securityCommands } = await import('../apps/secure-aim-x/src/commands/security.js');
    const { moderationCommands } = await import('../apps/secure-aim-x/src/commands/moderation.js');
    const { emojiCommands } = await import('../apps/secure-aim-x/src/commands/emoji.js');
    const { ticketCommands } = await import('../apps/secure-aim-x/src/commands/tickets.js');
    const { utilityCommands } = await import('../apps/secure-aim-x/src/commands/utility.js');
    commands = [...securityCommands, ...moderationCommands, ...emojiCommands, ...ticketCommands, ...utilityCommands];
  } else {
    console.error(`❌ Manual deploy not needed for ${bot} — commands auto-register on startup.`);
    process.exit(0);
  }
} catch (e) {
  console.error(`❌ Failed to load commands: ${e.message}`);
  console.error('   Build shared first: npm run build:shared');
  process.exit(1);
}

const { REST, Routes } = await import('discord.js');
const rest = new REST().setToken(TOKEN);

try {
  const body = commands.map((c) => c.data);
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body });
  log.info(`✓ deployed ${body.length} global commands for ${bot}`);
} catch (e) {
  console.error(`✗ deployment failed: ${e.message}`);
  process.exit(1);
}
