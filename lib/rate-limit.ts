import { getDb } from '@/db';

/**
 * Simple SQLite-backed sliding window rate limiter for anti-fraud protection
 * (e.g., limiting report submissions and verification claim attempts).
 */
export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?')
    .get(key) as { count: number; reset_at: number } | undefined;

  if (!row || now > row.reset_at) {
    const resetAt = now + windowMs;
    db.prepare(
      'INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = ?'
    ).run(key, resetAt, resetAt);
    return { allowed: true, remaining: maxRequests - 1, resetAt };
  }

  if (row.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: row.reset_at };
  }

  db.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').run(key);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - (row.count + 1)),
    resetAt: row.reset_at,
  };
}
