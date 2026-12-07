'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createStore } = require('./db');
const { createSqliteStore } = require('./sqlite-store');

const page = fs.readFileSync(path.join(__dirname, 'index.html'));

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
  return http.createServer(async (req, res) => {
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
        send(res, 200, { localMode, node: nodeName });
      } else if (req.method === 'GET' && url.pathname === '/api/products') {
        send(res, 200, { node: nodeName, products: await store.products() });
      } else if (req.method === 'POST' && url.pathname === '/api/sales') {
        if (!localMode && (!writeToken || req.headers['x-demo-token'] !== writeToken)) {
          return send(res, 401, { error: 'Token de demostración requerido' });
        }
        let data;
        try { data = await readJson(req); } catch { return send(res, 400, { error: 'JSON inválido' }); }
        if (!Number.isSafeInteger(data.productId) || !Number.isSafeInteger(data.quantity) || data.quantity < 1 || data.quantity > 20) {
          return send(res, 400, { error: 'Producto o cantidad inválida (1 a 20)' });
        }
        const sale = await store.createSale(data.productId, data.quantity);
        if (!sale) return send(res, 409, { error: 'Producto inexistente o stock insuficiente' });
        send(res, 201, { node: nodeName, sale });
      } else if (req.method === 'GET' && /^\/api\/sales\/[0-9]+$/.test(url.pathname)) {
        const sale = await store.sale(Number(url.pathname.split('/').pop()));
        send(res, sale ? 200 : 404, sale ? { node: nodeName, sale } : { error: 'Venta no encontrada' });
      } else {
        send(res, 404, { error: 'Ruta no encontrada' });
      }
    } catch (error) {
      console.error(error);
      send(res, 503, { error: 'Servicio de datos no disponible' });
    }
  });
}

if (require.main === module) {
  const localMode = !process.env.DATABASE_URL;
  const store = localMode
    ? createSqliteStore(process.env.SQLITE_FILE || path.join(__dirname, '..', 'data', 'tienda-demo.sqlite'))
    : createStore(process.env.DATABASE_URL);
  const server = createServer(store, { nodeName: process.env.NODE_NAME || (localMode ? 'esta-laptop' : 'nodo-demo'), writeToken: process.env.DEMO_WRITE_TOKEN, localMode });
  const host = localMode ? '127.0.0.1' : '0.0.0.0';
  server.listen(Number(process.env.PORT || 3000), host, () => console.log(`Sistema de hiperconvergencia en http://${host}:${process.env.PORT || 3000}`));
  process.on('SIGTERM', () => server.close(() => store.close()));
}

module.exports = { createServer };
