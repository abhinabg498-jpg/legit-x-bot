// language: JavaScript (ESM), scripts/db-seed.mjs
// Seeds: default AI config row (global), default owner emoji automation notes.
import 'dotenv/config';

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL is not set.');
  process.exit(1);
}

const mod = await import('../packages/shared/dist/index.js').catch(() => import('../packages/shared/src/index.js'));
const { connectDb, getModels, closeDb } = mod;

await connectDb();
const { AiConfig } = getModels();

// global default AI config (guildId null)
const [globalCfg, created] = await AiConfig.findOrCreate({
  where: { guildId: null },
  defaults: {
    provider: 'openai-compatible',
    baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    enabled: true,
  },
});
console.log(created ? '✓ global AI config created' : '✓ global AI config exists');

// note: emoji automation for the default owner (1334166827508695082) is
// seeded per-guild by the bot on startup (needs live guild context).

await closeDb();
console.log('✓ seed complete');
