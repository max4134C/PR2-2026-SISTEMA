'use strict';

function createStore(connectionString) {
  if (!connectionString) throw new Error('DATABASE_URL es obligatorio');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 3000 });
  return {
    async ready() {
      await pool.query('SELECT 1');
    },
    async products() {
      const result = await pool.query('SELECT id, name, price_cents, stock FROM products ORDER BY id');
      return result.rows;
    },
    async createSale(productId, quantity) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const updated = await client.query(
          'UPDATE products SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING id, name, price_cents, stock',
          [productId, quantity]
        );
        if (updated.rowCount === 0) {
          await client.query('ROLLBACK');
          return null;
        }
        const product = updated.rows[0];
        const sale = await client.query(
          'INSERT INTO sales (product_id, quantity, total_cents) VALUES ($1, $2, $3) RETURNING id, product_id, quantity, total_cents, created_at',
          [productId, quantity, product.price_cents * quantity]
        );
        await client.query('COMMIT');
        return sale.rows[0];
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
    async sale(id) {
      const result = await pool.query(
        'SELECT s.id, s.product_id, p.name AS product_name, s.quantity, s.total_cents, s.created_at FROM sales s JOIN products p ON p.id = s.product_id WHERE s.id = $1',
        [id]
      );
      return result.rows[0] || null;
    },
    async close() { await pool.end(); }
  };
}

module.exports = { createStore };
