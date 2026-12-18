// Modalità «corso importato» (index.html?importato=<id>): stessa app, ma la fonte è il Course JSON sul ponte.
// Ogni modifica è un passo nell'elenco `modifiche`: un campo {id, campo, prima, dopo} (applicato qui) oppure
// un'operazione sulla struttura {op, seme, ...} (la applica il ponte, che risponde col corso in anteprima).
// «Salva» manda l'elenco al ponte. In localStorage va solo l'appunto sui commenti delle risposte da ricontrollare. Testi del corso solo con nodi (h, campo): mai innerHTML.
// Libreria, comando «/» e barra di formattazione sono quelli del builder, sopra un adattatore di `bu`.
import { h } from '../dom.js';
import { icona, marchio } from '../icone.js';
import { campo } from '../campo.js';
import { creaAvvisi } from '../avvisi.js';
import { apriDialogo } from '../dialogo.js';
import { gruppoRadio } from '../gruppo-radio.js';
import { apriLibreria, collega as collegaLibreria } from '../libreria.js';
import * as slash from '../comando-slash.js';
import * as formattazione from '../barra-formattazione.js';
import { frammenti, formatta } from '../../../core/testo-ricco.js';
import { creaCronologia } from '../../../core/cronologia.js';
import * as I from '../../../core/importato.js';
import { apriImporta, chiedi } from './ponte.js';
import { apriTema, creaPannello } from './proprieta.js';
import { creaAnteprima } from './anteprima.js';
import { apriModelli } from './modelli.js';
import { bottoneAzioni, creaMenuAzioni } from '../menu-azioni.js';
import { apriScorciatoie } from '../tastiera.js';

const ESTENSIONI = { video: ['mp4', 'm4v', 'webm', 'ogv', 'mov'], immagine: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'] };
ESTENSIONI.allegato = ['pdf', ...ESTENSIONI.immagine, ...ESTENSIONI.video, 'mp3', 'm4a', 'wav', 'ogg'];
ESTENSIONI.sottotitoli = ['vtt'];
const GENERE = { immagine: 'image', 'immagine-testo': 'image', video: 'video', allegato: 'button' }; // come il ponte
const TIPI_AMMESSI = new Set(['titolo', 'paragrafo', 'immagine', 'immagine-testo', 'video', 'avviso', 'elenco', 'schede', 'fisarmonica', 'flashcard', 'quiz', 'separatore']);
const TRASFORMA = { titolo: 'titolo', testo: 'paragrafo', elenco: 'elenco', avviso: 'avviso' }; // tipo nella vista -> nome del ponte
const NOMI = {
  titolo: ['Titolo', 'heading'], testo: ['Testo', 'text'], elenco: ['Elenco', 'list'], immagine: ['Immagine', 'image'], video: ['Video', 'video'],
  allegato: ['Allegato', 'file'], separatore: ['Separatore', 'divider'], avviso: ['Avviso', 'callout'], 'immagine-testo': ['Immagine e testo', 'image-text'],
  gruppo: ['Gruppo', 'text'], collegamento: ['Pulsante', 'file'], risultati: ['Pagina del punteggio', 'quiz'], sfondo: ['Testo su immagine', 'image'], sconosciuto: ['Oggetto', 'file'], quiz: ['Domanda', 'quiz'], voci: ['Pagina a voci', 'tabs'], punti: ['Immagine con punti', 'image'], contenuto: ['Oggetto', 'file'],
};

const id = new URLSearchParams(location.search).get('importato');
const API = `/api/corsi/${encodeURIComponent(id)}`;

let dati, base, corrente, vista;
let modifiche = []; // rispetto a `base`
let revBase = null; // revisione di `base`: diversa da dati.revisione (il disco) dopo «Annulla» oltre un salvataggio
let disco = null; // il corso com'è sul ponte
let appoggio = null; // { corso }: com'è venuto dall'ultima operazione sulla struttura (le operazioni le sa applicare solo il ponte)
let sigillo = 0; // le prime `sigillo` modifiche sono già in viaggio: non si fondono con quelle nuove
let salvataggio = null;
let lezioneId = null;
let selezionata = null; // id del blocco (o della pagina intera) scelto
let paginaScelta = null; // l'ultima pagina su cui si è lavorato
let inProva = false; // l'anteprima col player è aperta
let filtro = ''; // ricerca nell'indice
let tentato = false; // dopo un «Salva» rifiutato si segnalano anche i campi nuovi ancora vuoti
let righe = new Map(); // riga dell'elenco lezioni (presentazione) -> lezione
let commenti = new Map(); // risposta -> campo del commento all'apertura: un commento svuotato resta riscrivibile
// Per quali risposte corrette erano scritti (o controllati) i commenti di ogni domanda (core `commentiDaRivedere`).
// shortcut: sta in questo browser; per seguire il corso altrove deve accettarlo il ponte accanto alle scelte sui «Continua».
const CHIAVE_COMMENTI = `scormcraft-commenti:${id}`;
const appunti = () => { try { return JSON.parse(localStorage.getItem(CHIAVE_COMMENTI)) ?? {}; } catch { return {}; } };
const annota = (pid, appunto) => { try { localStorage.setItem(CHIAVE_COMMENTI, JSON.stringify({ ...appunti(), [pid]: appunto })); } catch { errore('Il browser non conserva il controllo dei commenti: ricontrollali prima di chiudere.'); } };
const risposteDi = (p) => p.risposte.map((r) => ({ id: r.id, feedback: commenti.get(r.id) }));
const daRivedere = (p) => I.commentiDaRivedere(corrente, risposteDi(p), appunti()[p.id]);
let aggiornatori = []; // uno per campo o controllo disegnato
const registro = new Map(); // campi con testo ricco: chiave -> { unita, leggi, scrivi }
const sbloccati = new Set(); // pezzi con formattazione che si perde, per cui chi forma ha detto sì
const unita = new Map(); // id -> { el, pagina, tipo, intera }
// Ogni passo è { rev, base, modifiche, appoggio }. shortcut: 100 passi, ognuno con struttura tiene un corso intero in memoria.
const storia = creaCronologia(null, { limite: 100, finestraMs: 1500, durataMaxMs: 4000 });

const avvisi = creaAvvisi(document.body);
const errore = (testo) => avvisi.annuncia(testo, { tipo: 'errore', durata: 15000 });
const menuAzioni = creaMenuAzioni();
const seme = () => crypto.randomUUID().replaceAll('-', '').slice(0, 16);

// --- scheletro (le stesse classi del builder) ---
// Con l'icona il testo si nasconde sugli schermi stretti (resta il nome accessibile); Salva ed Esporta lo tengono sempre.
const bottone = (testo, classe, onClick, ic) => h('button', { type: 'button', classe: `btn ${classe}`, title: testo, onClick }, ic ? [icona(ic, 's'), h('span', { classe: 'imp-nome' }, testo)] : testo);
const iconaBottone = (ic, nome, onClick, classe = '') => h('button', { type: 'button', classe: `btn-icona ${classe}`, title: nome, 'aria-label': nome, onClick }, icona(ic));
const briciole = h('nav', { classe: 'briciole', 'aria-label': 'Posizione' });
const stato = h('span', { classe: 'imp-salvato', role: 'status', 'aria-live': 'polite' });
const bVersioni = bottone('Salvataggi precedenti', 'fantasma imp-versioni', () => versioni(), 'book');
const bAnnulla = iconaBottone('undo', 'Annulla (Ctrl+Z)', () => cronologia('annulla'));
const bRipristina = iconaBottone('redo', 'Ripristina (Ctrl+Maiusc+Z)', () => cronologia('ripristina'));
const bSalva = bottone('Salva', 'primario imp-salva', () => salva());
const bEsporta = bottone('Esporta SCORM 1.2', 'imp-esporta', () => esporta());
const bIndice = h('button', { type: 'button', classe: 'btn-icona btn-indice', 'aria-label': 'Indice del corso', 'aria-expanded': 'false', onClick: () => { bIndice.setAttribute('aria-expanded', String(app.classList.toggle('indice-aperto'))); } }, icona('book'));
const segmentoModo = (modo, ic, testo) => h('button', { type: 'button', role: 'radio', classe: 'segmento', title: `${testo} (Ctrl+Alt+P)`, dati: { modo }, onClick: () => impostaModo(modo === 'anteprima') }, icona(ic, 's'), h('span', { classe: 'testo-btn' }, testo));
const bottoniModo = [segmentoModo('modifica', 'pencil', 'Modifica'), segmentoModo('anteprima', 'eye', 'Anteprima')];
const modi = h('div', { classe: 'segmenti imp-modi', role: 'radiogroup', 'aria-label': 'Modalità' }, bottoniModo);
const gruppoModi = gruppoRadio(modi, bottoniModo, { scegli: (i) => impostaModo(i === 1) });
const bPannello = bottone('Proprietà', 'fantasma imp-apri-pannello', () => mostraPannello(pannello.el.hidden), 'panel');
const barra = h('header', { classe: 'barra' }, bIndice, h('div', { classe: 'marchio' }, marchio(), h('span', { classe: 'marchio-nome' }, 'ScormCraft')), briciole, h('span', { classe: 'spazio' }),
  stato, bAnnulla, bRipristina, bVersioni, bottone('Tema', 'fantasma imp-apri-tema', () => apriTema(contestoPannello), 'palette'), modi, bPannello, bSalva, bottone('Riepilogo importazione', 'fantasma imp-riepilogo', () => riepilogo(), 'info'), bEsporta,
  bottone('Importa corso', 'fantasma', () => apriImporta(), 'file'), h('a', { classe: 'btn fantasma', href: 'index.html', title: 'Builder da zero' }, icona('pencil', 's'), h('span', { classe: 'imp-nome' }, 'Builder da zero')));
const albero = h('div', { classe: 'albero' });
const indice = h('aside', { classe: 'indice', 'aria-label': 'Indice del corso' }, albero);
const foglio = h('article', { classe: 'foglio in-modifica importato', 'aria-label': 'Lezione in modifica' });
const scorri = h('div', { classe: 'tavolo-scroll' }, foglio);
const contestoPannello = {
  corrente: () => corrente,
  opera: (ops) => operazione(ops, () => {}),
  imposta: (cambi) => { storia.chiudiGruppo(); imposta(cambi); storia.chiudiGruppo(); },
  errore: (t) => errore(t),
  caricaFile: (file, genere) => caricaFile(file, genere),
  sostituzione: (b, nome) => sostituzione(b, nome),
  chiudiPannello: () => { mostraPannello(false); bPannello.focus(); },
  selezione() {
    const l = vista.lezioni.find((x) => x.id === lezioneId);
    const u = unita.get(selezionata);
    const paginaId = l.pagine.some((p) => p.id === (u?.pagina ?? paginaScelta)) ? (u?.pagina ?? paginaScelta) : l.pagine[0]?.id;
    return { paginaId, pagina: l.pagine.find((p) => p.id === paginaId), unita: u && { ...u, uid: selezionata }, nomeUnita: u && NOMI[u.tipo][0] };
  },
};
const pannello = creaPannello(contestoPannello);
function mostraPannello(si) {
  pannello.el.hidden = !si;
  bPannello.setAttribute('aria-pressed', String(si));
  if (si) pannello.disegna();
}
const prova = creaAnteprima({ prepara: preparaProva, errore, vai: (e) => vaiAlPunto(e), dove: (e) => dove(e) });
const app = h('div', { classe: 'app importata' }, barra, indice, h('main', { classe: 'tavolo', id: 'contenuto' }, scorri, prova.el), pannello.el);
document.body.append(h('a', { classe: 'salta', href: '#contenuto' }, 'Vai al contenuto'), app);

// --- stato e passi ---
const leggi = (oid, c) => I.valore(corrente, oid, c);
const strutturale = (lista) => lista.some((m) => m.op);
const indietro = () => revBase !== dati?.revisione;
const daSalvare = () => modifiche.length > 0 || indietro();
const passo = () => ({ rev: revBase, base, modifiche: modifiche.slice(), appoggio });
const registra = (gruppo = null) => storia.registra(passo(), { gruppo });
// Il corso di un passo: la base con i campi cambiati; se c'è stata un'operazione, quello che ha dato il ponte.
function ricostruisci() {
  if (!strutturale(modifiche)) return I.applica(base, modifiche);
  const corso = structuredClone(appoggio.corso);
  for (const m of modifiche.slice(modifiche.findLastIndex((x) => x.op) + 1)) I.scrivi(corso, m.id, m.campo, m.dopo);
  return corso;
}

function segnaStato() {
  const n = modifiche.length;
  const quante = `${n} ${n === 1 ? 'modifica non salvata' : 'modifiche non salvate'}`;
  stato.textContent = salvataggio ? 'Salvataggio in corso…' : indietro() ? `Versione di prima: premi Salva per tenerla${n ? ` (${quante})` : ''}` : n ? quante : 'Salvato';
  bVersioni.hidden = !dati?.versioni?.length;
  const { puoAnnullare, puoRipristinare } = storia.info();
  for (const [b, puo] of [[bAnnulla, puoAnnullare], [bRipristina, puoRipristinare]]) { b.setAttribute('aria-disabled', String(!puo)); b.classList.toggle('inattivo', !puo); }
}

// cambi = [[id, campo, dopo], ...]: un solo passo di cronologia.
function imposta(cambi, gruppo = null) {
  let cambiato = false;
  for (const [oid, c, dopo] of cambi) {
    const ora = I.valore(corrente, oid, c);
    if (ora === dopo) continue;
    I.scrivi(corrente, oid, c, dopo);
    cambiato = true;
    // Scrivere di nuovo nello stesso campo aggiorna la modifica già in elenco (se dopo di essa non è cambiata la struttura).
    const da = Math.max(sigillo, modifiche.findLastIndex((m) => m.op) + 1);
    const k = modifiche.findLastIndex((m) => m.id === oid && m.campo === c);
    const prima = k >= da ? modifiche[k].prima : ora;
    if (k >= da) modifiche.splice(k, 1);
    if (prima !== dopo) modifiche.push({ id: oid, campo: c, prima, dopo });
  }
  if (!cambiato) return;
  registra(gruppo);
  aggiorna();
}

let coda = Promise.resolve(); // una richiesta di anteprima alla volta
const inCoda = (f) => (coda = coda.then(f).catch((e) => errore(e.message)));

const anteprima = (lista) => chiedi(`${API}/anteprima`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revisione: dati.revisione, modifiche: lista }) });

