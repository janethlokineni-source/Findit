import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT c.*, i.title as found_title, i.category as found_category, i.location_name as found_location
       FROM claims c
       JOIN items i ON i.id = c.found_item_id
       WHERE c.verdict IN ('manual_review', 'rejected', 'verified')
       ORDER BY c.updated_at DESC
       LIMIT 50`
    )
    .all() as Record<string, unknown>[];

  return NextResponse.json({
    claims: rows.map((c) => ({
      id: c.id,
      caseNumber: c.case_number,
      foundItemId: c.found_item_id,
      foundTitle: c.found_title,
      foundCategory: c.found_category,
      foundLocation: c.found_location,
      claimantName: c.claimant_name,
      trustScore: c.trust_score,
      verdict: c.verdict,
      attempts: c.attempts,
      answers: JSON.parse((c.answers_json as string) || '{}'),
      updatedAt: c.updated_at,
    })),
  });
}

const DecisionSchema = z.object({
  claimId: z.string(),
  decision: z.enum(['approve', 'reject']),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { claimId, decision } = DecisionSchema.parse(body);

    const db = getDb();
    const claim = db.prepare('SELECT * FROM claims WHERE id = ?').get(claimId) as
      | Record<string, unknown>
      | undefined;
    if (!claim) {
      return NextResponse.json({ error: 'Claim not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    if (decision === 'approve') {
      const pickupCode = String(Math.floor(100000 + Math.random() * 900000));
      const qrPayload = `FINDIT:${claim.case_number}:${pickupCode}`;
      db.prepare(
        "UPDATE claims SET verdict = 'verified', pickup_code = ?, qr_payload = ?, updated_at = ? WHERE id = ?"
      ).run(pickupCode, qrPayload, now, claimId);
      db.prepare("UPDATE items SET status = 'verified' WHERE id = ?").run(String(claim.found_item_id));
      if (claim.lost_item_id) {
        db.prepare("UPDATE items SET status = 'verified' WHERE id = ?").run(String(claim.lost_item_id));
      }
      return NextResponse.json({ ok: true, verdict: 'verified', pickupCode });
    } else {
      db.prepare("UPDATE claims SET verdict = 'rejected', updated_at = ? WHERE id = ?").run(
        now,
        claimId
      );
      return NextResponse.json({ ok: true, verdict: 'rejected' });
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Admin action failed' },
      { status: 400 }
    );
  }
}
