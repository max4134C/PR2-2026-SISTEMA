'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createSqliteStore } = require('../src/sqlite-store');
const { createServer, createAliasServer } = require('../src/server');

async function listen(server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${server.address().port}`;
}
async function close(server) { await new Promise(resolve => server.close(resolve)); }
async function names(url) { return (await (await fetch(`${url}/api/names`)).json()).names; }
async function save(url, name) {
  return fetch(`${url}/api/names`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-demo-token': 'escritura' },
    body: JSON.stringify({ name })
  });
}

test('dos nodos sincronizan nombres y el respaldo continúa tras promoción manual', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hiper-demo-'));
  const storeA = createSqliteStore(path.join(directory, 'a.sqlite'));
  const storeB = createSqliteStore(path.join(directory, 'b.sqlite'));
  let a; let b;
  try {
    b = createServer(storeB, { nodeName: 'B', role: 'standby', writeToken: 'escritura', replicationToken: 'replica' });
    let urlB = await listen(b);
    a = createServer(storeA, { nodeName: 'A', role: 'primary', writeToken: 'escritura', replicationToken: 'replica', peerUrl: urlB });
    const urlA = await listen(a);

    assert.equal((await save(urlB, 'Nombre no permitido')).status, 503);
    const saved = await save(urlA, 'Ana de prueba');
    assert.equal(saved.status, 201);
    assert.equal((await saved.json()).confirmedOnPeer, true);
    assert.deepEqual((await names(urlB)).map(x => x.name), ['Ana de prueba']);
    assert.deepEqual((await names(urlA)).map(x => x.name), ['Ana de prueba']);

    await close(a); a = null;
    assert.deepEqual((await names(urlB)).map(x => x.name), ['Ana de prueba']);
    await close(b); b = null;
    b = createServer(storeB, { nodeName: 'B', role: 'primary', writeToken: 'escritura', replicationToken: 'replica' });
    urlB = await listen(b);
    assert.equal((await save(urlB, 'Beto de prueba')).status, 201);

    a = createServer(storeA, { nodeName: 'A', role: 'standby', writeToken: 'escritura', replicationToken: 'replica', peerUrl: urlB });
    const urlRecoveredA = await listen(a);
    let recovered = false;
    for (let i = 0; i < 20; i++) {
      if ((await names(urlRecoveredA)).length === 2) { recovered = true; break; }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.equal(recovered, true);
  } finally {
    if (a) await close(a);
    if (b) await close(b);
    await storeA.close(); await storeB.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('la URL compartida usa la misma aplicación y base de datos', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hiper-alias-'));
  const store = createSqliteStore(path.join(directory, 'a.sqlite'));
  const main = createServer(store, { nodeName: 'A', localMode: true });
  const alias = createAliasServer(main);
  try {
    const mainUrl = await listen(main);
    const aliasUrl = await listen(alias);
    assert.equal((await save(aliasUrl, 'Nombre por URL compartida')).status, 201);
    assert.deepEqual((await names(mainUrl)).map(x => x.name), ['Nombre por URL compartida']);
    assert.deepEqual((await names(aliasUrl)).map(x => x.name), ['Nombre por URL compartida']);
  } finally {
    await close(alias);
    await close(main);
    await store.close();
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
