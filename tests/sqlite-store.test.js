'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createSqliteStore } = require('../src/sqlite-store');

test('un nombre local persiste al reiniciar sin duplicarse', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'tienda-demo-'));
  const filename = path.join(directory, 'ventas.sqlite');
  try {
    let store = createSqliteStore(filename);
    const record = { id: '00000000-0000-4000-8000-000000000001', name: 'Ana de prueba', created_at: '2026-12-09T12:00:00.000Z', origin: 'local' };
    assert.equal(await store.addName(record), true);
    assert.equal(await store.addName(record), false);
    await store.close();
    store = createSqliteStore(filename);
    assert.deepEqual((await store.names()).map(x => x.name), ['Ana de prueba']);
    await store.close();
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
