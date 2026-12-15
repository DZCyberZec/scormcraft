// Flashcard: ogni carta ha fronte e retro, uno accanto all'altro.
import { h } from '../dom.js';
import { elencoVoci, campoVoce } from './comune.js';

export function monta(ctx, b) {
  const lista = elencoVoci(ctx, {
    id: b.id, nome: 'carta', aggiungi: 'Aggiungi una carta', classe: 'b-flash-voci',
    creaRiga(voce) {
      const num = h('span', { classe: 'voce-numero', 'aria-hidden': 'true' });
      const fronte = campoVoce(ctx, b.id, voce.id, 'fronte', { etichetta: 'Fronte della carta', segnaposto: 'Scrivi il fronte', classe: 'flash-testo', ricco: true, multiriga: true });
      const retro = campoVoce(ctx, b.id, voce.id, 'retro', { etichetta: 'Retro della carta', segnaposto: 'Scrivi il retro', classe: 'flash-testo', ricco: true, multiriga: true });
      return {
        prefisso: num,
        el: h('div', { classe: 'flash-facce' },
          h('div', { classe: 'flash-faccia' }, h('span', { classe: 'flash-etichetta', 'aria-hidden': 'true' }, 'Fronte'), fronte.el),
          h('div', { classe: 'flash-faccia' }, h('span', { classe: 'flash-etichetta', 'aria-hidden': 'true' }, 'Retro'), retro.el)),
        aggiorna(v, i) { num.textContent = String(i + 1); fronte.aggiorna(v); retro.aggiorna(v); },
      };
    },
  });
  const el = h('div', { classe: 'b-flashcard' }, lista.el);
  return { el, aggiorna: (blocco, info) => lista.aggiorna(blocco, info) };
}
