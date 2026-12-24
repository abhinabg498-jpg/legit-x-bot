// language: TypeScript, bot: SECURE AIM X — ticket engine
// Full ticket lifecycle: create, close, reopen, delete, claim, transfer,
// transcripts, feedback, stats. DB-backed; dashboard + commands share it.
import {
  Client, Guild, TextChannel, Events, PermissionFlagsBits, OverwriteType,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder,
  EmbedBuilder, ChannelType, ModalBuilder, TextInputBuilder, TextInputStyle,
  ButtonInteraction, StringSelectMenuInteraction, Message, User,
} from 'discord.js';
import { createLogger, getModels, brandEmbed, BRAND } from '@legitx/shared';

const log = createLogger('tickets');

const TICKET_ID_PREFIX = 'legitx-ticket-';

export function ticketCustomId(panelId: number, categoryId: number | null, action: string): string {
  return `${TICKET_ID_PREFIX}${panelId}:${categoryId ?? 'any'}:${action}`;
}

export function parseTicketCustomId(id: string): { panelId: number; categoryId: number | null; action: string } | null {
  if (!id.startsWith(TICKET_ID_PREFIX)) return null;
  const [, rest] = id.split(TICKET_ID_PREFIX);
  const [p, c, ...a] = rest.split(':');
  const panelId = parseInt(p, 10);
  if (isNaN(panelId)) return null;
  return { panelId, categoryId: c === 'any' ? null : parseInt(c, 10), action: a.join(':') };
}

/** Build the panel message: embed + buttons or dropdown. */
export function buildPanelMessage(panel: { title?: string; description?: string | null; color?: string; headerImageUrl?: string | null; thumbnailUrl?: string | null; footerText?: string | null; useDropdown?: boolean; buttonStyle?: string; buttonLabel?: string; buttonEmoji?: string | null }, categories: { id: number; label: string; description: string | null; emoji: string | null }[]): { embeds: EmbedBuilder[]; components: ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>[] } {
  const embed = brandEmbed({
    title: panel.title ?? 'Support Tickets',
    description: panel.description ?? 'Need help? Choose a category below to open a private ticket with our staff.',
    color: parseInt((panel.color ?? '#E31B2F').replace('#', ''), 16) || BRAND.color,
  });
  if (panel.headerImageUrl) embed.setImage(panel.headerImageUrl);
  if (panel.thumbnailUrl) embed.setThumbnail(panel.thumbnailUrl);
  if (panel.footerText) embed.setFooter({ text: panel.footerText });

  const components: ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>[] = [];
  if (panel.useDropdown && categories.length > 0) {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(ticketCustomId(0, 0, 'select')) // panelId patched at deploy
      .setPlaceholder('Select a ticket category…')
      .addOptions(categories.slice(0, 25).map((c) => ({
        label: c.label.slice(0, 100),
        description: (c.description ?? undefined)?.slice(0, 100),
        value: String(c.id),
        emoji: c.emoji ?? undefined,
      })));
    components.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu) as never);
  } else {
    // Up to 5 buttons, one per category (max 5 per row, 5 rows = 25)
    for (let i = 0; i < Math.min(categories.length, 25); i += 5) {
      const row = new ActionRowBuilder<ButtonBuilder>();
      for (const c of categories.slice(i, i + 5)) {
        const styleMap: Record<string, ButtonStyle> = { Primary: ButtonStyle.Primary, Secondary: ButtonStyle.Secondary, Success: ButtonStyle.Success, Danger: ButtonStyle.Danger };
        const style = styleMap[panel.buttonStyle ?? 'Primary'] ?? ButtonStyle.Primary;
        const b = new ButtonBuilder()
          .setCustomId(ticketCustomId(0, c.id, 'create'))
          .setLabel(c.label.slice(0, 80))
          .setStyle(style);
        if (c.emoji) {
          // emoji may be unicode or <:name:id>
          if (/^\d+$/.test(c.emoji)) b.setEmoji({ id: c.emoji });
          else if (c.emoji.includes(':')) {
            const parts = c.emoji.replace(/[<>]/g, '').split(':');
            b.setEmoji({ name: parts[0], id: parts[2] ?? undefined, animated: c.emoji.startsWith('<a') });
          } else b.setEmoji(c.emoji);
        }
        row.addComponents(b);
      }
      components.push(row as never);
    }
  }
  return { embeds: [embed], components };
}

