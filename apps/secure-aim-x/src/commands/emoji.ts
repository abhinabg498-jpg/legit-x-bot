// language: TypeScript, bot: SECURE AIM X — emoji commands
import {
  SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits,
  ApplicationEmoji, GuildEmoji, Guild, Client, MessageReaction, User, ActionRowBuilder, ButtonBuilder, ButtonStyle,
} from 'discord.js';
import { getModels, successEmbed, errorEmbed, brandEmbed, BRAND } from '@legitx/shared';
import type { Command } from './index.js';

const emojiPerms = (b: SlashCommandBuilder) => b.setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions);

/** Extract emoji info from any Discord emoji reference. */
function parseEmojiRef(ref: string): { name: string; id: string; animated: boolean } | null {
  const m = ref.match(/<(a?):(\w+):(\d+)>/);
  if (m) return { animated: !!m[1], name: m[2], id: m[3] };
  const bare = ref.match(/^(\w+):(\d+)$/);
  if (bare) return { animated: false, name: bare[1], id: bare[2] };
  return null;
}

/** Fetch a custom emoji as a buffer from any guild the bot shares. */
async function fetchEmojiData(client: Client, id: string): Promise<{ buffer: Buffer; name: string; animated: boolean } | null> {
  for (const [, guild] of client.guilds.cache) {
    const emoji = guild.emojis.cache.get(id);
    if (emoji) {
      const url = emoji.imageURL({ extension: emoji.animated ? 'gif' : 'png', size: 128 });
      const res = await fetch(url);
      if (!res.ok) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      return { buffer: buf, name: emoji.name ?? 'emoji', animated: emoji.animated };
    }
  }
  return null;
}

async function createEmojiInGuild(guild: Guild, buffer: Buffer, name: string, animated: boolean): Promise<GuildEmoji> {
  // Discord emoji names: 2-32 chars, alphanumeric + underscore
  const clean = name.replace(/[^\w]/g, '').slice(0, 32) || 'emoji';
  return guild.emojis.create({ attachment: buffer, name: clean });
}

