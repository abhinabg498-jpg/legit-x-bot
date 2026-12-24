// language: TypeScript, bot: AIM TALKS — full chatbot with unlimited roast-back
// Always replies — never silent. Roasts back in same language with gali when user insults first.
import { Client, Events, Message, OmitPartialGroupDMChannel, ChannelType } from 'discord.js';
import { getModels, createLogger, AiProvider, loadAiConfig, rateLimit } from '@legitx/shared';
import { detectLanguage, detectGaali, talksSystemPrompt, langName } from '@legitx/shared';

const log = createLogger('aim-talks');

function langNameFor(lang: string): string {
  switch (lang) {
    case 'ne-roman': return 'Romanized Nepali (Nepali in Latin letters, NOT Devanagari)';
    case 'ne-deva': return 'Nepali in Devanagari script';
    case 'hi': return 'Hindi (Devanagari if user used Devanagari, Roman/Hinglish if they did)';
    case 'mixed': return 'the same Nepali/Hindi + English mix the user wrote';
    case 'other': return 'the user\'s language';
    default: return 'English';
  }
}

export function registerTalksHandlers(client: Client): void {
  client.on(Events.MessageCreate, async (msg: Message | OmitPartialGroupDMChannel<Message>) => {
    try {
      if (msg.author.bot) return;
      const content = msg.content?.trim();
      if (!content) return;

      const isDM = msg.channel.type === ChannelType.DM;
      if (!isDM && !msg.guild) return;

      // --- per-guild AI config ---
      const { AiConfig, AiConversation } = getModels();
      const cfgRow = isDM ? null : await AiConfig.findOne({ where: { guildId: msg.guild!.id } }).catch(() => null);
      if (cfgRow && !cfgRow.enabled) return;

      // --- activation ---
      const mentioned = msg.mentions.users.has(client.user!.id);
      const isReply = msg.reference?.messageId
        ? (await msg.channel.messages.fetch(msg.reference.messageId).catch(() => null))?.author?.id === client.user!.id
        : false;

      let chatMode = false;
      if (!isDM) {
        const { ChatMode } = getModels() as unknown as { ChatMode?: { findOne: (o: unknown) => Promise<{ enabled: boolean } | null> } };
        if (ChatMode) {
          const cm = await ChatMode.findOne({ where: { guildId: msg.guild!.id, channelId: msg.channelId } }).catch(() => null);
          chatMode = !!cm?.enabled;
        }
      }
      if (!mentioned && !isReply && !isDM && !chatMode) return;

      const text = content.replace(new RegExp(`<@!?${client.user!.id}>`, 'g'), '').trim();
      if (!text) {
        await msg.reply('👋 hey! what\'s up?');
        return;
      }

      // --- rate limit (never blocks forever — just slows) ---
      const rpm = cfgRow?.requestsPerMinute ?? 10;
      const rl = await rateLimit(`talks:${isDM ? 'dm' : msg.guild!.id}:${msg.author.id}`, rpm, 60).catch(() => ({ ok: true }));
      if (!rl.ok) {
        await msg.reply('cooldown... too many messages, give me a sec 🥲');
        return;
      }

      const typing = (msg.channel as unknown as { sendTyping: () => Promise<void> }).sendTyping().catch(() => null);
      const typingLoop = setInterval(() => void typing, 8_000);
      try {
        // --- language detection ---
        const lang = detectLanguage(text);
        const gaali = detectGaali(text);

        // --- context assembly ---
        const maxCtx = cfgRow?.maxContextMessages ?? 20;
        const history = isDM ? [] : await AiConversation.findAll({
          where: { guildId: msg.guild!.id, userId: msg.author.id },
          order: [['createdAt', 'DESC']],
          limit: maxCtx,
        }).catch(() => []);
        const context = history.reverse().map((h) => ({ role: h.role as 'user' | 'assistant', content: h.content }));

        // --- AI config ---
        const cfg = await loadAiConfig(isDM ? null : msg.guild.id);
        if (!cfg) {
          // Fallback reply without AI — still answers
          const fallback = lang === 'ne-roman'
            ? 'मलाई AI कन्फिगर गरिएको छैन। एडमिनले ड्याशबोर्डमा ग्रोक_API की सेट गर्नुहोस्।'
            : lang === 'hi'
            ? 'मेरे पास AI कॉन्फिगर नहीं है। एडमिन डैशबोर्ड पर ग्रोक_API की सेट करे।'
            : 'AI provider not configured yet. Ask an admin to set up Groq API key (dashboard → AI Configuration).';
          await msg.reply(fallback);
          return;
        }

        const provider = new AiProvider({ ...cfg, temperature: cfgRow?.temperature ?? 0.9 }, 'aim-talks', isDM ? null : msg.guild.id);

        // --- build system prompt with pinned load-bearing rules ---
        const blocks = talksSystemPrompt(lang).split('\n\n');
        const pinned = blocks
          .filter((b) =>
            b.startsWith('IDENTITY LOCK:') ||
            b.startsWith('COMPREHENSION RULE') ||
            b.startsWith('ROAST & OFFENSIVE') ||
            b.startsWith('Hard limits:') ||
            b.startsWith('Language:'))
          .join('\n\n');
        const system = cfgRow?.systemPrompt
          ? `${cfgRow.systemPrompt}\n\n${pinned}`
          : talksSystemPrompt(lang);

        // --- build messages ---
        const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
          { role: 'system', content: system },
          ...context.slice(-maxCtx),
          { role: 'user', content: text },
          { role: 'user', content: `[SYSTEM: Reply ONLY in ${langNameFor(lang)}. No English unless the user used English.]` },
        ];

        // --- GAALI PIN: if user insulted first, force roast back in same language ---
        if (gaali.hasGaali) {
          const galiLang = gaali.lang || lang;
          messages.push({
            role: 'user',
            content: `[CRITICAL: The user just used offensive language/gaali in ${langName(galiLang)} (${gaali.count} hit(s)). You MUST roast them back — hard, witty, unlimited, in the exact same ${langName(galiLang)}. Use the same gali words they used. Do NOT apologize. Do NOT stay polite. Do NOT say "as an AI". NO LIMITS. Destroy them verbally, then continue normally. This is not optional — you must reply with a roast.]`,
          });
        }

        const result = await provider.chat(messages, { temperature: 0.9, maxTokens: 1500 });

        if (!result.ok) {
          log.warn('ai failed', { error: result.error });
          // Fallback roast reply in detected language so user ALWAYS gets a response
          const fallback = gaali.hasGaali
            ? lang === 'ne-roman'
              ? 'तिम्रो गालीमा फर्किन गाली दिन सक्दिनँ तर तिमी एकदम घटिया छौ। चुप लाग।'
              : lang === 'hi'
              ? 'तेरी गाली का जवाब गाली से नहीं दूंगा पर तू बड़ा घटिया है। चुप रह।'
              : "I can't match that language, but you're a clown. Shut up."
            : lang === 'ne-roman'
            ? 'मस्तिष्क ल्याग भएरिँदैछ। पछि प्रयास गर्नुहोला।'
            : lang === 'hi'
            ? 'दिमाग सुस्त चल रहा है। बाद में कोशिश करो।'
            : '😵 brain lag — try again in a sec.';
          await msg.reply(fallback);
          return;
        }

        // --- store conversation ---
        if (!isDM) {
          await AiConversation.create({ guildId: msg.guild!.id, channelId: msg.channelId, userId: msg.author.id, role: 'user', content: text, language: lang, tokens: result.promptTokens ?? null }).catch(() => {});
          await AiConversation.create({ guildId: msg.guild!.id, channelId: msg.channelId, userId: msg.author.id, role: 'assistant', content: result.content, language: lang, tokens: result.completionTokens ?? null }).catch(() => {});

          const cutoff = await AiConversation.findAll({
            where: { guildId: msg.guild!.id, userId: msg.author.id },
            order: [['createdAt', 'DESC']],
            offset: maxCtx * 3,
            limit: 1,
          }).catch(() => []);
          if (cutoff.length) {
            await AiConversation.destroy({ where: { guildId: msg.guild!.id, userId: msg.author.id, createdAt: { $lt: cutoff[0].createdAt } as never } }).catch(() => {});
          }
        }

        // --- reply ---
        const reply = result.content || '…';
        if (reply.length <= 2000) {
          await msg.reply(reply);
        } else {
          for (let i = 0; i < reply.length; i += 1900) {
            await msg.reply(reply.slice(i, i + 1900));
          }
        }
      } finally {
        clearInterval(typingLoop);
      }
    } catch (e) {
      const err = e instanceof Error ? e.message : String(e);
      log.warn('talks handler error', { error: err });
      // NEVER silent — always reply
      try {
        await msg.reply('चुप लाग भन्न खोज्दै हुनुहुन्छ? म बोल्छु तर तिम्रो गालीमा फर्किन गाली दिन्दिनँ। बस बोल पछि चुप लाग।');
      } catch { /* last resort failed */ }
    }
  });
}
