// Contenuti: corso > capitoli > lezioni > blocchi. Operazioni pure su stato immutabile.
// Ogni operazione restituisce { ok, stato, ... }: ok:false = rifiutata (stato invariato, `errore`);
// ok:true puo avere `avviso` e `cambiato:false` se non c'era nulla da fare. Non lancia mai.
import { nuovoId } from './id.js';
import { TIPI, eTipo, valoreValido, valoreCanonico, erroreValore, validaBlocco, migraBlocco } from './tipi-blocco.js';
import { formatta } from './testo-ricco.js';

const ok = (stato, extra = {}) => ({ ok: true, stato, ...extra });
const no = (stato, errore) => ({ ok: false, stato, errore });
const eCorso = (s) => !!s && typeof s === 'object' && Array.isArray(s.capitoli);
const eStringa = (x) => typeof x === 'string';
const invariato = (s) => ok(s, { cambiato: false });

// Ogni operazione pubblica passa di qui: controlla il corso e trasforma qualunque eccezione in rifiuto.
const op = (fn) => (stato, ...args) => {
  if (!eCorso(stato)) return no(stato, 'Corso non valido');
  try { return fn(stato, ...args); } catch (e) { return no(stato, `Operazione non riuscita: ${e.message}`); }
};

// ---------- utilita di ricerca e ricostruzione (condividono tutto cio che non cambia) ----------
export function trovaLezione(corso, lezioneId) {
  for (let ci = 0; ci < corso.capitoli.length; ci++) {
    const li = corso.capitoli[ci].lezioni.findIndex((l) => l.id === lezioneId);
    if (li >= 0) return { ci, li, capitolo: corso.capitoli[ci], lezione: corso.capitoli[ci].lezioni[li] };
  }
  return null;
}
export function trovaBlocco(corso, bloccoId) {
  for (let ci = 0; ci < corso.capitoli.length; ci++) {
    const lezioni = corso.capitoli[ci].lezioni;
    for (let li = 0; li < lezioni.length; li++) {
      const bi = lezioni[li].blocchi.findIndex((b) => b.id === bloccoId);
      if (bi >= 0) return { ci, li, bi, lezione: lezioni[li], blocco: lezioni[li].blocchi[bi] };
    }
  }
  return null;
}
export const trovaCapitolo = (corso, id) => {
  const ci = corso.capitoli.findIndex((c) => c.id === id);
  return ci < 0 ? null : { ci, capitolo: corso.capitoli[ci] };
};
export const lezioniPiatte = (corso) => corso.capitoli.flatMap((c, ci) => c.lezioni.map((lezione, li) => ({ ci, li, capitoloId: c.id, lezione })));

const sostituisci = (arr, i, x) => arr.map((e, k) => (k === i ? x : e));
const inserisci = (arr, i, x) => [...arr.slice(0, i), x, ...arr.slice(i)];
const togli = (arr, i) => [...arr.slice(0, i), ...arr.slice(i + 1)];

export function sostituisciLezione(corso, ci, li, lezione) {
  const cap = corso.capitoli[ci];
  return { ...corso, capitoli: sostituisci(corso.capitoli, ci, { ...cap, lezioni: sostituisci(cap.lezioni, li, lezione) }) };
}
export function sostituisciBlocco(corso, pos, blocco) {
  return sostituisciLezione(corso, pos.ci, pos.li, { ...pos.lezione, blocchi: sostituisci(pos.lezione.blocchi, pos.bi, blocco) });
}
const conBlocchi = (corso, pos, blocchi) => sostituisciLezione(corso, pos.ci, pos.li, { ...pos.lezione, blocchi });
const conCapitolo = (corso, ci, cap) => ({ ...corso, capitoli: sostituisci(corso.capitoli, ci, cap) });

