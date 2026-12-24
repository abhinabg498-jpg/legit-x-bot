// language: TypeScript, package: @legitx/shared
// AES-256-GCM encryption for secrets at rest (AI API keys, OAuth tokens).
import crypto from 'node:crypto';
import { getEncryptionKey } from './config.js';

let cachedKey: Buffer | null = null;

function key(): Buffer {
  if (!cachedKey) cachedKey = getEncryptionKey();
  return cachedKey;
}

/** Encrypt UTF-8 text → "v1:<iv>:<tag>:<ciphertext>" (all base64). */
export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('base64')}:${tag.toString('base64')}:${enc.toString('base64')}`;
}

/** Decrypt "v1:<iv>:<tag>:<ciphertext>". Returns null on tamper/format error. */
export function decryptSecret(blob: string): string | null {
  try {
    const [v, ivB, tagB, dataB] = blob.split(':');
    if (v !== 'v1') return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(), Buffer.from(ivB, 'base64'));
    decipher.setAuthTag(Buffer.from(tagB, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(dataB, 'base64')), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** Mask a secret for display: sk-abcd…wxyz */
export function maskSecret(s: string): string {
  if (s.length <= 8) return '••••••••';
  return `${s.slice(0, 4)}…${s.slice(-4)}`;
}
