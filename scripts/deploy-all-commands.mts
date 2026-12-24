// language: TypeScript, file: scripts/deploy-all-commands.mts
// One-shot global slash-command registration for every bot with commands.
// Usage: npx tsx scripts/deploy-all-commands.mts [dotenv-path]
import 'dotenv/config';
import { REST, Routes } from 'discord.js';

const { securityCommands } = await import('../apps/secure-aim-x/src/commands/security.js').catch(() => import('../apps/secure-aim-x/src/commands/security.ts'));
const { moderationCommands } = await import('../apps/secure-aim-x/src/commands/moderation.js').catch(() => import('../apps/secure-aim-x/src/commands/moderation.ts'));
const { emojiCommands } = await import('../apps/secure-aim-x/src/commands/emoji.js').catch(() => import('../apps/secure-aim-x/src/commands/emoji.ts'));
const { ticketCommands } = await import('../apps/secure-aim-x/src/commands/tickets.js').catch(() => import('../apps/secure-aim-x/src/commands/tickets.ts'));
const { utilityCommands } = await import('../apps/secure-aim-x/src/commands/utility.js').catch(() => import('../apps/secure-aim-x/src/commands/utility.ts'));

const commands = [...securityCommands, ...moderationCommands, ...emojiCommands, ...ticketCommands, ...utilityCommands];
const body = commands.map((c: any) => (c.data.toJSON ? c.data.toJSON() : c.data));

const token = process.env.SECURE_AIM_X_TOKEN;
const clientId = process.env.SECURE_AIM_X_CLIENT_ID;
if (!token || !clientId) {
  console.error('missing SECURE_AIM_X_TOKEN / SECURE_AIM_X_CLIENT_ID');
  process.exit(1);
}

const rest = new REST().setToken(token);
const res = (await rest.put(Routes.applicationCommands(clientId), { body })) as unknown[];
console.log(`registered ${res.length} global slash commands for SECURE AIM X`);