// Destinazione di uno spostamento: 'su' | 'giu' | indice finale 0..len-1.
function destinazione(dest, i, len) {
  if (dest === 'su') return i > 0 ? { a: i - 1 } : { noop: 'E gia in prima posizione' };
  if (dest === 'giu') return i < len - 1 ? { a: i + 1 } : { noop: 'E gia in ultima posizione' };
  if (Number.isInteger(dest) && dest >= 0 && dest < len) return dest === i ? { noop: 'E gia in questa posizione' } : { a: dest };
  return { errore: 'Posizione non valida' };
}
const muovi = (arr, da, a) => inserisci(togli(arr, da), a, arr[da]);
const indiceValido = (i, max) => Number.isInteger(i) && i >= 0 && i <= max;

function clonaBlocco(b) {
  const c = { ...structuredClone(b), id: nuovoId('b') };
  if (c.voci) c.voci = c.voci.map((v) => ({ ...v, id: nuovoId('v') }));
  return c;
}
const clonaLezione = (l) => ({ ...l, id: nuovoId('l'), blocchi: l.blocchi.map(clonaBlocco) });
const lezioneVuota = (titolo) => ({ id: nuovoId('l'), titolo, blocchi: [] });
export const totaleLezioni = (corso) => corso.capitoli.reduce((n, c) => n + c.lezioni.length, 0);

// ---------- corso, capitoli, lezioni ----------
export function nuovoCorso(titolo = 'Nuovo corso') {
  if (!eStringa(titolo)) return no(null, 'Titolo non valido');
  const lezione = lezioneVuota('Lezione 1');
  const corso = { id: nuovoId('k'), titolo, capitoli: [{ id: nuovoId('c'), titolo: 'Capitolo 1', lezioni: [lezione] }] };
  return ok(corso, { id: corso.id, lezioneId: lezione.id });
}

export const rinominaCorso = op((s, titolo) => (eStringa(titolo) ? (titolo === s.titolo ? invariato(s) : ok({ ...s, titolo })) : no(s, 'Titolo non valido')));

export const aggiungiCapitolo = op((s, titolo = `Capitolo ${s.capitoli.length + 1}`) => {
  if (!eStringa(titolo)) return no(s, 'Titolo non valido');
  const cap = { id: nuovoId('c'), titolo, lezioni: [] };
  return ok({ ...s, capitoli: [...s.capitoli, cap] }, { id: cap.id, indice: s.capitoli.length });
});

export const rinominaCapitolo = op((s, capitoloId, titolo) => {
  const p = trovaCapitolo(s, capitoloId);
  if (!p) return no(s, 'Capitolo non trovato');
  if (!eStringa(titolo)) return no(s, 'Titolo non valido');
  return titolo === p.capitolo.titolo ? invariato(s) : ok(conCapitolo(s, p.ci, { ...p.capitolo, titolo }));
});

export const spostaCapitolo = op((s, capitoloId, dest) => {
  const p = trovaCapitolo(s, capitoloId);
  if (!p) return no(s, 'Capitolo non trovato');
  const d = destinazione(dest, p.ci, s.capitoli.length);
  if (d.errore) return no(s, d.errore);
  if (d.noop) return ok(s, { cambiato: false, avviso: d.noop });
  return ok({ ...s, capitoli: muovi(s.capitoli, p.ci, d.a) }, { indice: d.a });
});

export const eliminaCapitolo = op((s, capitoloId) => {
  const p = trovaCapitolo(s, capitoloId);
  if (!p) return no(s, 'Capitolo non trovato');
  if (totaleLezioni(s) - p.capitolo.lezioni.length < 1) return no(s, 'Il corso deve avere almeno una lezione');
  const resto = { ...s, capitoli: togli(s.capitoli, p.ci) };
  // lezione "vicina" per la selezione: la prima del capitolo successivo, altrimenti l'ultima rimasta
  const rimaste = lezioniPiatte(resto);
  const vicina = (rimaste.find((x) => x.ci >= p.ci) ?? rimaste[rimaste.length - 1]).lezione.id;
  return ok(resto, { indice: p.ci, lezioneId: vicina });
});

