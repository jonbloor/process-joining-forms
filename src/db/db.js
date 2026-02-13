import Database from 'better-sqlite3';
import fs from 'fs';

export function openDb() {
  fs.mkdirSync('./data', { recursive: true });
  const db = new Database('./data/join-intake.sqlite');

  db.exec(`
    CREATE TABLE IF NOT EXISTS processed_emails (
      message_id TEXT PRIMARY KEY,
      received_at TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      osm_scoutid TEXT,
      status TEXT,
      error TEXT
    );
  `);

  return db;
}
