// language: TypeScript, package: @legitx/shared
// Sequelize Postgres connection with pooling + neon ssl.
import { Sequelize } from 'sequelize';
import { getDatabaseUrl } from '../config.js';

let seq: Sequelize | null = null;

export function getSequelize(): Sequelize {
  if (seq) return seq;
  const url = getDatabaseUrl();
  seq = new Sequelize(url, {
    dialect: 'postgres',
    logging: process.env.LOG_LEVEL === 'debug' ? console.log : false,
    pool: { max: 10, min: 1, idle: 10_000, acquire: 30_000 },
    dialectOptions: url.includes('localhost') || url.includes('127.0.0.1')
      ? {}
      : { ssl: { require: true, rejectUnauthorized: false } },
  });
  return seq;
}

export async function connectDb(): Promise<Sequelize> {
  const s = getSequelize();
  await s.authenticate();
  return s;
}

export async function closeDb(): Promise<void> {
  if (seq) { await seq.close(); seq = null; }
}
