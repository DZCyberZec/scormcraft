// Indice del corso, parte senza DOM: ricerca per titolo, righe piatte dell'albero e testi delle righe.
export const ALTEZZA = 40;   // riga a una linea (= bersaglio minimo); corso e "Nuova lezione" restano sempre cosi
export const ALTEZZA_2 = 56; // riga con titolo su due linee (capitoli e lezioni)
const SICUREZZA = 1.06;      // la misura del canvas puo differire di poco dal testo reale: nel dubbio due linee
const OLTRE = 300;           // un titolo con piu caratteri non sta mai su una linea: non si misura

export const normalizza = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Lezioni il cui titolo (o quello del capitolo) contiene `q`, ignorando accenti e maiuscole.
export function cercaLezioni(corso, q) {
  const n = normalizza(q).trim();
  const out = [];
  corso.capitoli.forEach((capitolo, ci) => capitolo.lezioni.forEach((lezione, li) => {
    if (!n || normalizza(lezione.titolo).includes(n) || normalizza(capitolo.titolo).includes(n)) out.push({ lezione, capitolo, ci, li });
  }));
  return out;
}

export const vuoto = (s) => (s.trim() ? s : 'Senza titolo');
export const corto = (s, n = 36) => { const v = vuoto(s); return v.length > n ? `${v.slice(0, n)}…` : v; }; // i messaggi non devono diventare lunghi come un titolo da 5000 caratteri
export const titoloRiga = (r) => (r.t === 'corso' ? r.corso.titolo : r.t === 'cap' ? r.c.titolo : r.t === 'lez' ? r.l.titolo : '');

// Righe visibili (piatte), una per voce dell'albero: corso, capitoli, lezioni e "Nuova lezione". Con la ricerca solo cio che corrisponde.
export function calcolaRighe(corso, filtro, chiusi) {
  const q = normalizza(filtro).trim(), out = [{ t: 'corso', chiave: 'k', corso, livello: 1 }];
  corso.capitoli.forEach((c, ci) => {
    if (q) {
      const capTrovato = normalizza(c.titolo).includes(q);
      const trovate = c.lezioni.map((l, li) => ({ l, li })).filter(({ l }) => capTrovato || normalizza(l.titolo).includes(q));
      if (!trovate.length) return;
      out.push({ t: 'cap', chiave: `c:${c.id}`, c, ci, aperto: true, livello: 2 });
      trovate.forEach(({ l, li }) => out.push({ t: 'lez', chiave: `l:${l.id}`, l, c, ci, li, livello: 3 }));
      return;
    }
    const aperto = !chiusi.has(c.id);
    out.push({ t: 'cap', chiave: `c:${c.id}`, c, ci, aperto, livello: 2 });
    if (!aperto) return;
    c.lezioni.forEach((l, li) => out.push({ t: 'lez', chiave: `l:${l.id}`, l, c, ci, li, livello: 3 }));
    out.push({ t: 'nuova', chiave: `n:${c.id}`, c, ci, livello: 3 });
  });
  return out;
}

// ---------- altezze variabili (deterministiche: niente lettura del DOM per riga) ----------
// `misura(testo, tipo)` = larghezza in px del testo con il font di quel tipo di riga (canvas nel browser, una funzione finta nei test).
export function altezzaRiga(r, larghezza, misura) {
  if (r.t !== 'cap' && r.t !== 'lez') return ALTEZZA;
  const t = vuoto(titoloRiga(r));
  return t.length > OLTRE || misura(t, r.t) * SICUREZZA > larghezza ? ALTEZZA_2 : ALTEZZA;
}

// Offset cumulati: o[i] = y della riga i, o[n] = altezza totale. `larghezze` = { cap, lez }: px disponibili al testo per tipo.
export function calcolaOffset(righe, larghezze, misura) {
  const o = new Array(righe.length + 1);
  o[0] = 0;
  righe.forEach((r, i) => { o[i + 1] = o[i] + altezzaRiga(r, larghezze[r.t] ?? Infinity, misura); });
  return o;
}

// Riga che contiene la y (ricerca binaria); fuori dai bordi si ferma alla prima o all'ultima.
export function rigaDaY(o, y) {
  let a = 0, b = o.length - 2;
  if (b < 0) return 0;
  while (a < b) { const m = (a + b + 1) >> 1; if (o[m] <= y) a = m; else b = m - 1; }
  return a;
}

// Righe da disegnare [da, a) per la finestra visibile, con `margine` righe in piu per lato.
export function intervalloVisibile(o, scrollTop, alt, margine) {
  const n = o.length - 1;
  if (n <= 0) return [0, 0];
  return [Math.max(0, rigaDaY(o, scrollTop) - margine), Math.min(n, rigaDaY(o, scrollTop + alt - 1) + 1 + margine)];
}
