// Pilota minimo per le prove di indice e trascinamento (F1): Chrome headless via CDP con eventi reali. Server: python3 -m http.server 4194 (no-store).
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const PORT = Number(process.env.CDP_PORT ?? 9344), URL_APP = process.env.BASE_URL ?? 'http://127.0.0.1:4194/app/index.html';
const CARTELLA = fileURLToPath(new URL('.', import.meta.url));
export const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, Delete: 46, F2: 113, Home: 36, End: 35 };
let esiti = [];
export const verifica = (nome, ok, dettaglio = '') => { esiti.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${nome}${dettaglio ? '  [' + dettaglio + ']' : ''}`); };
export const riepilogo = () => { console.log(`\n${esiti.filter(Boolean).length} PASS, ${esiti.filter((x) => !x).length} FAIL`); return esiti.every(Boolean); };

export async function avvia({ w = 1440, h = 900 } = {}) {
  const proc = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${process.env.CDP_PROFILO ?? '/private/tmp/claude-501/s/594878210744/scratchpad/f1/profilo'}`, '--no-first-run', '--disable-gpu', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let lista;
  for (let i = 0; i < 60; i++) { try { lista = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await attesa(200); } }
  const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const att = new Map(); const log = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && att.has(d.id)) { att.get(d.id)(d); att.delete(d.id); }
    else if (d.method === 'Runtime.exceptionThrown') log.push(`ECCEZIONE: ${d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text}`);
    else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') log.push(`console.error: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; att.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable');
  const b = {
    log, cmd,
    async dim(w2, h2) { await cmd('Emulation.setDeviceMetricsOverride', { width: w2, height: h2, deviceScaleFactor: 1, mobile: false }); },
    async vai(q = '', ms = 900) { // parte sempre da un browser vuoto: la pagina puo salvare in localStorage
      await cmd('Page.navigate', { url: 'about:blank' }); await attesa(150); await cmd('Storage.clearDataForOrigin', { origin: new URL(URL_APP).origin, storageTypes: 'local_storage' }); await cmd('Page.navigate', { url: URL_APP + q }); await attesa(ms); },
    async js(expr) { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'errore js'); return r.result.result.value; },
    async shot(nome) { const r = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(CARTELLA + nome, Buffer.from(r.result.data, 'base64')); },
    // mouse: tasto premuto = buttons 1, come fa un mouse vero
    async mouse(type, x, y, { buttons } = {}) { await cmd('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons: buttons ?? (type === 'mousePressed' ? 1 : 0), clickCount: type === 'mouseMoved' ? 0 : 1 }); if (type === 'mousePressed') await attesa(50); },
    async clic(x, y, n = 1) { await b.mouse('mouseMoved', x, y); for (let k = 1; k <= n; k++) { await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: k }); await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: k }); } await attesa(150); },
    async trascina(da, a, { passi = 12, rilascia = true } = {}) { await b.mouse('mouseMoved', da[0], da[1]); await b.mouse('mousePressed', da[0], da[1]); for (let i = 1; i <= passi; i++) { await b.mouse('mouseMoved', da[0] + (a[0] - da[0]) * i / passi, da[1] + (a[1] - da[1]) * i / passi, { buttons: 1 }); await attesa(25); } if (rilascia) { await b.mouse('mouseReleased', a[0], a[1]); await attesa(250); } },
    async tasto(key, mod = 0) { // mod: 1 Alt, 2 Ctrl, 4 Meta, 8 Maiusc
      const vk = VK[key] ?? key.toUpperCase().charCodeAt(0), code = key.length === 1 ? 'Key' + key.toUpperCase() : key, p = { key, code, windowsVirtualKeyCode: vk, modifiers: mod };
      await cmd('Input.dispatchKeyEvent', { type: key === 'Enter' ? 'keyDown' : 'rawKeyDown', ...p, ...(key === 'Enter' ? { text: '\r' } : {}) }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await attesa(110);
    },
    async scrivi(t) { await cmd('Input.insertText', { text: t }); await attesa(80); },
    async centro(sel, testo) { return b.js(`(()=>{const l=[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>x.getClientRects().length&&(${JSON.stringify(testo ?? '')}===''||(x.textContent||'').includes(${JSON.stringify(testo ?? '')})));const e=l[0];if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`); },
    chiudi() { try { ws.close(); } catch {} proc.kill(); },
  };
  return b;
}