// Il corso come sarebbe con `lista`, più ciò che si è scritto mentre il ponte rispondeva.
async function ricalcola(lista) {
  sigillo = lista.length;
  const r = strutturale(lista) ? await anteprima(lista) : { corso: I.applica(base, lista), esiti: [] };
  for (const m of modifiche.slice(lista.length)) if (!m.op) I.scrivi(r.corso, m.id, m.campo, m.dopo);
  return r;
}

// Il ponte lavora sul corso salvato: dopo «Annulla» oltre un salvataggio, prima di cambiare la struttura o di vedere
// l'anteprima si salva la versione di prima, chiedendolo.
function primaSalva() {
  if (!indietro()) return Promise.resolve(true);
  return new Promise((fine) => {
    let si = false;
    const no = h('button', { type: 'button', classe: 'btn' }, 'Non ora');
    const ok = h('button', { type: 'button', classe: 'btn primario imp-salva-continua' }, 'Salva e continua');
    const { dialog, chiudi } = apriDialogo({ titolo: 'Prima va salvato', daFocalizzare: ok, corpo: h('div', { classe: 'imp-corpo' },
      h('p', null, 'Stai guardando la versione di prima del salvataggio. Per cambiare la struttura o vedere l\'anteprima va salvata. Quella di adesso resta fra i «Salvataggi precedenti».'),
      h('div', { classe: 'imp-azioni' }, no, ok)) });
    no.addEventListener('click', chiudi);
    ok.addEventListener('click', () => { si = true; chiudi(); });
    dialog.addEventListener('close', async () => fine(si && await salva()));
  });
}

// Le pagine delle lezioni, raggruppate, come voci di un menu a tendina (solo quelle per cui `tiene(id)`).
const vociPagine = (tiene = () => true) => vista.lezioni.filter((l) => !l.presentazione).map((l, i) => {
  const pagine = l.pagine.map((p, n) => [p, n]).filter(([p]) => tiene(p.id));
  return pagine.length > 0 && h('optgroup', { label: `Lezione ${i + 1}: ${leggi(l.id, 'name')}` }, pagine.map(([p, n]) => h('option', { value: p.id }, `Pagina ${n + 1}: ${leggi(p.id, 'name')}`)));
});

// Operazione rifiutata perché altri ci portano o la comandano. Le risposte possibili le dice il ponte (`scelte`, più
// `destinazioni`): un'altra destinazione, togliere i comandi, o lasciare tutto. Si accumulano nell'operazione.
function scegliDestinazione(ops, k, rifiuto, fuoco) {
  const op = ops[k], usi = rifiuto.riferimenti;
  const sposta = op.op.startsWith('sposta'), elimina = op.op.endsWith('elimina');
  const scelta = rifiuto.scelte.includes('destinazione') && h('select', { id: 'imp-destinazione', classe: 'menu-campo' }, vociPagine((pid) => rifiuto.destinazioni?.includes(pid)));
  // Il resto dell'operazione (seme compreso) resta com'era: si aggiunge solo la risposta.
  const rimanda = (extra) => { chiudi(); operazione(ops.map((o, i) => (i === k ? { ...o, ...extra } : o)), fuoco); };
  const no = h('button', { type: 'button', classe: 'btn imp-non-eliminare' }, 'Annulla, lascia com\'è');
  const altra = scelta && h('button', { type: 'button', classe: 'btn primario imp-cambia-destinazione', onClick: () => rimanda({ destinazione: scelta.value }) }, `Cambia destinazione ${sposta ? 'e sposta' : elimina ? 'ed elimina' : 'e continua'}`);
  const togli = rifiuto.scelte.includes('rimuovi') && h('button', { type: 'button', classe: 'btn primario imp-togli-comandi', onClick: () => rimanda({ comandi: 'rimuovi' }) }, `Togli i comandi ${sposta ? 'e sposta' : elimina ? 'ed elimina' : 'e continua'}`);
  const punto = (r) => h('li', null, r.tipo === 'completamento' ? r.motivo : [`Lezione «${r.lezione}», pagina «${r.nomePagina}»: ${r.nomeOggetto} ${r.verbo ?? 'porta a'} ${r.tipo === 'comando' ? r.nomeVerso : `«${r.nomeVerso}»`}. `,
    h('button', { type: 'button', classe: 'btn piccolo imp-vai', onClick: () => { chiudi(); vaiAlPunto({ pagina: r.pagina, id: r.oggetto }); } }, 'Vai al punto')]);
  const tipi = new Set(usi.map((r) => r.tipo)), tipo = tipi.size === 1 ? usi[0].tipo : null;
  const fermo = rifiuto.scelte.length === 1; // solo «annulla»: il perché lo dice il ponte
  const frase = !fermo && tipo === 'collegamento' ? 'Non ho cambiato niente. Questi collegamenti portano a ciò che stai togliendo:'
    : !fermo && tipo === 'comando' && elimina ? 'Non ho cambiato niente. Su ciò che stai eliminando agiscono questi comandi (togliendoli, i pulsanti restano):'
      : /non ho cambiato/i.test(rifiuto.errore) ? rifiuto.errore : `Non ho cambiato niente. ${rifiuto.errore}`;
  const { chiudi } = apriDialogo({
    titolo: fermo ? 'Non si può fare' : tipo === 'comando' ? 'Qualcosa lo comanda' : tipo === 'collegamento' ? (sposta ? 'Spostando si svuota una pagina che serve' : 'Altre pagine portano qui') : 'Serve una scelta',
    classe: 'imp-collegamenti', daFocalizzare: no,
    corpo: h('div', { classe: 'imp-corpo' },
      h('p', null, frase),
      h('ul', null, usi.map(punto)),
      scelta && h('label', { for: 'imp-destinazione' }, 'Porta questi collegamenti a'), scelta,
      h('div', { classe: 'imp-azioni' }, no, altra, togli)),
  });
  no.addEventListener('click', () => { chiudi(); avvisi.annuncia('Non ho eliminato né spostato niente.'); });
}

// Operazioni sulla struttura: un solo passo di cronologia.
async function operazione(ops, fuoco) {
  if (!(await primaSalva())) return;
  return inCoda(async () => {
    if (indietro()) return errore('Prima premi Salva: stai guardando la versione di prima.');
    const nuove = ops.map((o) => ({ seme: seme(), ...o }));
    const lista = [...modifiche, ...nuove];
    let r;
    try { r = await ricalcola(lista); } catch (e) { if (e.stato === 409) return conflitto(); throw e; }
    const miei = r.esiti.filter((e) => e.i >= lista.length - nuove.length);
    const rifiuto = miei.find((e) => e.errore);
    if (rifiuto?.codice === 'riferimenti') return scegliDestinazione(nuove, rifiuto.i - (lista.length - nuove.length), rifiuto, fuoco);
    if (rifiuto) return errore(rifiuto.errore);
    modifiche = [...lista, ...modifiche.slice(lista.length).filter((m) => !m.op)];
    sigillo = modifiche.length; // ciò che è già in `appoggio` non si fonde più
    corrente = r.corso;
    appoggio = { corso: structuredClone(corrente) };
    rileggi();
    registra();
    const nuovo = miei.find((e) => e.nuovo)?.nuovo;
    if (nuovo) selezionata = nuovo;
    disegna();
    (fuoco ?? (() => focalizza(selezionata)))(nuovo);
    const avviso = r.esiti.filter((e) => e.i === undefined || e.i >= lista.length - nuove.length).find((e) => e.avviso)?.avviso;
    const fatto = { inserisci: 'Blocco aggiunto.', sposta: 'Spostato.', 'sposta-a': 'Spostato.', duplica: 'Duplicato.', elimina: 'Eliminato.', trasforma: 'Blocco trasformato.', 'voce-aggiungi': 'Voce aggiunta.', 'voce-elimina': 'Voce eliminata.', 'voce-sposta': 'Voce spostata.', 'risposta-aggiungi': 'Risposta aggiunta.', 'risposta-elimina': 'Risposta eliminata.', 'risposta-sposta': 'Risposta spostata.', 'lezione-aggiungi': 'Lezione aggiunta.', 'lezione-duplica': 'Lezione duplicata.', 'lezione-elimina': 'Lezione eliminata.', 'lezione-sposta': 'Lezione spostata.', proprieta: 'Impostazione cambiata.', tema: 'Tema cambiato.', 'pulsante-destinazione': 'Destinazione cambiata.' }[ops[0].op] ?? 'Fatto.';
    avvisi.annuncia(avviso ?? fatto, { azione: { etichetta: 'Annulla', fai: () => cronologia('annulla') } });
  });
}

// Ridisegna i valori dei campi e, sotto quelli obbligatori vuoti, dice quale e dove.
function aggiorna() {
  aggiornatori.forEach((f) => f());
  pannello.disegna();
  const errati = new Map(I.vuoti(corrente, base, dati.origine).filter((v) => tentato || !v.nuovo).map((v) => [chiave(v.id, v.campo, v.k), v.messaggio]));
  for (const el of foglio.querySelectorAll('[data-chiave]')) {
    const testo = errati.get(el.dataset.chiave) ?? '';
    const messaggio = el.closest('.imp-campo').querySelector('.imp-errore');
    messaggio.textContent = testo;
    if (testo) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
  }
  segnaStato();
  ascoltatori.forEach((f) => f());
}
const chiave = (oid, c, k) => `${oid} ${c}${k === undefined ? '' : ` ${k}`}`;

function cronologia(verso) {
  return inCoda(async () => {
    const r = storia[verso]();
    if (!r.ok) return avvisi.annuncia(r.errore);
    const ridisegna = strutturale(modifiche) || strutturale(r.valore.modifiche) || base !== r.valore.base;
    ({ rev: revBase, base, appoggio } = r.valore);
    modifiche = r.valore.modifiche.slice();
    corrente = ricostruisci();
    sigillo = modifiche.length;
    rileggi();
    if (ridisegna) { disegna(); focalizza(selezionata); } else aggiorna();
  });
}

