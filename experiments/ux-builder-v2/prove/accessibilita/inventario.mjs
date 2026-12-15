// Inventario dello stato corrente: controlli interattivi, bersagli < 24 px (2.5.8), focalizzabili invisibili o fuori schermo (2.4.7/2.4.11),
// tabindex positivi, nomi accessibili (albero AX reale) vuoti o duplicati (4.1.2).
const SEL = 'a[href],button,input,select,textarea,summary,[contenteditable="true"],[tabindex],[role="button"],[role="radio"],[role="tab"],[role="menuitem"],[role="treeitem"],[role="switch"],[role="checkbox"],[role="slider"],[role="option"]';
export const PAGINA = `(() => {
  const vis = (e) => e.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true }); // false = display:none/visibility:hidden = non focalizzabile
  const radice = (e) => e.closest('dialog[open]') ? 'dialog' : 'pagina';
  const dlg = document.querySelector('dialog[open]');
  const out = { piccoli: [], invisibiliFocalizzabili: [], fuoriSchermo: [], tabindexPositivo: [], totale: 0, minimi: [], oculti: 0, ocultiSel: [] };
  const dim = [];
  for (const e of document.querySelectorAll(${JSON.stringify(SEL)})) {
    if (dlg && !dlg.contains(e)) continue; // con una finestra modale il resto della pagina e inerte
    const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    const nome = (e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent || e.getAttribute('placeholder') || '').trim().replace(/\\s+/g, ' ').slice(0, 50);
    const desc = e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : '') + ' "' + nome + '"';
    const tabbabile = e.tabIndex >= 0 && !e.disabled && !e.closest('[inert]');
    if (e.tabIndex > 0) out.tabindexPositivo.push(desc);
    if (!vis(e)) continue;
    if (r.width === 0 || r.height === 0) { if (tabbabile) out.invisibiliFocalizzabili.push(desc + ' (0x0)'); continue; }
    out.totale++; dim.push([Math.round(Math.min(r.width, r.height)), desc + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)]);
    if (parseFloat(s.opacity) < 0.05 || s.pointerEvents === 'none') { out.oculti++; if (out.ocultiSel.length < 3) out.ocultiSel.push(desc); }
    const eTesto = e.matches('[contenteditable],input[type=text],input:not([type]),textarea,select');
    if ((r.width < 24 || r.height < 24)) out.piccoli.push(desc + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    if (tabbabile && (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) ) {
      // fuori dal viewport: va bene se e dentro un contenitore scorrevole; segnala solo se e fuori dal documento (x<0 o x>larghezza) 
      if (r.right < 0 || r.left > innerWidth) out.fuoriSchermo.push(desc + ' x=' + Math.round(r.left));
    }
  }
  dim.sort((a, b) => a[0] - b[0]); out.minimi = dim.slice(0, 6).map((x) => x[1]);
  return out;
})()`;
export async function inventario(b, nomeStato) {
  const p = await b.js(PAGINA);
  const nodi = await b.ax(document_dialog(b));
  return { nomeStato, p, nodi };
}
function document_dialog() { return null; }
const RUOLI = new Set(['button', 'link', 'textbox', 'radio', 'checkbox', 'switch', 'tab', 'treeitem', 'combobox', 'slider', 'spinbutton', 'searchbox', 'menuitem', 'ColorWell', 'option']);
export async function nomiAx(b, radiceSel) {
  const nodi = await b.ax(radiceSel);
  const interattivi = nodi.filter((n) => !n.ignorato && RUOLI.has(n.ruolo));
  const vuoti = interattivi.filter((n) => !n.nome.trim()).map((n) => n.ruolo);
  const conteggio = new Map();
  for (const n of interattivi) { const k = n.ruolo + '|' + n.nome.trim(); conteggio.set(k, (conteggio.get(k) ?? 0) + 1); }
  const duplicati = [...conteggio].filter(([k, c]) => c > 1 && !k.endsWith('|')).map(([k, c]) => `${k} x${c}`);
  return { n: interattivi.length, vuoti, duplicati };
}
