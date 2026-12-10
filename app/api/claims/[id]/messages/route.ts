import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth';

const MsgSchema = z.object({
  body: z.string().min(1).max(600),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const { id } = await context.params;
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM messages WHERE claim_id = ? ORDER BY created_at ASC')
    .all(id) as Array<{
    id: string;
    sender_id: string;
    sender_name: string;
    sender_role: string;
    body: string;
    created_at: string;
  }>;

  return NextResponse.json({
    messages: rows.map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      body: m.body,
      createdAt: m.created_at,
    })),
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const body = await req.json();
    const { body: text } = MsgSchema.parse(body);

    const db = getDb();
    const claim = db.prepare('SELECT id FROM claims WHERE id = ?').get(id);
    if (!claim) {
      return NextResponse.json({ error: 'Claim not found' }, { status: 404 });
    }

    const msgId = `msg_${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    const senderId = user?.id || 'usr_guest';
    const senderName = user?.role === 'finder' ? 'Anonymous Finder' : user?.role === 'admin' ? 'Security Desk' : 'Verified Owner';
    const senderRole = user?.role || 'student';

    db.prepare(
      'INSERT INTO messages (id, claim_id, sender_id, sender_name, sender_role, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(msgId, id, senderId, senderName, senderRole, text.trim(), now);

    return NextResponse.json(
      {
        message: {
          id: msgId,
          senderId,
          senderName,
          senderRole,
          body: text.trim(),
          createdAt: now,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to send message' },
      { status: 400 }
    );
  }
}