// --- adattatore per i moduli del builder (libreria, «/», barra di formattazione) ---
const ascoltatori = [];
let daSostituire = null; // «/» in un paragrafo vuoto: il blocco scelto prende il suo posto
function posizioneDopo(uid) {
  const u = unita.get(uid);
  return u && { pagina: u.pagina, dopo: uid };
}
const bu = {
  leggi: () => ({
    contenuti: { capitoli: [{ lezioni: [{ id: lezioneId, blocchi: [...registro].map(([k, r]) => ({ id: k, tipo: 'paragrafo', testo: r.leggi() })) }] }] },
    selezione: { lezioneId, bloccoId: null },
  }),
  sottoscrivi: (f) => ascoltatori.push(f),
  formattaSelezione(k, _campo, da, a, formato) {
    const r = registro.get(k);
    const esito = r ? formatta(r.leggi(), da, a, formato) : { ok: false, errore: 'Testo non trovato' };
    if (esito.ok) { storia.chiudiGruppo(); r.scrivi(esito.valore); storia.chiudiGruppo(); }
    return esito;
  },
  rimuoviLink(k, c, da, a) { return this.formattaSelezione(k, c, da, a, { link: null }); },
  modificaCampo(k, _c, v) { registro.get(k)?.scrivi(v); return { ok: true }; },
  eliminaBlocco(k) { daSostituire = registro.get(k)?.unita ?? null; return { ok: Boolean(daSostituire) }; },
  inserisciBlocco(tipo, { indice: dove } = {}) {
    const sostituito = daSostituire;
    daSostituire = null;
    const pos = sostituito ? posizioneDopo(sostituito) : dove;
    if (!pos) return { ok: false, errore: 'Scegli prima dove: usa il «+» tra i blocchi.' };
    const inserisci = (src) => operazione([{ op: 'inserisci', tipo, ...pos, ...(src && { src }) }, ...(sostituito ? [{ op: 'elimina', id: sostituito }] : [])]);
    if (GENERE[tipo]) chiediFile(tipo, inserisci); else inserisci();
    return { ok: true };
  },
  annulla() {},
};
const ctx = {
  bu, eventi: new EventTarget(), tipiAmmessi: TIPI_AMMESSI,
  esito(r) { if (!r.ok) errore(r.errore); return r; },
  annuncia: (t, o) => avvisi.annuncia(t, o),
  annulla: () => cronologia('annulla'),
  focalizzaBlocco() {}, // il fuoco va sul blocco nuovo quando il ponte ha risposto
  emetti() {},
};
collegaLibreria(ctx);
slash.collega(ctx);
formattazione.collega(ctx);

async function caricaFile(file, genere) {
  const est = file.name.split('.').pop().toLowerCase();
  const tipo = { image: 'immagine', video: 'video', captions: 'sottotitoli' }[genere] ?? 'allegato';
  if (!ESTENSIONI[tipo].includes(est)) throw new Error(`File .${est} non ammesso qui.`);
  avvisi.annuncia('Caricamento del file in corso…');
  return (await chiedi(`${API}/file?genere=${genere}&est=${est}`, { method: 'POST', body: file })).src;
}

function chiediFile(tipo, fatto) {
  const cosa = tipo === 'video' ? 'video' : 'immagine';
  const input = h('input', { type: 'file', classe: 'imp-nuovo-file', accept: ESTENSIONI[cosa].map((e) => `.${e}`).join(',') });
  const messaggio = h('p', { classe: 'imp-stato', role: 'alert' });
  const { dialog, chiudi } = apriDialogo({
    titolo: cosa === 'video' ? 'Scegli il video' : 'Scegli l\'immagine',
    corpo: h('div', { classe: 'imp-corpo' }, h('p', null, `Il blocco ${NOMI[tipo][0]} ha bisogno di un file: ${ESTENSIONI[cosa].join(', ')}.`), input, messaggio), daFocalizzare: input,
  });
  input.addEventListener('change', async () => {
    if (!input.files[0]) return;
    try {
      const src = await caricaFile(input.files[0], GENERE[tipo]);
      if (dialog.open) chiudi();
      fatto(src);
    } catch (e) { messaggio.textContent = e.message; input.value = ''; }
  });
}

// --- campi ---
let serie = 0;
const matita = () => h('span', { classe: 'imp-matita', 'aria-hidden': 'true' }, icona('pencil', 's'));
function campoTesto({ chiave: k, etichetta, classe, ricco, leggiValore, scrivi, segnaposto, multiriga, alInvio, alVuoto, formato, unitaId }) {
  const c = campo({ etichetta, classe, ricco, segnaposto, multiriga, alInvio, alVuoto, scrivi, alBlur: () => storia.chiudiGruppo() });
  c.el.dataset.campo = 'testo';
  if (formato) { c.el.dataset.k = formato; registro.set(formato, { unita: unitaId, leggi: leggiValore, scrivi }); }
  const agg = () => c.aggiorna(leggiValore());
  agg();
  aggiornatori.push(agg);
  const messaggio = k && h('small', { classe: 'imp-errore', id: `imp-errore-${++serie}`, 'aria-live': 'polite' });
  if (k) { c.el.dataset.chiave = k; c.el.setAttribute('aria-describedby', messaggio.id); }
  return h('div', { classe: 'imp-campo', ...(formato && { dati: { bloccoId: formato } }) }, h('div', { classe: 'imp-mod' }, c.el, matita()), messaggio);
}
const semplice = (oid, c, etichetta, classe = 'campo-riga', cambi = (v) => [[oid, c, v]]) => campoTesto({ chiave: chiave(oid, c), etichetta, classe, segnaposto: etichetta, leggiValore: () => leggi(oid, c) ?? '', scrivi: (v) => imposta(cambi(v), `${oid} ${c}`) });
const etichettato = (etichetta, el) => h('div', { classe: 'dettaglio' }, h('span', { classe: 'dettaglio-etichetta', 'aria-hidden': 'true' }, etichetta), el);
const soloLettura = (testo, motivo) => h('div', { classe: 'imp-fisso' }, h('div', { classe: 'imp-fisso-testo' }, testo), motivo && h('small', null, `Sola lettura: ${motivo}`));

function conferma(perde, fai) {
  const no = h('button', { type: 'button', classe: 'btn' }, 'Lascia com\'è');
  const si = h('button', { type: 'button', classe: 'btn primario imp-conferma' }, 'Modifica comunque');
  const { chiudi } = apriDialogo({
    titolo: 'Modificando si perde qualcosa', daFocalizzare: no,
    corpo: h('div', { classe: 'imp-corpo' }, h('p', null, `Questo testo contiene ${perde.join(', ')}: il builder non sa conservarlo. Se lo modifichi, in questo pezzo restano testo, grassetto, corsivo e collegamenti. Il resto del corso non cambia, e finché non scrivi non cambia nulla.`), h('div', { classe: 'imp-azioni' }, no, si)),
  });
  no.addEventListener('click', chiudi);
  si.addEventListener('click', () => { chiudi(); fai(); });
}

// Il pulsante «...» del builder con le sue azioni.
function menu3(nome, voci) {
  const b = bottoneAzioni(menuAzioni, { classe: 'imp-azioni-riga', nome: () => nome, voci });
  b.setAttribute('aria-label', nome);
  return b;
}

// Un blocco di testo: un campo per paragrafo, voce di elenco o cella.
function bloccoTesto(b, uid, pagina) {
  const nomi = { paragrafo: 'Testo', voce: 'Voce di elenco', cella: 'Cella della tabella', titolo: 'Titolo' };
  const html = () => leggi(b.id, b.campo);
  const inBase = () => { try { return I.valore(base, b.id, b.campo); } catch { return undefined; } };
  const origine = inBase();
  const visibili = b.parti.filter((p) => !p.eco && !(p.tipo === 'paragrafo' && !I.solo(p.html).trim() && b.parti.length > 1 && origine !== undefined && !I.solo(I.dividi(origine)[p.k] ?? '').trim()));
  const unico = uid !== null && b.tipo === 'testo' && b.parti.length === 1; // uid null: qui «/» non aggiunge blocchi
  const scriviHtml = (nuovo, gruppo) => {
    const prima = I.solo(html()), dopo = I.solo(nuovo);
    const nome = pagina && b.tipo === 'titolo' ? leggi(pagina, 'name') : null; // il nome nel menu segue il titolo, se coincidevano
    const lega = nome !== null && (nome === prima || /^(Nuova pagina|New page)$/.test(nome)) && dopo.trim() && dopo.length <= 255;
    imposta([[b.id, b.campo, nuovo], ...(lega ? [[pagina, 'name', dopo]] : [])], gruppo);
  };
  const nuovoFuoco = (k) => { disegna(); foglio.querySelector(`[data-k="${CSS.escape(chiave(b.id, b.campo, k))}"]`)?.focus(); };
  const piuVoce = (k) => {
    const nuovo = I.aggiungiVoce(html(), k);
    if (!nuovo) return false;
    scriviHtml(nuovo); storia.chiudiGruppo();
    nuovoFuoco(I.parti(nuovo).find((x) => x.k > k)?.k);
    return true;
  };
  const campi = visibili.map((p) => {
    const k = p.k, etichetta = visibili.length > 1 ? `${b.comeFaccia ?? nomi[p.tipo]} ${visibili.indexOf(p) + 1}` : b.comeFaccia ?? (b.tipo === 'titolo' ? 'Titolo' : nomi[p.tipo]);
    const pezzo = () => I.parti(html()).find((x) => x.k === k);
    const kk = chiave(b.id, b.campo, k);
    if (!p.frammenti && !sbloccati.has(kk)) {
      return h('div', { classe: 'imp-perde' }, h('div', { classe: 'imp-fisso-testo' }, I.leggibile(p.html)),
        h('button', { type: 'button', classe: 'btn piccolo imp-sblocca', onClick: () => conferma(p.perde, () => { sbloccati.add(kk); disegna(); foglio.querySelector(`[data-k="${CSS.escape(kk)}"]`)?.focus(); }) }, icona('pencil', 's'), 'Modifica'),
        h('small', null, `Contiene ${p.perde.join(', ')}.`));
    }
    const titolo = b.tipo === 'titolo' || p.tipo === 'titolo';
    const el = campoTesto({
      chiave: kk, formato: kk, unitaId: uid, etichetta, ricco: true, multiriga: !titolo && p.tipo !== 'voce', segnaposto: p.tipo === 'voce' ? 'Scrivi una voce' : titolo ? 'Titolo' : unico ? 'Scrivi il testo, oppure «/» per scegliere un blocco' : 'Testo vuoto',
      classe: titolo ? 'b-titolo-testo' : unico ? 'b-paragrafo-testo' : 'imp-par-testo', // «/» solo dove il blocco è un paragrafo solo
      leggiValore: () => pezzo()?.semplici ?? [],
      scrivi: (v) => scriviHtml(I.scriviPezzo(html(), k, frammenti(v), inBase()), kk),
      ...(p.tipo === 'voce' && {
        alInvio: () => piuVoce(k),
        alVuoto: () => {
          const nuovo = I.togliVoce(html(), k);
          if (!nuovo) return;
          scriviHtml(nuovo); storia.chiudiGruppo();
          nuovoFuoco(I.parti(nuovo).findLast((x) => x.k < k)?.k);
        },
      }),
    });
    if (p.tipo !== 'voce') return el;
    const n = visibili.filter((x) => x.tipo === 'voce').indexOf(p) + 1;
    const muovi = (verso) => {
      const nuovo = I.spostaVoce(html(), k, verso);
      if (!nuovo) return avvisi.annuncia('La voce è già in quella posizione.');
      storia.chiudiGruppo(); scriviHtml(nuovo); storia.chiudiGruppo(); disegna();
    };
    return h('div', { classe: 'imp-riga-elenco' }, h('span', { 'aria-hidden': 'true' }, '•'), el,
      menu3(`Azioni della voce di elenco ${n}`, () => [
        { id: 'su', icn: 'up', testo: 'Sposta su', fai: () => muovi('su') },
        { id: 'giu', icn: 'down', testo: 'Sposta giù', fai: () => muovi('giu') },
        { id: 'elimina', icn: 'trash', testo: 'Elimina', fai: () => { const nuovo = I.togliVoce(html(), k); if (!nuovo) return errore('È l\'unica voce: elimina il blocco.'); scriviHtml(nuovo); storia.chiudiGruppo(); disegna(); } },
      ]));
  });
  const ultima = visibili.findLast((p) => p.tipo === 'voce');
  return h('div', { classe: `imp-testo imp-${b.tipo}` }, campi,
    ultima && h('button', { type: 'button', classe: 'btn piccolo imp-piu-voce', onClick: () => piuVoce(ultima.k) }, icona('plus', 's'), 'Aggiungi voce di elenco'));
}

const indirizzoMedia = (src) => (src.startsWith('media/') ? `${API}/media/${encodeURIComponent(src.slice(6))}` : '');

// Video nuovo su un blocco coi sottotitoli: chi forma sceglie se i vecchi restano.
function sceltaSottotitoli(fai) {
  const togli = h('button', { type: 'button', classe: 'btn primario imp-togli-sottotitoli' }, 'Togli i sottotitoli');
  const tieni = h('button', { type: 'button', classe: 'btn imp-tieni-sottotitoli' }, 'Tieni i sottotitoli');
  const { chiudi } = apriDialogo({
    titolo: 'Il video ha dei sottotitoli', daFocalizzare: togli,
    corpo: h('div', { classe: 'imp-corpo' }, h('p', null, 'Sono i sottotitoli del video di prima: con il video nuovo possono non corrispondere. Il builder non ne carica di nuovi (si fa in Studio). Chiudendo senza scegliere il video non cambia.'), h('div', { classe: 'imp-azioni' }, tieni, togli)),
  });
  togli.addEventListener('click', () => { chiudi(); fai(true); });
  tieni.addEventListener('click', () => { chiudi(); fai(false); });
}

