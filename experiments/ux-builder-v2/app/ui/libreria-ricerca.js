// Ricerca e raggruppamento dei blocchi per la libreria e per il comando "/". Logica pura: niente DOM (provata in prove/libreria.test.mjs).
// Una "voce" e un tipo di blocco del registro (nome, descrizione, parole, categoria) oppure la voce "Modello" (solo nel comando "/").
import { TIPI, ELENCO_TIPI, CATEGORIE } from '../../core/tipi-blocco.js';

export const VOCE_MODELLO = Object.freeze({
  id: 'modello', nome: 'Modello', icona: 'file', categoria: 'struttura',
  descrizione: 'Una lezione già impostata, da adattare.', parole: Object.freeze(['modelli', 'template', 'lezione', 'esempio', 'schema']),
});

export const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const elencoVoci = ({ conModello = false } = {}) => [...ELENCO_TIPI.map((id) => TIPI[id]), ...(conModello ? [VOCE_MODELLO] : [])];

// Punteggio di una parola cercata su una voce (piu basso = piu pertinente): nome, poi sinonimi, poi descrizione. null = non corrisponde.
function punteggio(voce, parola) {
  const nome = norm(voce.nome);
  if (nome.startsWith(parola)) return 0;
  if (nome.includes(parola)) return 1;
  const sinonimi = voce.parole.map(norm);
  if (sinonimi.some((p) => p.startsWith(parola))) return 2;
  if (sinonimi.some((p) => p.includes(parola))) return 3;
  return norm(voce.descrizione).includes(parola) ? 4 : null;
}

// Voci che corrispondono a TUTTE le parole scritte (senza accenti, senza maiuscole), dalla piu pertinente; a pari merito, ordine del registro.
export function cercaVoci(query = '', { conModello = false, categoria = 'tutti' } = {}) {
  const parole = norm(query).split(/\s+/).filter(Boolean);
  const trovate = [];
  elencoVoci({ conModello }).forEach((voce, ordine) => {
    if (categoria !== 'tutti' && voce.categoria !== categoria) return;
    let totale = 0;
    for (const p of parole) {
      const s = punteggio(voce, p);
      if (s === null) return;
      totale += s;
    }
    trovate.push({ voce, totale, ordine });
  });
  return trovate.sort((a, b) => a.totale - b.totale || a.ordine - b.ordine).map((t) => t.voce);
}

// [{ id, nome, voci[] }] nell'ordine delle categorie del registro; salta le categorie vuote.
export const raggruppa = (voci) => CATEGORIE.map((c) => ({ ...c, voci: voci.filter((v) => v.categoria === c.id) })).filter((g) => g.voci.length);

// Frase che dice dove andra il blocco: indice = posizione di inserimento (0..n), n = blocchi della lezione.
export function doveVa(indice, n) {
  if (!n) return 'Sarà il primo blocco della lezione.';
  if (indice === undefined || indice >= n) return 'Sarà aggiunto in fondo alla lezione.';
  if (indice <= 0) return 'Sarà aggiunto all\'inizio della lezione.';
  return `Sarà aggiunto tra il blocco ${indice} e il blocco ${indice + 1}.`;
}
