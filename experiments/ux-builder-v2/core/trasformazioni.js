// Trasforma un blocco in un altro tipo compatibile conservando i dati (l'id non cambia).
// Ogni tipo si legge in una forma neutra ({ righe, coppie?, img? }) e si scrive da quella. Le coppie ammesse sono in `DA`:
// e la tabella pubblica (tabellaCompatibilita) e anche l'unica regola. Cio che non ha posto nel nuovo tipo e dichiarato in `perdite`.
import { nuovoId } from './id.js';
import { TIPI, ELENCO_TIPI, eTipo, creaBlocco } from './tipi-blocco.js';
import { trovaBlocco, sostituisciBlocco } from './contenuti.js';
import { testoSemplice, dividiRighe, unisci, frammenti, contaFormati } from './testo-ricco.js';

const vuota = (v) => testoSemplice(v).trim() === '';
const riga = (v, id) => ({ v, ...(id && { id }) });
// "Titolo: testo" con il titolo in grassetto: cosi schede, fisarmonica e flashcard stanno in una voce di elenco senza perdere nulla.
const coppiaInRiga = ({ id, a, b }) => riga(unisciInline([...frammenti(a).map((f) => ({ ...f, g: true })), ...(vuota(b) ? [] : [{ t: ': ' }, ...frammenti(b)])]), id);
const unisciInline = (fr) => unisci([fr]);
const coppieDa = (voci, leggiA, leggiB) => voci.map((v) => ({ id: v.id, a: leggiA(v), b: leggiB(v) }));

const LEGGI = {
  titolo: (b) => ({ righe: [riga(b.testo)] }),
  paragrafo: (b) => ({ righe: dividiRighe(b.testo).map((v) => riga(v)) }),
  avviso: (b) => ({ righe: [...(b.titolo ? [riga(b.titolo)] : []), ...dividiRighe(b.testo).map((v) => riga(v))] }),
  elenco: (b) => ({ righe: b.voci.map((v) => riga(v.testo, v.id)), coppie: coppieDa(b.voci, (v) => v.testo, () => '') }),
  quiz: (b) => ({ righe: [...(b.domanda ? [riga(b.domanda)] : []), ...b.voci.map((v) => riga(v.testo, v.id))] }),
  immagine: (b) => ({ righe: b.didascalia ? [riga(b.didascalia)] : [], img: { src: b.src, alt: b.alt } }),
  'immagine-testo': (b) => ({ righe: [...(b.titolo ? [riga(b.titolo)] : []), ...dividiRighe(b.testo).map((v) => riga(v))], img: { src: b.src, alt: b.alt } }),
};
for (const t of ['schede', 'fisarmonica']) {
  LEGGI[t] = (b) => { const coppie = coppieDa(b.voci, (v) => v.titolo, (v) => v.testo); return { righe: coppie.map(coppiaInRiga), coppie }; };
}
LEGGI.flashcard = (b) => { const coppie = coppieDa(b.voci, (v) => v.fronte, (v) => v.retro); return { righe: coppie.map(coppiaInRiga), coppie }; };

const testoUnico = (n) => unisci(n.righe.map((r) => r.v));
const vociElenco = (n) => {
  const r = n.righe.filter((x) => !vuota(x.v));
  return { voci: (r.length ? r : [riga('')]).map((x) => ({ ...(x.id && { id: x.id }), testo: x.v })) };
};
const SCRIVI = {
  titolo: (n) => ({ testo: testoSemplice(testoUnico(n)).replace(/\n+/g, ' ') }),
  paragrafo: (n) => ({ testo: testoUnico(n) }),
  avviso: (n) => ({ testo: testoUnico(n) }),
  elenco: vociElenco,
  schede: (n) => ({ voci: n.coppie.map((c) => ({ id: c.id, titolo: testoSemplice(c.a), testo: c.b })) }),
  immagine: (n) => ({ ...n.img, didascalia: testoSemplice(testoUnico(n)) }),
  'immagine-testo': (n) => ({ ...n.img, testo: testoUnico(n) }),
};
SCRIVI.fisarmonica = SCRIVI.schede;
SCRIVI.flashcard = (n) => ({ voci: n.coppie.map((c) => ({ id: c.id, fronte: c.a, retro: c.b })) });

// Coppie ammesse: DA[tipo] = tipi di arrivo.
const DA = Object.fromEntries(ELENCO_TIPI.map((t) => [t, new Set()]));
const tutti = (g) => g.forEach((x) => g.forEach((y) => x !== y && DA[x].add(y)));
const TESTO = ['titolo', 'paragrafo', 'avviso', 'elenco'], VOCI = ['schede', 'fisarmonica', 'flashcard'];
tutti(TESTO); tutti(VOCI); tutti(['immagine', 'immagine-testo']);
for (const v of VOCI) { DA.elenco.add(v); DA[v].add('elenco'); }
DA['immagine-testo'].add('paragrafo');
DA.quiz.add('paragrafo'); DA.quiz.add('elenco');

const testoDi = (b) => testoSemplice(testoUnico(LEGGI[b.tipo](b)));
const impostazioni = (tipo) => TIPI[tipo].pannello.filter((c) => c.impostazione);

