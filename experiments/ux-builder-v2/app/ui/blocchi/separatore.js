// Separatore: linea, spazio o puntini (lo stile si cambia dal pannello proprieta [FASE2]).
import { h } from '../dom.js';

export function monta() {
  const el = h('div', { classe: 'b-separatore', role: 'separator' }, h('span', { classe: 'b-sep-segno', 'aria-hidden': 'true' }), h('span', { classe: 'b-sep-nome' }));
  const nome = el.querySelector('.b-sep-nome');
  return {
    el,
    aggiorna(blocco) { el.dataset.stile = blocco.stile; nome.textContent = { linea: 'Linea', spazio: 'Spazio vuoto', puntini: 'Puntini' }[blocco.stile]; },
  };
}
