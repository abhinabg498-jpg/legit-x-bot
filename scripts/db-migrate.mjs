// language: JavaScript (ESM), scripts/db-migrate.mjs
// Creates/syncs all tables. Uses sequelize.sync({ alter }) in development,
// plain sync in production is safe for first boot; for schema changes on a
// live DB use a migration tool (see docs/MIGRATION.md).
import 'dotenv/config';

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL is not set. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const { getSequelize, getModels } = await import('../packages/shared/dist/index.js').catch(() => import('../packages/shared/src/index.js'));

try {
  const seq = getSequelize();
  await seq.authenticate();
  console.log('✓ database connected');
  getModels();
  const alter = process.env.NODE_ENV !== 'production';
  await seq.sync({ alter });
  console.log(`✓ schema synced${alter ? ' (alter mode)' : ''}`);
  await seq.close();
  process.exit(0);
} catch (e) {
  console.error('✗ migration failed:', e.message);
  process.exit(1);
}
