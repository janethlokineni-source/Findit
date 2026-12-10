import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getDb, generateCaseNumber } from '@/db';
import { getSessionUser } from '@/lib/auth';
import { decryptSecret } from '@/lib/crypto';
import {
  buildVerificationQuestions,
  toPublicQuestions,
  type VerificationQuestion,
} from '@/lib/verify/questions';

const CreateClaimSchema = z.object({
  foundItemId: z.string().min(3),
  lostItemId: z.string().optional(),
  matchId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const foundItemId = searchParams.get('foundItemId');

  let rows: Record<string, unknown>[];
  if (foundItemId) {
    rows = db
      .prepare(
        `SELECT c.*, i.title as found_title, i.photo_data as found_photo, i.location_name as found_location,
                i.current_holder as found_holder, i.status as item_status
         FROM claims c
         JOIN items i ON i.id = c.found_item_id
         WHERE c.found_item_id = ? AND (c.claimant_id = ? OR i.reporter_id = ?)
         ORDER BY c.created_at DESC`
      )
      .all(foundItemId, user.id, user.id) as Record<string, unknown>[];
  } else {
    rows = db
      .prepare(
        `SELECT c.*, i.title as found_title, i.photo_data as found_photo, i.location_name as found_location,
                i.current_holder as found_holder, i.status as item_status
         FROM claims c
         JOIN items i ON i.id = c.found_item_id
         WHERE c.claimant_id = ? OR i.reporter_id = ?
         ORDER BY c.created_at DESC`
      )
      .all(user.id, user.id) as Record<string, unknown>[];
  }

  const claims = rows.map((c) => {
    const questions = JSON.parse((c.questions_json as string) || '[]') as VerificationQuestion[];
    return {
      id: c.id,
      caseNumber: c.case_number,
      foundItemId: c.found_item_id,
      lostItemId: c.lost_item_id,
      claimantId: c.claimant_id,
      claimantName: c.claimant_name,
      questions: toPublicQuestions(questions),
      trustScore: c.trust_score,
      verdict: c.verdict,
      attempts: c.attempts,
      lockedUntil: c.locked_until,
      pickupCode: c.verdict === 'verified' ? c.pickup_code : '',
      qrPayload: c.verdict === 'verified' ? c.qr_payload : '',
      meetupSpot: c.meetup_spot,
      meetupTime: c.meetup_time,
      foundTitle: c.found_title,
      foundPhoto: c.found_photo,
      foundLocation: c.found_location,
      foundHolder: c.found_holder,
      itemStatus: c.item_status,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    };
  });

  return NextResponse.json({ claims });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const claimantId = user.id;
    const claimantName = user.name;

    const body = await req.json();
    const { foundItemId, lostItemId, matchId } = CreateClaimSchema.parse(body);

    const db = getDb();
    const foundRow = db
      .prepare("SELECT * FROM items WHERE id = ? AND type = 'found'")
      .get(foundItemId) as Record<string, unknown> | undefined;

    if (!foundRow) {
      return NextResponse.json({ error: 'Found item not found' }, { status: 404 });
    }

    // Check existing claim by this claimant on this found item (anti-duplicate)
    const existing = db
      .prepare('SELECT * FROM claims WHERE found_item_id = ? AND claimant_id = ?')
      .get(foundItemId, claimantId) as Record<string, unknown> | undefined;

    if (existing) {
      const questions = JSON.parse((existing.questions_json as string) || '[]') as VerificationQuestion[];
      return NextResponse.json({
        claim: {
          id: existing.id,
          caseNumber: existing.case_number,
          foundItemId: existing.found_item_id,
          lostItemId: existing.lost_item_id,
          questions: toPublicQuestions(questions),
          trustScore: existing.trust_score,
          verdict: existing.verdict,
          attempts: existing.attempts,
          lockedUntil: existing.locked_until,
          pickupCode: existing.verdict === 'verified' ? existing.pickup_code : '',
          qrPayload: existing.verdict === 'verified' ? existing.qr_payload : '',
          meetupSpot: existing.meetup_spot,
          meetupTime: existing.meetup_time,
        },
      });
    }

    // Load secret details from linked lost item (or best matching lost item by this user)
    let secretDetails: string[] = [];
    let resolvedLostId = lostItemId || null;

    if (resolvedLostId) {
      const lostRow = db
        .prepare('SELECT secret_details_enc FROM items WHERE id = ?')
        .get(resolvedLostId) as { secret_details_enc: string } | undefined;
      if (lostRow?.secret_details_enc) {
        try {
          secretDetails = JSON.parse(decryptSecret(lostRow.secret_details_enc));
        } catch {
          secretDetails = [];
        }
      }
    } else if (user) {
      const userLost = db
        .prepare(
          "SELECT id, secret_details_enc FROM items WHERE type = 'lost' AND reporter_id = ? AND category = ? ORDER BY created_at DESC LIMIT 1"
        )
        .get(user.id, String(foundRow.category)) as
        | { id: string; secret_details_enc: string }
        | undefined;
      if (userLost) {
        resolvedLostId = userLost.id;
        if (userLost.secret_details_enc) {
          try {
            secretDetails = JSON.parse(decryptSecret(userLost.secret_details_enc));
          } catch {
            secretDetails = [];
          }
        }
      }
    }

    const hiddenDetail = foundRow.hidden_detail_enc
      ? decryptSecret(foundRow.hidden_detail_enc as string)
      : '';

    const questions = buildVerificationQuestions({
      category: String(foundRow.category || 'other'),
      secretDetails,
      hiddenDetail,
    });

    const id = `clm_${crypto.randomUUID().slice(0, 12)}`;
    const caseNumber = generateCaseNumber('CASE');
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO claims (
        id, case_number, match_id, lost_item_id, found_item_id,
        claimant_id, claimant_name, questions_json, verdict, attempts, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, ?, ?)
    `).run(
      id,
      caseNumber,
      matchId || null,
      resolvedLostId,
      foundItemId,
      claimantId,
      claimantName,
      JSON.stringify(questions),
      now,
      now
    );

    return NextResponse.json(
      {
        claim: {
          id,
          caseNumber,
          foundItemId,
          lostItemId: resolvedLostId,
          questions: toPublicQuestions(questions),
          trustScore: 0,
          verdict: 'pending',
          attempts: 0,
          lockedUntil: null,
          pickupCode: '',
          qrPayload: '',
          meetupSpot: '',
          meetupTime: '',
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to start verification' },
      { status: 400 }
    );
  }
}
