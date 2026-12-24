// language: TypeScript, bot: AIM TALKS — slash commands
import { Client, ChatInputCommandInteraction, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { getModels, brandEmbed, successEmbed, errorEmbed, encryptSecret, maskSecret, createLogger } from '@legitx/shared';

const log = createLogger('talks-cmds');

/** Raw command builder (for one-shot REST registration without a live client). */
export function buildTalksCommandData() {
  return [new SlashCommandBuilder()
    .setName('talks')
    .setDescription('AIM TALKS configuration')
    .addSubcommand((s) => s.setName('status').setDescription('AI status for this server'))
    .addSubcommand((s) => s.setName('toggle').setDescription('Enable/disable AI chat').addBooleanOption((o) => o.setName('enabled').setDescription('Enabled').setRequired(true)))
    .addSubcommand((s) => s.setName('setmodel').setDescription('Set the AI model').addStringOption((o) => o.setName('model').setDescription('Model name (e.g. gpt-4o-mini)').setRequired(true)))
    .addSubcommand((s) => s.setName('setkey').setDescription('Set the AI API key (stored encrypted)').addStringOption((o) => o.setName('key').setDescription('API key').setRequired(true)))
    .addSubcommand((s) => s.setName('setendpoint').setDescription('Set a custom OpenAI-compatible endpoint').addStringOption((o) => o.setName('url').setDescription('Base URL e.g. https://api.openai.com/v1').setRequired(true)))
    .addSubcommand((s) => s.setName('setprompt').setDescription('Custom personality prompt').addStringOption((o) => o.setName('prompt').setDescription('System prompt').setRequired(true)))
    .addSubcommand((s) => s.setName('setlimit').setDescription('Rate limit per user per minute').addIntegerOption((o) => o.setName('rpm').setDescription('Requests per minute').setRequired(true).setMinValue(1).setMaxValue(60)))
    .addSubcommand((s) => s.setName('clearmemory').setDescription('Clear your conversation history'))
    .addSubcommand((s) => s.setName('usage').setDescription('Token usage stats'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .toJSON()];
}

export function registerTalksCommands(client: Client): void {
  const cmd = new SlashCommandBuilder()
    .setName('talks')
    .setDescription('AIM TALKS configuration')
    .addSubcommand((s) => s.setName('status').setDescription('AI status for this server'))
    .addSubcommand((s) => s.setName('toggle').setDescription('Enable/disable AI chat').addBooleanOption((o) => o.setName('enabled').setDescription('Enabled').setRequired(true)))
    .addSubcommand((s) => s.setName('setmodel').setDescription('Set the AI model').addStringOption((o) => o.setName('model').setDescription('Model name (e.g. gpt-4o-mini)').setRequired(true)))
    .addSubcommand((s) => s.setName('setkey').setDescription('Set the AI API key (stored encrypted)').addStringOption((o) => o.setName('key').setDescription('API key').setRequired(true)))
    .addSubcommand((s) => s.setName('setendpoint').setDescription('Set a custom OpenAI-compatible endpoint').addStringOption((o) => o.setName('url').setDescription('Base URL e.g. https://api.openai.com/v1').setRequired(true)))
    .addSubcommand((s) => s.setName('setprompt').setDescription('Custom personality prompt').addStringOption((o) => o.setName('prompt').setDescription('System prompt').setRequired(true)))
    .addSubcommand((s) => s.setName('setlimit').setDescription('Rate limit per user per minute').addIntegerOption((o) => o.setName('rpm').setDescription('Requests per minute').setRequired(true).setMinValue(1).setMaxValue(60)))
    .addSubcommand((s) => s.setName('clearmemory').setDescription('Clear your conversation history'))
    .addSubcommand((s) => s.setName('usage').setDescription('Token usage stats'))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

  client.once('ready', async (c) => {
    const { REST, Routes } = await import('discord.js');
    const rest = new REST().setToken(c.token);
    try {
      await rest.put(Routes.applicationCommands(c.user.id), { body: [cmd] });
      log.info('talks commands registered');
    } catch (e) { log.error('talks command registration failed', { error: String(e) }); }
  });

  client.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand() || i.commandName !== 'talks') return;
    if (!i.guild) return;
    if (!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      return void i.reply({ embeds: [errorEmbed('⛔ Manage Server permission required.')], ephemeral: true });
    }
    const { AiConfig, AiConversation, AiUsage } = getModels();
    const sub = i.options.getSubcommand();
    const guildId = i.guild.id;

    switch (sub) {
      case 'status': {
        const cfg = await AiConfig.findOne({ where: { guildId } });
        await i.reply({ embeds: [brandEmbed({
          title: '🤖 AIM TALKS — Status',
          fields: [
            { name: 'Enabled', value: cfg?.enabled ? '✅' : '❌ (falls back to global key if set)', inline: true },
            { name: 'Model', value: cfg?.model ?? 'default (global)', inline: true },
            { name: 'Endpoint', value: cfg?.baseUrl ?? 'default', inline: true },
            { name: 'API Key', value: cfg?.apiKeyEnc ? '✅ configured' : '⚠️ using global', inline: true },
            { name: 'Rate Limit', value: `${cfg?.requestsPerMinute ?? 10}/min/user`, inline: true },
            { name: 'Context', value: `${cfg?.maxContextMessages ?? 20} messages`, inline: true },
            { name: 'Personality', value: cfg?.systemPrompt ? '✅ custom' : 'default', inline: true },
          ],
        })], ephemeral: true });
        break;
      }
      case 'toggle': {
        const enabled = i.options.getBoolean('enabled', true);
        await AiConfig.upsert({ guildId, enabled } as never);
        await i.reply({ embeds: [successEmbed('🤖 AI Chat', enabled ? 'Enabled — mention or reply to me!' : 'Disabled.')], ephemeral: true });
        break;
      }
      case 'setmodel': {
        const model = i.options.getString('model', true);
        await AiConfig.upsert({ guildId, model } as never);
        await i.reply({ embeds: [successEmbed('🤖 Model Set', model)], ephemeral: true });
        break;
      }
      case 'setkey': {
        const key = i.options.getString('key', true);
        // validate the key works before storing
        await i.deferReply({ ephemeral: true });
        try {
          const { AiProvider } = await import('@legitx/shared');
          const test = new AiProvider({ baseUrl: 'https://api.openai.com/v1', apiKey: key, model: 'gpt-4o-mini' }, 'aim-talks', null);
          const r = await test.chat([{ role: 'user', content: 'ping' }], { maxTokens: 5 });
          if (!r.ok) throw new Error(r.error ?? 'validation failed');
        } catch (e) {
          // key might still be valid for a non-openai endpoint; store anyway but note
          await i.editReply({ content: `⚠️ Key validation against api.openai.com failed (${String(e).slice(0, 100)}). Stored anyway — set a custom endpoint with /talks setendpoint if you use a different provider.` });
        }
        await AiConfig.upsert({ guildId, apiKeyEnc: encryptSecret(key) } as never);
        await i.editReply({ content: `✅ API key stored (encrypted). Preview: \`${maskSecret(key)}\`` });
        break;
      }
      case 'setendpoint': {
        const url = i.options.getString('url', true);
        try { new URL(url); } catch { return void i.reply({ embeds: [errorEmbed('Invalid URL')], ephemeral: true }); }
        await AiConfig.upsert({ guildId, baseUrl: url } as never);
        await i.reply({ embeds: [successEmbed('🤖 Endpoint Set', url)], ephemeral: true });
        break;
      }
      case 'setprompt': {
        const prompt = i.options.getString('prompt', true);
        await AiConfig.upsert({ guildId, systemPrompt: prompt } as never);
        await i.reply({ embeds: [successEmbed('🎭 Personality Updated', prompt.slice(0, 500))], ephemeral: true });
        break;
      }
      case 'setlimit': {
        const rpm = i.options.getInteger('rpm', true);
        await AiConfig.upsert({ guildId, requestsPerMinute: rpm } as never);
        await i.reply({ embeds: [successEmbed('⏱️ Rate Limit', `${rpm}/min/user`)], ephemeral: true });
        break;
      }
      case 'clearmemory': {
        await AiConversation.destroy({ where: { guildId, userId: i.user.id } });
        await i.reply({ embeds: [successEmbed('🧹 Memory Cleared', 'Your conversation history is gone.')], ephemeral: true });
        break;
      }
      case 'usage': {
        const { Sequelize, Op } = await import('@legitx/shared') as never as { Sequelize: never; Op: never };
        const usage = await AiUsage.findAll({ where: { guildId } as never, order: [['createdAt', 'DESC']], limit: 100 });
        const totalP = usage.reduce((a, u) => a + (u.promptTokens ?? 0), 0);
        const totalC = usage.reduce((a, u) => a + (u.completionTokens ?? 0), 0);
        const errors = usage.filter((u) => !u.ok).length;
        await i.reply({ embeds: [brandEmbed({
          title: '📊 AI Usage (last 100 calls)',
          fields: [
            { name: 'Prompt Tokens', value: String(totalP), inline: true },
            { name: 'Completion Tokens', value: String(totalC), inline: true },
            { name: 'Errors', value: `${errors}/${usage.length}`, inline: true },
          ],
        })], ephemeral: true });
        break;
      }
    }
  });
}
