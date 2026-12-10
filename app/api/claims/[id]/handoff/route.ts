import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { getCurrentUser } from '@/lib/auth';

const HandoffSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('schedule'),
    meetupSpot: z.string().min(2).max(120),
    meetupTime: z.string().min(2).max(80),
  }),
  z.object({
    action: z.literal('mark_returned'),
  }),
]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const { id } = await context.params;
    const body = await req.json();
    const parsed = HandoffSchema.parse(body);

    const db = getDb();
    const claim = db.prepare('SELECT * FROM claims WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;

    if (!claim) {
      return NextResponse.json({ error: 'Claim not found' }, { status: 404 });
    }
    const foundRow = db
      .prepare('SELECT reporter_id FROM items WHERE id = ?')
      .get(String(claim.found_item_id)) as { reporter_id: string } | undefined;
    if (
      claim.claimant_id !== user.id &&
      foundRow?.reporter_id !== user.id &&
      user.role !== 'admin'
    ) {
      return NextResponse.json({ error: 'Forbidden: unauthorized for this handoff' }, { status: 403 });
    }
    if (claim.verdict !== 'verified') {
      return NextResponse.json(
        { error: 'Claim must be verified before scheduling handoff' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();

    if (parsed.action === 'schedule') {
      db.prepare(
        'UPDATE claims SET meetup_spot = ?, meetup_time = ?, updated_at = ? WHERE id = ?'
      ).run(parsed.meetupSpot, parsed.meetupTime, now, id);

      db.prepare("UPDATE items SET status = 'meetup_scheduled' WHERE id = ?").run(
        String(claim.found_item_id)
      );
      if (claim.lost_item_id) {
        db.prepare("UPDATE items SET status = 'meetup_scheduled' WHERE id = ?").run(
          String(claim.lost_item_id)
        );
      }

      return NextResponse.json({
        ok: true,
        status: 'meetup_scheduled',
        meetupSpot: parsed.meetupSpot,
        meetupTime: parsed.meetupTime,
      });
    }

    // mark_returned
    db.prepare('UPDATE claims SET updated_at = ? WHERE id = ?').run(now, id);
    db.prepare("UPDATE items SET status = 'returned' WHERE id = ?").run(String(claim.found_item_id));
    if (claim.lost_item_id) {
      db.prepare("UPDATE items SET status = 'returned' WHERE id = ?").run(String(claim.lost_item_id));
    }

    return NextResponse.json({
      ok: true,
      status: 'returned',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Handoff update failed' },
      { status: 400 }
    );
  }
}