function sostituzione(b, nome) {
  const input = h('input', { type: 'file', classe: 'imp-file', accept: ESTENSIONI[b.tipo].map((e) => `.${e}`).join(',') });
  input.addEventListener('change', async () => {
    const f = input.files[0];
    input.value = '';
    if (!f) return;
    const fai = async (senzaSottotitoli) => {
      try {
        const src = await caricaFile(f, GENERE[b.tipo]);
        imposta([[b.id, b.file, src], ...(senzaSottotitoli ? [[b.id, 'captions', null]] : [])]);
        storia.chiudiGruppo();
        avvisi.annuncia(senzaSottotitoli ? 'Video sostituito e sottotitoli vecchi tolti. Premi Salva per tenerlo.' : 'File sostituito. Premi Salva per tenerlo.');
      } catch (e) { errore(e.message); }
    };
    if (b.tipo === 'video' && leggi(b.id, 'captions')) sceltaSottotitoli(fai); else fai(false);
  });
  return h('label', { classe: 'imp-sostituisci' }, h('span', null, `Sostituisci ${nome}`), input);
}

function conSrc(el, b, attributo) {
  const agg = () => { const url = indirizzoMedia(leggi(b.id, b.file)); if (el.getAttribute(attributo) !== url) el.setAttribute(attributo, url); };
  agg();
  aggiornatori.push(agg);
  return el;
}

// Che cosa fa «Avanti» su questo video o audio, con le impostazioni di adesso.
function notaAvanti(id) {
  const el = h('small', { classe: 'imp-avanti' });
  const agg = () => { el.textContent = I.avantiMedia(corrente, id); };
  agg();
  aggiornatori.push(agg);
  return el;
}

// Il contenuto di un blocco (senza cornice e comandi). `uid` = blocco che lo contiene, per «/».
function blocco(b, uid = b.id, pagina) {
  // Le due facce di una carta si dicono anche a parole: senza, sono due testi uguali.
  if (b.faccia) return h('div', { classe: 'imp-faccia', role: 'group', 'aria-label': b.faccia }, h('span', { classe: 'imp-nota' }, b.faccia), blocco({ ...b, faccia: undefined, comeFaccia: b.faccia }, uid, pagina));
  if (b.parti) return bloccoTesto(b, uid, pagina);
  if (b.tipo === 'avviso') {
    const el = h('div', { classe: 'imp-avviso-blocco' }, h('span', { classe: 'quiz-tag' }, icona('callout', 's'), ['Avviso', I.tipoAvviso(corrente, b.bordo)?.[1]].filter(Boolean).join(' · ')),
      b.dentro.map((x) => blocco(x, uid)));
    Object.assign(el.style, { borderColor: b.bordo ?? '', backgroundColor: b.fondo ?? '' }); // CSSOM scarta ciò che non è un colore
    return el;
  }
  if (b.dentro) return h('div', { classe: `imp-${b.tipo}-blocco` }, b.dentro.map((x) => blocco(x, uid)));
  if (b.tipo === 'immagine') {
    const img = conSrc(h('img', { classe: 'b-img imp-img', alt: '' }), b, 'src');
    return h('figure', { classe: 'imp-media' }, img,
      b.campo && etichettato('Descrizione per chi non vede l\'immagine', semplice(b.id, b.campo, 'Descrizione per chi non vede l\'immagine')),
      sostituzione(b, 'l\'immagine'));
  }
  if (b.tipo === 'video') {
    const sottotitoli = h('small', { classe: 'imp-sottotitoli' });
    const agg = () => { const t = leggi(b.id, 'captions'); sottotitoli.textContent = t ? `Sottotitoli: ${Object.keys(t).join(', ')}.` : ''; };
    agg();
    aggiornatori.push(agg);
    return h('figure', { classe: 'imp-media' }, conSrc(h('video', { controls: true, preload: 'metadata', classe: 'imp-video', 'aria-label': 'Video della lezione' }), b, 'src'),
      sostituzione(b, 'il video'), sottotitoli, notaAvanti(b.id));
  }
  if (b.tipo === 'allegato')
    return h('div', { classe: 'imp-media imp-allegato' }, h('span', { classe: 'quiz-tag' }, icona('file', 's'), 'Allegato'),
      etichettato('Etichetta del pulsante', semplice(b.id, b.campo, 'Etichetta del pulsante')),
      conSrc(h('a', { classe: 'btn', target: '_blank', rel: 'noopener' }, 'Apri il file'), b, 'href'), sostituzione(b, 'il file'));
  if (b.tipo === 'separatore') return h('hr', { classe: 'imp-separatore' });
  if (b.tipo === 'collegamento') {
    const porta = h('p', { classe: 'imp-porta' });
    const agg = () => { porta.textContent = `Porta a: ${dove({ pagina: b.verso.pagina })}${leggi(b.verso.pagina, 'name')}. ${I.condizioneSalto(corrente, pagina, b.verso)}`; };
    agg();
    aggiornatori.push(agg);
    const scelta = h('select', { classe: 'menu-campo imp-salto', dati: { salto: b.id }, 'aria-label': 'Nuova destinazione del pulsante' }, vociPagine());
    scelta.value = b.verso.pagina;
    // Si cambia con un pulsante a parte: scrivendo in un menu chiuso il valore cambia a ogni lettera.
    const cambia = () => (scelta.value === b.verso.pagina ? avvisi.annuncia('Il pulsante porta già lì.')
      : operazione([{ op: 'pulsante-destinazione', id: b.id, destinazione: scelta.value }], () => foglio.querySelector(`[data-salto="${CSS.escape(b.id)}"]`)?.focus()));
    return h('div', { classe: 'imp-media imp-collegamento' }, h('span', { classe: 'quiz-tag' }, icona('file', 's'), 'Pulsante'),
      etichettato('Etichetta del pulsante', semplice(b.id, b.campo, 'Etichetta del pulsante')), porta,
      h('div', { classe: 'imp-azioni' }, scelta,
        h('button', { type: 'button', classe: 'btn piccolo imp-cambia-salto', onClick: cambia }, 'Cambia destinazione'),
        h('button', { type: 'button', classe: 'btn piccolo fantasma imp-vai', onClick: () => vaiAlPunto({ pagina: b.verso.pagina }) }, 'Vai a quella pagina')));
  }
  if (b.nome === 'audio') return h('div', { classe: 'imp-media' }, soloLettura('Audio', 'si cambia in Studio.'), notaAvanti(b.id));
  return soloLettura(`Oggetto «${b.nome}»`, 'il builder non lo riconosce: modificalo in Studio.');
}

// --- «Continua» di Rise non applicati e regole del corso (voci rule/* di origine.json) ---
// La scelta di chi forma sta col corso (origine.json, non nel Course): si salva subito, fuori da «Salva» e «Annulla».
const SCELTE = [['', 'Da decidere'], ['libera', 'Va bene: la pagina resta libera'], ['studio', 'La sistemo in Studio prima di consegnare']];
const continua = () => I.regole(dati.origine).filter((o) => o.rule === 'continue');
const qualeContinua = (o) => `${o.lesson}/${o.block}/${o.riseId}`;
const voceContinua = (k) => continua().find((o) => qualeContinua(o) === k);
const nomeContinua = (o) => (o.page && dove({ pagina: o.page }).replace(/: $/, '')) || `Lezione Rise ${o.lesson}`;
const mostraScelte = () => document.querySelectorAll('.imp-continua-scelta').forEach((x) => { x.value = voceContinua(x.dataset.continua)?.decisione ?? ''; });
function decidi(k, decisione) {
  return inCoda(async () => {
    const o = voceContinua(k);
    if (!o) return;
    try {
      const r = await chiedi(`${API}/decisioni`, json({ revisione: dati.revisione, lesson: o.lesson, block: o.block, riseId: o.riseId, prima: o.decisione ?? '', decisione }));
      dati.origine = r.origine;
    } catch (e) {
      if (e.stato !== 409) errore(`Scelta non salvata. ${e.message}`);
      else {
        const nuovo = await chiedi(API);
        if (nuovo.revisione !== dati.revisione) await conflitto();
        else { dati.origine = nuovo.origine; errore('La scelta su questo punto era cambiata in un\'altra scheda: ecco quella salvata.'); }
      }
    }
    mostraScelte();
  });
}
// Le scelte prima restavano nel browser: passano al corso una volta, senza toccare quelle che il corso ha già.
async function portaScelte() {
  const chiave = `scormcraft-continua:${id}`;
  let vecchie;
  try { vecchie = JSON.parse(localStorage.getItem(chiave)); } catch { return; }
  if (!vecchie) return;
  const mancano = () => continua().filter((o) => !o.decisione && vecchie[qualeContinua(o)]);
  for (const o of mancano()) await decidi(qualeContinua(o), vecchie[qualeContinua(o)]);
  if (!mancano().length) localStorage.removeItem(chiave);
}
function sceltaContinua(o) {
  const el = h('select', { classe: 'menu-campo imp-continua-scelta', dati: { continua: qualeContinua(o) }, 'aria-label': `Che cosa fare del «Continua»: ${nomeContinua(o)}, blocco ${o.block}` }, SCELTE.map(([v, t]) => h('option', { value: v }, t)));
  el.value = o.decisione ?? '';
  el.addEventListener('change', () => decidi(el.dataset.continua, el.value));
  return el;
}
// Il punto preciso: un riquadro in cima alla pagina dove Rise teneva chiuso «Continua».
const continuaQui = (pid) => continua().filter((o) => o.page === pid).map((o) => h('div', { classe: 'imp-continua', role: 'note' },
  h('p', null, h('strong', null, `«Continua» di Rise · blocco ${o.block} (${I.nomeRise(o.riseType)}). `), o.effect), sceltaContinua(o)));
const puntoContinua = (o, chiudi) => h('li', null, h('strong', null, `${nomeContinua(o)} · blocco Rise ${o.block} (${I.nomeRise(o.riseType)}). `), `${o.effect} ${o.choice} `,
  sceltaContinua(o), o.page && h('button', { type: 'button', classe: 'btn piccolo imp-vai', 'aria-label': `Vai alla pagina: ${nomeContinua(o)}`, onClick: () => { chiudi(); vaiAlPunto({ pagina: o.page }); } }, 'Vai alla pagina'));
// Le regole che l'importatore ha applicato: com'erano, come sono adesso, dove si cambiano.
function regoleApplicate(chiudi) {
  const NOMI_REGOLA = { tracking: 'Punteggio e registrazione', completion: 'Completamento', quiz: 'Quiz finale' };
  return I.regole(dati.origine).filter((o) => o.rule !== 'continue').map((o) => {
    const campoSuo = o.rule === 'completion' ? 'completamento' : 'punteggio';
    const adesso = o.rule === 'completion' ? I.completamentoInParole(corrente) : `punteggio minimo ${corrente.scoring?.passingScore ?? 0}%`;
    return h('li', null, h('strong', null, `${NOMI_REGOLA[o.rule] ?? o.rule}${o.lesson ? ` (lezione Rise ${o.lesson})` : ''}. `),
      `All'importazione: ${o.effect}${o.approximate ? ' È un\'approssimazione.' : ''} Adesso: ${adesso}. Dove si cambia: ${o.choice} `,
      chiudi && h('button', { type: 'button', classe: 'btn piccolo imp-regola-apri', onClick: () => { chiudi(); if (inProva) impostaModo(false); mostraPannello(true); pannello.vai('corso', campoSuo); } }, 'Apri l\'impostazione'));
  });
}

// --- cornice e comandi dei blocchi (stesse classi e nomi del builder) ---
const barraTipo = h('span', { classe: 'barra-tipo' });
const comando = (ic, nome, fai) => iconaBottone(ic, nome, () => fai(selezionata), ic === 'trash' ? 'elimina' : '');
const sposta = (uid, verso) => operazione([{ op: 'sposta', id: uid, verso }]);
const maniglia = iconaBottone('grip', 'Trascina per spostare il blocco', () => avvisi.annuncia('Trascina questo pulsante su un «+» per spostare il blocco lì. Con la tastiera: Alt+Su o Alt+Giù.'), 'imp-maniglia');
maniglia.draggable = true;
maniglia.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', selezionata); e.dataTransfer.effectAllowed = 'move'; app.classList.add('trascina'); });
maniglia.addEventListener('dragend', () => app.classList.remove('trascina'));
const bTrasforma = menu3('Trasforma in', () => Object.entries({ titolo: ['heading', 'Titolo'], paragrafo: ['text', 'Paragrafo'], elenco: ['list', 'Elenco'], avviso: ['callout', 'Avviso'] })
  .filter(([k]) => k !== TRASFORMA[unita.get(selezionata)?.tipo])
  .map(([k, [icn, testo]]) => ({ id: k, icn, testo, fai: () => operazione([{ op: 'trasforma', id: selezionata, in: k }]) })));
