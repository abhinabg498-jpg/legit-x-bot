import { readFileSync } from 'node:fs';
import pg from 'pg';
const env = {};
for (const line of readFileSync('E:/LEGIT X/.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const c = new pg.Client({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const conv = await c.query('SELECT "role", "content", "language", "createdAt" FROM "AiConversations" ORDER BY "createdAt" DESC LIMIT 12');
for (const r of conv.rows.reverse()) console.log(`[${r.createdAt.toISOString?.() ?? r.createdAt}] ${r.role} (${r.language}): ${String(r.content).slice(0, 300)}`);
console.log('--- usage ---');
const u = await c.query('SELECT "bot", "model", "ok", "error", "createdAt" FROM "AiUsages" ORDER BY "createdAt" DESC LIMIT 8');
for (const r of u.rows) console.log(`[${r.createdAt.toISOString?.() ?? r.createdAt}] ${r.bot} ${r.model} ok=${r.ok} err=${r.error}`);
await c.end();
