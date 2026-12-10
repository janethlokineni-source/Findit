import { computeTextSimilarity } from './text.ts';
import { computeImageSimilarity } from './image.ts';
import { computeLocationScore } from './geo.ts';
import { computeTimeScore } from './time.ts';
import { normalizeColor } from './synonyms.ts';
import { getDb } from '../../db/index.ts';
import crypto from 'node:crypto';

export interface MatchableItem {
  id: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  description: string;
  colors: string[];
  brand: string;
  imageHash?: string;
  colorHist?: number[];
  eventTime: string;
  locationName: string;
  lat: number;
  lng: number;
  reporterId?: string;
  caseNumber?: string;
}

export interface SignalBreakdown {
  text: number;       // 0..100
  image: number;      // 0..100
  attributes: number; // 0..100 (category + color + brand)
  location: number;   // 0..100
  time: number;       // 0..100
}

export interface MatchResult {
  score: number; // 0..100
  confidence: 'High' | 'Medium' | 'Low';
  signals: SignalBreakdown;
  reasons: string[];
}

export const MATCH_WEIGHTS = {
  text: 0.30,
  image: 0.25,
  attributes: 0.15,
  location: 0.15,
  time: 0.15,
} as const;

export function getConfidenceLabel(score: number): 'High' | 'Medium' | 'Low' {
  if (score >= 70) return 'High';
  if (score >= 45) return 'Medium';
  return 'Low';
}

/**
 * Computes explainable 0-100 match score between a LOST item and a FOUND item.
 */
export function scoreItemPair(
  lost: MatchableItem,
  found: MatchableItem,
  corpusTexts: string[] = []
): MatchResult {
  const reasons: string[] = [];

  // 1. Text similarity (30%)
  const lostText = `${lost.title} ${lost.description} ${lost.brand} ${lost.colors.join(' ')}`;
  const foundText = `${found.title} ${found.description} ${found.brand} ${found.colors.join(' ')}`;
  const textRaw = computeTextSimilarity(lostText, foundText, corpusTexts);

  // 2. Category + color + brand agreement (15%)
  const sameCategory =
    lost.category.trim().toLowerCase() === found.category.trim().toLowerCase();
  const catScore = sameCategory ? 1.0 : 0.0;

  const lostColors = new Set(lost.colors.map(normalizeColor).filter(Boolean));
  const foundColors = new Set(found.colors.map(normalizeColor).filter(Boolean));
  let sharedColors: string[] = [];
  for (const c of lostColors) {
    if (foundColors.has(c)) sharedColors.push(c);
  }
  const colorUnion = new Set([...lostColors, ...foundColors]).size;
  const colorScore =
    colorUnion > 0 ? sharedColors.length / Math.max(1, Math.min(lostColors.size, foundColors.size)) : 0.5;

  const brandA = lost.brand.trim().toLowerCase();
  const brandB = found.brand.trim().toLowerCase();
  let brandScore = 0.5; // neutral if brand missing on either
  let brandMatch = false;
  if (brandA && brandB) {
    if (brandA === brandB || brandA.includes(brandB) || brandB.includes(brandA)) {
      brandScore = 1.0;
      brandMatch = true;
    } else {
      brandScore = 0.0;
    }
  }

  const attrRaw = 0.5 * catScore + 0.35 * Math.min(1, colorScore) + 0.15 * brandScore;

  // 3. Image similarity (25%)
  const imgSim = computeImageSimilarity({
    hashA: lost.imageHash,
    hashB: found.imageHash,
    histA: lost.colorHist,
    histB: found.colorHist,
  });
  // If one or both lack photo signatures, fall back to color+category visual proxy at reduced confidence
  const imgRaw = imgSim !== null ? imgSim : 0.45 * Math.min(1, colorScore) + 0.35 * catScore;

  // 4. Location proximity (15%)
  const loc = computeLocationScore({
    lat1: lost.lat,
    lng1: lost.lng,
    name1: lost.locationName,
    lat2: found.lat,
    lng2: found.lng,
    name2: found.locationName,
  });

  // 5. Time plausibility (15%)
  const time = computeTimeScore(lost.eventTime, found.eventTime);

  // Weighted sum (0..100)
  let total =
    (MATCH_WEIGHTS.text * textRaw +
      MATCH_WEIGHTS.image * imgRaw +
      MATCH_WEIGHTS.attributes * attrRaw +
      MATCH_WEIGHTS.location * loc.score +
      MATCH_WEIGHTS.time * time.score) *
    100;

  // Guardrail: if categories are completely different and text similarity is low, cap score
  if (!sameCategory && textRaw < 0.35) {
    total = Math.min(total, 38);
  }
  // Guardrail: if found significantly before lost, penalize
  if (!time.plausible) {
    total *= 0.65;
  }

  const score = Math.round(Math.max(0, Math.min(100, total)));
  const confidence = getConfidenceLabel(score);

  // Build plain-English reasons
  if (sameCategory && sharedColors.length > 0) {
    reasons.push(`Both are ${sharedColors.join('/')} ${lost.category}s`);
  } else if (sameCategory) {
    reasons.push(`Matching category: ${lost.category}`);
  }

  if (brandMatch) {
    reasons.push(`Matching brand: ${found.brand || lost.brand}`);
  }

  if (loc.samePlace) {
    reasons.push(`Same location: ${found.locationName} (${loc.distanceMeters}m apart)`);
  } else if (loc.distanceMeters <= 300) {
    reasons.push(`Found ${loc.distanceMeters}m from where it was lost`);
  }

  if (time.plausible) {
    if (time.gapHours < 1) {
      reasons.push(`Found ${Math.max(5, Math.round(time.gapHours * 60))} mins after going missing`);
    } else if (time.gapHours <= 48) {
      reasons.push(`Found ${Math.round(time.gapHours)} hours after it went missing`);
    }
  } else {
    reasons.push(`Note: Found timestamp is earlier than lost timestamp`);
  }

  if (imgSim !== null && imgSim >= 0.7) {
    reasons.push(`Strong visual & color similarity (${Math.round(imgSim * 100)}%)`);
  }

  if (textRaw >= 0.45) {
    reasons.push(`High description & keyword overlap`);
  }

  if (reasons.length === 0) {
    reasons.push('Partial keyword or campus proximity overlap');
  }

  return {
    score,
    confidence,
    signals: {
      text: Math.round(textRaw * 100),
      image: Math.round(imgRaw * 100),
      attributes: Math.round(attrRaw * 100),
      location: Math.round(loc.score * 100),
      time: Math.round(time.score * 100),
    },
    reasons,
  };
}

