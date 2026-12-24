// language: TypeScript, bot: SECURE AIM X — command registry
// Auto-registers all slash commands on ready. Each module exports
// { data, execute } pairs; this file gathers and dispatches them.
import { Client, Collection, Events, Interaction, ChatInputCommandInteraction } from 'discord.js';
import { REST, Routes } from 'discord.js';
import { createLogger, getModels, interactionRate } from '@legitx/shared';
import { securityCommands } from './security.js';
import { moderationCommands } from './moderation.js';
import { emojiCommands } from './emoji.js';
import { ticketCommands } from './tickets.js';
import { utilityCommands } from './utility.js';

const log = createLogger('commands');

export interface Command {
  data: any; // SlashCommandBuilder or subcommand-only builder — typed loosely to avoid builder generics
  execute: (interaction: ChatInputCommandInteraction) => Promise<void>;
}

function buildRegistry(): Collection<string, Command> {
  const all = [...securityCommands, ...moderationCommands, ...emojiCommands, ...ticketCommands, ...utilityCommands];
  const map = new Collection<string, Command>();
  for (const cmd of all) {
    map.set((cmd.data as { name: string }).name, cmd);
  }
  return map;
}

export async function registerCommands(client: Client): Promise<void> {
  const registry = buildRegistry();
  const { Guild, GuildConfig } = getModels();

  // register on ready (guild-specific registration for instant availability,
  // global registration once for long-term consistency)
  client.once(Events.ClientReady, async (c) => {
    const rest = new REST().setToken(c.token);
    const body = registry.map((c) => c.data);

    // global registration (takes up to an hour to propagate)
    try {
      const clientId = process.env.SECURE_AIM_X_CLIENT_ID;
      if (clientId) {
        await rest.put(Routes.applicationCommands(clientId), { body });
        log.info(`registered ${body.length} global slash commands`);
      }
    } catch (e) {
      log.error('global command registration failed', { error: String(e) });
    }

    // per-guild registration for instant availability in existing guilds
    for (const [, guild] of c.guilds.cache) {
      try {
        await rest.put(Routes.applicationGuildCommands(c.user.id, guild.id), { body });
      } catch (e) {
        log.warn(`guild command registration failed for ${guild.id}`, { error: String(e) });
      }
    }
  });

  // register in new guilds on join
  client.on(Events.GuildCreate, async (guild) => {
    try {
      const rest = new REST().setToken(client.token!);
      await rest.put(Routes.applicationGuildCommands(client.user!.id, guild.id), { body: registry.map((c) => c.data) });
      // upsert guild record
      await Guild.findOrCreate({
        where: { guildId: guild.id },
        defaults: { name: guild.name, ownerDiscordId: guild.ownerId, memberCount: guild.memberCount },
      });
      await GuildConfig.findOrCreate({ where: { guildId: guild.id } });
      log.info(`joined guild ${guild.name} (${guild.id}) — commands registered`);
    } catch (e) {
      log.warn('guild join registration failed', { error: String(e) });
    }
  });

  client.on(Events.InteractionCreate, async (interaction: Interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const cmd = registry.get(interaction.commandName);
    if (!cmd) {
      await interaction.reply({ content: '⚠️ Unknown command.', ephemeral: true }).catch(() => null);
      return;
    }
    // rate limit: 5 commands per 10s per user per guild
    if (interaction.guildId) {
      const rl = await interactionRate(interaction.guildId, interaction.user.id, interaction.commandName, 5, 10);
      if (!rl.ok) {
        await interaction.reply({ content: '⏳ Slow down — try again in a few seconds.', ephemeral: true }).catch(() => null);
        return;
      }
    }
    try {
      await cmd.execute(interaction);
    } catch (e) {
      log.error(`command /${interaction.commandName} failed`, { error: e instanceof Error ? e.stack : String(e) });
      const msg = { content: '⚠️ Something went wrong executing that command.', ephemeral: true } as const;
      try {
        if (interaction.deferred || interaction.replied) await interaction.editReply({ content: msg.content });
        else await interaction.reply(msg);
      } catch { /* interaction expired */ }
    }
  });
}
