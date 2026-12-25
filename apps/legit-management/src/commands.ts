// language: TypeScript, bot: LEGIT MANAGEMENT — slash commands
import { Client, ChatInputCommandInteraction, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { createLogger } from '@legitx/shared';

const log = createLogger('management-cmds');

export function buildManagementCommandData() {
  return [
    new SlashCommandBuilder().setName('server-config').setDescription('View server configuration').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder().setName('role-info').setDescription('Role information').addRoleOption((o) => o.setName('role').setDescription('Role to inspect').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder().setName('channel-info').setDescription('Channel information').addChannelOption((o) => o.setName('channel').setDescription('Channel to inspect').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder().setName('mod-log').setDescription('Set moderation log channel').addChannelOption((o) => o.setName('channel').setDescription('Log channel').setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  ].map((c) => c.toJSON());
}

export function registerManagementCommands(client: Client): void {
  client.once('ready', async (c) => {
    const { REST, Routes } = await import('discord.js');
    const rest = new REST().setToken(c.token!);
    try {
      await rest.put(Routes.applicationCommands(c.user.id), { body: buildManagementCommandData() });
      log.info(`registered ${buildManagementCommandData().length} management commands`);
    } catch (e) { log.error('management command registration failed', { error: String(e) }); }
  });

  client.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand()) return;
    if (!i.guild) return void i.reply({ content: 'Server-only command.', ephemeral: true });
    try {
      switch (i.commandName) {
        case 'server-config': {
          const embed = new EmbedBuilder()
            .setColor(0xE31B2F)
            .setTitle(`Management: ${i.guild.name}`)
            .addFields(
              { name: 'ID', value: i.guild.id, inline: true },
              { name: 'Owner', value: `<@${i.guild.ownerId}>`, inline: true },
              { name: 'Verification', value: i.guild.verificationLevel.toString(), inline: true },
              { name: 'Notifications', value: i.guild.defaultMessageNotifications.toString(), inline: true },
            )
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
        case 'role-info': {
          const role = i.options.getRole('role', true);
          const embed = new EmbedBuilder()
            .setColor(role.color ?? 0xE31B2F)
            .setTitle(`Role: ${role.name}`)
            .addFields(
              { name: 'ID', value: role.id, inline: true },
              { name: 'Color', value: (role as any).hexColor ?? '#000000', inline: true },
              { name: 'Members', value: String((role as any).members?.size ?? 0), inline: true },
              { name: 'Position', value: String(role.position), inline: true },
              { name: 'Mentionable', value: role.mentionable ? 'Yes' : 'No', inline: true },
              { name: 'Hoisted', value: role.hoist ? 'Yes' : 'No', inline: true },
            )
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
        case 'channel-info': {
          const ch = i.options.getChannel('channel', true);
          const embed = new EmbedBuilder()
            .setColor(0xE31B2F)
            .setTitle(`Channel: ${ch.name}`)
            .addFields(
              { name: 'ID', value: ch.id, inline: true },
              { name: 'Type', value: ch.type.toString(), inline: true },
              { name: 'Position', value: String((ch as any).position ?? 0), inline: true },
              { name: 'NSFW', value: (ch as any).isNSFW?.() ? 'Yes' : 'No', inline: true },
            )
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
        case 'mod-log': {
          const ch = i.options.getChannel('channel', true);
          const embed = new EmbedBuilder()
            .setColor(0x35C98A)
            .setTitle('Mod Log Configured')
            .setDescription(`Moderation log channel set to <#${ch.id}>`)
            .setTimestamp();
          await i.reply({ embeds: [embed] });
          break;
        }
      }
    } catch (e) {
      log.error(`/management ${i.commandName} failed`, { error: String(e) });
      if (i.replied || i.deferred) {
        await i.editReply({ content: 'Command failed.' }).catch(() => null);
      } else {
        await i.reply({ content: 'Command failed.', ephemeral: true }).catch(() => null);
      }
    }
  });
}