export const aggiungiLezione = op((s, capitoloId, titolo, indice) => {
  const p = trovaCapitolo(s, capitoloId);
  if (!p) return no(s, 'Capitolo non trovato');
  const n = p.capitolo.lezioni.length;
  const i = indice ?? n;
  if (!indiceValido(i, n)) return no(s, 'Posizione non valida');
  const t = titolo ?? `Lezione ${totaleLezioni(s) + 1}`;
  if (!eStringa(t)) return no(s, 'Titolo non valido');
  const lez = lezioneVuota(t);
  return ok(conCapitolo(s, p.ci, { ...p.capitolo, lezioni: inserisci(p.capitolo.lezioni, i, lez) }), { id: lez.id, indice: i });
});

export const rinominaLezione = op((s, lezioneId, titolo) => {
  const p = trovaLezione(s, lezioneId);
  if (!p) return no(s, 'Lezione non trovata');
  if (!eStringa(titolo)) return no(s, 'Titolo non valido');
  return titolo === p.lezione.titolo ? invariato(s) : ok(sostituisciLezione(s, p.ci, p.li, { ...p.lezione, titolo }));
});

export const duplicaLezione = op((s, lezioneId) => {
  const p = trovaLezione(s, lezioneId);
  if (!p) return no(s, 'Lezione non trovata');
  const copia = { ...clonaLezione(p.lezione), titolo: `${p.lezione.titolo} (copia)` };
  return ok(conCapitolo(s, p.ci, { ...p.capitolo, lezioni: inserisci(p.capitolo.lezioni, p.li + 1, copia) }), { id: copia.id, indice: p.li + 1 });
});

// dest: 'su' | 'giu' (attraversa i capitoli) oppure { capitoloId, indice } (indice finale nel capitolo di arrivo).
export const spostaLezione = op((s, lezioneId, dest) => {
  const p = trovaLezione(s, lezioneId);
  if (!p) return no(s, 'Lezione non trovata');
  let ciA, liA;
  if (dest === 'su' || dest === 'giu') {
    if (dest === 'su' && p.li > 0) [ciA, liA] = [p.ci, p.li - 1];
    else if (dest === 'giu' && p.li < p.capitolo.lezioni.length - 1) [ciA, liA] = [p.ci, p.li + 1];
    else if (dest === 'su' && p.ci > 0) [ciA, liA] = [p.ci - 1, s.capitoli[p.ci - 1].lezioni.length];
    else if (dest === 'giu' && p.ci < s.capitoli.length - 1) [ciA, liA] = [p.ci + 1, 0];
    else return ok(s, { cambiato: false, avviso: dest === 'su' ? 'E gia la prima lezione' : 'E gia l\'ultima lezione' });
  } else if (dest && typeof dest === 'object') {
    const t = trovaCapitolo(s, dest.capitoloId);
    if (!t) return no(s, 'Capitolo di destinazione non trovato');
    const lunghezza = t.capitolo.lezioni.length - (t.ci === p.ci ? 1 : 0);
    if (!indiceValido(dest.indice, lunghezza)) return no(s, 'Posizione non valida');
    [ciA, liA] = [t.ci, dest.indice];
    if (ciA === p.ci && liA === p.li) return ok(s, { cambiato: false, avviso: 'E gia in questa posizione' });
  } else return no(s, 'Destinazione non valida');
  const senza = conCapitolo(s, p.ci, { ...p.capitolo, lezioni: togli(p.capitolo.lezioni, p.li) });
  const arrivo = senza.capitoli[ciA];
  return ok(conCapitolo(senza, ciA, { ...arrivo, lezioni: inserisci(arrivo.lezioni, liA, p.lezione) }), { capitoloId: arrivo.id, indice: liA });
});

export const eliminaLezione = op((s, lezioneId) => {
  const p = trovaLezione(s, lezioneId);
  if (!p) return no(s, 'Lezione non trovata');
  if (totaleLezioni(s) <= 1) return no(s, 'Il corso deve avere almeno una lezione');
  const prima = lezioniPiatte(s);
  const k = prima.findIndex((x) => x.lezione.id === lezioneId);
  const vicina = (prima[k + 1] ?? prima[k - 1]).lezione.id; // la successiva, altrimenti la precedente
  return ok(conCapitolo(s, p.ci, { ...p.capitolo, lezioni: togli(p.capitolo.lezioni, p.li) }), { indice: p.li, lezioneId: vicina });
});

