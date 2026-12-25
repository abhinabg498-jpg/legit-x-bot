import { readFileSync } from 'node:fs';
import pg from 'pg';
const env = {};
for (const line of readFileSync('E:/LEGIT X/.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const c = new pg.Client({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const cols = ['id','guildId','enabled','provider','baseUrl','model','apiKeyEnc','requestsPerMinute','maxContextMessages','temperature','systemPrompt'];
const r = await c.query('SELECT ' + cols.map(x => `"${x}"`).join(',') + ' FROM "AiConfigs" ORDER BY id');
for (const row of r.rows) {
  console.log({ ...row, apiKeyEnc: row.apiKeyEnc ? String(row.apiKeyEnc).slice(0, 12) + '...' : null, systemPrompt: row.systemPrompt ? String(row.systemPrompt).slice(0, 80) : null });
}
const t = await c.query("SELECT column_name FROM information_schema.columns WHERE table_name='AiConfigs' ORDER BY ordinal_position");
console.log('cols:', t.rows.map(x => x.column_name).join(', '));
const g = await c.query('SELECT "guildId", "name", "memberCount" FROM "Guilds"');
console.log('guilds:', g.rows);
const cm = await c.query("SELECT table_name FROM information_schema.tables WHERE table_name ILIKE '%chatmode%' OR table_name ILIKE '%chatsetting%'");
console.log('chatmode tables:', cm.rows);
await c.end();
