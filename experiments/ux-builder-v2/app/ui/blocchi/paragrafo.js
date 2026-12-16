// Paragrafo: testo ricco. Invio a fine testo = nuovo paragrafo; Maiusc+Invio = a capo; Backspace su paragrafo vuoto = elimina.
import { h } from '../dom.js';
import { campoBlocco, paragrafoDopo, eliminaVuoto } from './comune.js';

export function monta(ctx, b) {
  const t = campoBlocco(ctx, b.id, 'testo', {
    etichetta: 'Paragrafo', segnaposto: 'Scrivi qui il testo', classe: 'b-paragrafo-testo', ricco: true, multiriga: true,
    alInvio: () => paragrafoDopo(ctx, b.id, t.el), alVuoto: () => eliminaVuoto(ctx, b.id),
  });
  const el = h('div', { classe: 'b-paragrafo' }, t.el);
  return { el, aggiorna: (blocco) => t.aggiorna(blocco) };
}
