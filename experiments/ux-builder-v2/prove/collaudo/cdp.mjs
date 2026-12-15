// Libreria di collaudo: Chrome headless guidato via CDP con eventi REALI (Input.dispatchMouseEvent/KeyEvent). Nessuna dipendenza.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export const PORT = Number(process.env.CDP_PORT ?? 9333); // CDP_PORT / BASE_URL / CDP_PROFILO: per ripetere le prove su altre porte
export const CARTELLA = fileURLToPath(new URL('.', import.meta.url));
export const URL_V2 = process.env.BASE_URL ?? 'http://127.0.0.1:4190/app/index.html';
export const URL_V1 = 'http://127.0.0.1:4191/index.html';
const PROFILO = process.env.CDP_PROFILO ?? '/private/tmp/claude-501/s/594878210744/scratchpad/col/profilo';
export const attesa = (ms) => new Promise((r) => setTimeout(r, ms));
const VK = { Enter: 13, Backspace: 8, Tab: 9, Escape: 27, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, Delete: 46, F2: 113, ' ': 32, Home: 36, End: 35 };

export async function avvia({ w = 1440, h = 900, zoom = 1, url } = {}) {
  mkdirSync(PROFILO, { recursive: true });
  const proc = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILO}`, '--no-first-run', '--disable-gpu', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let lista;
  for (let i = 0; i < 60; i++) { try { lista = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await attesa(200); } }
  const pag = lista.find((t) => t.type === 'page');
  const ws = new WebSocket(pag.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const att = new Map(); const log = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && att.has(d.id)) { att.get(d.id)(d); att.delete(d.id); }
    else if (d.method === 'Page.javascriptDialogOpening') ws.send(JSON.stringify({ id: ++id, method: 'Page.handleJavaScriptDialog', params: { accept: true } })); // il salvataggio chiede conferma all'uscita (beforeunload): senza questa riga la navigazione resta ferma
    else if (d.method === 'Runtime.consoleAPICalled') log.push(`${d.params.type}: ${d.params.args.map((a) => a.value ?? a.description).join(' ')}`);
    else if (d.method === 'Runtime.exceptionThrown') log.push(`ECCEZIONE: ${d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text}`);
  });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; att.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cmd('Runtime.enable'); await cmd('Page.enable');
  let ev = 0; // conteggio azioni utente reali (clic + tasti), per la tabella clic
  const api = {
    log, cmd, conta: { clic: 0, tasti: 0 },
    azzeraConteggio() { api.conta.clic = 0; api.conta.tasti = 0; },
    async dim(w2, h2, z = 1) { await cmd('Emulation.setDeviceMetricsOverride', { width: Math.round(w2 / z), height: Math.round(h2 / z), deviceScaleFactor: z, mobile: false }); },
    // Il salvataggio locale ripristina il lavoro al caricamento: prima di ogni navigazione si svuota la memoria dell'origine, cosi ogni prova parte da zero.
    async vai(u, ms = 900) { await cmd('Page.navigate', { url: 'about:blank' }); await cmd('Storage.clearDataForOrigin', { origin: new URL(u).origin, storageTypes: 'local_storage' }); await cmd('Page.navigate', { url: u }); await attesa(ms); },
    async js(expr) { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'errore js'); return r.result.result.value; },
    async shot(nome) { const r = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(CARTELLA + nome, Buffer.from(r.result.data, 'base64')); return CARTELLA + nome; },
    async muovi(x, y) { await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); },
    async clic(x, y, n = 1, conta = true) { await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); for (let k = 1; k <= n; k++) { await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: k }); await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: k }); if (conta) api.conta.clic++; } await attesa(140); },
    async scrivi(t) { await cmd('Input.insertText', { text: t }); await attesa(70); },
    // digitazione tasto per tasto (keyDown con testo): ogni carattere conta come tasto
    async digita(t, conta = false) { for (const ch of t) { const code = /[a-z]/i.test(ch) ? 'Key' + ch.toUpperCase() : ch === ' ' ? 'Space' : ''; await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, code, text: ch, windowsVirtualKeyCode: /[a-z0-9]/i.test(ch) ? ch.toUpperCase().charCodeAt(0) : ch === ' ' ? 32 : 0 }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code }); if (conta) api.conta.tasti++; } await attesa(80); },
    // mod: 1 alt, 2 ctrl, 4 meta, 8 shift
    async tasto(key, mod = 0, conta = true) {
      const vk = VK[key] ?? key.toUpperCase().charCodeAt(0);
      const code = key.length === 1 ? (key === '/' ? 'Slash' : key === ' ' ? 'Space' : /[a-z]/i.test(key) ? 'Key' + key.toUpperCase() : '') : key;
      const p = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers: mod };
      const text = key === 'Enter' ? '\r' : (key.length === 1 && !(mod & 3) ? key : undefined);
      await cmd('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...p, ...(text ? { text } : {}) });
      await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
      if (conta) api.conta.tasti++;
      await attesa(90);
    },
    async centro(sel) { return api.centroF((x) => x.matches?.(sel) ?? false, sel); },
    // posizione al centro dell'elemento; se non e visibile lo porta in vista e attende la fine dello scorrimento (anche "smooth")
    async centroF(_f, sel, testo) {
      const q = `(()=>{const e=${testo !== undefined ? `[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.offsetParent!==null&&(x.textContent||x.getAttribute('aria-label')||'').includes(${JSON.stringify(testo)}))` : `document.querySelector(${JSON.stringify(sel)})`};if(!e)return null;const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2),innerWidth,innerHeight]})()`;
      let c = await api.js(q); if (!c) return null;
      const fuori = (c) => c[0] < 0 || c[1] < 0 || c[0] > c[2] || c[1] > c[3];
      if (!fuori(c)) { await attesa(30); const c2 = await api.js(q); if (c2 && c2[0] === c[0] && c2[1] === c[1]) return c; }
      await api.js(q.replace('const r=', 'e.scrollIntoView({block:"nearest"});const r='));
      for (let i = 0; i < 12; i++) { await attesa(60); const n = await api.js(q); if (n && c && n[0] === c[0] && n[1] === c[1]) { c = n; break; } c = n; }
      return c;
    },
    async clicSel(sel, n = 1, conta = true) { const c = await api.centro(sel); if (!c) throw new Error('non trovato: ' + sel); await api.clic(c[0], c[1], n, conta); },
    // clic sul primo elemento il cui testo (trim) contiene `testo`, tra i selettori dati
    async clicTesto(sel, testo, n = 1) { const c = await api.centroF(null, sel, testo); if (!c) throw new Error('non trovato: ' + sel + ' ~ ' + testo); await api.clic(c[0], c[1], n); },
    chiudi() { try { ws.close(); } catch {} proc.kill(); },
  };
  await cmd('Emulation.setFocusEmulationEnabled', { enabled: true }); await cmd('Page.bringToFront');
  await api.dim(w, h, zoom);
  if (url) await api.vai(url);
  return api;
}
let ok = 0, ko = 0; export const esiti = [];
export function verifica(nome, cond, extra = '') { cond ? ok++ : ko++; esiti.push(`${cond ? 'PASS' : 'FAIL'}  ${nome}${extra !== '' ? '  -> ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); console.log(esiti.at(-1)); }
export const riepilogo = () => { console.log(`\nTOTALE pass=${ok} fail=${ko}`); return { ok, ko }; };

// ---- utilita di alto livello (eventi reali) ----
export const st = (b) => b.js(`JSON.stringify((()=>{const s=__builder.stato();return {sel:s.selezione, blocchi:s.blocchi.map(x=>({id:x.id,tipo:x.tipo,t:(x.testo??x.domanda??x.titolo??'').toString().slice(0,40),n:x.voci?.length}))}})())`).then(JSON.parse);
export const blocchi = (b) => b.js(`JSON.stringify(__builder.stato().blocchi)`).then(JSON.parse);
export const tipi = async (b) => (await blocchi(b)).map((x) => x.tipo);
export async function selezionaTutto(b) {
  await b.cmd('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4, commands: ['selectAll'] });
  await b.cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4 });
  await attesa(60);
}
// clic sul '+' dopo il blocco i (indice 0-based); i = -1: prima del primo; poi sceglie il tipo nella libreria
export async function piuDopo(b, i) {
  const n = (await blocchi(b)).length;
  const sel = i + 1 < n ? `.elenco-blocchi > .unita:nth-child(${i + 2}) > .tra .piu` : '.foglio > .tra .piu';
  await b.clicSel(sel);
}
export async function inserisci(b, tipo, dopo) {
  await piuDopo(b, dopo); await attesa(200);
  await b.clicSel(`dialog[open] .tessera[data-tipo="${tipo}"]`); await attesa(250);
}
// clic su un campo di testo (n-esimo contenteditable del blocco i)
export async function campoBloccoI(b, i, k = 0, sel = '[contenteditable]') {
  await b.clicSel(`.elenco-blocchi > .unita:nth-child(${i + 1}) .blocco ${sel}:nth-of-type(${1})`.replace(':nth-of-type(1)', ''), 1, false).catch(() => {});
}
export async function clicCampo(b, i, k = 0) {
  const c = await b.js(`(()=>{const u=document.querySelectorAll('.elenco-blocchi > .unita')[${i}];const e=u.querySelectorAll('[contenteditable]')[${k}];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [Math.round(r.x+Math.min(r.width/2,60)),Math.round(r.y+Math.min(r.height/2,12))]})()`);
  if (!c) throw new Error(`campo ${i}/${k} assente`);
  await b.clic(c[0], c[1]);
}

