// language: JavaScript (ESM), scripts/setup.mjs
// Interactive setup: validates env, generates ENCRYPTION_KEY if missing,
// checks optional services.
import 'dotenv/config';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import crypto from 'node:crypto';

console.log('╔══════════════════════════════════════╗');
console.log('║   LEGIT X BOT — Setup                ║');
console.log('╚══════════════════════════════════════╝\n');

if (!existsSync('.env')) {
  if (existsSync('.env.example')) {
    writeFileSync('.env', readFileSync('.env.example', 'utf8'));
    console.log('✓ created .env from .env.example — EDIT IT NOW with your tokens.\n');
  } else {
    console.error('✗ .env.example missing');
    process.exit(1);
  }
}

// re-read .env after potential copy
delete process.env.DATABASE_URL;
const envContent = readFileSync('.env', 'utf8');
for (const line of envContent.split('\n')) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

// 1. encryption key
if (!process.env.ENCRYPTION_KEY) {
  const key = crypto.randomBytes(32).toString('hex');
  const updated = envContent.replace('ENCRYPTION_KEY=', `ENCRYPTION_KEY=${key}`);
  writeFileSync('.env', updated);
  console.log('✓ generated ENCRYPTION_KEY and wrote it to .env');
} else if (/^[0-9a-fA-F]{64}$/.test(process.env.ENCRYPTION_KEY)) {
  console.log('✓ ENCRYPTION_KEY present');
} else {
  console.error('✗ ENCRYPTION_KEY malformed (must be 64 hex chars)');
  process.exit(1);
}

// 2. required vars checklist
const required = ['DATABASE_URL'];
const botVars = ['SECURE_AIM_X_TOKEN', 'SECURE_AIM_X_CLIENT_ID', 'AIM_MUSIC_TOKEN', 'AIM_MUSIC_CLIENT_ID', 'AIM_STAY_TOKEN', 'AIM_STAY_CLIENT_ID', 'AIM_TALKS_TOKEN', 'AIM_TALKS_CLIENT_ID'];
const missing = required.filter((k) => !process.env[k] || process.env[k] === `postgresql://user:password@ep-xxx.region.aws.neon.tech/legitx?sslmode=require`);
const missingBots = botVars.filter((k) => !process.env[k]);

console.log('');
if (missing.length) console.log(`⚠️  still needed: ${missing.join(', ')}`);
if (missingBots.length) console.log(`⚠️  bot tokens not set yet (fill when ready): ${missingBots.join(', ')}`);
if (!missing.length && !missingBots.length) console.log('✓ all required environment variables present');

console.log(`
Next steps:
  1. npm install
  2. Edit .env — add DATABASE_URL (free: https://neon.tech) and bot tokens
  3. npm run db:migrate
  4. npm run start:all        (or individually: npm run start:secure, etc.)
  5. Dashboard: cd dashboard && npm run dev   (or deploy to Vercel)
`);