// ---------- blocchi ----------
export const inserisciBlocco = op((s, lezioneId, indice, tipo, sovrascritture) => {
  const p = trovaLezione(s, lezioneId);
  if (!p) return no(s, 'Lezione non trovata');
  if (!eTipo(tipo)) return no(s, 'Tipo di blocco sconosciuto');
  const n = p.lezione.blocchi.length;
  const i = indice ?? n;
  if (!indiceValido(i, n)) return no(s, 'Posizione non valida');
  if (sovrascritture != null && (typeof sovrascritture !== 'object' || Array.isArray(sovrascritture))) return no(s, 'Valori iniziali non validi');
  // gli id non si impongono da fuori: potrebbero duplicare quelli esistenti
  const { id: _scartato, ...sov } = sovrascritture ?? {};
  if (Array.isArray(sov.voci)) sov.voci = sov.voci.map(({ id, ...v }) => v);
  const blocco = TIPI[tipo].crea(sov);
  const v = validaBlocco(blocco);
  if (!v.ok) return no(s, v.errori[0]);
  return ok(sostituisciLezione(s, p.ci, p.li, { ...p.lezione, blocchi: inserisci(p.lezione.blocchi, i, blocco) }), { id: blocco.id, indice: i, lezioneId });
});

export const duplicaBlocco = op((s, bloccoId) => {
  const p = trovaBlocco(s, bloccoId);
  if (!p) return no(s, 'Blocco non trovato');
  const copia = clonaBlocco(p.blocco);
  return ok(conBlocchi(s, p, inserisci(p.lezione.blocchi, p.bi + 1, copia)), { id: copia.id, indice: p.bi + 1, lezioneId: p.lezione.id });
});

export const spostaBlocco = op((s, bloccoId, dest) => {
  const p = trovaBlocco(s, bloccoId);
  if (!p) return no(s, 'Blocco non trovato');
  const d = destinazione(dest, p.bi, p.lezione.blocchi.length);
  if (d.errore) return no(s, d.errore);
  if (d.noop) return ok(s, { cambiato: false, avviso: d.noop, indice: p.bi, lezioneId: p.lezione.id });
  return ok(conBlocchi(s, p, muovi(p.lezione.blocchi, p.bi, d.a)), { indice: d.a, lezioneId: p.lezione.id });
});

export const eliminaBlocco = op((s, bloccoId) => {
  const p = trovaBlocco(s, bloccoId);
  if (!p) return no(s, 'Blocco non trovato');
  return ok(conBlocchi(s, p, togli(p.lezione.blocchi, p.bi)), { indice: p.bi, lezioneId: p.lezione.id });
});

// Applica fn(blocco, definizione) -> { blocco, avviso?, ...extra } | { errore } al blocco indicato.
function suBlocco(s, bloccoId, fn) {
  const p = trovaBlocco(s, bloccoId);
  if (!p) return no(s, 'Blocco non trovato');
  const { errore, blocco, ...extra } = fn(p.blocco, TIPI[p.blocco.tipo]);
  if (errore) return no(s, errore);
  return blocco === p.blocco
    ? ok(s, { cambiato: false, lezioneId: p.lezione.id, ...extra })
    : ok(sostituisciBlocco(s, p, blocco), { lezioneId: p.lezione.id, ...extra });
}

export const modificaCampoBlocco = op((s, bloccoId, campo, valore) => suBlocco(s, bloccoId, (b, def) => {
  if (!eStringa(campo) || !Object.hasOwn(def.campi, campo)) return { errore: `Campo non modificabile: ${campo}` };
  if (!valoreValido(def.campi[campo], valore)) return { errore: erroreValore(def.campi[campo], campo) };
  const v = valoreCanonico(def.campi[campo], valore);
  return { blocco: uguali(b[campo], v) ? b : { ...b, [campo]: v } };
}));

// ---------- voci (schede, fisarmonica, flashcard, quiz, elenco) ----------
function suVoci(s, bloccoId, fn) {
  return suBlocco(s, bloccoId, (b, def) => {
    if (!def.voci) return { errore: 'Questo blocco non ha voci' };
    return fn(b, def.voci);
  });
}
const uguali = (a, b) => a === b || (typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b)); // testi ricchi = array
const posVoce = (b, voceId) => b.voci.findIndex((v) => v.id === voceId);