interface DbItemRow {
  id: string;
  case_number: string;
  type: 'lost' | 'found';
  title: string;
  category: string;
  description: string;
  colors_json: string;
  brand: string;
  image_hash: string;
  color_hist_json: string;
  event_time: string;
  location_name: string;
  lat: number;
  lng: number;
  reporter_id: string;
  status: string;
}

function rowToMatchable(row: DbItemRow): MatchableItem {
  return {
    id: row.id,
    caseNumber: row.case_number,
    type: row.type,
    title: row.title,
    category: row.category,
    description: row.description,
    colors: JSON.parse(row.colors_json || '[]'),
    brand: row.brand || '',
    imageHash: row.image_hash || '',
    colorHist: JSON.parse(row.color_hist_json || '[]'),
    eventTime: row.event_time,
    locationName: row.location_name,
    lat: row.lat,
    lng: row.lng,
    reporterId: row.reporter_id,
  };
}

/**
 * Automatically runs matching for a newly created (or updated) item against all
 * opposite-type active items, stores top 5 matches, updates statuses, and
 * emits in-app notifications.
 */
export function runMatchingForItem(itemId: string): Array<{
  matchId: string;
  lostItemId: string;
  foundItemId: string;
  score: number;
  confidence: string;
}> {
  const db = getDb();
  const targetRow = db
    .prepare('SELECT * FROM items WHERE id = ?')
    .get(itemId) as DbItemRow | undefined;

  if (!targetRow) return [];

  const oppositeType = targetRow.type === 'lost' ? 'found' : 'lost';
  const candidates = db
    .prepare("SELECT * FROM items WHERE type = ? AND status != 'returned'")
    .all(oppositeType) as unknown as DbItemRow[];

  if (candidates.length === 0) return [];

  const corpusTexts = candidates.map(
    (c) => `${c.title} ${c.description} ${c.brand} ${c.colors_json}`
  );
  const target = rowToMatchable(targetRow);

  const scored = candidates
    .map((candRow) => {
      const cand = rowToMatchable(candRow);
      const lost = target.type === 'lost' ? target : cand;
      const found = target.type === 'found' ? target : cand;
      const result = scoreItemPair(lost, found, corpusTexts);
      return { lost, found, result, candRow };
    })
    .filter((entry) => entry.result.score >= 25)
    .sort((a, b) => b.result.score - a.result.score)
    .slice(0, 5);

  const now = new Date().toISOString();
  const saved: Array<{
    matchId: string;
    lostItemId: string;
    foundItemId: string;
    score: number;
    confidence: string;
  }> = [];

  const insertMatch = db.prepare(`
    INSERT INTO matches (id, lost_item_id, found_item_id, score, confidence, signals_json, reasons_json, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    ON CONFLICT(lost_item_id, found_item_id) DO UPDATE SET
      score = excluded.score,
      confidence = excluded.confidence,
      signals_json = excluded.signals_json,
      reasons_json = excluded.reasons_json
  `);

  const insertNotif = db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, link, read, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `);

  for (const entry of scored) {
    const matchId = `m_${crypto.randomUUID().slice(0, 12)}`;
    insertMatch.run(
      matchId,
      entry.lost.id,
      entry.found.id,
      entry.result.score,
      entry.result.confidence,
      JSON.stringify(entry.result.signals),
      JSON.stringify(entry.result.reasons),
      now
    );

    if (entry.result.score >= 45) {
      db.prepare("UPDATE items SET status = 'matched' WHERE id = ? AND status = 'reported'").run(
        entry.lost.id
      );
      db.prepare("UPDATE items SET status = 'matched' WHERE id = ? AND status = 'reported'").run(
        entry.found.id
      );

      // Notify the lost item reporter
      if (entry.lost.reporterId) {
        insertNotif.run(
          `n_${crypto.randomUUID().slice(0, 10)}`,
          entry.lost.reporterId,
          `Possible Match (${entry.result.score}% ${entry.result.confidence})`,
          `A found "${entry.found.title}" near ${entry.found.locationName} matches your lost "${entry.lost.title}".`,
          `/items/${entry.found.id}?lostId=${entry.lost.id}`,
          now
        );
      }
    }

    saved.push({
      matchId,
      lostItemId: entry.lost.id,
      foundItemId: entry.found.id,
      score: entry.result.score,
      confidence: entry.result.confidence,
    });
  }

  return saved;
}
