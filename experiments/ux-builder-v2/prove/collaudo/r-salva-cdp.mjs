// Mini CDP per le prove del salvataggio locale (porta 9355, profilo proprio, server 4195). Eventi REALI di mouse e tastiera.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const CARTELLA = fileURLToPath(new URL('.', import.meta.url));
export const SCRATCH = '/private/tmp/claude-501/s/594878210744/scratchpad/f2/';
export const URL_APP = process.env.BASE_URL ?? 'http://127.0.0.1:4195/app/index.html';
const PORT = Number(process.env.CDP_PORT ?? 9355);
export const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
export async function avvia({ w = 1440, h = 900 } = {}) {
  rmSync(SCRATCH + 'profilo', { recursive: true, force: true }); mkdirSync(SCRATCH + 'profilo', { recursive: true });
  const proc = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${SCRATCH}profilo`, '--no-first-run', '--disable-gpu', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let lista; for (let i = 0; i < 60; i++) { try { lista = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await attesa(200); } }
  const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const att = new Map(); const log = []; const eventi = [];
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && att.has(d.id)) { att.get(d.id)(d); att.delete(d.id); } else { eventi.push(d); if (d.method === 'Page.javascriptDialogOpening' && api.accettaDialoghi) cmd('Page.handleJavaScriptDialog', { accept: true }); if (d.method === 'Runtime.exceptionThrown') log.push('ECCEZIONE: ' + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text)); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; att.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('DOM.enable');
  await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  const api = {
    cmd, log, eventi, accettaDialoghi: true, // gli avvisi beforeunload si accettano da soli, salvo che la prova li voglia vedere
    async vai(u, ms = 900) { await cmd('Page.navigate', { url: u }); await attesa(ms); },
    async js(expr) { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'errore js'); return r.result.result.value; },
    async shot(nome) { const r = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(CARTELLA + nome, Buffer.from(r.result.data, 'base64')); },
    async clic(x, y) { await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 }); await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 }); await attesa(150); },
    async centro(sel, testo) { return api.js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.offsetParent!==null&&(${JSON.stringify(testo ?? '')}===''||(x.textContent||'').includes(${JSON.stringify(testo ?? '')})));if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`); },
    async clicSel(sel, testo) { const c = await api.centro(sel, testo); if (!c) throw new Error('non trovato: ' + sel + ' ~ ' + testo); await api.clic(c[0], c[1]); },
    async scrivi(t) { await cmd('Input.insertText', { text: t }); await attesa(80); },
    async tasto(key, mod = 0) { const vk = { Enter: 13, Escape: 27, Tab: 9 }[key] ?? key.toUpperCase().charCodeAt(0); const p = { key, code: key.length === 1 ? 'Key' + key.toUpperCase() : key, windowsVirtualKeyCode: vk, modifiers: mod }; await cmd('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...p }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); await attesa(100); },
    chiudi() { try { ws.close(); } catch {} proc.kill(); },
  };
  return api;
}
let ok = 0, ko = 0; export const esiti = [];
export function verifica(nome, cond, extra = '') { cond ? ok++ : ko++; esiti.push(`${cond ? 'PASS' : 'FAIL'}  ${nome}${extra !== '' ? '  -> ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); console.log(esiti.at(-1)); }
export const riepilogo = () => { console.log(`\nTOTALE pass=${ok} fail=${ko}`); return { ok, ko }; };
