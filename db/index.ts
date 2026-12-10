import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { initSchema } from './schema.ts';

const globalForDb = globalThis as unknown as {
  __finditDb?: DatabaseSync;
};

export function getDb(): DatabaseSync {
  if (globalForDb.__finditDb) {
    return globalForDb.__finditDb;
  }

  const dbPath =
    process.env.DATABASE_PATH ||
    (process.env.VERCEL ? '/tmp/findit.db' : path.join(process.cwd(), 'db', 'findit.db'));
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  initSchema(db);

  if (process.env.NODE_ENV !== 'production') {
    globalForDb.__finditDb = db;
  }

  return db;
}

export function generateCaseNumber(prefix = 'CASE'): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${num}`;
}
