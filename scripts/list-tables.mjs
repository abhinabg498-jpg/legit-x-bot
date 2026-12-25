import { readFileSync } from 'node:fs';
import pg from 'pg';
const env = {};
for (const line of readFileSync('E:/LEGIT X/.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const c = new pg.Client({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
await c.connect();
const r = await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name");
console.log(r.rows.map((x) => x.table_name).join('\n'));
await c.end();
