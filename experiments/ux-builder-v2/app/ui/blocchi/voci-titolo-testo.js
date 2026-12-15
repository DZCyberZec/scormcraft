// Editor condiviso da schede e fisarmonica: ogni voce ha un titolo e un testo, tutte visibili mentre si scrive.
// (Le linguette e l'apri/chiudi si vedono nell'anteprima.)
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { elencoVoci, campoVoce } from './comune.js';

export function montaVociTitoloTesto(ctx, b, { classe, nome, aggiungi, segno }) {
  const lista = elencoVoci(ctx, {
    id: b.id, nome, aggiungi, classe: `${classe}-voci`,
    creaRiga(voce) {
      const num = h('span', { classe: 'voce-numero', 'aria-hidden': 'true' });
      const titolo = campoVoce(ctx, b.id, voce.id, 'titolo', { etichetta: `Titolo della ${nome}`, segnaposto: `Titolo della ${nome}`, classe: 'voce-titolo' });
      const testo = campoVoce(ctx, b.id, voce.id, 'testo', { etichetta: `Testo della ${nome}`, segnaposto: 'Scrivi il contenuto', classe: 'voce-testo', ricco: true, multiriga: true });
      return {
        prefisso: num,
        el: h('div', { classe: 'voce-campi' }, h('div', { classe: 'voce-testa' }, titolo.el, segno && icona(segno, 'voce-segno')), testo.el),
        aggiorna(v, i, blocco) { num.textContent = String(i + 1); num.classList.toggle('nascosto', blocco.numera === false); titolo.aggiorna(v); testo.aggiorna(v); },
      };
    },
  });
  const el = h('div', { classe: classe }, lista.el);
  return { el, aggiorna: (blocco, info) => lista.aggiorna(blocco, info) };
}
