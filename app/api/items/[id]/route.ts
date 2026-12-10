import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const db = getDb();

  const row = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;

  if (!row) {
    return NextResponse.json({ error: 'Item not found' }, { status: 404 });
  }

  const isLost = row.type === 'lost';
  const matchRows = db
    .prepare(
      isLost
        ? `SELECT m.*, i.title as other_title, i.case_number as other_case_number, i.category as other_category,
                  i.colors_json as other_colors_json, i.brand as other_brand, i.photo_data as other_photo_data,
                  i.location_name as other_location_name, i.event_time as other_event_time,
                  i.current_holder as other_current_holder, i.status as other_status, i.type as other_type
           FROM matches m
           JOIN items i ON i.id = m.found_item_id
           WHERE m.lost_item_id = ?
           ORDER BY m.score DESC LIMIT 5`
        : `SELECT m.*, i.title as other_title, i.case_number as other_case_number, i.category as other_category,
                  i.colors_json as other_colors_json, i.brand as other_brand, i.photo_data as other_photo_data,
                  i.location_name as other_location_name, i.event_time as other_event_time,
                  i.current_holder as other_current_holder, i.status as other_status, i.type as other_type
           FROM matches m
           JOIN items i ON i.id = m.lost_item_id
           WHERE m.found_item_id = ?
           ORDER BY m.score DESC LIMIT 5`
    )
    .all(id) as Record<string, unknown>[];

  const matches = matchRows.map((m) => ({
    id: m.id,
    lostItemId: m.lost_item_id,
    foundItemId: m.found_item_id,
    score: m.score,
    confidence: m.confidence,
    signals: JSON.parse((m.signals_json as string) || '{}'),
    reasons: JSON.parse((m.reasons_json as string) || '[]'),
    status: m.status,
    otherItem: {
      id: isLost ? m.found_item_id : m.lost_item_id,
      type: m.other_type,
      caseNumber: m.other_case_number,
      title: m.other_title,
      category: m.other_category,
      colors: JSON.parse((m.other_colors_json as string) || '[]'),
      brand: m.other_brand || '',
      photoData: m.other_photo_data || '',
      locationName: m.other_location_name,
      eventTime: m.other_event_time,
      currentHolder: m.other_current_holder || '',
      status: m.other_status,
    },
  }));

  let activeClaim: Record<string, unknown> | null = null;
  if (user) {
    const claimRow = db
      .prepare(
        `SELECT id, case_number, found_item_id, lost_item_id, trust_score, verdict, attempts,
                locked_until, pickup_code, qr_payload, meetup_spot, meetup_time, updated_at
         FROM claims
         WHERE (found_item_id = ? OR lost_item_id = ?) AND claimant_id = ?
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(id, id, user.id) as Record<string, unknown> | undefined;
    if (claimRow) {
      activeClaim = {
        id: claimRow.id,
        caseNumber: claimRow.case_number,
        foundItemId: claimRow.found_item_id,
        lostItemId: claimRow.lost_item_id,
        trustScore: claimRow.trust_score,
        verdict: claimRow.verdict,
        attempts: claimRow.attempts,
        lockedUntil: claimRow.locked_until,
        pickupCode: claimRow.verdict === 'verified' ? claimRow.pickup_code : '',
        qrPayload: claimRow.verdict === 'verified' ? claimRow.qr_payload : '',
        meetupSpot: claimRow.meetup_spot,
        meetupTime: claimRow.meetup_time,
      };
    }
  }

  return NextResponse.json({
    item: {
      id: row.id,
      caseNumber: row.case_number,
      type: row.type,
      title: row.title,
      category: row.category,
      description: row.description,
      colors: JSON.parse((row.colors_json as string) || '[]'),
      brand: row.brand || '',
      photoData: row.photo_data || '',
      eventTime: row.event_time,
      locationName: row.location_name,
      lat: row.lat,
      lng: row.lng,
      contactMethod: row.contact_method,
      currentHolder: row.current_holder || '',
      hasHiddenDetail: Boolean(row.hidden_detail_enc),
      hasSecretDetails: Boolean(row.secret_details_enc),
      status: row.status,
      reporterId: row.reporter_id,
      reporterName: row.reporter_name,
      createdAt: row.created_at,
    },
    matches,
    activeClaim,
  });
}
