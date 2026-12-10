import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getDb } from '@/db';
import { getCurrentUser } from '@/lib/auth';
import { evaluateClaimAnswers, type VerificationQuestion } from '@/lib/verify/questions';

const VerifySchema = z.object({
  answers: z.record(z.string().max(500)),
});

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
    const { answers } = VerifySchema.parse(body);

    const db = getDb();
    const claim = db.prepare('SELECT * FROM claims WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;

    if (!claim) {
      return NextResponse.json({ error: 'Claim not found' }, { status: 404 });
    }
    if (claim.claimant_id !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: not the claimant' }, { status: 403 });
    }

    // Check 24h lockout
    if (claim.locked_until) {
      const lockMs = new Date(claim.locked_until as string).getTime();
      if (Date.now() < lockMs) {
        return NextResponse.json(
          {
            error: 'Maximum verification attempts reached. This claim is locked for 24 hours.',
            lockedUntil: claim.locked_until,
          },
          { status: 429 }
        );
      }
    }

    const attempts = Number(claim.attempts || 0) + 1;
    if (attempts > 3) {
      const lockedUntil = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      db.prepare('UPDATE claims SET locked_until = ?, updated_at = ? WHERE id = ?').run(
        lockedUntil,
        new Date().toISOString(),
        id
      );
      return NextResponse.json(
        {
          error: 'Maximum 3 attempts exceeded. Locked for 24 hours.',
          lockedUntil,
        },
        { status: 429 }
      );
    }

    const questions = JSON.parse(
      (claim.questions_json as string) || '[]'
    ) as VerificationQuestion[];

    const evaluation = await evaluateClaimAnswers(questions, answers);
    const now = new Date().toISOString();
    const lockedUntil =
      attempts >= 3 && evaluation.verdict === 'rejected'
        ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        : null;

    let pickupCode = (claim.pickup_code as string) || '';
    let qrPayload = (claim.qr_payload as string) || '';

    if (evaluation.verdict === 'verified' && !pickupCode) {
      pickupCode = String(Math.floor(100000 + Math.random() * 900000));
      qrPayload = `FINDIT:${claim.case_number}:${pickupCode}`;

      // Update found & lost item statuses to verified
      db.prepare("UPDATE items SET status = 'verified' WHERE id = ?").run(String(claim.found_item_id));
      if (claim.lost_item_id) {
        db.prepare("UPDATE items SET status = 'verified' WHERE id = ?").run(String(claim.lost_item_id));
      }

      // Notify finder
      const foundItem = db
        .prepare('SELECT reporter_id, title FROM items WHERE id = ?')
        .get(String(claim.found_item_id)) as { reporter_id: string; title: string } | undefined;
      if (foundItem?.reporter_id) {
        db.prepare(
          'INSERT INTO notifications (id, user_id, title, message, link, read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)'
        ).run(
          `n_${crypto.randomUUID().slice(0, 10)}`,
          foundItem.reporter_id,
          'Owner Verified!',
          `${claim.claimant_name} passed Detective Verification for "${foundItem.title}". Ready for safe handoff.`,
          `/items/${claim.found_item_id}`,
          now
        );
      }
    }

    db.prepare(`
      UPDATE claims
      SET answers_json = ?, trust_score = ?, verdict = ?, attempts = ?,
          locked_until = ?, pickup_code = ?, qr_payload = ?, updated_at = ?
      WHERE id = ?
    `).run(
      JSON.stringify(answers),
      evaluation.trustScore,
      evaluation.verdict,
      attempts,
      lockedUntil,
      pickupCode,
      qrPayload,
      now,
      id
    );

    // IMPORTANT: Never return expected answers or secret details!
    return NextResponse.json({
      trustScore: evaluation.trustScore,
      verdict: evaluation.verdict,
      attempts,
      attemptsRemaining: Math.max(0, 3 - attempts),
      lockedUntil,
      pickupCode: evaluation.verdict === 'verified' ? pickupCode : '',
      qrPayload: evaluation.verdict === 'verified' ? qrPayload : '',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Verification failed' },
      { status: 400 }
    );
  }
}
