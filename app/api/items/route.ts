import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import crypto from 'node:crypto';
import { getDb, generateCaseNumber } from '@/db';
import { getSessionUser } from '@/lib/auth';
import { encryptSecret } from '@/lib/crypto';
import { runMatchingForItem } from '@/lib/matching/engine';
import { checkRateLimit } from '@/lib/rate-limit';
import { generateSvgThumbnail } from '@/lib/svg-placeholder';

const CreateItemSchema = z.object({
  type: z.enum(['lost', 'found']),
  title: z.string().min(3).max(120),
  category: z.string().min(2).max(40),
  description: z.string().min(5).max(1500),
  colors: z.array(z.string().max(30)).min(1).max(5),
  brand: z.string().max(60).optional().default(''),
  photoData: z.string().max(260_000).optional().default(''),
  imageHash: z.string().max(64).optional().default(''),
  colorHist: z.array(z.number()).max(24).optional().default([]),
  eventTime: z.string().min(4),
  locationName: z.string().min(2).max(120),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  contactMethod: z.string().max(80).optional().default('in-app'),
  currentHolder: z.string().max(60).optional().default(''),
  secretDetails: z.array(z.string().max(300)).max(5).optional().default([]),
  hiddenDetail: z.string().max(300).optional().default(''),
});

function sanitizeItemRow(row: Record<string, unknown>) {
  return {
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
  };
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const db = getDb();
  const { searchParams } = new URL(req.url);

  const type = searchParams.get('type');
  const category = searchParams.get('category');
  const q = searchParams.get('q')?.trim().toLowerCase();
  const status = searchParams.get('status');
  const mine = searchParams.get('mine') === '1';

  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (type === 'lost' || type === 'found') {
    clauses.push('type = ?');
    params.push(type);
  }
  if (category && category !== 'all') {
    clauses.push('category = ?');
    params.push(category);
  }
  if (status && status !== 'all') {
    clauses.push('status = ?');
    params.push(status);
  }
  if (mine && user) {
    clauses.push('reporter_id = ?');
    params.push(user.id);
  }
  if (q) {
    clauses.push('(LOWER(title) LIKE ? OR LOWER(description) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(location_name) LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 24)));
  const offset = Math.max(0, Number(searchParams.get('offset') || 0));

  const rows = db
    .prepare(`SELECT * FROM items ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all(...params, limit, offset) as Record<string, unknown>[];

  return NextResponse.json({
    items: rows.map(sanitizeItemRow),
    limit,
    offset,
  });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const ip = req.headers.get('x-forwarded-for') || 'local';
    const rl = checkRateLimit(`report:${user?.id || ip}`, 20, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many reports submitted recently. Please wait a bit.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const data = CreateItemSchema.parse(body);

    const db = getDb();
    const id = `item_${crypto.randomUUID().slice(0, 12)}`;
    const caseNumber = generateCaseNumber('CASE');
    const now = new Date().toISOString();

    let photoData = data.photoData;
    let imageHash = data.imageHash;
    let colorHist = data.colorHist;

    if (!photoData) {
      const thumb = generateSvgThumbnail(data.category, data.colors[0] || 'blue');
      photoData = thumb.dataUrl;
      imageHash = thumb.imageHash;
      colorHist = thumb.colorHist;
    }

    const cleanedSecrets = data.secretDetails.map((s) => s.trim()).filter(Boolean);
    const secretEnc =
      data.type === 'lost' && cleanedSecrets.length > 0
        ? encryptSecret(JSON.stringify(cleanedSecrets))
        : '';
    const hiddenEnc =
      data.type === 'found' && data.hiddenDetail.trim()
        ? encryptSecret(data.hiddenDetail.trim())
        : '';

    const reporterId = user?.id || 'usr_guest';
    const reporterName = user?.name || 'Campus Guest';

    db.prepare(`
      INSERT INTO items (
        id, case_number, type, title, category, description, colors_json, brand,
        photo_data, image_hash, color_hist_json, event_time, location_name, lat, lng,
        contact_method, current_holder, secret_details_enc, hidden_detail_enc,
        status, reporter_id, reporter_name, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'reported', ?, ?, ?)
    `).run(
      id,
      caseNumber,
      data.type,
      data.title.trim(),
      data.category,
      data.description.trim(),
      JSON.stringify(data.colors),
      data.brand.trim(),
      photoData,
      imageHash,
      JSON.stringify(colorHist),
      data.eventTime,
      data.locationName.trim(),
      data.lat,
      data.lng,
      data.contactMethod,
      data.currentHolder,
      secretEnc,
      hiddenEnc,
      reporterId,
      reporterName,
      now
    );

    const matches = runMatchingForItem(id);

    const created = db.prepare('SELECT * FROM items WHERE id = ?').get(id) as Record<
      string,
      unknown
    >;

    return NextResponse.json(
      {
        item: sanitizeItemRow(created),
        matchesCount: matches.length,
        matches,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create report' },
      { status: 400 }
    );
  }
}
