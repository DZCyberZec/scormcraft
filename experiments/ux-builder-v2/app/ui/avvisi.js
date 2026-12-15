// Messaggi di stato (aria-live). Un messaggio alla volta, sempre con testo (mai solo colore); `azione` = un solo pulsante (es. Annulla).
import { h } from './dom.js';
import { icona } from './icone.js';

export function creaAvvisi(contenitore, { rifocalizza } = {}) {
  const el = h('div', { classe: 'avvisi', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' });
  contenitore.append(el);
  let timer = 0;
  let durataCorrente = 7000;
  const chiudi = () => { clearTimeout(timer); el.replaceChildren(); el.classList.remove('visibile'); };
  // Chiusura dal messaggio stesso (pulsanti): il pulsante con il fuoco sparisce, quindi il fuoco va altrove.
  const chiudiDaPulsante = () => { const aveva = el.contains(document.activeElement); chiudi(); return aveva; };
  const riparti = () => { clearTimeout(timer); timer = setTimeout(chiudi, durataCorrente); };
  // mouse o tastiera sul messaggio: il tempo si ferma finche non se ne va (WCAG 2.2.1)
  el.addEventListener('pointerenter', () => clearTimeout(timer));
  el.addEventListener('focusin', () => clearTimeout(timer));
  el.addEventListener('pointerleave', () => { if (!el.contains(document.activeElement) && el.classList.contains('visibile')) riparti(); });
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget) && el.classList.contains('visibile')) riparti(); });
  return {
    el,
    // annuncia('Blocco eliminato', { tipo:'info'|'errore', azione:{ etichetta, fai }, durata:ms })
    annuncia(testo, { tipo = 'info', azione, durata = 7000 } = {}) {
      clearTimeout(timer);
      el.replaceChildren(
        h('div', { classe: `avviso-stato ${tipo}` },
          icona(tipo === 'errore' ? 'warning' : 'info'),
          h('span', null, testo),
          azione && h('button', { type: 'button', classe: 'btn piccolo', onClick: () => { const aveva = chiudiDaPulsante(); azione.fai(); if (aveva) rifocalizza?.(); } }, azione.etichetta),
          h('button', { type: 'button', classe: 'btn-icona piccolo', 'aria-label': 'Chiudi il messaggio', onClick: () => { if (chiudiDaPulsante()) rifocalizza?.(); } }, icona('close'))),
      );
      el.classList.add('visibile');
      durataCorrente = durata;
      riparti();
    },
    chiudi,
  };
}
