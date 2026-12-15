// Trascinamento dei BLOCCHI nella pagina. Usa solo bu.spostaBlocco (un passo annullabile con Ctrl+Z).
// - Maniglia dedicata (6 puntini) nel `.margine` di ogni blocco: visibile al passaggio del mouse e sul blocco selezionato.
// - Pointer events (mouse, penna, touch). Indicatore di destinazione: la `.tra` giusta riceve `.visibile` (linea + etichetta "Sposta qui").
// - Anteprima fantasma, scorrimento automatico ai bordi, Esc annulla mentre si trascina (il motore comune e in trascinamento-puntatore.js, usato anche dall'indice).
// - Alternativa da tastiera: Alt+Su / Alt+Giu (in tastiera.js, usa spostaBloccoAnnunciando) e i pulsanti su/giu della barra del blocco.
// NON c'e il trascinamento di un blocco su un'altra lezione: il nucleo sposta solo dentro la stessa lezione (spostaBlocco(id, dest) con
// dest 0..n-1) e non ha un comando "sposta in un'altra lezione"; simularlo con copia+elimina cambierebbe gli id e creerebbe due passi di cronologia.
import { h } from './dom.js';
import { icona } from './icone.js';
import { TIPI } from '../../core/tipi-blocco.js';
import { trovaLezione } from '../../core/contenuti.js';
import { creaTrascinamento } from './trascinamento-puntatore.js';

// Sposta e dice dove e finito (messaggio aria-live con "Annulla"). dest = 'su' | 'giu' | indice finale.
export function spostaBloccoAnnunciando(ctx, id, dest) {
  const r = ctx.esito(ctx.bu.spostaBlocco(id, dest));
  if (r.ok && r.cambiato !== false) {
    const n = trovaLezione(ctx.bu.leggi().contenuti, r.lezioneId)?.lezione.blocchi.length ?? 0;
    ctx.annuncia(`Blocco spostato in posizione ${r.indice + 1} di ${n}`, { azione: { etichetta: 'Annulla', fai: () => ctx.annulla() } });
  }
  return r;
}

export function collega(ctx) {
  const { bu } = ctx;
  const elenco = document.querySelector('.elenco-blocchi'), scroller = document.querySelector('.tavolo-scroll');
  if (!elenco || !scroller) return { scollega() {} };
  const foglio = elenco.parentElement;

  // La maniglia si aggiunge a ogni `.margine` vuoto (la pagina crea e riordina i blocchi: la osserviamo senza toccare i suoi file).
  const marca = () => elenco.querySelectorAll('.blocco > .margine:empty').forEach((m) => m.append(
    h('span', { classe: 'maniglia', 'aria-hidden': 'true', title: 'Trascina per spostare il blocco (da tastiera: Alt+Su / Alt+Giù)' })));
  const osservatore = new MutationObserver(marca);
  osservatore.observe(elenco, { childList: true, subtree: true });
  marca();

  const unita = () => [...elenco.children];
  const traDi = (g) => (g >= unita().length ? foglio.querySelector(':scope > .tra') : unita()[g].querySelector(':scope > .tra'));

  function bersaglio(drag) {
    const u = unita(), y = drag.py;
    let g = u.length;
    for (let i = 0; i < u.length; i++) { const r = u[i].getBoundingClientRect(); if (y < r.top + r.height / 2) { g = i; break; } }
    drag.dest = g > drag.da ? g - 1 : g;
    drag.noop = drag.dest === drag.da;
    const tra = drag.noop ? null : traDi(g);
    if (tra !== drag.tra) { drag.tra?.classList.remove('visibile'); tra?.classList.add('visibile'); drag.tra = tra; }
  }

  const motore = creaTrascinamento({
    radice: elenco, scroller, soglia: 5, bordo: 64, passo: 20,
    alEsc: () => ctx.annuncia('Spostamento annullato: il blocco è rimasto dov\'era.'),
    parte(e) {
      const man = e.target.closest('.maniglia');
      if (!man) return null;
      const blocco = man.closest('.blocco'), id = blocco.dataset.bloccoId;
      e.preventDefault();                                 // niente selezione di testo, il fuoco non scappa
      bu.seleziona(id);
      const da = trovaLezione(bu.leggi().contenuti, bu.leggi().selezione.lezioneId).lezione.blocchi.findIndex((b) => b.id === id);
      return { id, blocco, da, tra: null };
    },
    avvia(drag) {
      const b = trovaLezione(bu.leggi().contenuti, bu.leggi().selezione.lezioneId).lezione.blocchi.find((x) => x.id === drag.id);
      drag.fantasma = h('div', { classe: 'fantasma-blocco', 'aria-hidden': 'true' }, icona(TIPI[b.tipo].icona, 's'),
        h('b', null, TIPI[b.tipo].nome), h('span', null, TIPI[b.tipo].testoPrincipale(b).slice(0, 60)));
      document.body.append(drag.fantasma);
      drag.blocco.classList.add('in-trascinamento');
      document.body.classList.add('trascinando');
    },
    muovi(drag) {
      drag.fantasma.style.transform = `translate(${drag.px + 16}px, ${drag.py + 12}px)`;
      bersaglio(drag);
    },
    fine(d, conferma) {
      d.tra?.classList.remove('visibile');
      d.fantasma?.remove();
      d.blocco.classList.remove('in-trascinamento');
      document.body.classList.remove('trascinando');
      if (d.attivo && conferma && !d.noop) spostaBloccoAnnunciando(ctx, d.id, d.dest);
      else if (d.attivo && conferma) ctx.annuncia('Il blocco è già in questa posizione.');
    },
  });

  return { scollega() { osservatore.disconnect(); motore.smonta(); } };
}
