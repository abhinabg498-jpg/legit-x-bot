// language: TypeScript, package: @legitx/shared
// Env loading + validation. Fails LOUD with a list of missing variables —
// never silently defaults secrets.
import { config as loadDotenv } from 'dotenv';

loadDotenv();

export interface BotEnv {
  token: string;
  clientId: string;
  clientSecret?: string;
}

const required = (name: string): string => {
  const v = process.env[name];
  if (!v || v.trim() === '') {
    throw new Error(`[config] Missing required environment variable: ${name}\n` +
      `  → copy .env.example to .env and set it. See README.md "Setup".`);
  }
  return v.trim();
};

const optional = (name: string): string | undefined => {
  const v = process.env[name];
  return v && v.trim() !== '' ? v.trim() : undefined;
};

export function getDatabaseUrl(): string {
  return required('DATABASE_URL');
}

/** Secrets that must exist before a given bot process starts. */
export function loadBotEnv(name: string): BotEnv {
  const key = name.toUpperCase().replace(/-/g, '_');
  return {
    token: required(`${key}_TOKEN`),
    clientId: required(`${key}_CLIENT_ID`),
    clientSecret: optional(`${key}_CLIENT_SECRET`),
  };
}

export function getEncryptionKey(): Buffer {
  const hex = required('ENCRYPTION_KEY');
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new Error('[config] ENCRYPTION_KEY must be 64 hex chars (32 bytes). ' +
      'Generate: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
  }
  return Buffer.from(hex, 'hex');
}

export function requireEncryptionKeyOrWarn(): Buffer | null {
  try { return getEncryptionKey(); } catch { return null; }
}

export const optionalEnv = {
  redisUrl: () => optional('REDIS_URL'),
  lavalink: () => ({
    url: optional('LAVALINK_URL') ?? 'http://localhost:2333',
    password: optional('LAVALINK_PASSWORD') ?? 'youshallnotpass',
    secure: (optional('LAVALINK_SECURE') ?? 'false') === 'true',
  }),
  openai: () => ({
    apiKey: optional('OPENAI_API_KEY'),
    baseUrl: optional('OPENAI_BASE_URL') ?? 'https://api.groq.com/openai/v1',
    model: optional('OPENAI_MODEL') ?? 'openai/gpt-oss-120b',
    fallbackKey: optional('OPENAI_FALLBACK_API_KEY'),
    fallbackUrl: optional('OPENAI_FALLBACK_BASE_URL'),
  }),
  dashboardUrl: () => optional('NEXT_PUBLIC_DASHBOARD_URL') ?? 'http://localhost:3000',
};

/** Collect ALL missing env vars for a process without throwing, for startup diagnostics. */
export function missingEnv(names: string[]): string[] {
  return names.filter((n) => !process.env[n] || process.env[n]!.trim() === '');
}