export const aggiungiVoce = op((s, bloccoId, indice) => suVoci(s, bloccoId, (b, spec) => {
  const i = indice ?? b.voci.length;
  if (!indiceValido(i, b.voci.length)) return { errore: 'Posizione non valida' };
  const voce = { id: nuovoId('v'), ...spec.crea(b.voci.length + 1) };
  return { blocco: { ...b, voci: inserisci(b.voci, i, voce) }, id: voce.id, indice: i };
}));

export const duplicaVoce = op((s, bloccoId, voceId) => suVoci(s, bloccoId, (b) => {
  const i = posVoce(b, voceId);
  if (i < 0) return { errore: 'Voce non trovata' };
  const copia = { ...b.voci[i], id: nuovoId('v') };
  if ('corretta' in copia) copia.corretta = false; // in un quiz la copia non e mai la corretta
  return { blocco: { ...b, voci: inserisci(b.voci, i + 1, copia) }, id: copia.id, indice: i + 1 };
}));

export const spostaVoce = op((s, bloccoId, voceId, dest) => suVoci(s, bloccoId, (b) => {
  const i = posVoce(b, voceId);
  if (i < 0) return { errore: 'Voce non trovata' };
  const d = destinazione(dest, i, b.voci.length);
  if (d.errore) return { errore: d.errore };
  if (d.noop) return { blocco: b, cambiato: false, avviso: d.noop, indice: i };
  return { blocco: { ...b, voci: muovi(b.voci, i, d.a) }, indice: d.a };
}));

export const rimuoviVoce = op((s, bloccoId, voceId) => suVoci(s, bloccoId, (b, spec) => {
  const i = posVoce(b, voceId);
  if (i < 0) return { errore: 'Voce non trovata' };
  if (b.voci.length <= spec.min) return { errore: `Servono almeno ${spec.min} ${spec.min === 1 ? spec.nome : spec.plurale}` };
  const resto = togli(b.voci, i);
  const senzaCorretta = b.voci[i].corretta === true && !resto.some((v) => v.corretta);
  return { blocco: { ...b, voci: resto }, indice: i, ...(senzaCorretta && { avviso: 'Hai eliminato la risposta corretta: scegline un\'altra' }) };
}));

export const modificaVoce = op((s, bloccoId, voceId, campo, valore) => suVoci(s, bloccoId, (b, spec) => {
  const i = posVoce(b, voceId);
  if (i < 0) return { errore: 'Voce non trovata' };
  if (!eStringa(campo) || !Object.hasOwn(spec.campi, campo)) return { errore: `Campo non modificabile: ${campo}` };
  if (!valoreValido(spec.campi[campo], valore)) return { errore: erroreValore(spec.campi[campo], campo) };
  const v = valoreCanonico(spec.campi[campo], valore);
  if (uguali(b.voci[i][campo], v)) return { blocco: b };
  return { blocco: { ...b, voci: sostituisci(b.voci, i, { ...b.voci[i], [campo]: v }) } };
}));

// ---------- formattazione del testo ricco (grassetto, corsivo, collegamento) ----------
// Selezione = indici [da, a) nel testo semplice del campo. Con `voceId` il campo e quello di una voce (scheda, risposta, ...).
function suTestoRicco(s, bloccoId, voceId, campo, fn) {
  return suBlocco(s, bloccoId, (b, def) => {
    const campi = voceId == null ? def.campi : def.voci?.campi;
    const i = voceId == null ? -1 : posVoce(b, voceId);
    if (voceId != null && !def.voci) return { errore: 'Questo blocco non ha voci' };
    if (voceId != null && i < 0) return { errore: 'Voce non trovata' };
    if (!campi || !eStringa(campo) || !Object.hasOwn(campi, campo) || campi[campo].tipo !== 'testoRicco') return { errore: 'Questo campo non ha la formattazione del testo' };
    const r = fn(voceId == null ? b[campo] : b.voci[i][campo]);
    if (!r.ok) return { errore: r.errore };
    if (uguali(voceId == null ? b[campo] : b.voci[i][campo], r.valore)) return { blocco: b };
    return { blocco: voceId == null ? { ...b, [campo]: r.valore } : { ...b, voci: sostituisci(b.voci, i, { ...b.voci[i], [campo]: r.valore }) } };
  });
}
export const formattaSelezione = op((s, bloccoId, campo, da, a, formato, voceId) => suTestoRicco(s, bloccoId, voceId, campo, (v) => formatta(v, da, a, formato)));
export const rimuoviLink = op((s, bloccoId, campo, da, a, voceId) => suTestoRicco(s, bloccoId, voceId, campo, (v) => formatta(v, da, a, { link: null })));