bTrasforma.classList.add('imp-trasforma');
bTrasforma.title = 'Trasforma in';
bTrasforma.replaceChildren(icona('swap', 's'), h('span', null, 'Trasforma'));
const barraBlocco = h('div', { classe: 'barra-blocco', role: 'toolbar', 'aria-label': 'Comandi del blocco' }, barraTipo, h('span', { classe: 'sep-v' }), maniglia, bTrasforma,
  comando('up', 'Sposta il blocco su', (u) => sposta(u, 'su')), comando('down', 'Sposta il blocco giù', (u) => sposta(u, 'giu')),
  comando('copy', 'Duplica il blocco', (u) => operazione([{ op: 'duplica', id: u }])),
  comando('trash', 'Elimina il blocco', (u) => operazione([{ op: 'elimina', id: u }], () => {})));

function seleziona(uid) {
  const u = unita.get(uid);
  if (!u) return;
  const cambia = uid !== selezionata || u.pagina !== paginaScelta;
  selezionata = uid;
  paginaScelta = u.pagina;
  bTrasforma.hidden = u.intera || !TRASFORMA[u.tipo];
  maniglia.hidden = u.intera;
  if (cambia) pannello.disegna();
  unita.forEach((x) => x.el.classList.toggle('selezionato', x === u));
  barraTipo.replaceChildren(icona(NOMI[u.tipo][1]), u.intera ? `Pagina · ${NOMI[u.tipo][0]}` : NOMI[u.tipo][0]);
  if (barraBlocco.parentElement !== u.el) u.el.prepend(barraBlocco);
}

function cornice(uid, tipo, pagina, contenutoEl, intera = false, dati = null) {
  const el = h('section', { classe: 'blocco imp-blocco', role: 'group', tabindex: '-1', 'aria-label': `Blocco ${NOMI[tipo][0]}`, dati: { unita: uid, tipo } }, contenutoEl);
  el.addEventListener('focusin', () => seleziona(uid));
  el.addEventListener('click', () => seleziona(uid));
  unita.set(uid, { el, pagina, tipo, intera, dati });
  return el;
}

function focalizza(uid) {
  const u = unita.get(uid);
  if (!u) return;
  seleziona(uid);
  (u.el.querySelector('.campo-testo') ?? u.el).focus({ preventScroll: true });
  u.el.scrollIntoView({ block: 'nearest' });
}

function piu(pagina, dopo, dove) {
  const zona = h('div', { classe: 'tra', dati: { pagina, dopo } }, h('button', { type: 'button', classe: 'piu', title: 'Aggiungi un blocco qui', 'aria-label': `Aggiungi un blocco: ${dove}`, onClick: (e) => apriLibreria(ctx, { indice: { pagina, dopo }, origine: e.currentTarget, dove }) }, icona('plus', 's')));
  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('sopra'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('sopra'));
  zona.addEventListener('drop', (e) => {
    e.preventDefault();
    app.classList.remove('trascina');
    const uid = e.dataTransfer.getData('text/plain');
    if (unita.has(uid) && uid !== dopo) operazione([{ op: 'sposta-a', id: uid, pagina, dopo }]);
  });
  return zona;
}

// --- pagina di presentazione: testi e immagini, nessun comando sulla struttura ---
function presentazione(p) {
  const immagine = (b, nome) => h('figure', { classe: 'imp-media', 'aria-label': nome }, conSrc(h('img', { classe: 'b-img imp-img', alt: nome }), b, 'src'), sostituzione(b, nome.toLowerCase()));
  return h('div', { classe: 'imp-presentazione' },
    etichettato('Immagine di copertina', p.sfondo ? immagine(p.sfondo, 'Immagine di copertina') : h('small', null, 'Questo corso non ha un\'immagine di copertina: la fascia è a tinta unita.')),
    etichettato('Titolo', bloccoTesto(p.titolo, null, p.id)),
    etichettato('Testo del pulsante di avvio', semplice(p.avvio.id, p.avvio.campo, 'Testo del pulsante di avvio', 'campo-riga', (v) => [[p.avvio.id, p.avvio.campo, v], [p.avvio.id, 'name', v.slice(0, 255)]])),
    p.logo && etichettato('Logo', immagine(p.logo, 'Logo')),
    p.testi.length > 0 && etichettato('Descrizione', h('div', null, p.testi.map((t) => bloccoTesto(t, null)))),
    p.righe.length > 0 && etichettato('Elenco delle lezioni', h('div', null, h('ul', { classe: 'imp-righe' }, p.righe.map((r) => h('li', null, r))),
      h('small', null, 'Segue i titoli delle lezioni: si cambiano nella lezione.'))));
}

// --- pagine ---
function quiz(p) {
  const d = p.domanda;
  const domanda = campoTesto({
    chiave: chiave(d.id, d.campo), etichetta: 'Domanda', classe: 'b-quiz-domanda', segnaposto: 'Scrivi la domanda', leggiValore: () => leggi(d.id, d.campo),
    scrivi: (v) => {
      const nome = leggi(p.id, 'name'); // il nome nel menu segue la domanda nata qui
      const lega = (nome === leggi(d.id, d.campo).slice(0, 255) || /^(Nuova domanda|New question)$/.test(nome)) && v.trim();
      imposta([[d.id, d.campo, v], ...(d.copia ? [[d.copia.id, d.copia.campo, I.aHtml([{ t: v }])]] : []), ...(lega ? [[p.id, 'name', v.slice(0, 255)]] : [])], `${d.id} domanda`);
    },
  });
  const gruppo = `quiz-${p.id}`;
  const righe = p.risposte.map((r, i) => {
    const n = `${i + 1} di ${p.risposte.length}`;
    const scelta = h('button', {
      type: 'button', classe: 'radio', role: p.multipla ? 'checkbox' : 'radio', 'aria-label': `Risposta corretta: risposta ${n}`, dati: { gruppo },
      onClick: () => {
        const ora = leggi(r.id, 'correct');
        if (!p.multipla && ora) return;
        if (ora && p.risposte.filter((x) => leggi(x.id, 'correct')).length === 1) return errore('Serve almeno una risposta corretta.');
        storia.chiudiGruppo();
        imposta(p.multipla ? [[r.id, 'correct', !ora]] : p.risposte.map((x) => [x.id, 'correct', x.id === r.id]));
        if (daRivedere(p)) avvisi.annuncia('Ricontrolla i commenti delle risposte');
      },
    }, h('span', { classe: 'radio-cerchio', 'aria-hidden': 'true' }, icona('check', 's')), h('span', { classe: 'radio-etichetta' }, 'Risposta corretta'));
    const riga = h('div', { classe: 'riga-voce', role: 'listitem' }, scelta, h('div', { classe: 'riga-contenuto' },
      semplice(r.id, r.testo, `Testo della risposta ${n}`, 'b-quiz-risposta'),
      commenti.get(r.id) && etichettato('Commento mostrato a chi sceglie questa risposta', campoTesto({
        etichetta: `Commento della risposta ${n}`, classe: 'campo-riga', leggiValore: () => leggi(r.id, commenti.get(r.id)),
        scrivi: (v) => imposta([[r.id, commenti.get(r.id), v]], `${r.id} commento`),
      }))),
    menu3(`Azioni della risposta ${n}`, () => [
      { id: 'su', icn: 'up', testo: 'Sposta su', abilitata: i > 0, fai: () => operazione([{ op: 'risposta-sposta', pagina: p.id, scelta: r.id, verso: 'su' }]) },
      { id: 'giu', icn: 'down', testo: 'Sposta giù', abilitata: i < p.risposte.length - 1, fai: () => operazione([{ op: 'risposta-sposta', pagina: p.id, scelta: r.id, verso: 'giu' }]) },
      { id: 'duplica', icn: 'copy', testo: 'Duplica', fai: () => operazione([{ op: 'risposta-aggiungi', pagina: p.id, da: r.id }]) },
    ]),
    iconaBottone('trash', `Elimina la risposta ${n}`, () => operazione([{ op: 'risposta-elimina', pagina: p.id, scelta: r.id }]), 'imp-togli-risposta'));
    const agg = () => { const si = leggi(r.id, 'correct'); scelta.setAttribute('aria-checked', String(si)); riga.classList.toggle('e-corretta', si); };
    agg();
    aggiornatori.push(agg);
    return riga;
  });
  const lista = h('div', { classe: 'voci b-quiz-voci', role: 'list' }, righe);
  const contenitore = h('div', p.multipla ? { role: 'group', 'aria-label': 'Risposte: segna quelle giuste' } : { role: 'radiogroup', 'aria-label': 'Risposte: scegli quella giusta' }, lista);
  if (!p.multipla) { const g = gruppoRadio(contenitore, () => [...contenitore.querySelectorAll('.radio')]); g.sincronizza(); aggiornatori.push(() => g.sincronizza()); }
  // L'avviso resta finché chi forma non dice di aver controllato: i testi non si riscrivono da soli.
  const controllati = () => {
    annota(p.id, { giuste: I.risposteGiuste(corrente, risposteDi(p)) });
    rivedi.hidden = true;
    contenitore.querySelector('.radio[aria-checked="true"]')?.focus();
    avvisi.annuncia('Commenti controllati.');
  };
  const svuota = () => {
    const pieni = risposteDi(p).filter((r) => r.feedback && leggi(r.id, r.feedback));
    annota(p.id, { ...appunti()[p.id], vecchi: I.commentiDi(corrente, pieni) });
    storia.chiudiGruppo();
    imposta(pieni.map((r) => [r.id, r.feedback, '']));
    contenitore.querySelector('[aria-label^="Commento della risposta"]')?.focus();
    avvisi.annuncia('Commenti delle risposte svuotati.', { azione: { etichetta: 'Annulla', fai: () => cronologia('annulla') } });
  };
  const rivedi = h('div', { classe: 'imp-avviso imp-commenti', role: 'group', 'aria-label': 'Commenti da controllare' },
    h('p', null, 'La risposta corretta è cambiata, i commenti sotto le risposte no: chi studia potrebbe leggere il contrario del risultato. Correggili qui sotto, poi conferma.'),
    h('div', { classe: 'imp-azioni' },
      h('button', { type: 'button', classe: 'btn piccolo imp-svuota-commenti', onClick: svuota }, 'Svuota i commenti delle risposte'),
      h('button', { type: 'button', classe: 'btn piccolo primario imp-commenti-ok', onClick: controllati }, 'Ho controllato i commenti')));
  const mostraRivedi = () => { rivedi.hidden = !daRivedere(p); };
  mostraRivedi();
  aggiornatori.push(mostraRivedi);
  return h('div', { classe: 'b-quiz' },
    h('span', { classe: 'quiz-tag' }, icona('quiz', 's'), p.multipla ? 'Quiz · più risposte giuste' : 'Quiz · una sola risposta giusta'),
    p.testi.map((t) => bloccoTesto(t, p.id, p.id)),
    domanda, rivedi, contenitore,
    h('div', { classe: 'voci-wrap' }, h('button', { type: 'button', classe: 'btn aggiungi-voce', onClick: () => operazione([{ op: 'risposta-aggiungi', pagina: p.id }]) }, icona('plus', 's'), 'Aggiungi risposta')),
    p.invia && etichettato('Testo del pulsante che invia la risposta', semplice(p.invia.id, p.invia.campo, 'Testo del pulsante di invio')),
    h('small', null, `${p.punti} punti, ${p.tentativi ? `${p.tentativi} tentativi` : 'tentativi illimitati'}. Si cambiano nel pannello Proprietà.`));
}

