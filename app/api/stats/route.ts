import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const db = getDb();

  const totalItems = (db.prepare('SELECT COUNT(*) as c FROM items').get() as { c: number }).c;
  const lostCount = (
    db.prepare("SELECT COUNT(*) as c FROM items WHERE type = 'lost'").get() as { c: number }
  ).c;
  const foundCount = (
    db.prepare("SELECT COUNT(*) as c FROM items WHERE type = 'found'").get() as { c: number }
  ).c;
  const matchedCount = (
    db.prepare("SELECT COUNT(*) as c FROM matches WHERE score >= 45").get() as { c: number }
  ).c;
  const returnedCount = (
    db.prepare("SELECT COUNT(*) as c FROM items WHERE status = 'returned'").get() as { c: number }
  ).c;
  const pendingReviewCount = (
    db.prepare("SELECT COUNT(*) as c FROM claims WHERE verdict = 'manual_review'").get() as {
      c: number;
    }
  ).c;

  const recoveryRate =
    totalItems > 0 ? Math.round((returnedCount / Math.max(1, foundCount)) * 100) : 0;

  const byCategory = db
    .prepare(
      `SELECT category,
              COUNT(*) as total,
              SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) as returned
       FROM items
       GROUP BY category
       ORDER BY total DESC`
    )
    .all() as Array<{ category: string; total: number; returned: number }>;

  const byLocation = db
    .prepare(
      `SELECT location_name as location, COUNT(*) as total
       FROM items
       GROUP BY location_name
       ORDER BY total DESC
       LIMIT 8`
    )
    .all() as Array<{ location: string; total: number }>;

  return NextResponse.json({
    totalItems,
    lostCount,
    foundCount,
    matchedCount,
    returnedCount,
    pendingReviewCount,
    recoveryRate,
    byCategory,
    byLocation,
  });
}
