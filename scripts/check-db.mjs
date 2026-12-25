import { readFileSync } from 'node:fs';
import pg from 'pg';
const env = {};
for (const line of readFileSync('E:/LEGIT X/.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const c = new pg.Client({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const r = await c.query('SELECT bot_id, name, online, last_seen, guild_count, latency FROM bot_statuses ORDER BY name');
console.log('now:', new Date().toISOString());
console.table(r.rows);
const t = await c.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name='bot_statuses' ORDER BY ordinal_position");
console.log(t.rows.map((x) => `${x.column_name}:${x.data_type}`).join(', '));
await c.end();