function interazione(p) {
  const nome = p.origine ? I.nomeRise(p.origine.type) : p.tipo === 'voci' ? 'Interazione a voci' : 'Immagine con punti';
  const cosa = p.tipo === 'voci' ? 'voci' : 'punti';
  const titolo = campoTesto({
    ...(p.testa && { chiave: chiave(p.testa.id, p.testa.campo, p.testa.k) }), etichetta: 'Titolo della pagina', classe: 'imp-titolo-pagina', segnaposto: 'Titolo della pagina',
    leggiValore: () => I.titoloDi(corrente, p.id),
    scrivi: (v) => imposta(I.titoloInterazione(corrente, p.id, v), `${p.id} titolo`),
  });
  // Un solo campo per tutti i pulsanti di chiusura dei punti.
  const chiusura = p.chiudi.length > 0 && campoTesto({
    chiave: chiave(p.chiudi[0].id, p.chiudi[0].campo), etichetta: 'Testo del pulsante di chiusura', classe: 'campo-riga', leggiValore: () => leggi(p.chiudi[0].id, p.chiudi[0].campo),
    scrivi: (v) => imposta(p.chiudi.map((c) => [c.id, c.campo, v]), `${p.id} chiudi`),
  });
  return h('div', { classe: 'imp-voci', role: 'group', 'aria-label': `${nome}: ${p.titolo}` },
    h('span', { classe: 'quiz-tag' }, icona('tabs', 's'), `${nome} · ${p.voci.length} ${cosa}`),
    titolo,
    p.blocchi.map((b) => blocco(b, p.id)),
    p.voci.map((v, i) => h('div', { classe: 'imp-voce', role: 'group', 'aria-label': `${i + 1} di ${p.voci.length}: ${v.titolo}` },
      h('div', { classe: 'imp-voce-testa' }, h('span', { classe: 'voce-numero', 'aria-hidden': 'true' }, String(i + 1)),
        campoTesto({
          chiave: chiave(v.id, 'name'), etichetta: `Titolo della voce ${i + 1} di ${p.voci.length}`, classe: 'imp-voce-titolo', segnaposto: 'Titolo della voce',
          leggiValore: () => leggi(v.id, 'name'), scrivi: (t) => imposta(I.titoloVoce(corrente, p.id, v.id, t), `${v.id} titolo`),
        }),
        p.tipo === 'voci' && menu3(`Azioni della voce ${i + 1}`, () => [
          { id: 'su', icn: 'up', testo: 'Sposta su', abilitata: i > 0, fai: () => operazione([{ op: 'voce-sposta', pagina: p.id, voce: v.id, verso: 'su' }]) },
          { id: 'giu', icn: 'down', testo: 'Sposta giù', abilitata: i < p.voci.length - 1, fai: () => operazione([{ op: 'voce-sposta', pagina: p.id, voce: v.id, verso: 'giu' }]) },
        ]),
        p.tipo === 'voci' && iconaBottone('trash', `Elimina la voce ${i + 1}`, () => operazione([{ op: 'voce-elimina', pagina: p.id, voce: v.id }]), 'imp-togli-voce')),
      v.blocchi.map((b) => blocco(b, p.id)))),
    p.tipo === 'voci' && h('div', { classe: 'voci-wrap' }, h('button', { type: 'button', classe: 'btn aggiungi-voce', onClick: () => operazione([{ op: 'voce-aggiungi', pagina: p.id }]) }, icona('plus', 's'), 'Aggiungi voce')),
    chiusura && etichettato('Testo del pulsante che chiude un punto', chiusura));
}

function paginaEl(p, n) {
  const qui = `pagina ${n}`;
  if (p.tipo === 'presentazione') return presentazione(p);
  if (p.tipo === 'risultati')
    return cornice(p.id, 'risultati', p.id, soloLettura('Pagina del punteggio del quiz finale', 'la compone il player con il risultato di chi studia; si cambia in Studio.'), true);
  if (p.tipo === 'sfondo')
    return [piu(p.id, '', `una pagina nuova prima della ${qui}`), cornice(p.id, 'sfondo', p.id, h('div', null, h('p', { classe: 'imp-nota' }, 'Testo sopra un\'immagine'), p.blocchi.map((b) => blocco(b, p.id))), true), piu(p.id, p.id, `una pagina nuova dopo la ${qui}`)];
  if (!p.componibile) {
    const corpo = p.tipo === 'quiz' ? quiz(p) : p.tipo === 'voci' || p.tipo === 'punti' ? interazione(p) : h('div', null, p.blocchi.map((b) => blocco(b, p.id)));
    return [piu(p.id, '', `una pagina nuova prima della ${qui}`), cornice(p.id, p.tipo, p.id, corpo, true), piu(p.id, p.id, `una pagina nuova dopo la ${qui}`)];
  }
  if (!p.blocchi.length) {
    return [cornice(p.id, 'gruppo', p.id, h('div', { classe: 'imp-vuota' }, h('p', null, 'Pagina vuota.'),
      h('button', { type: 'button', classe: 'btn primario', onClick: (e) => apriLibreria(ctx, { indice: { pagina: p.id, dopo: '' }, origine: e.currentTarget, dove: `Sarà il primo blocco della ${qui}.` }) }, icona('plus', 's'), 'Aggiungi blocco')), true)];
  }
  return [piu(p.id, '', `all'inizio della ${qui}`), p.blocchi.flatMap((b, i) => [
    cornice(b.id, b.tipo, p.id, blocco(b, b.id, p.id), false, b),
    piu(p.id, b.id, `nella ${qui}, dopo il blocco ${i + 1}`)])];
}

// Il colore di sfondo proprio della pagina, come si vedrà nel player.
function conSfondo(pid, contenutoEl) {
  const colore = corrente.scenes.flatMap((s) => s.slides).find((s) => s.id === pid)?.background?.color;
  if (!colore) return contenutoEl;
  const el = h('div', { classe: 'imp-sfondo' }, contenutoEl);
  el.style.backgroundColor = colore;
  return el;
}

const nuovaPagina = (pagina, dopo, testo) => h('button', { type: 'button', classe: 'btn piccolo imp-nuova-pagina', onClick: () => operazione([{ op: 'inserisci', tipo: 'pagina', pagina, dopo }]) }, icona('plus', 's'), testo);

function disegna() {
  vista = I.vista(corrente, dati.origine);
  const k = Math.max(0, vista.lezioni.findIndex((l) => l.id === lezioneId));
  const l = vista.lezioni[k];
  lezioneId = l.id;
  aggiornatori = [];
  registro.clear();
  unita.clear();
  const scorrimento = scorri.scrollTop;
  briciole.replaceChildren(h('span', { classe: 'bri' }, 'Corso importato'), h('span', { classe: 'sep', 'aria-hidden': 'true' }, '/'), h('b', { classe: 'bri' }, dati.nome));
  const lezioni = vista.lezioni.filter((x) => !x.presentazione);
  const voceIndice = (x) => {
    const nome = h('span');
    if (x.presentazione) nome.textContent = 'Pagina di presentazione';
    else {
      const agg = () => { nome.textContent = leggi(x.id, 'name'); };
      agg();
      aggiornatori.push(agg);
    }
    const voce = h('button', {
      type: 'button', classe: `lezione-voce${x.id === lezioneId ? ' corrente' : ''}${x.presentazione ? ' imp-voce-presentazione' : ''}`, dati: { lezione: x.id }, ...(x.id === lezioneId && { 'aria-current': 'page' }),
      onClick: () => { vaiLezione(x.id); foglio.querySelector('[contenteditable]')?.focus(); },
    }, icona(x.presentazione ? 'image' : 'file', 's'), nome);
    return h('li', { classe: 'imp-riga-lezione' }, voce, !x.presentazione && menu3(`Azioni della lezione ${lezioni.indexOf(x) + 1}`, () => azioniLezione(x.id)));
  };
  const prima = vista.lezioni.filter((x) => x.presentazione);
  const cerca = h('input', { type: 'search', classe: 'campo-input imp-cerca', 'aria-label': 'Vai a una lezione', placeholder: 'Cerca una lezione', value: filtro });
  const filtra = () => albero.querySelectorAll('.imp-lezioni > li').forEach((li) => { li.hidden = !li.textContent.toLowerCase().includes(filtro.toLowerCase()); });
  cerca.addEventListener('input', () => { filtro = cerca.value; filtra(); });
  cerca.addEventListener('keydown', (e) => { if (e.key === 'Enter') albero.querySelector('.imp-lezioni > li:not([hidden]) .lezione-voce')?.click(); });
  albero.replaceChildren(...(prima.length ? [h('ul', { classe: 'lezioni' }, prima.map(voceIndice)), h('h2', { classe: 'imp-indice-titolo' }, 'Corso')] : []), h('ul', { classe: 'lezioni imp-lezioni' }, lezioni.map(voceIndice)));
  indice.replaceChildren(cerca, albero,
    h('button', { type: 'button', classe: 'btn piccolo imp-nuova-lezione', onClick: () => opLezione('lezione-aggiungi', l.presentazione ? lezioni.at(-1).id : l.id) }, icona('plus', 's'), 'Nuova lezione'),
    h('button', { type: 'button', classe: 'btn piccolo fantasma imp-scorciatoie', onClick: () => apriScorciatoie() }, icona('info', 's'), 'Scorciatoie'));
  filtra();
  const pagine = l.presentazione
    ? [h('header', { classe: 'lezione-testa' }, h('span', { classe: 'kicker' }, 'Staccata dal corso'), h('h1', { classe: 'lezione-titolo' }, 'Pagina di presentazione')),
      ...l.pagine.map((p) => h('div', { classe: 'imp-pagina', dati: { pagina: p.id, tipo: p.tipo } }, paginaEl(p, 1)))]
    : [h('header', { classe: 'lezione-testa' }, h('span', { classe: 'kicker' }, `Lezione ${lezioni.indexOf(l) + 1} di ${lezioni.length}`),
      semplice(l.id, 'name', 'Titolo della lezione', 'lezione-titolo', (v) => I.titoloLezione(corrente, l.id, v, righe))),
    ...l.pagine.map((p, i) => h('div', { classe: 'imp-pagina', role: 'group', 'aria-label': `Pagina ${i + 1} di ${l.pagine.length}`, dati: { pagina: p.id, tipo: p.tipo } },
      h('div', { classe: 'imp-taglio' }, `Pagina ${i + 1}`), continuaQui(p.id), conSfondo(p.id, paginaEl(p, i + 1)))),
    h('div', { classe: 'imp-fine' }, nuovaPagina(l.pagine.at(-1).id, l.pagine.at(-1).id, 'Nuova pagina in fondo'),
      h('button', { type: 'button', classe: 'btn piccolo imp-usa-modello', onClick: () => apriModelli({
        pagina: l.pagine.at(-1).id, caricaFile, errore, annuncia: (t, o) => avvisi.annuncia(t, o), opera: (ops) => operazione(ops),
      }) }, icona('book', 's'), 'Usa un modello'))];
  foglio.replaceChildren(
    h('p', { classe: 'imp-avviso' }, l.presentazione
      ? 'La pagina che apre il corso: qui cambi testi e immagini. Non è una lezione, quindi non si sposta né si elimina. Niente è definitivo finché non premi Salva.'
      : 'Corso importato: clicca un testo per scriverci. Con «+» aggiungi blocchi; il blocco scelto si sposta, duplica o elimina dalla barra che compare sopra. Le impostazioni sono nel pannello Proprietà; «Anteprima» mostra il corso nel player. Niente è definitivo finché non premi Salva.'),
    ...pagine);
  menuAzioni.chiudi();
  if (unita.has(selezionata)) seleziona(selezionata); else { selezionata = null; barraBlocco.remove(); }
  scorri.scrollTop = scorrimento;
  aggiorna();
}

function vaiLezione(lid) {
  lezioneId = lid;
  selezionata = paginaScelta = null;
  app.classList.remove('indice-aperto');
  disegna();
  scorri.scrollTop = 0;
}
const opLezione = (op, lid, extra) => operazione([{ op, id: lid, ...extra }], (nuovo) => { vaiLezione(nuovo ?? lezioneId); albero.querySelector(`[data-lezione="${CSS.escape(lezioneId)}"]`)?.focus(); });
function azioniLezione(lid) {
  const lezioni = vista.lezioni.filter((x) => !x.presentazione), k = lezioni.findIndex((x) => x.id === lid);
  return [
    { id: 'rinomina', icn: 'pencil', testo: 'Rinomina', tasto: 'F2', fai: () => rinomina(lid) },
    { id: 'duplica', icn: 'copy', testo: 'Duplica', tasto: 'Ctrl+D', fai: () => opLezione('lezione-duplica', lid) },
    { id: 'su', icn: 'up', testo: 'Sposta su', tasto: 'Alt+Su', abilitata: k > 0, fai: () => opLezione('lezione-sposta', lid, { verso: 'su' }) },
    { id: 'giu', icn: 'down', testo: 'Sposta giù', tasto: 'Alt+Giù', abilitata: k < lezioni.length - 1, fai: () => opLezione('lezione-sposta', lid, { verso: 'giu' }) },
    { id: 'elimina', icn: 'trash', testo: 'Elimina', tasto: 'Canc', abilitata: lezioni.length > 1, fai: () => opLezione('lezione-elimina', lid) },
  ];
}
function rinomina(lid) { vaiLezione(lid); foglio.querySelector('.lezione-titolo')?.focus(); }

