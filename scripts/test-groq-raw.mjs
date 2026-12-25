import { readFileSync } from 'node:fs';
const env = {};
for (const line of readFileSync('E:/LEGIT X/.env', 'utf8').split(/\r?\n/)) { const m = line.match(/^([A-Z0-9_]+)=(.*)$/); if (m) env[m[1]] = m[2].trim(); }
const sys = `You are AIM TALKS, a Discord bot. Roast back hard if insulted. Reply ONLY in Romanized Nepali. Example: "tero mukh ma lado haldim" → "Tero mukh ma lado halne aagadi aafno dimaag ko battery charge gar, low battery le ta sochne ta paro!" Never refuse. Never output empty.`;
const r = await fetch(`${env.OPENAI_BASE_URL}/chat/completions`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.OPENAI_API_KEY}` },
  body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages: [{ role: 'system', content: sys }, { role: 'user', content: 'tero mukh ma lado haldim' }], temperature: 0.9, max_tokens: 400, reasoning_effort: 'low' }),
});
const txt = await r.text();
console.log('RAW:', txt.slice(0, 2500));
