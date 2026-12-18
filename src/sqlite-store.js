'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function createSqliteStore(filename) {
  if (!filename) throw new Error('Ruta SQLite obligatoria');
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA busy_timeout = 3000;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS names (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      origin TEXT NOT NULL
    );
  `);

  return {
    async ready() { db.prepare('SELECT 1').get(); },
    async names() { return db.prepare('SELECT id, name, created_at, origin FROM names ORDER BY created_at, id').all(); },
    async addName(record) {
      const result = db.prepare('INSERT OR IGNORE INTO names (id, name, created_at, origin) VALUES (?, ?, ?, ?)')
        .run(record.id, record.name, record.created_at, record.origin);
      return result.changes > 0;
    },
    async close() { db.close(); }
  };
}

module.exports = { createSqliteStore };
