// language: TypeScript, bot: AIM TALKS — message handlers
// Activation: mention or reply to bot. Context memory per user, rate limited.
import { Client, Events, Message, OmitPartialGroupDMChannel } from 'discord.js';
import { getModels, createLogger, AiProvider, loadAiConfig, rateLimit } from '@legitx/shared';
import { detectLanguage, talksSystemPrompt } from '@legitx/shared';

const log = createLogger('aim-talks');

const DEFAULT_SYSTEM = 'You are AIM TALKS. Reply in the user\'s language and style. Friendly, funny, casually sarcastic.';

export function registerTalksHandlers(client: Client): void {
  client.on(Events.MessageCreate, async (msg: Message | OmitPartialGroupDMChannel<Message>) => {
    try {
      if (msg.author.bot || !msg.guild) return;
      const content = msg.content?.trim();
      if (!content) return;

      // --- activation check ---
      const mentioned = msg.mentions.users.has(client.user!.id);
      const isReply = msg.reference?.messageId
        ? (await msg.channel.messages.fetch(msg.reference.messageId).catch(() => null))?.author?.id === client.user!.id
        : false;
      if (!mentioned && !isReply) return;

      const text = content.replace(new RegExp(`<@!?${client.user!.id}>`, 'g'), '').trim();
      if (!text) {
        await msg.reply('👋 hey! what\'s up?');
        return;
      }

      // --- per-guild AI config ---
      const { AiConfig } = getModels();
      const cfgRow = await AiConfig.findOne({ where: { guildId: msg.guild.id } });
      if (cfgRow && !cfgRow.enabled) return;

      // --- rate limit: per-user, from config ---
      const rpm = cfgRow?.requestsPerMinute ?? 10;
      const rl = await rateLimit(`talks:${msg.guild.id}:${msg.author.id}`, rpm, 60);
      if (!rl.ok) {
        await msg.reply('冷却中... too many messages, give me a sec 🥲');
        return;
      }

      // typing indicator while thinking
      await (msg.channel as unknown as { sendTyping: () => Promise<void> }).sendTyping().catch(() => null);

      // --- language detection ---
      const lang = detectLanguage(text);

      // --- context assembly (per-user, last N messages) ---
      const { AiConversation } = getModels();
      const maxCtx = cfgRow?.maxContextMessages ?? 20;
      const history = await AiConversation.findAll({
        where: { guildId: msg.guild.id, userId: msg.author.id },
        order: [['createdAt', 'DESC']],
        limit: maxCtx,
      });
      const context = history.reverse().map((h) => ({ role: h.role as 'user' | 'assistant', content: h.content }));

      // --- AI call with fallback ---
      const cfg = await loadAiConfig(msg.guild.id);
      if (!cfg) {
        await msg.reply('⚠️ No AI provider configured yet. Ask an admin to set one up (dashboard → AI Configuration, or have an admin set OPENAI_API_KEY).');
        return;
      }

      const provider = new AiProvider({ ...cfg, model: cfg.model, temperature: cfgRow?.temperature ?? 0.9 }, 'aim-talks', msg.guild.id);
      const system = cfgRow?.systemPrompt ?? talksSystemPrompt(lang);

      const result = await provider.chat(
        [
          { role: 'system', content: system },
          ...context.slice(-maxCtx),
          { role: 'user', content: text },
        ],
        { temperature: 0.9, maxTokens: 500 },
      );

      if (!result.ok) {
        log.warn('ai failed', { error: result.error });
        await msg.reply('😵 brain lag — try again in a sec.');
        return;
      }

      // --- store conversation (user + assistant) ---
      await AiConversation.create({ guildId: msg.guild.id, channelId: msg.channelId, userId: msg.author.id, role: 'user', content: text, language: lang, tokens: result.promptTokens ?? null });
      await AiConversation.create({ guildId: msg.guild.id, channelId: msg.channelId, userId: msg.author.id, role: 'assistant', content: result.content, language: lang, tokens: result.completionTokens ?? null });

      // trim old context (keep DB tidy — retention = maxCtx * 3)
      const cutoff = await AiConversation.findAll({
        where: { guildId: msg.guild.id, userId: msg.author.id },
        order: [['createdAt', 'DESC']],
        offset: maxCtx * 3,
        limit: 1,
      });
      if (cutoff.length) {
        await AiConversation.destroy({ where: { guildId: msg.guild.id, userId: msg.author.id, createdAt: { $lt: cutoff[0].createdAt } as never } });
      }

      // --- reply (chunk long responses) ---
      const reply = result.content || '…';
      if (reply.length <= 2000) {
        await msg.reply(reply);
      } else {
        for (let i = 0; i < reply.length; i += 1900) {
          await msg.reply(reply.slice(i, i + 1900));
        }
      }
    } catch (e) {
      log.warn('talks handler error', { error: e instanceof Error ? e.message : String(e) });
    }
  });
}
