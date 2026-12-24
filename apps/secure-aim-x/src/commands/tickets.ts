// language: TypeScript, bot: SECURE AIM X — ticket slash commands
import {
  SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits,
  ChannelType, TextChannel, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  StringSelectMenuBuilder, ChannelSelectMenuBuilder, RoleSelectMenuBuilder,
} from 'discord.js';
import { getModels, successEmbed, errorEmbed, brandEmbed, BRAND } from '@legitx/shared';
import type { Command } from './index.js';
import { buildPanelMessage, generateTranscript, sendTicketWelcome } from '../modules/tickets/engine.js';

const manageGuild = (b: any): any => b.setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

const ticketCmds: Command[] = [
  {
    data: manageGuild(new SlashCommandBuilder()
      .setName('ticket')
      .setDescription('Ticket system management')
      .addSubcommandGroup((g) => g.setName('panel').setDescription('Panel management')
        .addSubcommand((s) => s.setName('create').setDescription('Create a ticket panel')
          .addStringOption((o) => o.setName('name').setDescription('Panel name').setRequired(true))
          .addStringOption((o) => o.setName('title').setDescription('Embed title'))
          .addStringOption((o) => o.setName('description').setDescription('Embed description'))
          .addStringOption((o) => o.setName('color').setDescription('Hex color like #E31B2F'))
          .addBooleanOption((o) => o.setName('dropdown').setDescription('Use dropdown instead of buttons'))
          .addStringOption((o) => o.setName('image_url').setDescription('Header image URL (png/gif)'))
          .addStringOption((o) => o.setName('thumbnail_url').setDescription('Thumbnail URL'))
          .addStringOption((o) => o.setName('footer').setDescription('Footer text')))
        .addSubcommand((s) => s.setName('deploy').setDescription('Post the panel to a channel')
          .addStringOption((o) => o.setName('name').setDescription('Panel name').setRequired(true))
          .addChannelOption((o) => o.setName('channel').setDescription('Target channel').setRequired(true).addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)))
        .addSubcommand((s) => s.setName('addcategory').setDescription('Add a category to a panel')
          .addStringOption((o) => o.setName('panel').setDescription('Panel name').setRequired(true))
          .addStringOption((o) => o.setName('label').setDescription('Category label').setRequired(true))
          .addStringOption((o) => o.setName('description').setDescription('Category description'))
          .addStringOption((o) => o.setName('emoji').setDescription('Emoji'))
          .addChannelOption((o) => o.setName('category').setDescription('Discord category for ticket channels').addChannelTypes(ChannelType.GuildCategory)))
        .addSubcommand((s) => s.setName('list').setDescription('List panels')))
      .addSubcommand((s) => s.setName('close').setDescription('Close the ticket in this channel'))
      .addSubcommand((s) => s.setName('reopen').setDescription('Reopen a closed ticket'))
      .addSubcommand((s) => s.setName('delete').setDescription('Delete this ticket channel'))
      .addSubcommand((s) => s.setName('claim').setDescription('Claim this ticket'))
      .addSubcommand((s) => s.setName('unclaim').setDescription('Unclaim this ticket'))
      .addSubcommand((s) => s.setName('add').setDescription('Add a user to this ticket')
        .addUserOption((o) => o.setName('user').setDescription('User').setRequired(true)))
      .addSubcommand((s) => s.setName('remove').setDescription('Remove a user from this ticket')
        .addUserOption((o) => o.setName('user').setDescription('User').setRequired(true)))
      .addSubcommand((s) => s.setName('rename').setDescription('Rename this ticket channel')
        .addStringOption((o) => o.setName('name').setDescription('New channel name').setRequired(true)))
      .addSubcommand((s) => s.setName('transfer').setDescription('Transfer ownership to another user')
        .addUserOption((o) => o.setName('user').setDescription('New owner').setRequired(true)))
      .addSubcommand((s) => s.setName('transcript').setDescription('Generate an HTML transcript'))
      .addSubcommand((s) => s.setName('stats').setDescription('Ticket statistics'))
      .addSubcommand((s) => s.setName('setup').setDescription('One-step setup: default panel + categories, deployed to a channel')
        .addChannelOption((o) => o.setName('channel').setDescription('Channel to post the ticket panel in').setRequired(true).addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement))
        .addChannelOption((o) => o.setName('category').setDescription('Discord category where ticket channels open').addChannelTypes(ChannelType.GuildCategory))
        .addRoleOption((o) => o.setName('staff_role').setDescription('Staff role that can manage tickets')))),
    execute: async (interaction: ChatInputCommandInteraction) => {
      if (!interaction.guild) return;
      const { TicketPanel, TicketCategory, Ticket, TicketLog, TicketTranscript } = getModels();
      const guild = interaction.guild;
      const member = await guild.members.fetch(interaction.user.id);
      const isStaff = member.permissions.has(PermissionFlagsBits.ManageGuild);
      const sub = interaction.options.getSubcommandGroup(false) ?? interaction.options.getSubcommand();
      const subName = interaction.options.getSubcommand();

      // ---- panel group ----
      if (sub === 'panel') {
        if (!isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff Only')], ephemeral: true });
        if (subName === 'create') {
          const name = interaction.options.getString('name', true);
          const exists = await TicketPanel.findOne({ where: { guildId: guild.id, name } });
          if (exists) return void interaction.reply({ embeds: [errorEmbed('Panel Exists', `A panel named "${name}" already exists.`)], ephemeral: true });
          const color = interaction.options.getString('color');
          if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) return void interaction.reply({ embeds: [errorEmbed('Invalid Color', 'Use hex format like `#E31B2F`.')], ephemeral: true });
          const panel = await TicketPanel.create({
            guildId: guild.id, name,
            title: interaction.options.getString('title') ?? 'Support Tickets',
            description: interaction.options.getString('description'),
            color: color ?? '#E31B2F',
            useDropdown: interaction.options.getBoolean('dropdown') ?? false,
            headerImageUrl: interaction.options.getString('image_url'),
            thumbnailUrl: interaction.options.getString('thumbnail_url'),
            footerText: interaction.options.getString('footer'),
            staffRoleIds: [],
          });
          const { categories } = { categories: [] as unknown[] };
          const preview = buildPanelMessage(panel as never, []);
          await interaction.reply({ content: `✅ Panel **${name}** created (\`#${panel.id}\`). Add categories with \`/ticket panel addcategory\`, then deploy with \`/ticket panel deploy\`. Preview:`, embeds: preview.embeds, ephemeral: true });
        } else if (subName === 'deploy') {
          const name = interaction.options.getString('name', true);
          const ch = interaction.options.getChannel('channel', true);
          const panel = await TicketPanel.findOne({ where: { guildId: guild.id, name } });
          if (!panel) return void interaction.reply({ embeds: [errorEmbed('Not Found', `No panel named "${name}".`)], ephemeral: true });
          const categories = await TicketCategory.findAll({ where: { panelId: panel.id, enabled: true }, order: [['priority', 'ASC']] });
          if (!categories.length) return void interaction.reply({ embeds: [errorEmbed('No Categories', 'Add at least one category first.')], ephemeral: true });
          const msg = buildPanelMessage(panel as never, categories as never);
          // rewrite customIds with real panelId
          for (const comp of msg.components) {
            for (const c of comp.components) {
              const id = (c as { data: { custom_id: string } }).data.custom_id;
              (c as unknown as { data: { custom_id: string } }).data.custom_id = id.replace('legitx-ticket-0:', `legitx-ticket-${panel.id}:`);
            }
          }
          const target = guild.channels.cache.get(ch.id) as TextChannel;
          const sent = await target.send({ embeds: msg.embeds, components: msg.components });
          await panel.update({ channelId: ch.id, messageId: sent.id });
          await interaction.reply({ embeds: [successEmbed('✅ Panel Deployed', `${name} → ${ch}`)], ephemeral: true });
        } else if (subName === 'addcategory') {
          const panelName = interaction.options.getString('panel', true);
          const panel = await TicketPanel.findOne({ where: { guildId: guild.id, name: panelName } });
          if (!panel) return void interaction.reply({ embeds: [errorEmbed('Not Found', `No panel named "${panelName}".`)], ephemeral: true });
          const cat = await TicketCategory.create({
            panelId: panel.id, guildId: guild.id,
            label: interaction.options.getString('label', true),
            description: interaction.options.getString('description'),
            emoji: interaction.options.getString('emoji'),
            categoryId: interaction.options.getChannel('category')?.id ?? null,
            staffRoleIds: panel.staffRoleIds ?? [],
          });
          await interaction.reply({ embeds: [successEmbed('✅ Category Added', `${cat.label} → panel **${panelName}**. Re-run \`/ticket panel deploy\` to update the posted panel.`)], ephemeral: true });
        } else if (subName === 'list') {
          const panels = await TicketPanel.findAll({ where: { guildId: guild.id } });
          if (!panels.length) return void interaction.reply({ content: 'No panels. Create one with `/ticket panel create`.', ephemeral: true });
          const lines: string[] = [];
          for (const p of panels) {
            const cats = await TicketCategory.count({ where: { panelId: p.id } });
            lines.push(`**${p.name}** (\`#${p.id}\`) — ${cats} categories, ${p.enabled ? 'enabled' : 'disabled'}, ${p.messageId ? `deployed in <#${p.channelId}>` : 'not deployed'}`);
          }
          await interaction.reply({ content: lines.join('\n'), ephemeral: true });
        }
        return;
      }

      // ---- one-step setup ----
      if (subName === 'setup') {
        if (!isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff Only')], ephemeral: true });
        await interaction.deferReply({ ephemeral: true });
        let panel = await TicketPanel.findOne({ where: { guildId: guild.id, name: 'support' } });
        if (!panel) {
          panel = await TicketPanel.create({
            guildId: guild.id, name: 'support',
            title: 'Support Tickets', description: 'Choose a category below to open a ticket. Staff will be with you shortly.',
            color: '#E31B2F', useDropdown: true, buttonLabel: 'Open Ticket',
            staffRoleIds: interaction.options.getRole('staff_role')?.id ? [interaction.options.getRole('staff_role')!.id] : [],
          });
        }
        const catChannelId = interaction.options.getChannel('category')?.id ?? null;
        const seed = [
          { label: 'General Support', emoji: '💬', description: 'General questions and help' },
          { label: 'Billing', emoji: '💳', description: 'Payments, invoices, refunds' },
          { label: 'Report a Bug', emoji: '🐞', description: 'Something is broken' },
          { label: 'Other', emoji: '📌', description: 'Anything else' },
        ];
        let createdCats = 0;
        for (let i = 0; i < seed.length; i++) {
          const s = seed[i]!;
          const exists = await TicketCategory.findOne({ where: { panelId: panel.id, label: s.label } });
          if (exists) continue;
          await TicketCategory.create({
            panelId: panel.id, guildId: guild.id, label: s.label, description: s.description,
            emoji: s.emoji, categoryId: catChannelId, staffRoleIds: panel.staffRoleIds ?? [], priority: i, enabled: true,
          } as never);
          createdCats++;
        }
        const categories = await TicketCategory.findAll({ where: { panelId: panel.id, enabled: true }, order: [['priority', 'ASC']] });
        const msg = buildPanelMessage(panel as never, categories as never);
        for (const comp of msg.components) {
          for (const c of comp.components) {
            const id = (c as { data: { custom_id: string } }).data.custom_id;
            (c as unknown as { data: { custom_id: string } }).data.custom_id = id.replace('legitx-ticket-0:', `legitx-ticket-${panel.id}:`);
          }
        }
        const target = guild.channels.cache.get(interaction.options.getChannel('channel', true).id) as TextChannel | undefined;
        if (!target) return void interaction.editReply({ content: '⚠️ Target channel not found in cache.' });
        // remove old posted panel message if this panel was already deployed
        if (panel.messageId && panel.channelId) {
          const oldCh = guild.channels.cache.get(panel.channelId) as TextChannel | undefined;
          await oldCh?.messages.delete(panel.messageId).catch(() => null);
        }
        const sent = await target.send({ embeds: msg.embeds, components: msg.components });
        await panel.update({ channelId: target.id, messageId: sent.id });
        return void interaction.editReply({ embeds: [successEmbed('✅ Ticket System Ready', `Panel deployed in ${target} with **${categories.length}** categories (${createdCats} added).`)] });
      }

      // ---- ticket operations (operate on current channel) ----
      const ticket = await Ticket.findOne({ where: { guildId: guild.id, channelId: interaction.channelId } });
      if (['close', 'reopen', 'delete', 'claim', 'unclaim', 'add', 'remove', 'rename', 'transfer', 'transcript'].includes(subName) && !ticket) {
        return void interaction.reply({ embeds: [errorEmbed('Not a Ticket', 'Run this inside a ticket channel.')], ephemeral: true });
      }
      const isOwner = ticket?.userId === interaction.user.id;

      switch (subName) {
        case 'close': {
          if (!isStaff && !isOwner) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff or ticket owner only.')], ephemeral: true });
          await ticket!.update({ status: 'closed', closedBy: interaction.user.id, closedAt: new Date() });
          await TicketLog.create({ guildId: guild.id, ticketId: ticket!.id, actorId: interaction.user.id, action: 'close' });
          await interaction.reply({ embeds: [successEmbed('🔒 Ticket Closed', `Closed by <@${interaction.user.id}>.`)] });
          break;
        }
        case 'reopen': {
          if (!isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff only.')], ephemeral: true });
          await ticket!.update({ status: 'open', closedBy: null, closedAt: null });
          await TicketLog.create({ guildId: guild.id, ticketId: ticket!.id, actorId: interaction.user.id, action: 'reopen' });
          await interaction.reply({ embeds: [successEmbed('🔓 Ticket Reopened')] });
          break;
        }
        case 'delete': {
          if (!isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff only.')], ephemeral: true });
          await ticket!.update({ status: 'deleted' });
          await TicketLog.create({ guildId: guild.id, ticketId: ticket!.id, actorId: interaction.user.id, action: 'delete' });
          await interaction.reply({ content: '🗑️ Deleting channel in 5 seconds…' });
          setTimeout(() => void interaction.channel?.delete('ticket deleted').catch(() => null), 5000);
          break;
        }
        case 'claim':
        case 'unclaim': {
          if (!isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff only.')], ephemeral: true });
          if (subName === 'claim') {
            if (ticket!.claimerId) return void interaction.reply({ content: `Already claimed by <@${ticket!.claimerId}>.`, ephemeral: true });
            await ticket!.update({ claimerId: interaction.user.id });
          } else {
            if (ticket!.claimerId !== interaction.user.id) return void interaction.reply({ content: 'You did not claim this ticket.', ephemeral: true });
            await ticket!.update({ claimerId: null });
          }
          await TicketLog.create({ guildId: guild.id, ticketId: ticket!.id, actorId: interaction.user.id, action: subName });
          await interaction.reply({ embeds: [successEmbed(subName === 'claim' ? '✋ Claimed' : '✋ Unclaimed', `<@${interaction.user.id}>`)] });
          break;
        }
        case 'add':
        case 'remove': {
          const user = interaction.options.getUser('user', true);
          if (!isStaff && !isOwner) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff or ticket owner only.')], ephemeral: true });
          const ch = interaction.channel as TextChannel;
          if (subName === 'add') {
            await ch.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
          } else {
            await ch.permissionOverwrites.delete(user.id).catch(() => null);
          }
          await TicketLog.create({ guildId: guild.id, ticketId: ticket!.id, actorId: interaction.user.id, action: subName, details: { userId: user.id } });
          await interaction.reply({ embeds: [successEmbed(subName === 'add' ? '➕ User Added' : '➖ User Removed', `${user}`)] });
          break;
        }
        case 'rename': {
          if (!isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff only.')], ephemeral: true });
          const name = interaction.options.getString('name', true);
          await (interaction.channel as TextChannel).setName(name, `renamed by ${interaction.user.tag}`).catch(() => null);
          await interaction.reply({ embeds: [successEmbed('✏️ Renamed', `\`#${name}\``)] });
          break;
        }
        case 'transfer': {
          if (!isOwner && !isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Ticket owner or staff only.')], ephemeral: true });
          const user = interaction.options.getUser('user', true);
          const old = ticket!.userId;
          await ticket!.update({ userId: user.id });
          const ch = interaction.channel as TextChannel;
          await ch.permissionOverwrites.delete(old).catch(() => null);
          await ch.permissionOverwrites.edit(user.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true });
          await TicketLog.create({ guildId: guild.id, ticketId: ticket!.id, actorId: interaction.user.id, action: 'transfer', details: { from: old, to: user.id } });
          await interaction.reply({ embeds: [successEmbed('🔁 Ticket Transferred', `<@${old}> → <@${user.id}>`)] });
          break;
        }
        case 'transcript': {
          await interaction.deferReply();
          const { html, count } = await generateTranscript(interaction.channel as TextChannel, interaction.user.tag);
          await TicketTranscript.create({ ticketId: ticket!.id, guildId: guild.id, html, messageCount: count, generatedBy: interaction.user.id });
          await ticket!.update({ transcriptUrl: `internal:${ticket!.id}` });
          await interaction.editReply({ content: `📄 Transcript generated — **${count}** messages.` });
          await (interaction.channel as TextChannel).send({ files: [{ attachment: Buffer.from(html), name: `transcript-${Date.now()}.html` }] });
          break;
        }
        case 'stats': {
          if (!isStaff) return void interaction.reply({ embeds: [errorEmbed('⛔ Staff only.')], ephemeral: true });
          const total = await Ticket.count({ where: { guildId: guild.id } });
          const open = await Ticket.count({ where: { guildId: guild.id, status: 'open' } });
          const closed = await Ticket.count({ where: { guildId: guild.id, status: 'closed' } });
          const rated = await Ticket.findAll({ where: { guildId: guild.id, feedbackStars: { $ne: null } as never } });
          const avg = rated.length ? (rated.reduce((a, t) => a + (t.feedbackStars ?? 0), 0) / rated.length).toFixed(1) : '—';
          // staff performance
          const claimed = await Ticket.findAll({ where: { guildId: guild.id, claimerId: { $ne: null } as never } });
          const byStaff = new Map<string, number>();
          for (const t of claimed) byStaff.set(t.claimerId!, (byStaff.get(t.claimerId!) ?? 0) + 1);
          const staffLine = [...byStaff.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => `<@${id}>: ${n}`).join('\n') || '—';
          await interaction.reply({ embeds: [brandEmbed({
            title: '📊 Ticket Statistics',
            fields: [
              { name: 'Total', value: String(total), inline: true },
              { name: 'Open', value: String(open), inline: true },
              { name: 'Closed', value: String(closed), inline: true },
              { name: 'Avg Rating', value: `${avg} ⭐`, inline: true },
              { name: 'Top Staff (claims)', value: staffLine, inline: false },
            ],
          })] });
          break;
        }
      }
    },
  },
];

export { ticketCmds as ticketCommands };
