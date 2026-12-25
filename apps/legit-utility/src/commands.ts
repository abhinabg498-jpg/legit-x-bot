// language: TypeScript, bot: LEGIT UTILITY — slash commands
import { Client, ChatInputCommandInteraction, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { createLogger } from '@legitx/shared';

const log = createLogger('utility-cmds');

export function buildUtilityCommandData() {
  return [
    new SlashCommandBuilder().setName('ping').setDescription('Check bot latency'),
    new SlashCommandBuilder().setName('info').setDescription('Bot information'),
    new SlashCommandBuilder().setName('server-info').setDescription('Current server information'),
    new SlashCommandBuilder().setName('user-info').setDescription('User information').addUserOption((o) => o.setName('user').setDescription('User to inspect').setRequired(false)),
    new SlashCommandBuilder().setName('avatar').setDescription('Show a user avatar').addUserOption((o) => o.setName('user').setDescription('User to inspect').setRequired(false)),
  ].map((c) => c.toJSON());
}

export function registerUtilityCommands(client: Client): void {
  client.once('ready', async (c) => {
    const { REST, Routes } = await import('discord.js');
    const rest = new REST().setToken(c.token!);
    try {
      await rest.put(Routes.applicationCommands(c.user.id), { body: buildUtilityCommandData() });
      log.info(`registered ${buildUtilityCommandData().length} utility commands`);
    } catch (e) { log.error('utility command registration failed', { error: String(e) }); }
  });

  client.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand()) return;
    try {
      switch (i.commandName) {
        case 'ping': {
          const start = Date.now();
          await i.reply({ content: 'Pinging...', ephemeral: true });
          const latency = Date.now() - start;
          await i.editReply({ content: `🏓 Pong! Round-trip: ${latency}ms · WebSocket: ${client.ws.ping}ms` });
          break;
        }
        case 'info': {
          const embed = new EmbedBuilder()
            .setColor(0xE31B2F)
            .setTitle('LEGIT UTILITY')
            .setDescription('Utility bot for the LEGIT X ecosystem')
            .addFields(
              { name: 'Version', value: '1.0.0', inline: true },
              { name: 'Servers', value: client.guilds.cache.size.toString(), inline: true },
              { name: 'Uptime', value: Math.floor(process.uptime() / 60) + 'm', inline: true },
            )
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
        case 'server-info': {
          if (!i.guild) return void i.reply({ content: 'Server-only command.', ephemeral: true });
          const g = i.guild;
          const embed = new EmbedBuilder()
            .setColor(0xE31B2F)
            .setTitle(`Server: ${g.name}`)
            .addFields(
              { name: 'ID', value: g.id, inline: true },
              { name: 'Owner', value: `<@${g.ownerId}>`, inline: true },
              { name: 'Members', value: g.memberCount.toString(), inline: true },
              { name: 'Roles', value: g.roles.cache.size.toString(), inline: true },
              { name: 'Channels', value: g.channels.cache.size.toString(), inline: true },
              { name: 'Created', value: g.createdAt.toISOString(), inline: true },
            )
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
        case 'user-info': {
          const target = i.options.getUser('user') ?? i.user;
          const member = i.guild?.members.cache.get(target.id);
          const fields: { name: string; value: string; inline: boolean }[] = [
            { name: 'ID', value: target.id, inline: true },
            { name: 'Bot', value: target.bot ? 'Yes' : 'No', inline: true },
            { name: 'Created', value: target.createdAt.toISOString(), inline: true },
          ];
          if (member) {
            fields.push({ name: 'Joined', value: member.joinedAt?.toISOString() ?? 'unknown', inline: true });
            fields.push({ name: 'Roles', value: member.roles.cache.size.toString(), inline: true });
          }
          const embed = new EmbedBuilder()
            .setColor(0xE31B2F)
            .setTitle(`User: ${target.username}`)
            .addFields(...fields)
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
        case 'avatar': {
          const target = i.options.getUser('user') ?? i.user;
          const embed = new EmbedBuilder()
            .setColor(0xE31B2F)
            .setTitle(`Avatar: ${target.username}`)
            .setImage(target.displayAvatarURL({ size: 4096 }))
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
      }
    } catch (e) {
      log.error(`/utility ${i.commandName} failed`, { error: String(e) });
      if (i.replied || i.deferred) {
        await i.editReply({ content: 'Command failed.' }).catch(() => null);
      } else {
        await i.reply({ content: 'Command failed.', ephemeral: true }).catch(() => null);
      }
    }
  });
}
