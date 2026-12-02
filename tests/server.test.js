'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');

async function withServer(store, callback) {
  const server = createServer(store, { nodeName: 'laptop-b', writeToken: 'prueba' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await callback(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise(resolve => server.close(resolve)); }
}

test('el nodo procesa una venta ficticia y exige token', async () => {
  let stock = 2;
  const store = {
    ready: async () => {},
    products: async () => [{ id: 1, name: 'Cuaderno de muestra', price_cents: 2500, stock }],
    createSale: async (id, quantity) => {
      if (id !== 1 || stock < quantity) return null;
      stock -= quantity;
      return { id: 1, product_id: id, quantity, total_cents: 2500 * quantity };
    },
    sale: async id => id === 1 ? { id: 1, product_name: 'Cuaderno de muestra', quantity: 1, total_cents: 2500 } : null
  };
  await withServer(store, async base => {
    assert.equal((await fetch(`${base}/health/ready`)).status, 200);
    assert.equal((await (await fetch(`${base}/api/products`)).json()).node, 'laptop-b');
    assert.equal((await fetch(`${base}/api/sales`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId: 1, quantity: 1 }) })).status, 401);
    const sale = await fetch(`${base}/api/sales`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-demo-token': 'prueba' }, body: JSON.stringify({ productId: 1, quantity: 1 }) });
    assert.equal(sale.status, 201);
    assert.equal((await sale.json()).sale.total_cents, 2500);
    assert.equal((await fetch(`${base}/api/sales/1`)).status, 200);
    assert.equal(stock, 1);
  });
});

test('sin base de datos, readiness falla pero el proceso sigue vivo', async () => {
  const store = { ready: async () => { throw new Error('base caída'); } };
  await withServer(store, async base => {
    assert.equal((await fetch(`${base}/health/live`)).status, 200);
    assert.equal((await fetch(`${base}/health/ready`)).status, 503);
  });
});
