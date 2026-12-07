'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

function createSqliteStore(filename) {
  if (!filename) throw new Error('Ruta SQLite obligatoria');
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents > 0),
      stock INTEGER NOT NULL CHECK (stock >= 0)
    );
    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 20),
      total_cents INTEGER NOT NULL CHECK (total_cents > 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  db.exec('PRAGMA foreign_keys = ON;');
  if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
    const insert = db.prepare('INSERT INTO products (name, price_cents, stock) VALUES (?, ?, ?)');
    db.exec('BEGIN');
    try {
      insert.run('Cuaderno de muestra', 2500, 30);
      insert.run('Bolígrafo de muestra', 700, 50);
      insert.run('Mochila de muestra', 12000, 10);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }

  return {
    async ready() { db.prepare('SELECT 1').get(); },
    async products() { return db.prepare('SELECT id, name, price_cents, stock FROM products ORDER BY id').all(); },
    async createSale(productId, quantity) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const product = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ? RETURNING id, price_cents').get(quantity, productId, quantity);
        if (!product) { db.exec('ROLLBACK'); return null; }
        const sale = db.prepare('INSERT INTO sales (product_id, quantity, total_cents) VALUES (?, ?, ?) RETURNING id, product_id, quantity, total_cents, created_at').get(productId, quantity, product.price_cents * quantity);
        db.exec('COMMIT');
        return sale;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    },
    async sale(id) {
      return db.prepare('SELECT s.id, s.product_id, p.name AS product_name, s.quantity, s.total_cents, s.created_at FROM sales s JOIN products p ON p.id = s.product_id WHERE s.id = ?').get(id) || null;
    },
    async close() { db.close(); }
  };
}

module.exports = { createSqliteStore };
