// Demostración automática: abre Edge sin ventana, entra al panel de Proxmox y a la app,
// provoca la falla de hci-nodo1 y guarda capturas en .\capturas
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'; // certificado autofirmado de Proxmox en 127.0.0.1

const base = __dirname; // credenciales-proxmox.txt y hci.env viven aquí y están ignorados por Git
const out = path.join(__dirname, '..', '..', 'docs', 'evidencias');
fs.mkdirSync(out, { recursive: true });
const pw = fs.readFileSync(path.join(base, 'credenciales-proxmox.txt'), 'utf8').match(/^root: (\S+)/m)[1];
const token = fs.readFileSync(path.join(base, 'hci.env'), 'utf8').match(/^DEMO_WRITE_TOKEN=(\S+)/m)[1];
const PVE = 'https://127.0.0.1:8006', APP = 'http://127.0.0.1:8080';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);

let auth;
async function api(method, p, body) {
  const r = await fetch(PVE + '/api2/json' + p, { method, headers: { Cookie: 'PVEAuthCookie=' + encodeURIComponent(auth.ticket), CSRFPreventionToken: auth.CSRFPreventionToken, 'content-type': 'application/x-www-form-urlencoded' }, body });
  return (await r.json()).data;
}
async function appHealth() { try { return (await (await fetch(APP + '/health/ready', { signal: AbortSignal.timeout(2000) })).json()).node; } catch { return 'sin respuesta'; } }
async function addName(name) {
  const r = await fetch(APP + '/api/names', { method: 'POST', headers: { 'content-type': 'application/json', 'x-demo-token': token }, body: JSON.stringify({ name }) });
  return (await r.json()).record?.origin;
}

(async () => {
  // Navegador
  const prof = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hci-demo-edge-'));
  const edge = spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', ['--headless=new', '--remote-debugging-port=9333', '--ignore-certificate-errors', `--user-data-dir=${prof}`, '--window-size=1366,800', 'about:blank'], { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9333/json/list')).json(); if (list.length) break; } catch {} await sleep(250); }
  const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 800, deviceScaleFactor: 1, mobile: false });
  const go = async (url, wait = 4000) => { await cdp('Page.navigate', { url }); await sleep(wait); };
  const js = async expr => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const shot = async (name) => { const m = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(m.result.data, 'base64')); log('captura', name); };
  const panelVm = async (vmid, name) => { await go(`${PVE}/#v1:0:=qemu%2F${vmid}:4:::::::`, 6000); await shot(name); };

  // Paso 2: entrar al panel (formulario de inicio de sesiÃ³n real)
  await go(PVE, 6000);
  await shot('01-pantalla-de-inicio-de-sesion');
  await js(`(() => { const u = Ext.ComponentQuery.query('textfield[name=username]')[0]; const p = Ext.ComponentQuery.query('textfield[name=password]')[0]; u.setValue('root'); p.setValue(${JSON.stringify(pw)}); const b = Ext.ComponentQuery.query('button[text=Login], button[reference=loginButton]')[0]; b.handler ? b.handler.call(b.scope || b, b) : b.fireEvent('click', b); return true; })()`);
  await sleep(5000);
  await js(`(() => { const w = Ext.ComponentQuery.query('messagebox')[0]; if (w && w.isVisible()) { const b = w.down('button[itemId=ok]'); if (b) b.fireEvent('click', b); w.close && w.close(); } return true; })()`);
  await sleep(1000);
  await shot('02-panel-proxmox');

  // API para las acciones (mismo usuario)
  auth = await (await fetch(PVE + '/api2/json/access/ticket', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `username=root@pam&password=${encodeURIComponent(pw)}` })).json().then(j => j.data);

  // Paso 3: VMs y app
  await panelVm(101, '03-hci-nodo1-encendida');
  await go(APP, 3000); await js('window.scrollTo(0, 520)'); await sleep(500); await shot('04-app-activa-en-nodo1');
  log('guardado en', await addName('Demostración: antes de la falla'));
  await go(APP, 3000); await js('window.scrollTo(0, 520)'); await sleep(500); await shot('05-app-nombre-guardado');

  // Paso 4: falla
  log('IP virtual antes:', await appHealth());
  const t0 = Date.now();
  await api('POST', '/nodes/pve-hci/qemu/101/status/stop');
  let h; do { await sleep(500); h = await appHealth(); } while (h !== 'vm-nodo2' && Date.now() - t0 < 30000);
  log(`IP virtual tras la falla: ${h} en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await panelVm(101, '06-hci-nodo1-detenida');
  await go(APP, 3000); await js('window.scrollTo(0, 520)'); await sleep(500); await shot('07-app-activa-en-nodo2');
  log('guardado en', await addName('Demostración: durante la falla'));
  await go(APP, 3000); await js('window.scrollTo(0, 520)'); await sleep(500); await shot('08-app-guarda-durante-la-falla');

  // RecuperaciÃ³n
  await api('POST', '/nodes/pve-hci/qemu/101/status/start');
  const t1 = Date.now(); do { await sleep(2000); h = await appHealth(); } while (h !== 'vm-nodo1' && Date.now() - t1 < 120000);
  log(`IP virtual tras recuperar: ${h} en ${((Date.now() - t1) / 1000).toFixed(0)} s`);
  await sleep(4000);
  await panelVm(101, '09-hci-nodo1-recuperada');
  await go(APP, 3000); await js('window.scrollTo(0, 520)'); await sleep(500); await shot('10-app-de-vuelta-en-nodo1');

  ws.close(); edge.kill();
  process.exit(0);
})().catch(e => { console.error('ERROR', e); process.exit(1); });