/** Create a ticket channel with correct permission overwrites. */
export async function createTicketChannel(
  guild: Guild, userId: string, panel: { ticketChannelPrefix?: string; welcomeMessage?: string | null; staffRoleIds?: string[] }, category: { categoryId?: string | null; staffRoleIds?: string[]; label: string } | null,
  subject: string | null,
): Promise<{ channelId: string; existing: boolean }> {
  const { Ticket } = getModels();
  // enforce max open per user
  const open = await Ticket.count({ where: { guildId: guild.id, userId, status: 'open' } });
  if (open >= ((panel as { maxOpenPerUser?: number }).maxOpenPerUser ?? 1)) {
    return { channelId: '', existing: false }; // caller signals limit reached
  }
  const me = guild.members.me;
  const user = await guild.members.fetch(userId).catch(() => null);
  const prefix = panel.ticketChannelPrefix ?? 'ticket';
  const name = `${prefix}-${user?.user.username?.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) ?? userId.slice(-4)}${open > 0 ? `-${open + 1}` : ''}`;

  const staffRoles = [...new Set([...(panel.staffRoleIds ?? []), ...(category?.staffRoleIds ?? [])])];
  const overwrites = [
    { id: guild.roles.everyone.id, type: OverwriteType.Role as const, deny: [PermissionFlagsBits.ViewChannel] },
    ...(user ? [{ id: userId, type: OverwriteType.Member as const, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.AddReactions] }] : []),
    ...(me ? [{ id: me.id, type: OverwriteType.Member as const, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ReadMessageHistory] }] : []),
    ...staffRoles.map((r) => ({
      id: r, type: OverwriteType.Role as const,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages],
    })),
  ];

  const channel = await guild.channels.create({
    name, type: ChannelType.GuildText,
    parent: category?.categoryId ?? undefined,
    permissionOverwrites: overwrites,
    topic: `Ticket by ${userId} — ${subject ?? 'no subject'} | use the buttons below to manage`,
    reason: `Ticket opened by ${userId}`,
  });

  await Ticket.create({
    guildId: guild.id, channelId: channel.id, userId,
    userTag: user?.user.tag ?? null, status: 'open',
    categoryId: category ? (category as unknown as { id: number }).id ?? null : null,
    panelId: null, subject,
    lastActivityAt: new Date(),
  });
  return { channelId: channel.id, existing: false };
}

/** Send the welcome embed + control buttons into the new ticket channel. */
export async function sendTicketWelcome(channel: TextChannel, ticket: { userId: string; subject: string | null }, panel: { welcomeMessage?: string | null; title?: string } | null, categoryLabel: string | null): Promise<void> {
  const embed = brandEmbed({
    title: `🎫 ${categoryLabel ?? 'Support'} Ticket`,
    description:
      (panel?.welcomeMessage ? panel.welcomeMessage + '\n\n' : '') +
      `Welcome <@${ticket.userId}>! ${ticket.subject ? `**Subject:** ${ticket.subject}\n` : ''}A member of our team will be with you shortly. Use the buttons below to manage this ticket.`,
    color: BRAND.info,
    fields: [{ name: 'Opened by', value: `<@${ticket.userId}>`, inline: true }, { name: 'Category', value: categoryLabel ?? 'General', inline: true }],
  });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`${TICKET_ID_PREFIX}ctrl:close`).setLabel('Close').setStyle(ButtonStyle.Danger).setEmoji('🔒'),
    new ButtonBuilder().setCustomId(`${TICKET_ID_PREFIX}ctrl:claim`).setLabel('Claim').setStyle(ButtonStyle.Primary).setEmoji('✋'),
    new ButtonBuilder().setCustomId(`${TICKET_ID_PREFIX}ctrl:transcript`).setLabel('Transcript').setStyle(ButtonStyle.Secondary).setEmoji('📄'),
  );
  await channel.send({ content: `<@${ticket.userId}>`, embeds: [embed], components: [row] });
}

