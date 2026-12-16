// Elenco: ogni voce e un testo ricco. Invio = nuova voce sotto; Backspace su voce vuota = la toglie (se ce ne sono altre).
import { h } from '../dom.js';
import { elencoVoci, campoVoce, cursoreInFondo } from './comune.js';

export function monta(ctx, b) {
  const lista = elencoVoci(ctx, {
    id: b.id, nome: 'voce', aggiungi: 'Aggiungi una voce', classe: 'b-elenco-voci',
    creaRiga(voce) {
      const marcatore = h('span', { classe: 'marcatore', 'aria-hidden': 'true' });
      const t = campoVoce(ctx, b.id, voce.id, 'testo', {
        etichetta: 'Testo della voce', segnaposto: 'Scrivi una voce', ricco: true, multiriga: true, classe: 'b-elenco-testo',
        alInvio: () => {
          if (!cursoreInFondo(t.el)) return false;
          const r = ctx.esito(ctx.bu.aggiungiVoce(b.id, indice() + 1));
          if (r.ok) lista.focalizzaRiga(r.id);
          return true;
        },
        alVuoto: () => {
          const ids = [...lista.el.querySelectorAll('[data-voce-id]')].map((x) => x.dataset.voceId);
          const i = ids.indexOf(voce.id);
          if (ids.length > 1 && ctx.esito(ctx.bu.rimuoviVoce(b.id, voce.id)).ok) lista.focalizzaRiga(ids[i ? i - 1 : 1]);
        },
      });
      const indice = () => [...lista.el.querySelectorAll('[data-voce-id]')].findIndex((x) => x.dataset.voceId === voce.id);
      return { prefisso: marcatore, el: t.el, aggiorna(v, i, blocco) { marcatore.textContent = blocco.stile === 'numerato' ? `${i + 1}.` : '•'; t.aggiorna(v); } };
    },
  });
  const el = h('div', { classe: 'b-elenco' }, lista.el);
  return { el, aggiorna: (blocco, info) => lista.aggiorna(blocco, info) };
}