// Quiz: la risposta indicata diventa l'unica corretta.
export const impostaRispostaCorretta = op((s, bloccoId, voceId) => suBlocco(s, bloccoId, (b) => {
  if (b.tipo !== 'quiz') return { errore: 'Solo i quiz hanno una risposta corretta' };
  if (posVoce(b, voceId) < 0) return { errore: 'Voce non trovata' };
  const voci = b.voci.map((v) => (v.corretta === (v.id === voceId) ? v : { ...v, corretta: v.id === voceId }));
  return { blocco: voci.every((v, k) => v === b.voci[k]) ? b : { ...b, voci } };
}));

// ---------- salvataggi di versioni precedenti ----------
// Porta un corso salvato (v1: nessuna formattazione, campi nuovi assenti) alla forma attuale: { ok, stato }. Idempotente.
export const migraCorso = op((s) => {
  const map = (arr, f) => (Array.isArray(arr) ? arr.map(f) : arr);
  const oggetto = (x) => !!x && typeof x === 'object';
  return ok({
    ...s,
    capitoli: map(s.capitoli, (c) => (!oggetto(c) ? c : { ...c, lezioni: map(c.lezioni, (l) => (!oggetto(l) ? l : { ...l, blocchi: map(l.blocchi, migraBlocco) })) })),
  });
});

// ---------- controllo strutturale (per test, importazione, diagnosi) ----------
export function validaCorso(corso) {
  try { return validaCorsoInterno(corso); } catch { return { ok: false, errori: ['Struttura del corso non valida'] }; }
}
function validaCorsoInterno(corso) {
  const errori = [], visti = new Set();
  const vedi = (id, dove) => { if (typeof id !== 'string' || !id) errori.push(`${dove}: id mancante`); else if (visti.has(id)) errori.push(`${dove}: id duplicato ${id}`); else visti.add(id); };
  if (!eCorso(corso)) return { ok: false, errori: ['Corso non valido'] };
  const chiavi = (o, ammesse, dove) => { for (const k of Object.keys(o)) if (!ammesse.includes(k)) errori.push(`${dove}: campo non previsto "${k}"`); };
  vedi(corso.id, 'corso');
  chiavi(corso, ['id', 'titolo', 'capitoli'], 'corso');
  if (!eStringa(corso.titolo)) errori.push('corso: titolo non valido');
  for (const c of corso.capitoli) {
    vedi(c.id, 'capitolo');
    chiavi(c, ['id', 'titolo', 'lezioni'], 'capitolo');
    if (!eStringa(c.titolo) || !Array.isArray(c.lezioni)) { errori.push(`capitolo ${c.id}: struttura non valida`); continue; }
    for (const l of c.lezioni) {
      vedi(l.id, 'lezione');
      chiavi(l, ['id', 'titolo', 'blocchi'], 'lezione');
      if (!eStringa(l.titolo) || !Array.isArray(l.blocchi)) { errori.push(`lezione ${l.id}: struttura non valida`); continue; }
      for (const b of l.blocchi) {
        vedi(b.id, 'blocco');
        const r = validaBlocco(b);
        errori.push(...r.errori.map((e) => `blocco ${b.id}: ${e}`));
        for (const v of b.voci ?? []) if (v?.id) vedi(v.id, 'voce');
      }
    }
  }
  if (totaleLezioni(corso) < 1) errori.push('il corso non ha lezioni');
  return { ok: errori.length === 0, errori };
}