// installa sonde di latenza nella pagina: inserimento blocco (pointerdown su tessera -> 2 frame dopo la modifica del DOM), digitazione (input -> 2 frame)
export const sonde = (b) => b.js(`(()=>{ if(window.__p) return; window.__p={ins:[],dig:[],t0:0,d0:0};
  document.addEventListener('pointerdown',e=>{ if(e.target.closest&&e.target.closest('.tessera,.chip')) __p.t0=performance.now(); },true);
  new MutationObserver(()=>{ if(__p.t0){ const t0=__p.t0; __p.t0=0; requestAnimationFrame(()=>requestAnimationFrame(()=>__p.ins.push(Math.round(performance.now()-t0)))); } }).observe(document.querySelector('.elenco-blocchi'),{childList:true});
  document.addEventListener('beforeinput',()=>{ __p.d0=performance.now(); },true);
  document.addEventListener('input',()=>{ const t0=__p.d0; requestAnimationFrame(()=>requestAnimationFrame(()=>__p.dig.push(Math.round(performance.now()-t0)))); },true);
  })()`);
export const leggiSonde = (b) => b.js(`JSON.stringify(window.__p)`).then(JSON.parse);
// scorrimento reale con la rotella: frame time via rAF
export async function misuraScorrimento(b, selettore = '.tavolo-scroll', passi = 50, delta = 160) {
  await b.js(`window.__fr=[];(()=>{let l=performance.now();const f=(t)=>{__fr.push(t-l);l=t;if(window.__frOn!==false)requestAnimationFrame(f)};window.__frOn=true;requestAnimationFrame(f)})()`);
  const c = await b.js(`(()=>{const r=document.querySelector(${JSON.stringify(selettore)}).getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
  const y0 = await b.js(`document.querySelector(${JSON.stringify(selettore)}).scrollTop`);
  let max = y0; for (const dir of [1, -1]) { for (let i = 0; i < passi; i++) { await b.cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c[0], y: c[1], deltaX: 0, deltaY: dir * delta }); await attesa(16); } if (dir === 1) { await attesa(100); max = await b.js(`document.querySelector(${JSON.stringify(selettore)}).scrollTop`); } }
  await attesa(100);
  await b.js(`window.__frOn=false`);
  const fr = (await b.js(`JSON.stringify(__fr.slice(2))`).then(JSON.parse)).sort((a, z) => a - z);
  const y1 = await b.js(`document.querySelector(${JSON.stringify(selettore)}).scrollTop`);
  return { frame: fr.length, medio: +(fr.reduce((a, z) => a + z, 0) / fr.length).toFixed(1), p95: +fr[Math.floor(fr.length * 0.95)].toFixed(1), max: +fr.at(-1).toFixed(1), oltre50: fr.filter((x) => x > 50).length, scrollTopMax: max, scrollTopFinale: y1 };
}
// chi riceve davvero il clic al centro di `sel`? (rileva elementi coperti da altri)
export const copertura = (b, sel) => b.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return 'assente'; const r=e.getBoundingClientRect(); const x=Math.round(r.x+r.width/2), y=Math.round(r.y+r.height/2); if(x<0||y<0||x>innerWidth||y>innerHeight) return 'fuori schermo ('+x+','+y+')'; const t=document.elementFromPoint(x,y); return (t===e||e.contains(t)||t?.contains?.(e)&&false)?'ok':'COPERTO da '+(t?.tagName+'.'+String(t?.className).slice(0,40))})()`);
