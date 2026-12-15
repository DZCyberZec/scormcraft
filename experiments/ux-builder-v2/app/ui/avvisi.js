// Messaggi di stato (aria-live). Un messaggio alla volta, sempre con testo (mai solo colore); `azione` = un solo pulsante (es. Annulla).
import { h } from './dom.js';
import { icona } from './icone.js';

export function creaAvvisi(contenitore) {
  const el = h('div', { classe: 'avvisi', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  contenitore.append(el);
  let timer = 0;
  const chiudi = () => { clearTimeout(timer); el.replaceChildren(); el.classList.remove('visibile'); };
  return {
    el,
    // annuncia('Blocco eliminato', { tipo:'info'|'errore', azione:{ etichetta, fai }, durata:ms })
    annuncia(testo, { tipo = 'info', azione, durata = 7000 } = {}) {
      clearTimeout(timer);
      el.replaceChildren(
        h('div', { classe: `avviso-stato ${tipo}` },
          icona(tipo === 'errore' ? 'warning' : 'info'),
          h('span', null, testo),
          azione && h('button', { type: 'button', classe: 'btn piccolo', onClick: () => { chiudi(); azione.fai(); } }, azione.etichetta),
          h('button', { type: 'button', classe: 'btn-icona piccolo', 'aria-label': 'Chiudi il messaggio', onClick: chiudi }, icona('close'))),
      );
      el.classList.add('visibile');
      timer = setTimeout(chiudi, durata);
    },
    chiudi,
  };
}
