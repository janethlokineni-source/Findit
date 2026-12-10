import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const tmpDb = path.join(os.tmpdir(), `findit-test-${Date.now()}.db`);
process.env.DATABASE_PATH = tmpDb;

import { getDb } from '../db/index.ts';
import { encryptSecret } from './crypto.ts';
import { runMatchingForItem } from './matching/engine.ts';
import { buildVerificationQuestions, evaluateClaimAnswers, type VerificationQuestion } from './verify/questions.ts';
import bcrypt from 'bcryptjs';
import { signSessionJwt, verifySessionJwt } from './jwt.ts';

describe('End-to-End FindIt Flows', () => {
  before(() => {
    getDb();
  });

  after(() => {
    try {
      fs.unlinkSync(tmpDb);
    } catch {}
  });

  it('hashes passwords with bcrypt and signs/verifies JWT sessions', async () => {
    const hash = await bcrypt.hash('Detective2026!', 10);
    assert.notEqual(hash, 'Detective2026!');
    assert.equal(await bcrypt.compare('Detective2026!', hash), true);
    assert.equal(await bcrypt.compare('WrongPass', hash), false);

    const token = await signSessionJwt({
      sub: 'usr_test_1',
      name: 'Test Student',
      email: 'test@campus.edu',
      role: 'student',
    });
    const decoded = await verifySessionJwt(token);
    assert.ok(decoded);
    assert.equal(decoded!.sub, 'usr_test_1');
    assert.equal(decoded!.role, 'student');
  });

  it('submits lost + found reports, flags match, verifies owner, and closes return', async () => {
    const db = getDb();
    const now = new Date().toISOString();
    const lostTime = new Date(Date.now() - 3600_000).toISOString();

    // 1. Submit Lost Item
    db.prepare(`
      INSERT INTO items (
        id, case_number, type, title, category, description, colors_json, brand,
        photo_data, image_hash, color_hist_json, event_time, location_name, lat, lng,
        contact_method, current_holder, secret_details_enc, hidden_detail_enc,
        status, reporter_id, reporter_name, created_at
      ) VALUES (?, ?, 'lost', ?, 'bottle', ?, ?, 'HydroFlask', '', '0f0f0f0f0f0f0f0f', ?, ?, 'Main Library', 37.4282, -122.1705, 'in-app', '', ?, '', 'reported', 'usr_owner', 'Maya', ?)
    `).run(
      'item_e2e_lost',
      'CASE-2026-9001',
      'Blue Insulated Water Bottle',
      'Navy blue stainless steel water bottle left in library',
      JSON.stringify(['blue']),
      JSON.stringify([0.1, 0.1, 0.7, 0.1]),
      lostTime,
      encryptSecret(JSON.stringify(['NASA astronaut sticker on bottom'])),
      now
    );

    // 2. Submit Found Item
    db.prepare(`
      INSERT INTO items (
        id, case_number, type, title, category, description, colors_json, brand,
        photo_data, image_hash, color_hist_json, event_time, location_name, lat, lng,
        contact_method, current_holder, secret_details_enc, hidden_detail_enc,
        status, reporter_id, reporter_name, created_at
      ) VALUES (?, ?, 'found', ?, 'bottle', ?, ?, 'HydroFlask', '', '0f0f0f0f0f0f0f0e', ?, ?, 'Main Library', 37.4283, -122.1704, 'in-app', 'library_counter', '', ?, 'reported', 'usr_finder', 'Alex', ?)
    `).run(
      'item_e2e_found',
      'CASE-2026-9002',
      'Navy HydroFlask Tumbler',
      'Dark blue insulated flask found in library reading room',
      JSON.stringify(['navy']),
      JSON.stringify([0.1, 0.1, 0.68, 0.12]),
      now,
      encryptSecret('NASA astronaut sticker on bottom'),
      now
    );

    // 3. Matching engine flags High/Medium match
    const matches = runMatchingForItem('item_e2e_found');
    assert.ok(matches.length >= 1);
    assert.equal(matches[0].lostItemId, 'item_e2e_lost');
    assert.ok(matches[0].score >= 70);

    // 4. Generate 3 verification questions & evaluate true owner vs guesser
    const questions: VerificationQuestion[] = buildVerificationQuestions({
      category: 'bottle',
      secretDetails: ['NASA astronaut sticker on bottom'],
      hiddenDetail: 'NASA astronaut sticker on bottom',
    });
    assert.equal(questions.length, 3);

    const ownerEval = await evaluateClaimAnswers(questions, {
      [questions[0].id]: 'NASA astronaut sticker on the bottom',
      [questions[1].id]: 'NASA astronaut sticker on bottom',
      q_decoy: 'No, no neon orange handle',
    });
    assert.equal(ownerEval.verdict, 'verified');
    assert.ok(ownerEval.trustScore >= 70);

    const guesserEval = await evaluateClaimAnswers(questions, {
      [questions[0].id]: 'Plain bottle nothing on it',
      [questions[1].id]: 'No markings',
      q_decoy: 'Yes it had the neon orange handle',
    });
    assert.equal(guesserEval.verdict, 'rejected');
    assert.ok(guesserEval.trustScore < 45);
  });
});
