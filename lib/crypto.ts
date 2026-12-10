import crypto from 'node:crypto';

const DEFAULT_DEV_SECRET = 'findit-dev-secret-key-do-not-use-in-prod-32';

function getKey(): Buffer {
  const raw = process.env.APP_SECRET || DEFAULT_DEV_SECRET;
  return crypto.createHash('sha256').update(raw).digest();
}

/**
 * Encrypts sensitive strings (e.g., owner's secret details, hidden found details)
 * using AES-256-GCM so they are protected at rest in SQLite.
 */
export function encryptSecret(plaintext: string): string {
  if (!plaintext) return '';
  const iv = crypto.randomBytes(12);
  const key = getKey();
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts AES-256-GCM encrypted secret strings.
 */
export function decryptSecret(payload: string): string {
  if (!payload) return '';
  const parts = payload.split(':');
  if (parts.length !== 3) return payload;
  try {
    const [ivHex, tagHex, encHex] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const enc = Buffer.from(encHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

/**
 * One-way SHA-256 hash for privacy-preserving identifiers or verification digests.
 */
export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}