// --- anteprima col player ---
async function preparaProva({ pagina, libera }) {
  if (!(await primaSalva())) throw new Error('Salva per vedere l\'anteprima della versione di prima.');
  await coda;
  try {
    const r = await chiedi(`${API}/prova`, json({ revisione: dati.revisione, modifiche, pagina, libera }));
    return { ...r, quante: modifiche.length };
  } catch (e) { if (e.stato === 409) await conflitto(); throw e; }
}
// Dal resoconto dell'anteprima (o da un collegamento) al punto del foglio: blocco, campo o pagina.
function vaiAlPunto({ lezione, pagina, id: oid }) {
  if (inProva) impostaModo(false);
  const l = vista.lezioni.find((x) => x.id === lezione || x.pagine.some((p) => p.id === pagina));
  if (l && l.id !== lezioneId) vaiLezione(l.id);
  const campoSuo = oid && foglio.querySelector(`[data-chiave^="${CSS.escape(`${oid} `)}"]`);
  const uid = unita.has(oid) ? oid : unita.has(pagina) ? pagina : [...unita].find(([, u]) => u.pagina === pagina)?.[0];
  if (campoSuo) { campoSuo.focus(); campoSuo.scrollIntoView({ block: 'center' }); } else if (uid) focalizza(uid);
  else foglio.querySelector(`.imp-pagina[data-pagina="${CSS.escape(pagina ?? '')}"] :is([contenteditable], button)`)?.focus();
}
// Il nome che si legge: «Lezione 2, pagina 3».
function dove({ lezione, pagina }) {
  const lezioni = vista.lezioni.filter((x) => !x.presentazione);
  const i = lezioni.findIndex((x) => x.id === lezione || x.pagine.some((p) => p.id === pagina));
  const n = i < 0 ? -1 : lezioni[i].pagine.findIndex((p) => p.id === pagina);
  return i < 0 ? '' : `Lezione ${i + 1}${n < 0 ? '' : `, pagina ${n + 1}`}: `;
}
// La pagina su cui si sta lavorando; altrimenti la prima che si vede.
function paginaCorrente() {
  const scelta = paginaScelta && foglio.querySelector(`.imp-pagina[data-pagina="${CSS.escape(paginaScelta)}"]`);
  const alta = scorri.getBoundingClientRect().top;
  return (scelta ?? [...foglio.querySelectorAll('.imp-pagina')].find((el) => el.getBoundingClientRect().bottom > alta + 80))?.dataset.pagina ?? null;
}
function impostaModo(anteprimaSi) {
  const pagina = anteprimaSi && !inProva ? paginaCorrente() : null;
  bottoniModo.forEach((b, i) => { const si = (i === 1) === anteprimaSi; b.setAttribute('aria-checked', String(si)); b.classList.toggle('on', si); });
  gruppoModi.sincronizza(); // la sosta di Tab sta sul modo scelto, anche arrivando con Maiusc+Tab
  if (anteprimaSi === inProva) return;
  inProva = anteprimaSi;
  menuAzioni.chiudi();
  app.classList.toggle('in-prova', inProva);
  scorri.hidden = inProva;
  if (inProva) prova.apri(pagina); else prova.chiudi();
}

// Righe dell'elenco lezioni e campi dei commenti cambiano con la struttura (lezioni nuove o spostate, altra lingua).
function rileggi() {
  righe = new Map([...righe, ...I.righeLezioni(corrente)]);
  const domande = I.vista(corrente).lezioni.flatMap((l) => l.pagine).filter((p) => p.risposte), noti = appunti();
  for (const p of domande) {
    for (const r of p.risposte) commenti.set(r.id, r.feedback ?? commenti.get(r.id));
    // La prima volta che si vede una domanda con commenti, sono quelli per le risposte corrette di adesso.
    if (!noti[p.id] && I.commentiDi(corrente, risposteDi(p)).length) annota(p.id, { giuste: I.risposteGiuste(corrente, risposteDi(p)) });
  }
}

// La risposta del ponte (GET o recupero) diventa il corso aperto, senza modifiche.
function adotta(risposta) {
  dati = risposta;
  revBase = risposta.revisione;
  base = disco = risposta.corso;
  corrente = structuredClone(base);
  appoggio = null;
  modifiche = [];
  sigillo = 0;
  rileggi();
}
function carica(risposta) {
  righe = new Map();
  commenti = new Map();
  adotta(risposta);
  storia.reimposta(passo());
  disegna();
}

// Salvataggi sul disco del ponte: restano anche dopo aver chiuso il browser.
function versioni() {
  const scegli = async (versione) => {
    chiudi();
    await coda;
    try {
      const r = await chiedi(`${API}/recupera`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revisione: dati.revisione, versione }) });
      adotta(r);
      registra(); // «Annulla» riporta a com'era
      tentato = false;
      disegna();
      avvisi.annuncia('Salvataggio precedente rimesso e già salvato. Con Annulla torni a com\'era.', { azione: { etichetta: 'Annulla', fai: () => cronologia('annulla') } });
    } catch (e) { if (e.stato === 409) await conflitto(); else errore(`Non ho cambiato niente. ${e.message}`); }
  };
  const n = modifiche.length;
  const { chiudi } = apriDialogo({ titolo: 'Salvataggi precedenti', corpo: h('div', { classe: 'imp-corpo' },
    h('p', null, 'Ogni volta che salvi, il corso di prima viene tenuto da parte (gli ultimi 20). Rimetterne uno lo salva subito; quello di adesso entra in questo elenco.'),
    n > 0 && h('p', { classe: 'imp-nota' }, `Hai ${n} modifiche non salvate: non entrano nel salvataggio, le ritrovi con Annulla finché la scheda resta aperta.`),
    h('ul', { classe: 'imp-elenco' }, dati.versioni.map((v) => {
      const quando = new Date(v.sostituita * 1000).toLocaleString('it-IT');
      return h('li', null, h('span', null, `Com'era fino al ${quando} `), h('button', { type: 'button', classe: 'btn piccolo imp-rimetti', 'aria-label': `Rimetti il corso com'era fino al ${quando}`, onClick: () => scegli(v.revisione) }, 'Rimetti'));
    }))) });
}

// --- salvataggio ed esportazione ---
const json = (corpo) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
// Dopo «Annulla» oltre un salvataggio: il disco torna alla versione di `base` col recupero del ponte, che rifiuta (409)
// se un'altra scheda ha salvato nel frattempo.
async function tornaAllaBase() {
  if (JSON.stringify(base) !== JSON.stringify(disco)) {
    const r = await chiedi(`${API}/recupera`, json({ revisione: dati.revisione, versione: revBase }));
    Object.assign(dati, { revisione: r.revisione, versioni: r.versioni });
    disco = r.corso;
  }
  revBase = dati.revisione;
}

function salva() {
  if (salvataggio) return salvataggio;
  salvataggio = (async () => {
    await coda;
    const inviate = modifiche.slice(), torna = indietro();
    if (!inviate.length && !torna) return true;
    const [primo, ...altri] = I.vuoti(corrente, base, dati.origine);
    if (primo) {
      tentato = true;
      if (lezioneId !== primo.lezioneId) { lezioneId = primo.lezioneId; disegna(); } else aggiorna();
      errore(`Non salvato. ${primo.messaggio}${altri.length ? ` (altri campi vuoti: ${altri.length})` : ''}`);
      foglio.querySelector(`[data-chiave="${CSS.escape(chiave(primo.id, primo.campo, primo.k))}"]`)?.focus();
      return false;
    }
    sigillo = inviate.length;
    segnaStato();
    let rimessa = false;
    try {
      if (torna) { await tornaAllaBase(); rimessa = inviate.length > 0; }
      let avviso;
      if (inviate.length) {
        const r = await chiedi(`${API}/modifiche`, json({ revisione: dati.revisione, modifiche: inviate }));
        Object.assign(dati, { revisione: r.revisione, versioni: r.versioni });
        base = disco = r.corso;
        revBase = r.revisione;
        // Ciò che si è scritto mentre si salvava resta da salvare, rispetto al corso appena scritto.
        modifiche = modifiche.slice(inviate.length);
        if (strutturale(modifiche)) appoggio = { corso: structuredClone(corrente) };
        else { appoggio = null; corrente = I.applica(base, modifiche); }
        sigillo = modifiche.length;
        avviso = r.esiti.find((e) => e.i === undefined && e.avviso)?.avviso;
      }
      tentato = false;
      storia.sostituisci(passo()); // la cronologia resta: «Annulla» torna anche a prima di questo salvataggio
      aggiorna();
      avvisi.annuncia(avviso ?? 'Salvato.');
      return true;
    } catch (e) {
      sigillo = modifiche.length;
      if (e.stato === 409) await conflitto(); else errore(`Non salvato. ${rimessa ? 'La versione di prima è già sul disco, le modifiche fatte dopo no. ' : ''}${e.message}`);
      return false;
    }
  })().finally(() => { salvataggio = null; segnaStato(); });
  coda = salvataggio.then(() => {}, () => {}); // le operazioni chieste intanto partono dal corso appena salvato
  return salvataggio;
}

// Il corso è cambiato altrove: si rilegge e si riapplica solo ciò che ci sta ancora. Il lavoro altrui non si riporta indietro.
async function conflitto() {
  const mie = modifiche.slice(), eraIndietro = indietro();
  let nuovo, prova;
  try {
    nuovo = await chiedi(API);
    prova = await chiedi(`${API}/anteprima`, json({ revisione: nuovo.revisione, modifiche: mie }));
  } catch (e) { return errore(`Non salvato. ${e.message}`); }
  const perse = new Map(prova.esiti.filter((e) => e.errore).map((e) => [mie[e.i], e.errore]));
  const spaiate = I.scelteSpaiate(prova.corso, mie.filter((m) => !perse.has(m)));
  if (spaiate.length) {
    for (const m of spaiate) perse.set(m, 'risposta corretta');
    try { prova = await chiedi(`${API}/anteprima`, json({ revisione: nuovo.revisione, modifiche: mie.filter((m) => !perse.has(m)) })); } catch (e) { return errore(`Non salvato. ${e.message}`); }
  }
  carica(nuovo);
  modifiche = mie.filter((m) => !perse.has(m));
  corrente = prova.corso;
  appoggio = { corso: structuredClone(corrente) };
  sigillo = modifiche.length;
  registra();
  disegna();
  apriDialogo({
    titolo: 'Il corso è cambiato altrove', corpo: h('div', { classe: 'imp-corpo' },
      h('p', null, `Niente è stato salvato. Ho ricaricato il corso: ${modifiche.length} modifiche restano da salvare (premi Salva).`),
      eraIndietro ? h('p', null, 'Non ho rimesso la versione di prima, per non cancellare il lavoro salvato altrove: la trovi in «Salvataggi precedenti».') : null,
      perse.size ? h('p', null, 'Queste non si possono applicare:') : null,
      // Lo stesso testo scritto in più posti (domanda, nome della pagina) si dice una volta.
      h('ul', null, [...new Set([...perse].map(([m, perche]) => (m.op ? perche : typeof m.dopo === 'string' ? I.leggibile(m.dopo) : m.dopo === null ? 'sottotitoli tolti' : 'risposta corretta')))].map((t) => h('li', null, t)))),
  });
}

// Pagine senza blocchi (una lezione appena creata): nel corso esportato sarebbero bianche.
const pagineVuote = () => vista.lezioni.filter((l) => !l.presentazione).flatMap((l, i) => l.pagine
  .flatMap((p, k) => (p.componibile && !p.blocchi.length ? [{ l, id: p.id, dove: `lezione ${i + 1}, pagina ${k + 1}` }] : [])));
// Una lezione fatta solo di pagine vuote se ne va intera; il corso ne tiene sempre almeno una.
function togliVuote(vuote) {
  let lezioni = vista.lezioni.filter((l) => !l.presentazione).length;
  return [...new Set(vuote.map((v) => v.l))].flatMap((l) => {
    const sue = vuote.filter((v) => v.l === l), tutta = sue.length === l.pagine.length;
    if (tutta && lezioni > 1) { lezioni--; return [{ op: 'lezione-elimina', id: l.id }]; }
    return sue.slice(tutta ? 1 : 0).map((v) => ({ op: 'elimina', id: v.id }));
  });
}
function avvisaVuote(vuote) {
  const ops = togliVuote(vuote);
  const scelta = (testo, classe, fai) => h('button', { type: 'button', classe, onClick: () => { dialogo.chiudi(); fai(); } }, testo);
  const togli = ops.length > 0 && scelta('Toglile ed esporta', 'btn primario imp-togli-vuote', async () => { await operazione(ops, () => {}); if (!pagineVuote().length) esporta(); });
  const comunque = scelta('Esporta comunque', 'btn imp-esporta-comunque', () => esporta(true));
  const dialogo = apriDialogo({ titolo: 'Ci sono pagine vuote', corpo: h('div', { classe: 'imp-corpo' },
    h('p', null, `Chi studia le vedrebbe bianche: ${vuote.map((v) => v.dove).join('; ')}.`),
    h('div', { classe: 'imp-azioni' }, comunque, togli)), daFocalizzare: togli || comunque });
}

