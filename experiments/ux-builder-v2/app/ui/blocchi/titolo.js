// Titolo: testo semplice, dimensione (livello) dal blocco. Invio a fine testo = nuovo paragrafo; Backspace su titolo vuoto = elimina.
import { h } from '../dom.js';
import { campoBlocco, paragrafoDopo, eliminaVuoto } from './comune.js';

export function monta(ctx, b) {
  const t = campoBlocco(ctx, b.id, 'testo', {
    etichetta: 'Titolo', segnaposto: 'Scrivi un titolo', classe: 'b-titolo-testo',
    alInvio: () => paragrafoDopo(ctx, b.id, t.el), alVuoto: () => eliminaVuoto(ctx, b.id),
  });
  const el = h('div', { classe: 'b-titolo', role: 'heading' }, t.el);
  return {
    el,
    aggiorna(blocco) {
      el.dataset.livello = blocco.livello;
      el.setAttribute('aria-level', String(blocco.livello));
      el.setAttribute('aria-label', blocco.testo.trim() || 'Titolo vuoto'); // il nome di un'intestazione non si ricava dal campo che contiene
      t.aggiorna(blocco);
    },
  };
}
