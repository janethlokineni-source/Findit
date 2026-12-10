import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 25'
    )
    .all(user.id) as Array<{
    id: string;
    title: string;
    message: string;
    link: string;
    read: number;
    created_at: string;
  }>;

  const unreadCount = rows.filter((r) => r.read === 0).length;
  return NextResponse.json({
    notifications: rows.map((r) => ({
      id: r.id,
      title: r.title,
      message: r.message,
      link: r.link,
      read: Boolean(r.read),
      createdAt: r.created_at,
    })),
    unreadCount,
  });
}

export async function PATCH() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const db = getDb();
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(user.id);
  return NextResponse.json({ ok: true });
}
