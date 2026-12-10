import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { getDb } from '@/db';
import { signSessionJwt, verifySessionJwt } from '@/lib/jwt';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  campusId?: string;
  role: 'student' | 'finder' | 'admin';
}

export const SESSION_COOKIE_NAME = 'findit_session';
export const SEVEN_DAYS_SECONDS = 60 * 60 * 24 * 7;

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionJwt(token);
  if (!payload) return null;

  return {
    id: payload.sub,
    name: payload.name,
    email: payload.email,
    campusId: payload.campusId,
    role: payload.role,
  };
}

// Backwards-compatible alias
export const getSessionUser = getCurrentUser;

export async function createSessionToken(user: SessionUser, rememberMe = true): Promise<string> {
  const ttl = rememberMe ? SEVEN_DAYS_SECONDS : 60 * 60 * 12;
  return signSessionJwt(
    {
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      campusId: user.campusId,
    },
    ttl
  );
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(password, hash);
}

export function getLoginLockout(key: string): { locked: boolean; minutesLeft: number } {
  const db = getDb();
  const row = db
    .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?')
    .get(key) as { count: number; reset_at: number } | undefined;

  if (!row) return { locked: false, minutesLeft: 0 };
  if (Date.now() > row.reset_at) {
    db.prepare('DELETE FROM rate_limits WHERE key = ?').run(key);
    return { locked: false, minutesLeft: 0 };
  }
  if (row.count >= 5) {
    const minutesLeft = Math.max(1, Math.ceil((row.reset_at - Date.now()) / 60000));
    return { locked: true, minutesLeft };
  }
  return { locked: false, minutesLeft: 0 };
}

export function recordFailedLogin(key: string): { locked: boolean; attempts: number; minutesLeft: number } {
  const db = getDb();
  const now = Date.now();
  const windowMs = 15 * 60 * 1000; // 15-minute lockout window
  const row = db
    .prepare('SELECT count, reset_at FROM rate_limits WHERE key = ?')
    .get(key) as { count: number; reset_at: number } | undefined;

  if (!row || now > row.reset_at) {
    const resetAt = now + windowMs;
    db.prepare(
      'INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = ?'
    ).run(key, resetAt, resetAt);
    return { locked: false, attempts: 1, minutesLeft: 15 };
  }

  const nextCount = row.count + 1;
  const resetAt = nextCount >= 5 ? now + windowMs : row.reset_at;
  db.prepare('UPDATE rate_limits SET count = ?, reset_at = ? WHERE key = ?').run(
    nextCount,
    resetAt,
    key
  );
  return {
    locked: nextCount >= 5,
    attempts: nextCount,
    minutesLeft: Math.max(1, Math.ceil((resetAt - now) / 60000)),
  };
}

export function clearLoginLockout(key: string): void {
  const db = getDb();
  db.prepare('DELETE FROM rate_limits WHERE key = ?').run(key);
}

export async function createUserAccount(input: {
  name: string;
  email: string;
  password: string;
  campusId?: string;
  role?: 'student' | 'finder' | 'admin';
}): Promise<SessionUser> {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(normalizedEmail);
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  const id = `usr_${crypto.randomUUID().slice(0, 12)}`;
  const passwordHash = await hashPassword(input.password);
  const role = input.role || 'student';

  db.prepare(
    'INSERT INTO users (id, name, email, password_hash, campus_id, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(
    id,
    input.name.trim(),
    normalizedEmail,
    passwordHash,
    input.campusId?.trim() || null,
    role,
    new Date().toISOString()
  );

  return {
    id,
    name: input.name.trim(),
    email: normalizedEmail,
    campusId: input.campusId?.trim() || undefined,
    role,
  };
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<SessionUser | null> {
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT id, name, email, password_hash, campus_id, role FROM users WHERE email = ?')
    .get(normalizedEmail) as
    | {
        id: string;
        name: string;
        email: string;
        password_hash: string;
        campus_id: string | null;
        role: string;
      }
    | undefined;

  if (!row) return null;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    campusId: row.campus_id || undefined,
    role: (row.role || 'student') as SessionUser['role'],
  };
}

export function findDemoUser(role: 'student' | 'finder' | 'admin'): SessionUser {
  const db = getDb();
  const email =
    role === 'student'
      ? 'student@demo.com'
      : role === 'finder'
      ? 'finder@demo.com'
      : 'admin@demo.com';

  const row = db
    .prepare('SELECT id, name, email, campus_id, role FROM users WHERE email = ?')
    .get(email) as
    | { id: string; name: string; email: string; campus_id: string | null; role: string }
    | undefined;

  if (row) {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      campusId: row.campus_id || undefined,
      role: row.role as SessionUser['role'],
    };
  }

  // Ensure demo user exists even if DB was empty
  const id = `usr_demo_${role}`;
  const name =
    role === 'student' ? 'Maya Lin' : role === 'finder' ? 'Alex Rivera' : 'Officer Vance';
  const campusId =
    role === 'student' ? 'STU-2026-104' : role === 'finder' ? 'STU-2026-289' : 'SEC-001';
  const demoHash = bcrypt.hashSync('DemoPass123!', 10);

  db.prepare(
    'INSERT OR IGNORE INTO users (id, name, email, password_hash, campus_id, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name, email, demoHash, campusId, role, new Date().toISOString());

  return { id, name, email, campusId, role };
}
