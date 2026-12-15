// Utilita per le prove delle correzioni (r-fix-*.mjs): Chrome headless via CDP, eventi reali. Server: python3 -m http.server 4193 --bind 127.0.0.1 (da `ux-builder-v2`, meglio con Cache-Control: no-store).
// Porta, URL e profilo si cambiano con CDP_PORT, BASE_URL, CDP_PROFILO (vedi cdp.mjs).
process.env.CDP_PORT ??= '9343';
process.env.BASE_URL ??= 'http://127.0.0.1:4193/app/index.html';
process.env.CDP_PROFILO ??= '/private/tmp/claude-501/s/594878210744/scratchpad/mio/profilo';
import { writeFileSync } from 'node:fs';
const cdp = await import('./cdp.mjs');
export const { attesa, verifica, riepilogo, URL_V2 } = cdp;
export async function nuova(opz = {}) { const b = await cdp.avvia(opz); b.foto = async (nome) => { const r = await b.cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(cdp.CARTELLA + `r-fix-${nome}.png`, Buffer.from(r.result.data, 'base64')); }; return b; }
export const stato = (b) => b.js('JSON.stringify(__builder.stato().blocchi)').then(JSON.parse);
export const att = (b) => b.js('(()=>{const a=document.activeElement;return a===document.body?"BODY":a.tagName+"."+(a.className||"").toString().slice(0,30)+"|"+(a.getAttribute("aria-label")||a.textContent||"").slice(0,30)})()');