/** Generate an HTML transcript from channel history. */
export async function generateTranscript(channel: TextChannel, generatedBy: string): Promise<{ html: string; count: number }> {
  const msgs: Message[] = [];
  let lastId: string | undefined;
  // Fetch up to 1000 messages (Discord API limit: 100 per call)
  for (let i = 0; i < 10; i++) {
    const batch = await channel.messages.fetch({ limit: 100, before: lastId }).catch(() => null);
    if (!batch || batch.size === 0) break;
    msgs.push(...batch.values());
    lastId = batch.last()?.id;
    if (batch.size < 100) break;
  }
  msgs.reverse();

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const body = msgs.map((m) => `
    <div class="msg ${m.author.bot ? 'bot' : ''}">
      <img class="avatar" src="${m.author.displayAvatarURL({ extension: 'png', size: 64 })}" alt="">
      <div>
        <div class="head"><span class="author">${esc(m.author.tag)}</span><span class="time">${m.createdAt.toISOString()}</span></div>
        <div class="content">${esc(m.content)}</div>
        ${m.attachments.size ? `<div class="att">${[...m.attachments.values()].map((a) => `<a href="${esc(a.url)}">${esc(a.name)}</a>`).join(' · ')}</div>` : ''}
      </div>
    </div>`).join('\n');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Transcript — ${esc(channel.name)}</title>
<style>
  body{font-family:'Segoe UI',system-ui,sans-serif;background:#0a0a0a;color:#eee;max-width:900px;margin:0 auto;padding:24px}
  h1{color:#E31B2F;font-size:1.4em;border-bottom:1px solid #333;padding-bottom:8px}
  .msg{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #1a1a1a}
  .msg.bot{background:#111214;border-radius:6px;padding-left:8px}
  .avatar{width:40px;height:40px;border-radius:50%}
  .head{display:flex;gap:10px;align-items:baseline}
  .author{font-weight:600;color:#fff}
  .time{color:#888;font-size:.75em}
  .content{margin-top:2px;white-space:pre-wrap;word-break:break-word}
  .att a{color:#7ab8ff;font-size:.85em}
  .meta{color:#888;font-size:.8em;margin-bottom:16px}
</style></head><body>
<h1>Ticket Transcript — #${esc(channel.name)}</h1>
<p class="meta">Generated ${new Date().toISOString()} by ${esc(generatedBy)} — ${msgs.length} messages</p>
${body}
</body></html>`;

  return { html, count: msgs.length };
}

/** Handle a panel interaction (button or dropdown). */
async function handlePanelInteraction(interaction: ButtonInteraction | StringSelectMenuInteraction): Promise<void> {
  const parsed = parseTicketCustomId(interaction.customId);
  if (!parsed || !interaction.guild) return;
  const { TicketPanel, TicketCategory } = getModels();

  let panelId = parsed.panelId;
  if (panelId === 0) {
    // resolve from message id
    const panel = await TicketPanel.findOne({ where: { messageId: interaction.message.id } });
    if (!panel) return void interaction.reply({ content: '⚠️ This panel is no longer configured.', ephemeral: true });
    panelId = panel.id;
  }

  if (interaction.isStringSelectMenu()) {
    const categoryId = parseInt(interaction.values[0], 10);
    await openTicketFromPanel(interaction, panelId, categoryId);
    return;
  }
  // button: category may be "any" → open with default category
  const categoryId = parsed.categoryId;
  await openTicketFromPanel(interaction, panelId, categoryId);
}

async function openTicketFromPanel(interaction: ButtonInteraction | StringSelectMenuInteraction, panelId: number, categoryId: number | null): Promise<void> {
  const { TicketPanel, TicketCategory } = getModels();
  const Ticket = getModels().Ticket;
  const panel = await TicketPanel.findByPk(panelId);
  if (!panel || !interaction.guild) return void interaction.reply({ content: '⚠️ Panel not found.', ephemeral: true });

  // Check user's open ticket limit
  const openCount = await Ticket.count({ where: { guildId: interaction.guild.id, userId: interaction.user.id, status: 'open' } });
  if (openCount >= (panel.maxOpenPerUser ?? 1)) {
    return void interaction.reply({ content: `⚠️ You already have ${openCount} open ticket(s). Close one first.`, ephemeral: true });
  }

  const category = categoryId ? await TicketCategory.findOne({ where: { id: categoryId, panelId } }) : null;

  // modal if required
  if (category?.requireModal && category.modalQuestions && (category.modalQuestions as unknown[]).length) {
    const modal = new ModalBuilder().setCustomId(ticketCustomId(panelId, categoryId, 'modal')).setTitle('Ticket Details');
    const questions = category.modalQuestions as { label: string; placeholder?: string; required?: boolean; style?: string }[];
    for (let i = 0; i < Math.min(questions.length, 5); i++) {
      const q = questions[i];
      modal.addComponents(new TextInputBuilder()
        .setCustomId(`q${i}`)
        .setLabel(q.label.slice(0, 45))
        .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setPlaceholder(q.placeholder ?? '')
        .setRequired(q.required ?? true)
        .setMaxLength(1000));
    }
    return void interaction.showModal(modal);
  }

  await interaction.deferReply({ ephemeral: true });
  const result = await createTicketChannel(interaction.guild, interaction.user.id, panel as never, category as never, null);
  if (!result.channelId) {
    return void interaction.editReply({ content: '⚠️ Could not open a ticket — you may already have one open.' });
  }
  const channel = interaction.guild.channels.cache.get(result.channelId) as TextChannel;
  await sendTicketWelcome(channel, { userId: interaction.user.id, subject: null }, panel as never, category?.label ?? null);
  const t = await Ticket.findOne({ where: { channelId: channel.id } });
  if (t) await t.update({ categoryId: category?.id ?? null, panelId });
  await interaction.editReply({ content: `✅ Ticket created: <#${channel.id}>` });
}

/** Handle a control button inside a ticket (close/claim/transcript). */
async function handleControlInteraction(interaction: ButtonInteraction): Promise<void> {
  if (!interaction.customId.startsWith(`${TICKET_ID_PREFIX}ctrl:`) || !interaction.guild) return;
  const action = interaction.customId.split(':')[2];
  const { Ticket, TicketLog, TicketPanel } = getModels();
  const ticket = await Ticket.findOne({ where: { channelId: interaction.channelId, status: 'open' } });
  if (!ticket) return void interaction.reply({ content: '⚠️ No active ticket found in this channel.', ephemeral: true });
  const member = await interaction.guild.members.fetch(interaction.user.id);
  const panel = ticket.panelId ? await TicketPanel.findByPk(ticket.panelId) : null;
  const staffRoles = [...(panel?.staffRoleIds ?? [])];
  const isStaff = member.permissions.has(PermissionFlagsBits.ManageGuild) || staffRoles.some((r) => member.roles.cache.has(r));
  const isOwner = ticket.userId === interaction.user.id;

  switch (action) {
    case 'close': {
      if (!isStaff && !isOwner) return void interaction.reply({ content: '⛔ Only staff or the ticket owner can close this.', ephemeral: true });
      await ticket.update({ status: 'closed', closedBy: interaction.user.id, closedAt: new Date() });
      await TicketLog.create({ guildId: interaction.guild.id, ticketId: ticket.id, actorId: interaction.user.id, action: 'close' });
      await interaction.reply({ embeds: [brandEmbed({ title: '🔒 Ticket Closed', description: `Closed by <@${interaction.user.id}>. You can reopen or delete below.`, color: BRAND.warning })] });
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`${TICKET_ID_PREFIX}ctrl:reopen`).setLabel('Reopen').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`${TICKET_ID_PREFIX}ctrl:delete`).setLabel('Delete').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId(`${TICKET_ID_PREFIX}ctrl:feedback`).setLabel('Feedback').setStyle(ButtonStyle.Secondary).setEmoji('⭐'),
      );
      await interaction.channel?.send({ components: [row] }).catch(() => null);
      break;
    }
    case 'claim': {
      if (!isStaff) return void interaction.reply({ content: '⛔ Staff only.', ephemeral: true });
      if (ticket.claimerId) return void interaction.reply({ content: `Already claimed by <@${ticket.claimerId}>.`, ephemeral: true });
      await ticket.update({ claimerId: interaction.user.id });
      await TicketLog.create({ guildId: interaction.guild.id, ticketId: ticket.id, actorId: interaction.user.id, action: 'claim' });
      await interaction.reply({ embeds: [brandEmbed({ title: '✋ Ticket Claimed', description: `<@${interaction.user.id}> is handling this ticket.`, color: BRAND.success })] });
      break;
    }
    case 'reopen': {
      if (!isStaff) return void interaction.reply({ content: '⛔ Staff only.', ephemeral: true });
      await ticket.update({ status: 'open', closedBy: null, closedAt: null });
      await TicketLog.create({ guildId: interaction.guild.id, ticketId: ticket.id, actorId: interaction.user.id, action: 'reopen' });
      await interaction.reply({ embeds: [brandEmbed({ title: '🔓 Ticket Reopened', description: `Reopened by <@${interaction.user.id}>.`, color: BRAND.success })] });
      break;
    }
    case 'delete': {
      if (!isStaff) return void interaction.reply({ content: '⛔ Staff only.', ephemeral: true });
      await ticket.update({ status: 'deleted' });
      await TicketLog.create({ guildId: interaction.guild.id, ticketId: ticket.id, actorId: interaction.user.id, action: 'delete' });
      await interaction.reply({ content: '🗑️ Deleting ticket in 5 seconds…' });
      setTimeout(() => void interaction.channel?.delete('Ticket deleted').catch(() => null), 5000);
      break;
    }
    case 'transcript': {
      await interaction.deferReply();
      const ch = interaction.channel as TextChannel;
      const { html, count } = await generateTranscript(ch, interaction.user.tag);
      const { TicketTranscript } = getModels();
      await TicketTranscript.create({ ticketId: ticket.id, guildId: interaction.guild.id, html, messageCount: count, generatedBy: interaction.user.id });
      await interaction.editReply({ content: `📄 Transcript generated — ${count} messages. Attached below.` });
      await ch.send({ files: [{ attachment: Buffer.from(html), name: `transcript-${ch.name}.html` }] });
      break;
    }
    case 'feedback': {
      if (ticket.userId !== interaction.user.id) return void interaction.reply({ content: 'Only the ticket owner can leave feedback.', ephemeral: true });
      // star rating via buttons
      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        ...[1, 2, 3, 4, 5].map((n) => new ButtonBuilder().setCustomId(`${TICKET_ID_PREFIX}rate:${n}`).setLabel('⭐'.repeat(n) || String(n)).setStyle(ButtonStyle.Secondary)),
      );
      await interaction.reply({ content: 'How was your support experience?', components: [row], ephemeral: true });
      break;
    }
  }
}

export async function registerTicketHandlers(client: Client): Promise<void> {
  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isButton()) {
        if (interaction.customId.startsWith(TICKET_ID_PREFIX)) {
          const parsed = parseTicketCustomId(interaction.customId);
          if (interaction.customId.includes(':rate:')) {
            const stars = parseInt(interaction.customId.split(':')[2], 10);
            const { Ticket } = getModels();
            const t = await Ticket.findOne({ where: { guildId: interaction.guildId, status: { $ne: 'open' } as never }, order: [['closedAt', 'DESC']] });
            if (t) {
              await t.update({ feedbackStars: stars });
              await interaction.update({ content: `⭐ Thanks for rating ${stars}/5!`, components: [] });
            }
            return;
          }
          if (parsed && parsed.action === 'create') await handlePanelInteraction(interaction);
          else await handleControlInteraction(interaction);
          return;
        }
      }
      if (interaction.isStringSelectMenu() && interaction.customId.startsWith(TICKET_ID_PREFIX)) {
        await handlePanelInteraction(interaction);
        return;
      }
      if (interaction.isModalSubmit() && interaction.customId.startsWith(TICKET_ID_PREFIX)) {
        const parsed = parseTicketCustomId(interaction.customId);
        if (!parsed || parsed.action !== 'modal' || !interaction.guild) return;
        const { TicketPanel, TicketCategory, Ticket } = getModels();
        const panel = await TicketPanel.findByPk(parsed.panelId);
        const category = parsed.categoryId ? await TicketCategory.findByPk(parsed.categoryId) : null;
        const answers = (interaction.fields.fields as unknown as { components: { customId: string; label?: string; value: string }[] }[]).map((f) => ({ label: f.components[0]?.label ?? f.components[0]?.customId ?? 'field', value: f.components[0]?.value ?? '' }));
        const subject = answers[0]?.value.slice(0, 200) ?? null;
        await interaction.deferReply({ ephemeral: true });
        const result = await createTicketChannel(interaction.guild, interaction.user.id, (panel ?? {}) as never, (category ?? null) as never, subject);
        if (!result.channelId) return void interaction.editReply({ content: '⚠️ Could not open a ticket.' });
        const channel = interaction.guild.channels.cache.get(result.channelId) as TextChannel;
        await sendTicketWelcome(channel, { userId: interaction.user.id, subject }, (panel ?? {}) as never, category?.label ?? null);
        const details = answers.map((a) => `**${a.label}:** ${a.value}`).join('\n');
        await channel.send({ embeds: [brandEmbed({ title: '📋 Ticket Details', description: details, color: BRAND.info })] });
        const t = await Ticket.findOne({ where: { channelId: channel.id } });
        if (t) await t.update({ categoryId: category?.id ?? null, panelId: parsed.panelId });
        await interaction.editReply({ content: `✅ Ticket created: <#${channel.id}>` });
      }
    } catch (e) {
      log.error('ticket interaction error', { error: e instanceof Error ? e.stack : String(e) });
      const reply = { content: '⚠️ Something went wrong handling this ticket action.', ephemeral: true } as const;
      const ix = interaction as unknown as { deferred?: boolean; replied?: boolean; followUp: (o: unknown) => Promise<unknown>; editReply: (o: unknown) => Promise<unknown>; reply: (o: unknown) => Promise<unknown> };
      try {
        if (ix.deferred || ix.replied) await (ix.replied ? ix.followUp(reply) : ix.editReply(reply));
        else await ix.reply(reply);
      } catch { /* interaction expired */ }
    }
  });

  // inactivity auto-close: check every 30 min
  setInterval(async () => {
    try {
      const { Ticket, TicketPanel } = getModels();
      const panels = await TicketPanel.findAll({ where: { enabled: true } });
      for (const panel of panels) {
        const hours = panel.autoCloseHours ?? 48;
        if (hours <= 0) continue;
        const cutoff = new Date(Date.now() - hours * 3600_000);
        const stale = await Ticket.findAll({ where: { guildId: panel.guildId, status: 'open', panelId: panel.id, lastActivityAt: { $lt: cutoff } as never } });
        for (const t of stale) {
          const guild = client.guilds.cache.get(t.guildId);
          const ch = guild?.channels.cache.get(t.channelId);
          if (!ch || !ch.isTextBased()) continue;
          await t.update({ status: 'closed', closedBy: client.user?.id ?? 'auto', closedAt: new Date() });
          await ch.send({ embeds: [brandEmbed({ title: '⏰ Ticket Auto-Closed', description: `No activity for ${hours}h. Closed automatically.`, color: BRAND.warning })] }).catch(() => null);
        }
      }
    } catch (e) {
      log.warn('auto-close sweep failed', { error: String(e) });
    }
  }, 30 * 60 * 1000);

  log.info('ticket handlers registered');
}
