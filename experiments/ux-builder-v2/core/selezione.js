// Selezione: lezione aperta + blocco + voce. Funzioni pure: { ok, selezione, errore? }.
// Invariante: dopo `riconcilia` non punta mai a lezioni, blocchi o voci inesistenti.
import { trovaBlocco, trovaLezione, lezioniPiatte } from './contenuti.js';

export const selezioneVuota = () => ({ lezioneId: null, bloccoId: null, voceId: null });
const ok = (selezione) => ({ ok: true, selezione });
const no = (selezione, errore) => ({ ok: false, selezione, errore });

export function selezionaLezione(sel, corso, lezioneId) {
  if (!trovaLezione(corso, lezioneId)) return no(sel, 'Lezione non trovata');
  return ok({ lezioneId, bloccoId: null, voceId: null });
}

export function selezionaBlocco(sel, corso, bloccoId, voceId = null) {
  const p = trovaBlocco(corso, bloccoId);
  if (!p) return no(sel, 'Blocco non trovato');
  if (voceId !== null && !p.blocco.voci?.some((v) => v.id === voceId)) return no(sel, 'Voce non trovata');
  return ok({ lezioneId: p.lezione.id, bloccoId, voceId });
}

export const selezionaVoce = (sel, corso, bloccoId, voceId) =>
  typeof voceId === 'string' ? selezionaBlocco(sel, corso, bloccoId, voceId) : no(sel, 'Voce non trovata');

export const deseleziona = (sel) => ok({ ...sel, bloccoId: null, voceId: null });

// Navigazione da tastiera tra i blocchi della lezione aperta: 'su' | 'giu' | 'primo' | 'ultimo'.
// Senza blocco selezionato 'giu' prende il primo e 'su' l'ultimo; ai bordi resta fermo.
export function bloccoVicino(sel, corso, dir) {
  const l = sel.lezioneId && trovaLezione(corso, sel.lezioneId);
  if (!l) return no(sel, 'Nessuna lezione aperta');
  if (!['su', 'giu', 'primo', 'ultimo'].includes(dir)) return no(sel, 'Direzione non valida');
  const bl = l.lezione.blocchi;
  if (!bl.length) return ok(sel);
  const i = bl.findIndex((b) => b.id === sel.bloccoId);
  const k = { primo: 0, ultimo: bl.length - 1, su: i < 0 ? bl.length - 1 : Math.max(0, i - 1), giu: i < 0 ? 0 : Math.min(bl.length - 1, i + 1) }[dir];
  return ok({ lezioneId: l.lezione.id, bloccoId: bl[k].id, voceId: null });
}

// Navigazione tra le voci del blocco selezionato: 'su' | 'giu'.
export function voceVicina(sel, corso, dir) {
  const p = sel.bloccoId && trovaBlocco(corso, sel.bloccoId);
  if (!p?.blocco.voci?.length) return no(sel, 'Nessuna voce');
  if (dir !== 'su' && dir !== 'giu') return no(sel, 'Direzione non valida');
  const v = p.blocco.voci, i = v.findIndex((x) => x.id === sel.voceId);
  const k = dir === 'su' ? (i < 0 ? v.length - 1 : Math.max(0, i - 1)) : (i < 0 ? 0 : Math.min(v.length - 1, i + 1));
  return ok({ ...sel, voceId: v[k].id });
}

// Riporta la selezione a uno stato valido dopo qualunque modifica (elimina, sposta, annulla...).
// hint: { lezioneId, indice, voceIndice }: dove guardare se cio che era selezionato non c'e piu.
export function riconcilia(sel, corso, hint = {}) {
  const clamp = (n, len) => (len ? Math.min(Math.max(n, 0), len - 1) : -1);
  const pb = sel.bloccoId && trovaBlocco(corso, sel.bloccoId);
  if (pb) {
    const voci = pb.blocco.voci ?? [];
    let voceId = voci.some((v) => v.id === sel.voceId) ? sel.voceId : null;
    if (!voceId && sel.voceId && Number.isInteger(hint.voceIndice) && voci.length) voceId = voci[clamp(hint.voceIndice, voci.length)].id;
    return { lezioneId: pb.lezione.id, bloccoId: sel.bloccoId, voceId };
  }
  const propria = sel.lezioneId && trovaLezione(corso, sel.lezioneId);
  const lez = propria
    || (hint.lezioneId && trovaLezione(corso, hint.lezioneId))
    || { lezione: lezioniPiatte(corso)[0]?.lezione };
  if (!lez.lezione) return selezioneVuota();
  let bloccoId = null; // l'indice di riserva vale solo nella lezione che stava aperta
  if (propria && sel.bloccoId && Number.isInteger(hint.indice)) bloccoId = lez.lezione.blocchi[clamp(hint.indice, lez.lezione.blocchi.length)]?.id ?? null;
  return { lezioneId: lez.lezione.id, bloccoId, voceId: null };
}
