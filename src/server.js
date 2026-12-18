'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, timingSafeEqual } = require('node:crypto');
const { createSqliteStore } = require('./sqlite-store');

const page = fs.readFileSync(path.join(__dirname, 'index.html'));

function sameSecret(actual, expected) {
  if (!actual || !expected) return false;
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function validNameRecord(value) {
  return value && typeof value.id === 'string' && /^[0-9a-f-]{36}$/i.test(value.id)
    && typeof value.name === 'string' && value.name.length >= 1 && value.name.length <= 80
    && !/[\x00-\x1f\x7f]/.test(value.name)
    && typeof value.created_at === 'string' && !Number.isNaN(Date.parse(value.created_at))
    && typeof value.origin === 'string' && value.origin.length >= 1 && value.origin.length <= 40;
}

function send(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) throw new Error('Cuerpo demasiado grande');
  }
  return JSON.parse(body || '{}');
}

function createServer(store, options = {}) {
  const nodeName = options.nodeName || 'nodo-demo';
  const writeToken = options.writeToken || '';
  const localMode = options.localMode === true;
  const peerUrl = options.peerUrl || '';
  const replicationToken = options.replicationToken || '';
  const role = options.role || 'primary';
  const peerMode = options.peerMode === 'async' ? 'async' : 'sync';
  if (!['primary', 'standby'].includes(role)) throw new Error('NODE_ROLE debe ser primary o standby');
  if (peerUrl && !replicationToken) throw new Error('REPLICATION_TOKEN es obligatorio cuando hay PEER_URL');
  const listeners = new Set();
  const announce = () => {
    for (const client of listeners) client.write('event: names\ndata: updated\n\n');
  };
  const peerRequest = (pathname, init = {}) => fetch(new URL(pathname, peerUrl), {
    ...init,
    headers: { ...(init.headers || {}), 'x-replication-token': replicationToken },
    signal: AbortSignal.timeout(3000)
  });
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        res.end(page);
      } else if (req.method === 'GET' && url.pathname === '/health/live') {
        send(res, 200, { status: 'live', node: nodeName });
      } else if (req.method === 'GET' && url.pathname === '/health/ready') {
        await store.ready();
        send(res, 200, { status: 'ready', node: nodeName });
      } else if (req.method === 'GET' && url.pathname === '/api/config') {
        send(res, 200, { localMode, node: nodeName, peerConfigured: Boolean(peerUrl), role });
      } else if (req.method === 'GET' && url.pathname === '/api/names') {
        send(res, 200, { node: nodeName, names: await store.names() });
      } else if (req.method === 'GET' && url.pathname === '/api/events') {
        res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache', connection: 'keep-alive' });
        res.write('retry: 2000\n\n');
        listeners.add(res);
        req.on('close', () => listeners.delete(res));
      } else if (req.method === 'POST' && url.pathname === '/api/names') {
        if (role === 'standby') return send(res, 503, { error: 'Este nodo está en reserva. Para guardar, promuévelo después de aislar el principal.' });
        if (!localMode && !sameSecret(req.headers['x-demo-token'], writeToken)) {
          return send(res, 401, { error: 'Token de demostración requerido' });
        }
        let data;
        try { data = await readJson(req); } catch { return send(res, 400, { error: 'JSON inválido' }); }
        const name = typeof data.name === 'string' ? data.name.trim().replace(/\s+/g, ' ') : '';
        if (!name || name.length > 80 || /[\x00-\x1f\x7f]/.test(name)) return send(res, 400, { error: 'Escribe un nombre de 1 a 80 caracteres' });
        const record = { id: randomUUID(), name, created_at: new Date().toISOString(), origin: nodeName };
        if (peerUrl) {
          try {
            const peer = await peerRequest('/internal/names', {
              method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(record)
            });
            if (!peer.ok) throw new Error(`Respuesta ${peer.status}`);
          } catch (error) {
            // Modo asincrono (VMs en Proxmox con IP virtual): se guarda aunque el par este caido; la sincronizacion lo alcanzara.
            if (peerMode === 'async') { await store.addName(record); announce(); return send(res, 201, { record, confirmedOnPeer: false }); }
            return send(res, 503, { error: 'No se confirmó el guardado en la otra laptop. Consulta la lista antes de reintentar.' });
          }
        }
        await store.addName(record);
        announce();
        send(res, 201, { record, confirmedOnPeer: Boolean(peerUrl) });
      } else if (url.pathname === '/internal/names' && (req.method === 'GET' || req.method === 'POST')) {
        if (!sameSecret(req.headers['x-replication-token'], replicationToken)) return send(res, 401, { error: 'Acceso denegado' });
        if (req.method === 'GET') return send(res, 200, { names: await store.names() });
        let record;
        try { record = await readJson(req); } catch { return send(res, 400, { error: 'JSON inválido' }); }
        if (!validNameRecord(record)) return send(res, 400, { error: 'Registro inválido' });
        if (await store.addName(record)) announce();
        send(res, 200, { saved: true });
      } else {
        send(res, 404, { error: 'Ruta no encontrada' });
      }
    } catch (error) {
      console.error(error);
      send(res, 503, { error: 'Servicio de datos no disponible' });
    }
  });
  if (peerUrl) {
    const sync = async () => {
      try {
        const reply = await peerRequest('/internal/names');
        if (!reply.ok) return;
        const data = await reply.json();
        if (!Array.isArray(data.names)) return;
        for (const record of data.names) {
          if (validNameRecord(record) && await store.addName(record)) announce();
        }
      } catch { /* La siguiente sincronización reintentará. */ }
    };
    const timer = setInterval(sync, 3000);
    timer.unref();
    setTimeout(sync, 100).unref();
    server.on('close', () => clearInterval(timer));
  }
  return server;
}

function createAliasServer(server) {
  return http.createServer((req, res) => server.emit('request', req, res));
}

if (require.main === module) {
  const localMode = !process.env.LAN_HOST;
  const store = createSqliteStore(process.env.SQLITE_FILE || path.join(__dirname, '..', 'data', 'tienda-demo.sqlite'));
  const role = process.env.NODE_ROLE || 'primary';
  const server = createServer(store, { nodeName: process.env.NODE_NAME || (localMode ? 'esta-laptop' : 'nodo-demo'), writeToken: process.env.DEMO_WRITE_TOKEN, localMode, peerUrl: process.env.PEER_URL, replicationToken: process.env.REPLICATION_TOKEN, role, peerMode: process.env.PEER_MODE });
  const host = localMode ? '127.0.0.1' : (process.env.LAN_HOST || '0.0.0.0');
  const port = Number(process.env.PORT || 3000);
  const virtualHost = !localMode && role === 'primary' ? process.env.VIRTUAL_HOST : '';
  const alias = virtualHost && virtualHost !== host ? createAliasServer(server) : null;
  server.listen(port, host, () => console.log(`Sistema de hiperconvergencia en http://${host}:${port}`));
  if (alias) alias.listen(port, virtualHost, () => console.log(`URL compartida en http://${virtualHost}:${port}`));
  process.on('SIGTERM', () => {
    if (alias) alias.close();
    server.close(() => store.close());
  });
}

module.exports = { createServer, createAliasServer };
