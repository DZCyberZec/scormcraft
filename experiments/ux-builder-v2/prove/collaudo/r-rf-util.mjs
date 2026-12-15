// Utilita per le prove dopo la revisione finale (r-rf-*.mjs). Server: python3 -m http.server 4196 --bind 127.0.0.1 (da `ux-builder-v2`, con Cache-Control: no-store).
process.env.CDP_PORT ??= '9358';
process.env.BASE_URL ??= 'http://127.0.0.1:4196/app/index.html';
process.env.CDP_PROFILO ??= '/private/tmp/claude-501/s/594878210744/scratchpad/rc/profilo';
import { writeFileSync } from 'node:fs';
const cdp = await import('./cdp.mjs');
export const { attesa, verifica, riepilogo, URL_V2 } = cdp;
export const CHIAVE = 'scormcraft-ux-v2:corso:v1', TENUTA = CHIAVE + '-non-ripristinato';
export async function nuova(opz = {}) {
  const b = await cdp.avvia(opz);
  b.foto = async (nome) => { const r = await b.cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(cdp.CARTELLA + `r-rf-${nome}.png`, Buffer.from(r.result.data, 'base64')); };
  // Seconda scheda dello STESSO Chrome (stessa memoria locale): per provare l'evento `storage` vero.
  b.secondaScheda = async (url) => {
    const { result } = await b.cmd('Target.createTarget', { url });
    const lista = await (await fetch(`http://127.0.0.1:${cdp.PORT}/json`)).json();
    const pag = lista.find((t) => t.id === result.targetId);
    const ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
    let id = 0; const att = new Map();
    ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && att.has(d.id)) { att.get(d.id)(d); att.delete(d.id); } });
    const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; att.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    await cmd('Runtime.enable'); await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
    return {
      js: async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'errore js'); return r.result.result.value; },
      chiudi: async () => { try { ws.close(); } catch {} await b.cmd('Target.closeTarget', { targetId: result.targetId }); },
    };
  };
  return b;
}
export const stato = (b) => b.js('JSON.stringify(__builder.stato().blocchi)').then(JSON.parse);
