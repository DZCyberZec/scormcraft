// Trascinamento di lezioni e capitoli nell'indice (mouse dalla riga, tocco e penna dalla maniglia). Il motore e in trascinamento-puntatore.js.
// `s` = cio che serve dall'albero: albero, bersaglio (la linea), nodi, righe(), datiDi(chiave), filtroAttivo(), chiudiMenu(), disegna(), annunciaSposta(riga, esito).
import { h } from './dom.js';
import { icona } from './icone.js';
import { ALTEZZA, vuoto, titoloRiga } from './navigazione-modello.js';
import { creaTrascinamento } from './trascinamento-puntatore.js';

export function montaTrascinamentoAlbero(ctx, s) {
  const { bu } = ctx;
  let fineRecente = 0;
  const yPista = (cy) => cy - s.albero.getBoundingClientRect().top + s.albero.scrollTop;

  // Dove cadrebbe: { capId, indice, linea (y della linea), dentro (capitolo chiuso che accoglie), noop }.
  function destinazione(dr, y) {
    const righe = s.righe();
    if (dr.t === 'lez') {
      const k = Math.max(0, Math.min(righe.length - 1, Math.floor(y / ALTEZZA))), r = righe[k], sopra = (y - k * ALTEZZA) / ALTEZZA < 0.5;
      let capId, gap, linea, dentro = null;
      if (r.t === 'lez') { capId = r.c.id; gap = r.li + (sopra ? 0 : 1); linea = (k + (sopra ? 0 : 1)) * ALTEZZA; }
      else if (r.t === 'nuova') { capId = r.c.id; gap = r.c.lezioni.length; linea = k * ALTEZZA; }
      else if (r.t === 'cap' && r.aperto) { capId = r.c.id; gap = 0; linea = (k + 1) * ALTEZZA; }
      else if (r.t === 'cap') { capId = r.c.id; gap = r.c.lezioni.length; dentro = r.chiave; }
      else return null;
      const stesso = capId === dr.c.id, finale = stesso && gap > dr.li ? gap - 1 : gap;
      return { capId, indice: finale, linea, dentro, noop: stesso && finale === dr.li };
    }
    const inizi = righe.flatMap((r, k) => (r.t === 'cap' ? [k] : []));
    let g = inizi.length;
    for (let c = 0; c < inizi.length; c++) { const fine = inizi[c + 1] ?? righe.length; if (y < ((inizi[c] + fine) / 2) * ALTEZZA) { g = c; break; } }
    const finale = g > dr.ci ? g - 1 : g;
    return { indice: finale, linea: (inizi[g] ?? righe.length) * ALTEZZA, noop: finale === dr.ci };
  }
  function mostraBersaglio(d) {
    s.nodi.forEach((el) => el.classList.remove('bersaglio-dentro'));
    s.bersaglio.hidden = !d || d.noop || !!d.dentro;
    if (d && !s.bersaglio.hidden) s.bersaglio.style.transform = `translateY(${d.linea - 1}px)`;
    if (d?.dentro && !d.noop) s.nodi.get(d.dentro)?.classList.add('bersaglio-dentro');
  }

  const motore = creaTrascinamento({
    radice: s.albero, scroller: s.albero, soglia: 6, bordo: 44, passo: 16,
    alEsc: () => ctx.annuncia('Spostamento annullato: nulla è cambiato.'),
    parte(e) {
      if (s.filtroAttivo() || e.target.closest('.riga-menu, .riga-input')) return null;
      const riga = e.target.closest('.riga'), r = riga && s.datiDi(riga.dataset.chiave);
      if (!r || (r.t !== 'lez' && r.t !== 'cap')) return null;
      if (e.pointerType !== 'mouse' && !e.target.closest('.riga-grip')) return null; // con il dito la lista scorre: si trascina dalla maniglia
      return { r, dest: null };
    },
    avvia(d) {
      s.chiudiMenu();
      d.fantasma = h('div', { classe: 'fantasma-nav', 'aria-hidden': 'true' }, icona(d.r.t === 'cap' ? 'book' : 'file', 's'), vuoto(titoloRiga(d.r)));
      document.body.append(d.fantasma);
      document.body.classList.add('trascinando-indice');
      s.nodi.get(d.r.chiave)?.classList.add('in-trascinamento');
    },
    muovi(d) {
      d.fantasma.style.transform = `translate(${d.px + 14}px, ${d.py + 10}px)`;
      d.dest = destinazione(d.r, yPista(d.py));
      mostraBersaglio(d.dest);
    },
    fine(d, conferma) {
      document.body.classList.remove('trascinando-indice');
      d.fantasma?.remove(); s.bersaglio.hidden = true;
      s.nodi.forEach((el) => el.classList.remove('bersaglio-dentro', 'in-trascinamento'));
      if (!d.attivo) return;
      fineRecente = performance.now();
      if (conferma && d.dest && !d.dest.noop) {
        const x = ctx.esito(d.r.t === 'lez' ? bu.spostaLezione(d.r.l.id, { capitoloId: d.dest.capId, indice: d.dest.indice }) : bu.spostaCapitolo(d.r.c.id, d.dest.indice));
        s.annunciaSposta(d.r, x);
      }
      s.disegna();
    },
  });

  return {
    // la riga trascinata non sparisce mai dall'albero virtualizzato
    chiave: () => { const d = motore.attivo(); return d?.attivo ? d.r.chiave : null; },
    // il clic che chiude un trascinamento non e una scelta
    appenaFinito: () => performance.now() - fineRecente < 60,
  };
}
