'use strict';

// Modo usado en Proxmox (PEER_MODE=async): los dos nodos aceptan escrituras cuando tienen la IP virtual,
// guardan aunque el otro esté caído y se ponen al día solos al volver.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createSqliteStore } = require('../src/sqlite-store');
const { createServer } = require('../src/server');

const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)));
const close = s => new Promise(r => s.close(r));
const names = async url => (await (await fetch(`${url}/api/names`)).json()).names.map(x => x.name).sort();
const save = (url, name) => fetch(`${url}/api/names`, {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-demo-token': 'escritura' }, body: JSON.stringify({ name })
});
async function waitFor(fn, ms = 5000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (await fn()) return true; await new Promise(r => setTimeout(r, 100)); }
  return false;
}

test('modo asíncrono: guarda con el par caído y sincroniza al recuperarse', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hci-async-'));
  const storeA = createSqliteStore(path.join(dir, 'a.sqlite'));
  const storeB = createSqliteStore(path.join(dir, 'b.sqlite'));
  const opts = { writeToken: 'escritura', replicationToken: 'replica', role: 'primary', peerMode: 'async' };
  // Reservar puertos fijos para que cada nodo conozca la URL del otro.
  const tmpA = createServer(storeA, { ...opts, nodeName: 'vm-nodo1' }); const urlA = await listen(tmpA); await close(tmpA);
  const tmpB = createServer(storeB, { ...opts, nodeName: 'vm-nodo2' }); const urlB = await listen(tmpB); await close(tmpB);
  const portA = Number(new URL(urlA).port), portB = Number(new URL(urlB).port);
  const start = (store, name, port, peer) => new Promise(r => {
    const s = createServer(store, { ...opts, nodeName: name, peerUrl: peer });
    s.listen(port, '127.0.0.1', () => r(s));
  });
  let a, b;
  try {
    a = await start(storeA, 'vm-nodo1', portA, urlB);
    b = await start(storeB, 'vm-nodo2', portB, urlA);

    assert.equal((await save(urlA, 'Antes de la falla')).status, 201);
    assert.ok(await waitFor(async () => (await names(urlB)).length === 1), 'nodo2 recibe la copia');

    await close(a); a = null; // cae nodo1
    const during = await save(urlB, 'Durante la falla');
    assert.equal(during.status, 201, 'nodo2 guarda aunque nodo1 esté caído');
    assert.equal((await during.json()).confirmedOnPeer, false);

    a = await start(storeA, 'vm-nodo1', portA, urlB); // vuelve nodo1
    assert.ok(await waitFor(async () => (await names(urlA)).length === 2), 'nodo1 se pone al día');
    assert.deepEqual(await names(urlA), ['Antes de la falla', 'Durante la falla']);
  } finally {
    if (a) await close(a);
    if (b) await close(b);
    await storeA.close(); await storeB.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
