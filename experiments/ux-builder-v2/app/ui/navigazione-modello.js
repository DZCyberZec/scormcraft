// Indice del corso, parte senza DOM: ricerca per titolo, righe piatte dell'albero e testi delle righe.
export const ALTEZZA = 40; // altezza fissa di ogni riga (= bersaglio minimo): serve alla virtualizzazione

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
