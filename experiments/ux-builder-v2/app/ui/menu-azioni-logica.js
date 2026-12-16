// Menu delle azioni, parte senza DOM: voci di una riga (risposta, scheda, carta...) con le regole del nucleo, tasti del menu, ricerca per iniziale e testi degli annunci.
// Le regole sono quelle di core/contenuti.js (rimuoviVoce: minimo di voci; duplicaVoce: nel quiz la copia non e mai la corretta; spostaVoce: i due estremi).

const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const normalizza = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// spec = { nome, plurale, min } del registro (TIPI[x].voci); copiaNonCorretta = true nel quiz. Ordine fisso: Duplica, Sposta su, Sposta giu, Elimina.
// Una voce che non si puo eseguire resta nel menu (abilitata:false) con il motivo: si vede perche non e disponibile.
export function vociDiUnaRiga({ indice, totale, spec, copiaNonCorretta = false }) {
  return [
    { id: 'dup', icn: 'copy', testo: 'Duplica', abilitata: true, ...(copiaNonCorretta && { nota: 'La copia non è la risposta corretta' }) },
    { id: 'su', icn: 'up', testo: 'Sposta su', abilitata: indice > 0, ...(indice <= 0 && { nota: 'È già la prima' }) },
    { id: 'giu', icn: 'down', testo: 'Sposta giù', abilitata: indice < totale - 1, ...(indice >= totale - 1 && { nota: 'È già l\'ultima' }) },
    { id: 'elimina', icn: 'trash', testo: 'Elimina', pericolo: true, abilitata: totale > spec.min, ...(totale <= spec.min && { nota: `Servono almeno ${spec.min} ${spec.min === 1 ? spec.nome : spec.plurale}` }) },
  ];
}

// Indice della voce che prende il fuoco dopo un tasto (frecce con giro, Inizio, Fine); -1 se il tasto non e di movimento.
export function indiceDopoTasto(tasto, corrente, n) {
  if (n <= 0) return -1;
  if (tasto === 'ArrowDown') return (corrente + 1) % n;
  if (tasto === 'ArrowUp') return corrente <= 0 ? n - 1 : corrente - 1;
  if (tasto === 'Home') return 0;
  if (tasto === 'End') return n - 1;
  return -1;
}

// Ricerca per iniziale (facoltativa): una lettera, anche ripetuta ("ss"), passa alla voce successiva che inizia cosi (giro); piu lettere diverse cercano dalla voce corrente.
export function cercaPerIniziale(testi, scritto, corrente) {
  const q = normalizza(scritto);
  if (!q) return -1;
  const ripetuta = [...q].every((c) => c === q[0]), cerca = ripetuta ? q[0] : q, inizio = ripetuta ? corrente + 1 : Math.max(corrente, 0);
  for (let k = 0; k < testi.length; k++) {
    const i = (inizio + k) % testi.length;
    if (normalizza(testi[i]).startsWith(cerca)) return i;
  }
  return -1;
}

// Testi aria-live dopo un'azione riuscita. nome = singolare ("risposta"); posizione = nuova posizione (da 1); totale = voci dopo l'azione.
// (risposta, scheda, sezione, carta, voce sono tutte femminili.)
export function testoAnnuncio(azione, { nome, posizione, totale, copiaNonCorretta = false, avviso = '' }) {
  const N = maiuscola(nome);
  const fine = avviso ? ` ${avviso.replace(/\.?$/, '.')}` : '';
  if (azione === 'su' || azione === 'giu') return `${N} spostata: ora è in posizione ${posizione} di ${totale}.${fine}`;
  if (azione === 'dup') return `${N} duplicata: la copia è in posizione ${posizione} di ${totale}${copiaNonCorretta ? ' e non è quella corretta' : ''}.${fine}`;
  if (azione === 'elimina') return `${N} eliminata. ${totale === 1 ? 'Ne resta 1' : `Ne restano ${totale}`}.${fine}`;
  return '';
}
