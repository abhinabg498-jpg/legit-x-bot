// language: TypeScript, dashboard — Neon Serverless Postgres connection
// Safe at import time: DATABASE_URL missing → degraded mode, no throw.
// API routes use raw SQL via neon sql tagged template (no drizzle needed at runtime).
import { neon } from '@neondatabase/serverless';

let sql: ReturnType<typeof neon> | null = null;
let dbError: string | null = null;

export function getDb() {
  if (sql) return sql;
  if (!process.env.DATABASE_URL) {
    dbError = 'DATABASE_URL is not set — dashboard runs in degraded mode (UI only, no DB writes).';
    console.warn('[db] ' + dbError);
    return null;
  }
  try {
    sql = neon(process.env.DATABASE_URL);
    return sql;
  } catch (e) {
    dbError = String(e);
    console.error('[db] init failed:', dbError);
    return null;
  }
}

export { neon };

/** Health check: run a trivial query. Never throws. */
export async function dbHealth(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
  const start = Date.now();
  try {
    const database = getDb();
    if (!database) return { ok: false, latencyMs: 0, error: dbError || 'Database not initialized' };
    await database`SELECT 1`;
    return { ok: true, latencyMs: Date.now() - start };
  } catch (e) {
    return { ok: false, latencyMs: Date.now() - start, error: String(e) };
  }
}

/** Degraded-mode helper: returns true if DB is available. */
export function isDbReady(): boolean {
  return sql != null;
}
