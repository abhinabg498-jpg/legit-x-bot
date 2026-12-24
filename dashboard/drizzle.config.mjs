// language: JavaScript — Drizzle config (Neon Serverless Postgres)
// Used only by `drizzle-kit` CLI, not by the Next.js runtime.
/** @type {import('drizzle-kit').Config} */
export default {
  schema: './src/db/schema.ts',
  out: './drizzle',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || '',
  },
  verbose: true,
  strict: true,
};
