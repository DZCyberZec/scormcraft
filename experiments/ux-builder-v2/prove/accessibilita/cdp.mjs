// Pilota minimo di Chrome headless via CDP per l'audit di accessibilita (nessuna dipendenza: WebSocket nativo di Node).
// Chrome parte con un profilo nuovo e una propria porta: non tocca le schede dell'utente.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const PORT = Number(process.env.CDP_PORT ?? 9334); // CDP_PORT / BASE_URL: per ripetere le prove su altre porte
export const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4192/app/index.html';
export const pausa = (ms = 200) => new Promise((r) => setTimeout(r, ms));
export async function avvia({ w = 1366, h = 768, zoom = 1 } = {}) {
  const proc = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${process.env.CDP_PROFILO ?? '/private/tmp/claude-501/s/594878210744/scratchpad/profilo-a11y'}`,
    '--no-first-run', '--disable-gpu', `--window-size=${w},${h}`, 'about:blank'], { stdio: 'ignore' });
  let lista;
  for (let i = 0; i < 60; i++) { try { lista = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await pausa(200); } }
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
  await cmd('Runtime.enable'); await cmd('Page.enable'); await cmd('Accessibility.enable'); await cmd('DOM.enable');
  const api = {
    log, cmd,
    async dim(w2, h2, z = 1) { await cmd('Emulation.setDeviceMetricsOverride', { width: Math.round(w2 / z), height: Math.round(h2 / z), deviceScaleFactor: z, mobile: false }); },
    // Il salvataggio locale ripristina il lavoro al caricamento: prima di ogni navigazione si svuota la memoria dell'origine, cosi ogni prova parte da zero.
    async vai(url) { await cmd('Page.navigate', { url: 'about:blank' }); await cmd('Storage.clearDataForOrigin', { origin: new URL(url).origin, storageTypes: 'local_storage' }); await cmd('Page.navigate', { url }); await pausa(1000); },
    async js(expr) { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'errore js'); return r.result.result.value; },
    async shot(file) { const r = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(file, Buffer.from(r.result.data, 'base64')); },
    async media(features, extra = {}) { await cmd('Emulation.setEmulatedMedia', { features, ...extra }); },
    async clic(x, y, n = 1) { for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: n }); await pausa(150); },
    async scrivi(t) { await cmd('Input.insertText', { text: t }); await pausa(80); },
    async tasto(key, { mod = 0 } = {}) { // mod: 1 Alt, 2 Ctrl, 4 Meta, 8 Maiusc
      const vk = { Enter: 13, Backspace: 8, Tab: 9, Escape: 27, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39, Home: 36, End: 35, Delete: 46, F2: 113, ' ': 32 }[key] ?? key.toUpperCase().charCodeAt(0);
      const code = { ' ': 'Space', '/': 'Slash' }[key] ?? (key.length === 1 ? 'Key' + key.toUpperCase() : key);
      const p = { key, code, windowsVirtualKeyCode: vk, modifiers: mod, ...(key === 'Enter' ? { text: '\r' } : key === ' ' ? { text: ' ' } : {}) };
      await cmd('Input.dispatchKeyEvent', { type: p.text ? 'keyDown' : 'rawKeyDown', ...p }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
      await pausa(130);
    },
    async centro(sel) { return api.js(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`); },
    async clicSel(sel) { const c = await api.centro(sel); if (!c) throw new Error('non trovato: ' + sel); await api.clic(c[0], c[1]); },
    // Clic reale sul primo elemento `sel` il cui testo/aria-label combacia con `testo` (stringa, confronto parziale)
    async clicTesto(sel, testo) {
      const c = await api.js(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>((x.getAttribute('aria-label')||'')+' '+x.textContent).includes(${JSON.stringify(testo)}));if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
      if (!c) throw new Error('non trovato: ' + sel + ' ' + testo); await api.clic(c[0], c[1]);
    },
    // Descrizione sintetica dell'elemento col fuoco
    att() { return api.js(`(()=>{const a=document.activeElement;if(!a)return null;const d=a.closest('dialog');return (a.tagName.toLowerCase()+(a.getAttribute('role')?'['+a.getAttribute('role')+']':'')+'.'+String(a.className).replace(/\s+/g,'.').slice(0,40)+' | '+(a.getAttribute('aria-label')||a.getAttribute('title')||(a.textContent||'').trim().slice(0,40)))+(d?' (in dialog)':'')})()`); },
    // Albero di accessibilita (solo nodi non ignorati) in forma compatta: ruolo, nome, stati, valore
    async ax(selettoreRadice) {
      const nodi = (await cmd('Accessibility.getFullAXTree')).result.nodes;
      let radice = null;
      if (selettoreRadice) {
        const o = (await cmd('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selettoreRadice)})` })).result.result;
        if (!o.objectId) return [];
        const bid = (await cmd('DOM.describeNode', { objectId: o.objectId })).result.node.backendNodeId;
        radice = nodi.find((n) => n.backendDOMNodeId === bid)?.nodeId;
        if (!radice) return [];
      }
      const lista = nodi.map((n) => ({
        ignorato: !!n.ignored, id: n.nodeId, ruolo: n.role?.value, nome: n.name?.value ?? '', valore: n.value?.value, dom: n.backendDOMNodeId,
        stati: Object.fromEntries((n.properties ?? []).filter((p) => ['pressed', 'expanded', 'selected', 'checked', 'disabled', 'level', 'modal', 'live', 'atomic', 'relevant', 'invalid', 'required', 'current', 'multiselectable', 'orientation', 'hasPopup', 'controls', 'activedescendant', 'focused', 'readonly'].includes(p.name)).map((p) => [p.name, p.value?.value])),
        figli: n.childIds ?? [], padre: n.parentId,
      }));
      if (!radice) return lista;
      const per = new Map(lista.map((n) => [n.id, n])); const sotto = []; const v = (id) => { const n = per.get(id); if (!n) return; sotto.push(n); n.figli.forEach(v); }; v(radice);
      return sotto;
    },
    // Albero potato e indentato (salta StaticText/InlineTextBox/generic senza nome, ma ne scende i figli)
    async axAlbero(selettoreRadice) {
      const tutti = await api.ax(selettoreRadice);
      const per = new Map(tutti.map((n) => [n.id, n])); const righe = [];
      const salta = (n) => n.ignorato || ['StaticText', 'InlineTextBox', 'LineBreak'].includes(n.ruolo) || (['generic', 'none', 'sectionheader', 'paragraph'].includes(n.ruolo) && !n.nome);
      const vai = (n, d) => {
        if (!n) return; const mostra = !salta(n);
        if (mostra) righe.push(`${'  '.repeat(d)}${n.ruolo} "${n.nome}"${Object.keys(n.stati).filter((k) => !['invalid'].includes(k)).length ? ' ' + JSON.stringify(Object.fromEntries(Object.entries(n.stati).filter(([k, v]) => k !== 'invalid' && !(k === 'required' && v === false) && !(k === 'multiselectable' && v === false)))) : ''}`);
        for (const f of n.figli) vai(per.get(f) ?? null, d + (mostra ? 1 : 0));
      };
      vai(selettoreRadice ? tutti[0] : tutti.find((n) => n.ruolo === 'RootWebArea'), 0);
      return righe;
    },
    chiudi() { try { ws.close(); } catch {} proc.kill(); },
  };
  await api.dim(w, h, zoom);
  return api;
}
// Contrasto WCAG
export const lum = ([r, g, b]) => { const c = [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const rapporto = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
