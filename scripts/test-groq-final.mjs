import { readFileSync } from 'node:fs';
import { talksSystemPrompt, detectLanguage, detectGaali, looksLikeRefusal, sanitizeNepali } from '../packages/shared/dist/index.js';
const env = {};
for (const line of readFileSync('E:/LEGIT X/.env', 'utf8').split(/\r?\n/)) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim(); }

async function run(prompt) {
  const lang = detectLanguage(prompt);
  const g = detectGaali(prompt);
  const sys = talksSystemPrompt(lang, { custom: 'BE SARCASTIC', gaali: g });
  const body = { model: 'openai/gpt-oss-120b', messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }], temperature: 0.9, max_tokens: 700, reasoning_effort: 'low' };
  const r = await fetch(`${env.OPENAI_BASE_URL}/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: JSON.stringify(body) });
  const j = await r.json();
  let reply = j.choices?.[0]?.message?.content ?? '';
  const refused = looksLikeRefusal(reply);
  const cleaned = sanitizeNepali(reply, lang);
  console.log(`\n[${lang}${g.hasGaali ? ' GAALI:' + g.hits.map(h => h.matched + '/' + h.category).join(',') : ''}] "${prompt}"\n  RAW(${r.status}${refused ? ' REFUSAL' : ''}): ${reply.replace(/\n/g, ' \\n ').slice(0, 260)}\n  CLEAN: ${cleaned.replace(/\n/g, ' \\n ').slice(0, 260)}`);
}

for (const p of [
  'tero mukh ma lado haldim',
  'lado chusaidim',
  'fuck you bitch',
  'fuck him',
  'roast him',
  'timi gandu hau, chup lag',
  'k xa bro',
  'tmro naam k ho',
  'k gariraxa yrr',
  'ke chha yaar',
  'तिम्रो नाम के हो',
  'के छ यार',
  'तँ पागल छस्',
  'what is the weather today',
]) await run(p);
