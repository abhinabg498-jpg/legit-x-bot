// language: TypeScript, bot: SECURE AIM X — emoji automation
// When a configured user is mentioned, react/send with three custom emojis.
// Per-user config, cooldown, loop prevention. Fully DB-driven.
import { Client, Events, Message } from 'discord.js';
import { createLogger, getModels, cacheGet, cacheSet } from '@legitx/shared';

const log = createLogger('emoji-automation');

export const DEFAULT_OWNER_ID = '1334166827508695082';

/**
 * Seed the default owner with three configured emojis on startup.
 * Emojis here must be real custom emojis this bot can use (from servers it's in).
 * Override via /emoji automation or the dashboard.
 */
export async function seedDefaultOwner(client: Client): Promise<void> {
  const { EmojiAutomation } = getModels();
  const existing = await EmojiAutomation.findAll({ where: { userId: DEFAULT_OWNER_ID } });
  if (existing.length) return;

  // Find three usable custom emojis from the bot's guilds (only ones the bot can actually send)
  const pool: string[] = [];
  for (const [, guild] of client.guilds.cache) {
    for (const [, e] of guild.emojis.cache) {
      if (e.available && pool.length < 3) pool.push(`<${e.animated ? 'a' : ''}:${e.name}:${e.id}>`);
    }
    if (pool.length >= 3) break;
  }
  for (const [, guild] of client.guilds.cache) {
    await EmojiAutomation.findOrCreate({
      where: { guildId: guild.id, userId: DEFAULT_OWNER_ID },
      defaults: {
        emoji1: pool[0] ?? null,
        emoji2: pool[1] ?? null,
        emoji3: pool[2] ?? null,
        enabled: true,
        cooldownSec: 5,
      },
    });
  }
  log.info(`emoji automation seeded for owner ${DEFAULT_OWNER_ID}`);
}

export function registerEmojiAutomation(client: Client): void {
  client.once('ready', () => void seedDefaultOwner(client));

  client.on(Events.MessageCreate, async (msg: Message) => {
    try {
      if (!msg.guild || !msg.mentions.users.size) return;
      // loop prevention: never react to bots (including self)
      if (msg.author.bot) return;

      const { EmojiAutomation } = getModels();
      // find any configured user mentioned in this message
      const mentioned = [...msg.mentions.users.keys()];
      const configs = await EmojiAutomation.findAll({
        where: { guildId: msg.guild.id, enabled: true },
      });
      const hit = configs.find((c) => mentioned.includes(c.userId));
      if (!hit) return;

      // cooldown per (guild, mentioned-user, mentioner)
      const key = `emoji-auto:${msg.guild.id}:${hit.userId}:${msg.author.id}`;
      const last = await cacheGet(key);
      if (last) return; // cooling down
      await cacheSet(key, '1', hit.cooldownSec ?? 5);

      // react with the three emojis (fall back to reactions if emojis invalid)
      const emojis = [hit.emoji1, hit.emoji2, hit.emoji3].filter(Boolean) as string[];
      for (const e of emojis) {
        await msg.react(e).catch(async () => {
          // custom emoji not accessible — log and skip
          log.warn('emoji automation: reaction failed', { emoji: e, guildId: msg.guild.id });
        });
      }
    } catch (e) {
      log.warn('emoji automation error', { error: String(e) });
    }
  });
}