// Le domande i cui commenti aspettano un controllo, con il salto al punto quando si è ancora nel corso.
const commentiAperti = () => vista.lezioni.filter((l) => !l.presentazione)
  .flatMap((l, i) => l.pagine.flatMap((p, k) => (p.risposte && daRivedere(p) ? [{ id: p.id, dove: `Lezione ${i + 1}, pagina ${k + 1}: ${leggi(p.id, 'name')}` }] : [])));
function elencoCommenti(chiudi) {
  const aperti = commentiAperti();
  return aperti.length > 0 && [h('h3', null, 'Commenti delle risposte da controllare'), h('ul', { classe: 'imp-scelte imp-commenti-aperti' }, aperti.map((c) => h('li', null, `${c.dove}. `,
    chiudi && h('button', { type: 'button', classe: 'btn piccolo imp-vai', onClick: () => { chiudi(); vaiAlPunto({ pagina: c.id }); } }, 'Vai al punto'))))];
}

function chiediPrima() {
  let chiudi;
  const scelte = continua().some((o) => !o.decisione), aperti = commentiAperti().length > 0;
  const indietroB = h('button', { type: 'button', classe: 'btn' }, 'Torna al corso');
  const avanti = h('button', { type: 'button', classe: 'btn primario imp-esporta-scelte' }, aperti ? 'Esporta comunque' : 'Esporta con queste scelte');
  const titolo = !scelte ? 'Prima di esportare: i commenti delle risposte' : aperti ? 'Prima di esportare' : 'Prima di esportare: i «Continua» di Rise';
  ({ chiudi } = apriDialogo({ titolo, classe: 'imp-largo', daFocalizzare: indietroB, corpo: h('div', { classe: 'imp-corpo' },
    scelte && [h('p', null, 'In questi punti Rise faceva aspettare e il corso importato no. Decidi per ciascuno; ciò che lasci «Da decidere» resta segnato nel riepilogo.'),
      h('ul', { classe: 'imp-regole' }, continua().map((o) => puntoContinua(o, () => chiudi())))],
    elencoCommenti(() => chiudi()),
    h('div', { classe: 'imp-azioni' }, indietroB, avanti)) }));
  indietroB.addEventListener('click', () => chiudi());
  avanti.addEventListener('click', () => { chiudi(); esporta(true, true); });
}
// Ciò che il pacchetto si porta dietro, detto nella finestra «Pacchetto pronto».
function riepilogoEsportazione() {
  const punti = continua(), applicate = regoleApplicate();
  return [
    punti.length > 0 && [h('h3', null, '«Continua» di Rise non applicati'), h('ul', { classe: 'imp-scelte' }, punti.map((o) => h('li', null, `${nomeContinua(o)}, blocco ${o.block}: ${SCELTE.find(([v]) => v === (o.decisione ?? ''))?.[1] ?? o.decisione}`)))],
    applicate.length > 0 && [h('h3', null, 'Regole del corso'), h('ul', { classe: 'imp-regole' }, applicate)],
    elencoCommenti(),
  ];
}

async function esporta(conVuote, decise) {
  await coda;
  if (daSalvare() && !(await salva())) return;
  const vuote = conVuote ? [] : pagineVuote();
  if (vuote.length) return avvisaVuote(vuote);
  if (!decise && (continua().some((o) => !o.decisione) || commentiAperti().length)) return chiediPrima();
  bEsporta.disabled = true;
  avvisi.annuncia('Esportazione SCORM 1.2 in corso…', { durata: 60000 });
  try {
    const r = await chiedi(`${API}/esporta`, { method: 'POST' });
    // Il ponte esporta ciò che è sul disco: se un'altra scheda ha salvato, non è il corso che si vede qui.
    if ((await chiedi(API)).revisione !== dati.revisione) { avvisi.chiudi(); bEsporta.disabled = false; return conflitto(); }
    const href = `${API}/esporta/${r.file}`;
    const a = h('a', { href, download: r.file, classe: 'btn primario', id: 'imp-scarica' }, `Scarica ${r.file}`);
    avvisi.chiudi();
    // Disattivato durante l'attesa, «Esporta» ha perso il fuoco: glielo si rende prima, così la finestra chiusa torna lì.
    bEsporta.disabled = false;
    bEsporta.focus();
    apriDialogo({ titolo: 'Pacchetto pronto', corpo: h('div', { classe: 'imp-corpo', tabindex: '0' }, h('p', null, 'Pacchetto SCORM 1.2 pronto da caricare nell\'LMS.'), a, riepilogoEsportazione()), daFocalizzare: a });
  } catch (e) { errore(`Esportazione non riuscita. ${e.message}`); }
  bEsporta.disabled = false;
}

function riepilogo() {
  const righe = I.riepilogo(dati.origine);
  const tabella = righe.length ? h('table', { classe: 'imp-tabella' },
    h('thead', null, h('tr', null, ['Lezione', 'Blocco Rise', 'Tipo', 'Stato', 'Che cosa puoi fare'].map((t) => h('th', { scope: 'col' }, t)))),
    h('tbody', null, righe.map((r) => h('tr', { dati: { stato: r.stato } }, [r.lezione, r.blocco, r.tipo, r.stato, r.testo].map((t) => h('td', null, String(t)))))))
    : h('p', null, 'Questo pacchetto non ha l\'elenco dei blocchi originali (non è un export Rise).');
  const conta = righe.reduce((m, r) => m.set(r.stato, (m.get(r.stato) ?? 0) + 1), new Map());
  // Ciò che nel builder si vede ma non si tocca, o si tocca perdendo qualcosa, pagina per pagina.
  const fissi = vista.lezioni.filter((l) => !l.presentazione).flatMap((l, i) => l.pagine.flatMap((p, k) => {
    const blocchi = [...(p.testi ?? []), ...(p.blocchi ?? []), ...(p.voci ?? []).flatMap((v) => v.blocchi)].flatMap(I.foglie);
    const n = blocchi.filter((b) => b.tipo === 'sconosciuto').length, m = blocchi.filter((b) => b.parti?.some((x) => !x.eco && !x.frammenti)).length;
    const dove = `Lezione ${i + 1}, pagina ${k + 1}`;
    return [...(n ? [`${dove}: ${n} oggetti che il builder non riconosce (sola lettura).`] : []), ...(m ? [`${dove}: ${m} testi con formattazione che si perde modificandoli (il builder avvisa prima).`] : [])];
  }));
  let chiudi;
  const chiudiQuesto = () => chiudi();
  const daDecidere = continua(), applicate = regoleApplicate(chiudiQuesto);
  ({ chiudi } = apriDialogo({
    titolo: 'Riepilogo importazione', classe: 'imp-largo', corpo: h('div', { classe: 'imp-corpo', tabindex: '0' },
      h('p', null, `Lingua del corso: ${dati.lingua}`),
      daDecidere.length > 0 && [h('h3', null, `«Continua» di Rise non applicati (${daDecidere.length})`), h('ul', { classe: 'imp-regole' }, daDecidere.map((o) => puntoContinua(o, chiudiQuesto)))],
      applicate.length > 0 && [h('h3', null, 'Regole applicate'), h('ul', { classe: 'imp-regole' }, applicate)],
      h('p', null, [...conta].map(([s, n]) => `${s}: ${n}`).join(' · ')),
      h('p', null, 'In generale: la pagina che scorre di Rise è diventata una serie di pagine (se ci aggiungi blocchi, una pagina scorre); animazioni e sfondi dei blocchi non ci sono. Punti e tentativi si cambiano nel pannello Proprietà, la posizione dei punti sulle immagini in Studio.'),
      tabella,
      h('h3', null, 'Da sapere nel builder'), h('ul', null, (fissi.length ? fissi : ['Tutti i testi si modificano senza perdite.']).map((t) => h('li', null, t))),
      h('h3', null, 'Note dell\'importatore'), h('ul', null, dati.note.map((t) => h('li', null, t)))),
  }));
}

foglio.addEventListener('focusin', scegliPagina);
foglio.addEventListener('click', scegliPagina);
function scegliPagina(e) {
  const pid = e.target.closest?.('.imp-pagina')?.dataset.pagina;
  if (!pid || pid === paginaScelta) return;
  paginaScelta = pid;
  if (unita.get(selezionata)?.pagina !== pid) { selezionata = null; unita.forEach((x) => x.el.classList.remove('selezionato')); barraBlocco.remove(); }
  pannello.disegna();
}

// Le scorciatoie del builder (finestra «Scorciatoie»).
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (ctrl && e.altKey && (e.code === 'KeyP' || e.code === 'KeyT')) {
    e.preventDefault();
    if (e.code === 'KeyP') impostaModo(!inProva); else apriTema(contestoPannello);
    return;
  }
  if (ctrl && !e.altKey && k === 's') { e.preventDefault(); salva(); return; }
  if (inProva) return;
  const riga = e.target.closest?.('.lezione-voce[data-lezione]:not(.imp-voce-presentazione)');
  if (riga) {
    const lid = riga.dataset.lezione;
    const voce = e.key === 'F2' ? 'rinomina' : ctrl && k === 'd' ? 'duplica' : e.altKey && e.key === 'ArrowUp' ? 'su' : e.altKey && e.key === 'ArrowDown' ? 'giu' : e.key === 'Delete' ? 'elimina' : null;
    const azione = voce && azioniLezione(lid).find((a) => a.id === voce);
    if (azione) { e.preventDefault(); if (azione.abilitata !== false) azione.fai(); }
    if (azione) return;
  }
  const scelto = unita.get(selezionata), cornici = [...foglio.querySelectorAll('.imp-blocco')], sulBlocco = e.target.classList?.contains('imp-blocco');
  if (e.altKey && !ctrl && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && scelto) { e.preventDefault(); sposta(selezionata, e.key === 'ArrowUp' ? 'su' : 'giu'); return; }
  if (e.altKey && e.key === 'Enter') { e.preventDefault(); mostraPannello(true); pannello.el.querySelector('.pannello-corpo :is(input, select, textarea, button)')?.focus(); return; }
  if (sulBlocco && !e.altKey) {
    const i = cornici.indexOf(e.target), meta = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: cornici.length - 1 }[e.key];
    if (meta !== undefined && !ctrl) { e.preventDefault(); focalizzaCornice(cornici[meta]); return; }
    if (e.key === 'Enter') { e.preventDefault(); e.target.querySelector('.campo-testo, input, button:not(.barra-blocco button)')?.focus(); return; }
    if (e.key === 'Delete' || (ctrl && e.key === 'Backspace')) { e.preventDefault(); operazione([{ op: 'elimina', id: selezionata }], () => {}); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.target.blur(); selezionata = null; e.target.classList.remove('selezionato'); barraBlocco.remove(); pannello.disegna(); return; }
  } else if (e.key === 'Escape' && !e.defaultPrevented) { e.target.closest?.('.imp-blocco')?.focus(); return; }
  if (!ctrl || e.altKey) return;
  if (k === 'z' || k === 'y') { if (e.target.closest?.('.pannello input, .pannello textarea')) return; e.preventDefault(); cronologia(k === 'y' || e.shiftKey ? 'ripristina' : 'annulla'); }
  else if (k === 'd' && scelto) { e.preventDefault(); operazione([{ op: 'duplica', id: selezionata }]); }
  else if (k === 'k' && getSelection().isCollapsed) { e.preventDefault(); app.classList.add('indice-aperto'); indice.querySelector('.imp-cerca')?.focus(); }
  else if (e.key === '/' && scelto) { e.preventDefault(); apriLibreria(ctx, { indice: { pagina: scelto.pagina, dopo: selezionata }, origine: e.target, dove: 'Sarà aggiunto dopo il blocco scelto.' }); }
});
const focalizzaCornice = (el) => { if (!el) return; seleziona(el.dataset.unita); el.focus(); el.scrollIntoView({ block: 'nearest' }); };
addEventListener('beforeunload', (e) => { if (daSalvare()) e.preventDefault(); });
document.title = 'ScormCraft · Corso importato';
impostaModo(false);
mostraPannello(innerWidth >= 1100);

try { carica(await chiedi(API)); } catch (e) {
  foglio.replaceChildren(h('p', { classe: 'imp-avviso', role: 'alert' }, `Non riesco ad aprire il corso. ${e.message}`), bottone('Importa corso', 'primario', () => apriImporta()));
}
if (dati) portaScelte();

// Solo per le prove: stato in lettura.
window.__importato = { stato: () => ({ modifiche: modifiche.slice(), revisione: dati?.revisione, vista, corso: corrente }) };
