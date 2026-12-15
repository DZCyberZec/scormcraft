// Avviso: riquadro con tono (icona + nome del tono, mai solo colore), titolo facoltativo e testo ricco.
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { campoBlocco } from './comune.js';
import { TONI } from '../toni.js';

export function monta(ctx, b) {
  const titolo = campoBlocco(ctx, b.id, 'titolo', { etichetta: 'Titolo dell\'avviso', segnaposto: 'Titolo (facoltativo)', classe: 'b-avviso-titolo' });
  const testo = campoBlocco(ctx, b.id, 'testo', { etichetta: 'Testo dell\'avviso', segnaposto: 'Scrivi il messaggio', classe: 'b-avviso-testo', ricco: true, multiriga: true });
  const segno = h('span', { classe: 'b-avviso-segno' });
  const tono = h('span', { classe: 'b-avviso-tono' });
  const el = h('div', { classe: 'b-avviso', role: 'group' }, segno, h('div', { classe: 'b-avviso-corpo' }, tono, titolo.el, testo.el));
  let variante = null;
  return {
    el,
    aggiorna(blocco) {
      if (variante !== blocco.variante) {
        variante = blocco.variante; el.dataset.variante = variante;
        segno.replaceChildren(icona(TONI[variante].icona)); tono.textContent = TONI[variante].nome;
        el.setAttribute('aria-label', `Avviso: ${TONI[variante].nome}`);
      }
      titolo.aggiorna(blocco); testo.aggiorna(blocco);
    },
  };
}
