'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createSqliteStore } = require('../src/sqlite-store');

test('la venta local persiste al reiniciar y nunca deja stock negativo', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'tienda-demo-'));
  const filename = path.join(directory, 'ventas.sqlite');
  try {
    let store = createSqliteStore(filename);
    assert.equal((await store.products())[0].stock, 30);
    const sale = await store.createSale(1, 2);
    assert.equal(sale.total_cents, 5000);
    assert.equal((await store.products())[0].stock, 28);
    assert.equal(await store.createSale(1, 29), null);
    await store.close();
    store = createSqliteStore(filename);
    assert.equal((await store.sale(sale.id)).quantity, 2);
    assert.equal((await store.products())[0].stock, 28);
    await store.close();
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