// Perdite esplicite: `quando(da, a, blocco)`; con blocco === null = "potrebbe succedere" (per la tabella).
const PERDITE = [
  { testo: 'dimensione del titolo', quando: (da, a, b) => da === 'titolo' && (!b || b.livello !== 2) },
  { testo: 'tipo di avviso (colore e icona)', quando: (da, a, b) => da === 'avviso' && (!b || b.variante !== 'info') },
  { testo: 'stile numerato dell\'elenco', quando: (da, a, b) => da === 'elenco' && (!b || b.stile !== 'puntato') },
  { testo: 'ritorni a capo (il titolo e su una riga sola)', quando: (da, a, b) => a === 'titolo' && (!b || /\n/.test(testoDi(b))) },
  { testo: 'righe vuote (l\'elenco ha una voce per riga)', quando: (da, a, b) => a === 'elenco' && (!b || /\n\s*\n|^\s*\n|\n\s*$/.test(testoDi(b))) },
  { testo: 'posizione dell\'immagine', quando: (da, a, b) => da === 'immagine-testo' && a === 'immagine' && (!b || b.posizione !== 'sinistra') },
  { testo: 'immagine e testo alternativo', quando: (da, a) => da === 'immagine-testo' && a === 'paragrafo' },
  { testo: 'risposta corretta', quando: (da) => da === 'quiz' },
  { testo: 'spiegazione del quiz', quando: (da, a, b) => da === 'quiz' && (!b || !vuota(b.spiegazione)) },
  { testo: 'distinzione tra titolo e testo di ogni voce (diventa "titolo: testo")', quando: (da, a) => a === 'elenco' && VOCI.includes(da) },
];
const FORMATI = ['grassetto', 'corsivo', 'collegamenti'];
const conteggio = (b) => {
  const tot = { grassetto: 0, corsivo: 0, collegamenti: 0 };
  const somma = (campi, o) => { for (const [n, s] of Object.entries(campi)) if (s.tipo === 'testoRicco') for (const f of FORMATI) tot[f] += contaFormati(o[n])[f]; };
  somma(TIPI[b.tipo].campi, b);
  for (const v of b.voci ?? []) somma(TIPI[b.tipo].voci.campi, v);
  return tot;
};
// Blocco di prova con ogni testo ricco formattato: dice in anticipo (tabella) cosa potrebbe andare perso.
const FORMATTATO = [{ t: 'x', g: true, c: true, link: 'https://esempio.it' }];
function campione(tipo) {
  const def = TIPI[tipo], b = creaBlocco(tipo);
  for (const [n, s] of Object.entries(def.campi)) if (s.tipo === 'testoRicco') b[n] = FORMATTATO;
  if (b.voci) b.voci = b.voci.map((v) => Object.fromEntries(Object.entries(v).map(([n, x]) => [n, def.voci.campi[n]?.tipo === 'testoRicco' ? FORMATTATO : x])));
  return b;
}

const costruisci = (b, a) => TIPI[a].crea({ ...SCRIVI[a](LEGGI[b.tipo](b)), id: b.id });
function perdite(da, a, blocco, nuovo) {
  const out = PERDITE.filter((p) => p.quando(da, a, blocco)).map((p) => p.testo);
  for (const c of impostazioni(da)) if (!blocco || blocco[c.nome] !== c.predefinito) out.push(`impostazione "${c.etichetta}"`);
  const [prima, dopo] = [conteggio(blocco ?? campione(da)), conteggio(nuovo ?? costruisci(campione(da), a))];
  for (const f of FORMATI) if (dopo[f] < prima[f]) out.push(`${f} del testo`);
  return out;
}

export function tipiCompatibili(tipo) {
  const t = typeof tipo === 'object' && tipo ? tipo.tipo : tipo;
  return eTipo(t) ? ELENCO_TIPI.filter((a) => DA[t].has(a)) : [];
}

// Per ogni tipo: a quali tipi si puo trasformare e cosa potrebbe perdere (per il menu "Trasforma in").
export function tabellaCompatibilita() {
  return Object.fromEntries(ELENCO_TIPI.map((da) => [da, tipiCompatibili(da).map((a) => ({ a, perde: perdite(da, a, null, null) }))]));
}

// Pura sul blocco: { ok, blocco, perdite } oppure { ok:false, errore }. Non lancia.
export function trasformaBlocco(blocco, nuovoTipo) {
  if (!blocco || !eTipo(blocco.tipo)) return { ok: false, errore: 'Blocco non valido' };
  if (!eTipo(nuovoTipo)) return { ok: false, errore: 'Tipo di blocco sconosciuto' };
  if (blocco.tipo === nuovoTipo) return { ok: false, errore: 'Il blocco e gia di questo tipo' };
  if (!DA[blocco.tipo].has(nuovoTipo)) {
    return { ok: false, errore: `${TIPI[blocco.tipo].nome} non si puo trasformare in ${TIPI[nuovoTipo].nome} senza perdere il contenuto` };
  }
  try {
    const nuovo = costruisci(blocco, nuovoTipo);
    return { ok: true, blocco: nuovo, perdite: perdite(blocco.tipo, nuovoTipo, blocco, nuovo) };
  } catch { return { ok: false, errore: 'Blocco non valido' }; }
}

// Sul corso: { ok, stato, perdite, avviso? }. Non lancia.
export function trasformaBloccoNelCorso(stato, bloccoId, nuovoTipo) {
  const pos = stato && Array.isArray(stato.capitoli) ? trovaBlocco(stato, bloccoId) : null;
  if (!pos) return { ok: false, stato, errore: 'Blocco non trovato' };
  const r = trasformaBlocco(pos.blocco, nuovoTipo);
  if (!r.ok) return { ok: false, stato, errore: r.errore };
  return {
    ok: true, stato: sostituisciBlocco(stato, pos, r.blocco), perdite: r.perdite, lezioneId: pos.lezione.id, indice: pos.bi,
    ...(r.perdite.length && { avviso: `Cambiando tipo si perde: ${r.perdite.join(', ')}` }),
  };
}
