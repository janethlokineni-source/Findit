import type { DatabaseSync } from 'node:sqlite';

export function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      campus_id TEXT,
      role TEXT NOT NULL DEFAULT 'student',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      case_number TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK(type IN ('lost', 'found')),
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      colors_json TEXT NOT NULL DEFAULT '[]',
      brand TEXT NOT NULL DEFAULT '',
      photo_data TEXT NOT NULL DEFAULT '',
      image_hash TEXT NOT NULL DEFAULT '',
      color_hist_json TEXT NOT NULL DEFAULT '[]',
      event_time TEXT NOT NULL,
      location_name TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      contact_method TEXT NOT NULL DEFAULT 'in-app',
      current_holder TEXT NOT NULL DEFAULT '',
      secret_details_enc TEXT NOT NULL DEFAULT '',
      hidden_detail_enc TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'reported',
      reporter_id TEXT NOT NULL,
      reporter_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_items_type ON items(type);
    CREATE INDEX IF NOT EXISTS idx_items_category ON items(category);
    CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
    CREATE INDEX IF NOT EXISTS idx_items_reporter ON items(reporter_id);

    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      lost_item_id TEXT NOT NULL,
      found_item_id TEXT NOT NULL,
      score REAL NOT NULL,
      confidence TEXT NOT NULL CHECK(confidence IN ('High', 'Medium', 'Low')),
      signals_json TEXT NOT NULL,
      reasons_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      UNIQUE(lost_item_id, found_item_id)
    );

    CREATE INDEX IF NOT EXISTS idx_matches_lost ON matches(lost_item_id);
    CREATE INDEX IF NOT EXISTS idx_matches_found ON matches(found_item_id);
    CREATE INDEX IF NOT EXISTS idx_matches_score ON matches(score DESC);

    CREATE TABLE IF NOT EXISTS claims (
      id TEXT PRIMARY KEY,
      case_number TEXT NOT NULL UNIQUE,
      match_id TEXT,
      lost_item_id TEXT,
      found_item_id TEXT NOT NULL,
      claimant_id TEXT NOT NULL,
      claimant_name TEXT NOT NULL,
      questions_json TEXT NOT NULL,
      answers_json TEXT NOT NULL DEFAULT '[]',
      trust_score REAL NOT NULL DEFAULT 0,
      verdict TEXT NOT NULL DEFAULT 'pending',
      attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      pickup_code TEXT NOT NULL DEFAULT '',
      qr_payload TEXT NOT NULL DEFAULT '',
      meetup_spot TEXT NOT NULL DEFAULT '',
      meetup_time TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_claims_found ON claims(found_item_id);
    CREATE INDEX IF NOT EXISTS idx_claims_claimant ON claims(claimant_id);

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      claim_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_messages_claim ON messages(claim_id);

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '',
      read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );
  `);

  // Safe migration if users table existed without password_hash
  const cols = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === 'password_hash')) {
    db.exec("ALTER TABLE users ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''");
  }
}
