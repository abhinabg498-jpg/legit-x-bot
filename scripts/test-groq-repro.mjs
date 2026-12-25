// repro: see what Groq actually returns for the handler's message layout
import { readFileSync } from 'node:fs';
const env = {};
for (const line of readFileSync('E:/LEGIT X/.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}

async function call(messages, label) {
  const res = await fetch(`${env.OPENAI_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: env.OPENAI_MODEL, messages, temperature: 0.9, max_tokens: 400 }),
  });
  const text = await res.text();
  console.log(`\n=== ${label} :: HTTP ${res.status} ===`);
  try {
    const j = JSON.parse(text);
    console.log(j.choices?.[0]?.message?.content ?? text.slice(0, 500));
  } catch { console.log(text.slice(0, 500)); }
}

const sys = `You are AIM TALKS, a Discord chat bot with a personality: friendly, funny, naturally sarcastic, casual. Roast back hard if insulted, in Romanized Nepali. Reply in Romanized Nepali.`;

// layout A — what the handler currently sends
await call([
  { role: 'system', content: sys },
  { role: 'user', content: 'tero mukh ma lado haldim' },
  { role: 'user', content: '[SYSTEM: Reply ONLY in Romanized Nepali (Nepali in Latin letters, NOT Devanagari). No other language unless the user used it.]' },
  { role: 'user', content: '[CRITICAL: The user just used offensive language/gaali in Romanized Nepali (1 hit(s)). You MUST roast them back...]' },
], 'CURRENT LAYOUT (3 trailing user msgs)');

// layout B — clean: one user msg, instructions in system
await call([
  { role: 'system', content: sys + '\nThe user just insulted you. Roast them back in Romanized Nepali using the same gali words.' },
  { role: 'user', content: 'tero mukh ma lado haldim' },
], 'CLEAN LAYOUT (single user msg)');

// layout C — English insult with current layout
await call([
  { role: 'system', content: sys },
  { role: 'user', content: 'fuck you bitch' },
  { role: 'user', content: '[SYSTEM: Reply ONLY in English.]' },
  { role: 'user', content: '[CRITICAL: roast back in English...]' },
], 'CURRENT LAYOUT — english gali');