const emojiCmds: Command[] = [
  {
    data: emojiPerms((new SlashCommandBuilder() as any)
      .setName('emoji')
      .setDescription('Emoji management')
      .addSubcommand((s) => s.setName('copy').setDescription('Copy an emoji from another server')
        .addStringOption((o) => o.setName('emoji').setDescription('Custom emoji (paste it or name:id)').setRequired(true))
        .addStringOption((o) => o.setName('name').setDescription('New name (default: same)')))
      .addSubcommand((s) => s.setName('masscopy').setDescription('Mass-copy emojis from a message or list')
        .addStringOption((o) => o.setName('emojis').setDescription('Emoji references separated by spaces'))
        .addStringOption((o) => o.setName('message_id').setDescription('Message ID to extract emojis from'))
        .addStringOption((o) => o.setName('channel').setDescription('Channel for message lookup')))
      .addSubcommand((s) => s.setName('add').setDescription('Add an emoji from a URL')
        .addStringOption((o) => o.setName('url').setDescription('Direct image URL').setRequired(true))
        .addStringOption((o) => o.setName('name').setDescription('Emoji name').setRequired(true)))
      .addSubcommand((s) => s.setName('remove').setDescription('Remove a custom emoji')
        .addStringOption((o) => o.setName('emoji').setDescription('Emoji to remove').setRequired(true)))
      .addSubcommand((s) => s.setName('rename').setDescription('Rename a custom emoji')
        .addStringOption((o) => o.setName('emoji').setDescription('Emoji to rename').setRequired(true))
        .addStringOption((o) => o.setName('name').setDescription('New name').setRequired(true)))
      .addSubcommand((s) => s.setName('list').setDescription('List all custom emojis'))
      .addSubcommand((s) => s.setName('search').setDescription('Search emojis by name')
        .addStringOption((o) => o.setName('query').setDescription('Search term').setRequired(true)))
      .addSubcommand((s) => s.setName('info').setDescription('Emoji details')
        .addStringOption((o) => o.setName('emoji').setDescription('Emoji').setRequired(true)))
      .addSubcommand((s) => s.setName('export').setDescription('Export all emojis as a JSON list'))
      .addSubcommand((s) => s.setName('import').setDescription('Import emojis from an exported JSON list (attach file)')
        .addAttachmentOption((o) => o.setName('file').setDescription('Exported JSON file from /emoji export').setRequired(true)))
      .addSubcommand((s) => s.setName('automation').setDescription('Configure emoji-bot auto-react for a mentioned user')
        .addUserOption((o) => o.setName('user').setDescription('User whose mentions trigger the 3 emojis').setRequired(true))
        .addStringOption((o) => o.setName('emoji1').setDescription('First emoji (custom <:name:id>, unicode, or name:id)'))
        .addStringOption((o) => o.setName('emoji2').setDescription('Second emoji'))
        .addStringOption((o) => o.setName('emoji3').setDescription('Third emoji'))
        .addBooleanOption((o) => o.setName('enabled').setDescription('Enable or pause this rule'))
        .addIntegerOption((o) => o.setName('cooldown').setDescription('Cooldown in seconds per mentioner').setMinValue(0).setMaxValue(300)))
      .addSubcommand((s) => s.setName('automation_remove').setDescription('Remove an emoji-bot rule')
        .addUserOption((o) => o.setName('user').setDescription('User to remove').setRequired(true)))),
    execute: async (interaction: ChatInputCommandInteraction) => {
      if (!interaction.guild) return;
      const guild = interaction.guild;
      const sub = interaction.options.getSubcommand();
      const botPerms = guild.members.me?.permissions;
      if (!sub.startsWith('automation') && !botPerms?.has(PermissionFlagsBits.ManageGuildExpressions)) {
        return void interaction.reply({ embeds: [errorEmbed('Missing Permission', 'I need **Manage Expressions** to manage emojis.')], ephemeral: true });
      }

      const member = await guild.members.fetch(interaction.user.id);

      switch (sub) {
        case 'copy': {
          await interaction.deferReply();
          const ref = interaction.options.getString('emoji', true);
          const parsed = parseEmojiRef(ref);
          if (!parsed) return void interaction.editReply({ content: '⚠️ Could not parse that emoji reference. Paste a custom emoji like `<:name:123>` or `name:123`.' });
          const data = await fetchEmojiData(interaction.client, parsed.id);
          if (!data) return void interaction.editReply({ content: '⚠️ Could not fetch that emoji — I may not share a server with it, or it was deleted.' });
          // Discord limit check
          const limit = guild.premiumTier === 3 ? 250 : guild.premiumTier === 2 ? 150 : guild.premiumTier === 1 ? 100 : 50;
          if (guild.emojis.cache.size >= limit) {
            return void interaction.editReply({ content: `⚠️ Emoji limit reached (${guild.emojis.cache.size}/${limit}). Remove some first.` });
          }
          const name = interaction.options.getString('name') ?? data.name;
          try {
            const created = await createEmojiInGuild(guild, data.buffer, name, data.animated);
            await interaction.editReply({ content: `✅ Copied: ${created.toString()} \`:${created.name}:\`` });
          } catch (e) {
            await interaction.editReply({ content: `⚠️ Failed to create emoji: ${String(e).slice(0, 200)}` });
          }
          break;
        }
        case 'masscopy': {
          await interaction.deferReply();
          const refs = (interaction.options.getString('emojis') ?? '').split(/\s+/).filter(Boolean);
          const msgId = interaction.options.getString('message_id');
          const extracted: { id: string; name: string; animated: boolean }[] = [];

          // from explicit refs
          for (const r of refs) {
            const p = parseEmojiRef(r);
            if (p) extracted.push(p);
          }
          // from message content
          if (msgId) {
            const chOpt = interaction.options.getChannel('channel') ?? interaction.channel;
            const ch = chOpt && 'isTextBased' in chOpt && chOpt.isTextBased() ? chOpt : null;
            if (ch && 'messages' in ch) {
              const msg = await ch.messages.fetch(msgId).catch(() => null);
              if (msg) {
                const matches = [...msg.content.matchAll(/<(a?):(\w+):(\d+)>/g)];
                for (const m of matches) extracted.push({ animated: !!m[1], name: m[2], id: m[3] });
                // also check reactions
                for (const [, react] of msg.reactions.cache) {
                  const em = react.emoji;
                  if (em.id) extracted.push({ animated: em.animated, name: em.name ?? 'emoji', id: em.id });
                }
              }
            }
          }
          if (!extracted.length) {
            return void interaction.editReply({ content: '⚠️ No custom emojis found. Paste emoji references or provide a message ID containing them.' });
          }
          // dedupe
          const unique = [...new Map(extracted.map((e) => [e.id, e])).values()];
          const limit = guild.premiumTier === 3 ? 250 : guild.premiumTier === 2 ? 150 : guild.premiumTier === 1 ? 100 : 50;
          const room = Math.max(0, limit - guild.emojis.cache.size);
          const importable = unique.slice(0, room);

          // preview
          const preview = importable.map((e) => `<${e.animated ? 'a' : ''}:${e.name}:${e.id}>`).join(' ');
          const em = brandEmbed({
            title: `📦 Mass Copy Preview (${importable.length})`,
            description: preview || '*none*',
            fields: [
              { name: 'Found', value: String(unique.length), inline: true },
              { name: 'Slot Room', value: `${guild.emojis.cache.size}/${limit}`, inline: true },
              { name: 'Skipped (no room)', value: String(Math.max(0, unique.length - importable.length)), inline: true },
            ],
            footer: { text: 'React ✅ to confirm import' },
          });
          const confirmMsg = await interaction.editReply({ embeds: [em] });
          await confirmMsg.react('✅').catch(() => null);
          await confirmMsg.react('❌').catch(() => null);

          // wait for confirmation
          const filter = (r: MessageReaction, u: User) =>
            ['✅', '❌'].includes(r.emoji.name ?? '') && r.users.cache.has(interaction.user.id);
          const collected = await confirmMsg.awaitReactions({ filter: filter as never, max: 1, time: 60_000, dispose: true }).catch(() => null);
          const reaction = collected?.first();
          if (!reaction || reaction.emoji.name !== '✅') {
            return void interaction.editReply({ content: '❌ Mass copy cancelled.', embeds: [] });
          }

          // import with rate-limit pacing (Discord: ~2 emoji creates/min per guild at low tiers)
          const results: string[] = [];
          for (const e of importable) {
            if (guild.emojis.cache.get(e.id)) { results.push(`⏭️ ${e.name} — already exists`); continue; }
            const data = await fetchEmojiData(interaction.client, e.id);
            if (!data) { results.push(`❌ ${e.name} — fetch failed`); continue; }
            try {
              const created = await createEmojiInGuild(guild, data.buffer, e.name, e.animated);
              results.push(`✅ ${created.toString()}`);
            } catch (err) {
              results.push(`❌ ${e.name} — ${String(err).slice(0, 60)}`);
            }
            await new Promise((r) => setTimeout(r, 1500)); // pacing against rate limits
          }
          await interaction.editReply({ content: `📊 **Mass Copy Results**\n${results.join('\n')}`.slice(0, 1900), embeds: [] });
          break;
        }
        case 'add': {
          await interaction.deferReply();
          const url = interaction.options.getString('url', true);
          const name = interaction.options.getString('name', true);
          const res = await fetch(url);
          if (!res.ok) return void interaction.editReply({ content: '⚠️ Could not download that image.' });
          const ct = res.headers.get('content-type') ?? '';
          if (!/^image\/(png|jpeg|gif|webp)$/.test(ct)) return void interaction.editReply({ content: `⚠️ Unsupported image type: ${ct}` });
          const buffer = Buffer.from(await res.arrayBuffer());
          if (buffer.length > 256 * 1024) return void interaction.editReply({ content: '⚠️ Image too large (max 256 KB).' });
          try {
            const created = await createEmojiInGuild(guild, buffer, name, ct === 'image/gif');
            await interaction.editReply({ content: `✅ Added: ${created.toString()} \`:${created.name}:\`` });
          } catch (e) {
            await interaction.editReply({ content: `⚠️ Failed: ${String(e).slice(0, 200)}` });
          }
          break;
        }
        case 'remove': {
          const ref = interaction.options.getString('emoji', true);
          const parsed = parseEmojiRef(ref);
          const emoji = parsed ? guild.emojis.cache.get(parsed.id) : guild.emojis.cache.find((e) => e.name === ref.replace(/:/g, ''));
          if (!emoji) return void interaction.reply({ embeds: [errorEmbed('Not Found', 'Emoji not found in this server.')], ephemeral: true });
          await emoji.delete(`removed by ${interaction.user.tag}`);
          await interaction.reply({ embeds: [successEmbed('🗑️ Emoji Removed', `\`:${emoji.name}:\``)], ephemeral: true });
          break;
        }
        case 'rename': {
          const ref = interaction.options.getString('emoji', true);
          const newName = interaction.options.getString('name', true);
          const parsed = parseEmojiRef(ref);
          const emoji = parsed ? guild.emojis.cache.get(parsed.id) : guild.emojis.cache.find((e) => e.name === ref.replace(/:/g, ''));
          if (!emoji) return void interaction.reply({ embeds: [errorEmbed('Not Found')], ephemeral: true });
          const old = emoji.name;
          await emoji.edit({ name: newName } as never);
          await interaction.reply({ embeds: [successEmbed('✏️ Emoji Renamed', `\`:${old}:\` → \`:${newName}:\``)], ephemeral: true });
          break;
        }
        case 'list': {
          const emojis = [...guild.emojis.cache.values()];
          if (!emojis.length) return void interaction.reply({ content: 'No custom emojis in this server.', ephemeral: true });
          const chunks: string[] = [];
          let cur = '';
          for (const e of emojis) {
            const line = `${e.toString()} \`:${e.name}:\` ${e.animated ? '(animated)' : ''}\n`;
            if (cur.length + line.length > 3900) { chunks.push(cur); cur = ''; }
            cur += line;
          }
          chunks.push(cur);
          await interaction.reply({ content: `**${emojis.length} emojis:**\n\n${chunks[0]}`, ephemeral: true });
          for (const c of chunks.slice(1, 3)) await interaction.followUp({ content: c, ephemeral: true });
          break;
        }
        case 'search': {
          const q = interaction.options.getString('query', true).toLowerCase();
          const found = guild.emojis.cache.filter((e) => (e.name ?? '').toLowerCase().includes(q));
          if (!found.size) return void interaction.reply({ content: `No emojis matching \`${q}\`.`, ephemeral: true });
          await interaction.reply({ content: [...found.values()].slice(0, 30).map((e) => e.toString()).join(' '), ephemeral: true });
          break;
        }
        case 'info': {
          const ref = interaction.options.getString('emoji', true);
          const parsed = parseEmojiRef(ref);
          const emoji = parsed ? guild.emojis.cache.get(parsed.id) : null;
          if (!emoji) return void interaction.reply({ embeds: [errorEmbed('Not Found')], ephemeral: true });
          await interaction.reply({ embeds: [brandEmbed({
            title: `:${emoji.name}:`,
            thumbnail: { url: emoji.imageURL({ size: 256 }) },
            fields: [
              { name: 'ID', value: emoji.id, inline: true },
              { name: 'Animated', value: emoji.animated ? 'Yes' : 'No', inline: true },
              { name: 'Created', value: `<t:${Math.floor(emoji.createdTimestamp / 1000)}:R>`, inline: true },
              { name: 'Managed', value: emoji.managed ? 'Yes (integration)' : 'No', inline: true },
              { name: 'Available', value: emoji.available ? 'Yes' : 'No', inline: true },
              { name: 'URL', value: emoji.imageURL({ size: 256 }), inline: false },
            ],
          })], ephemeral: true });
          break;
        }
        case 'export': {
          const emojis = guild.emojis.cache.map((e) => ({ name: e.name, id: e.id, animated: e.animated, url: e.imageURL({ size: 128 }) }));
          const json = JSON.stringify({ guild: guild.id, exportedAt: new Date().toISOString(), emojis }, null, 2);
          await interaction.reply({
            content: `📦 Exported **${emojis.length}** emojis.`,
            files: [{ attachment: Buffer.from(json), name: `emojis-${guild.id}.json` }],
            ephemeral: true,
          });
          break;
        }
        case 'import': {
          const attachment = interaction.options.getAttachment('file');
          if (!attachment) return void interaction.reply({ content: '⚠️ Attach a JSON file exported from `/emoji export`.', ephemeral: true });
          await interaction.deferReply();
          const res = await fetch(attachment.url);
          let list: { name: string; url: string; animated?: boolean }[];
          try {
            const parsed = JSON.parse(await res.text());
            list = parsed.emojis ?? [];
          } catch {
            return void interaction.editReply({ content: '⚠️ Invalid JSON file.' });
          }
          const limit = guild.premiumTier === 3 ? 250 : guild.premiumTier === 2 ? 150 : guild.premiumTier === 1 ? 100 : 50;
          const room = Math.max(0, limit - guild.emojis.cache.size);
          const importable = list.slice(0, room);
          const results: string[] = [];
          for (const e of importable) {
            const img = await fetch(e.url);
            if (!img.ok) { results.push(`❌ ${e.name} — download failed`); continue; }
            try {
              const created = await createEmojiInGuild(guild, Buffer.from(await img.arrayBuffer()), e.name, !!e.animated);
              results.push(`✅ ${created.toString()}`);
            } catch (err) { results.push(`❌ ${e.name} — ${String(err).slice(0, 50)}`); }
            await new Promise((r) => setTimeout(r, 1500));
          }
          await interaction.editReply({ content: `📊 **Imported ${results.filter((r) => r.startsWith('✅')).length}/${list.length}**\n${results.join('\n')}`.slice(0, 1900) });
          break;
        }
        case 'automation': {
          const { EmojiAutomation } = getModels();
          const user = interaction.options.getUser('user', true);
          const existing = await EmojiAutomation.findOne({ where: { guildId: guild.id, userId: user.id } });
          const pick = (opt: string) => interaction.options.getString(opt)?.trim() || null;

          // auto-assign three real emojis from this guild when none exist yet
          let fallback: string[] = [];
          if (!existing) {
            for (const e of guild.emojis.cache.values()) {
              if (e.available && fallback.length < 3) fallback.push(e.toString());
            }
          }
          const emoji1 = pick('emoji1') ?? existing?.emoji1 ?? fallback[0] ?? null;
          const emoji2 = pick('emoji2') ?? existing?.emoji2 ?? fallback[1] ?? null;
          const emoji3 = pick('emoji3') ?? existing?.emoji3 ?? fallback[2] ?? null;
          const enabled = interaction.options.getBoolean('enabled') ?? existing?.enabled ?? true;
          const cooldownSec = interaction.options.getInteger('cooldown') ?? existing?.cooldownSec ?? 5;

          await EmojiAutomation.upsert({
            guildId: guild.id, userId: user.id, emoji1, emoji2, emoji3, enabled, cooldownSec,
          } as never);
          const rule = await EmojiAutomation.findOne({ where: { guildId: guild.id, userId: user.id } });
          await interaction.reply({ embeds: [brandEmbed({
            title: '⚡ Emoji Automation Configured',
            fields: [
              { name: 'User', value: `${user} (\`${user.id}\`)`, inline: false },
              { name: 'Emoji 1', value: rule?.emoji1 ?? '—', inline: true },
              { name: 'Emoji 2', value: rule?.emoji2 ?? '—', inline: true },
              { name: 'Emoji 3', value: rule?.emoji3 ?? '—', inline: true },
              { name: 'Enabled', value: enabled ? '✅ Yes' : '⏸️ Paused', inline: true },
              { name: 'Cooldown', value: `${cooldownSec}s`, inline: true },
            ],
            footer: { text: 'When this user is mentioned, I react with the three emojis.' },
          })], ephemeral: true });
          break;
        }
        case 'automation_remove': {
          const { EmojiAutomation } = getModels();
          const user = interaction.options.getUser('user', true);
          const removed = await EmojiAutomation.destroy({ where: { guildId: guild.id, userId: user.id } });
          await interaction.reply({ embeds: [removed ? successEmbed('🗑️ Automation Removed', `${user} no longer triggers emoji reactions.`) : errorEmbed('Not Found', `${user} has no automation rule.`)], ephemeral: true });
          break;
        }
      }
    },
  },
];

export { emojiCmds as emojiCommands };
