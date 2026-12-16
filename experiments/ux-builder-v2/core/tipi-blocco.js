// Registro dei tipi di blocco: unica fonte di verita su campi, voci, validazione e valori di partenza.
import { nuovoId } from './id.js';
import { svgSegnaposto } from './segnaposto.js';
import { eTestoRicco, normalizza, testoSemplice } from './testo-ricco.js';

export const CATEGORIE = [
  { id: 'testo', nome: 'Testo' },
  { id: 'media', nome: 'Immagini e video' },
  { id: 'interattivi', nome: 'Interazioni' },
  { id: 'verifica', nome: 'Verifica' },
  { id: 'struttura', nome: 'Struttura' },
];

// Specifiche dei campi. `tipo` e anche il tipo di controllo per il pannello: testo | testoRicco | scelta | interruttore | numero.
// `pannello: true` = si modifica dal pannello proprieta (non scrivendo nella pagina); `impostazione: true` = non e contenuto
// (si perde cambiando tipo, non entra nella ricerca); `effetto` = cosa cambia nel rendering (documentazione verificata dai test).
const testo = (etichetta, suggerimento, richiesto = false) => ({ tipo: 'testo', etichetta, suggerimento, richiesto });
const testoRicco = (etichetta, suggerimento, richiesto = false) => ({ tipo: 'testoRicco', etichetta, suggerimento, richiesto });
const sorgente = (etichetta = 'Immagine') => ({ ...testo(etichetta, ''), media: true, pannello: true, indirizzo: 'immagine', effetto: 'Indirizzo dell\'immagine mostrata', erroreValore: 'Indirizzo non ammesso: usa http, https, data:image oppure un percorso relativo' });
const nelPannello = (spec, effetto) => ({ ...spec, pannello: true, effetto });
// `impost`: impostazione che non ha un posto negli altri tipi (si dichiara tra le perdite se cambia tipo)
const scelta = (etichetta, valori, predefinito, effetto, impost = false) => ({ tipo: 'scelta', etichetta, valori, predefinito, pannello: true, effetto, ...(impost && { impostazione: true }) });
const interruttore = (etichetta, effetto, predefinito = false) => ({ tipo: 'interruttore', etichetta, predefinito, pannello: true, impostazione: true, effetto });
const numero = (etichetta, min, max, predefinito, effetto) => ({ tipo: 'numero', etichetta, min, max, predefinito, pannello: true, impostazione: true, effetto });
const impostazione = (spec) => ({ ...spec, impostazione: true });

// Indirizzi di immagini e video: http/https, `data:image/` (solo immagini), `demo:` (solo video, il player lo disegna) o percorsi relativi (solo immagini:
// un video senza schema non avrebbe nessun link da aprire, quindi si rifiuta con lo stesso messaggio "usa http o https").
// Mai javascript:, vbscript:, file:, //host o caratteri di controllo (i browser li ignorano dentro lo schema: "java\nscript:").
const SCHEMI = { immagine: ['http', 'https'], video: ['http', 'https', 'demo'] };
export function indirizzoAmmesso(v, uso) {
  const s = v.trim();
  if (s === '') return true;
  if (/[\u0000-\u001f\u007f]/.test(s) || /^[\\/]{2}/.test(s)) return false;
  const schema = /^([a-z][a-z0-9+.-]*):/i.exec(s)?.[1].toLowerCase();
  if (!schema) return uso !== 'video'; // percorso relativo
  if (schema === 'data') return uso === 'immagine' && /^data:image\//i.test(s);
  return SCHEMI[uso].includes(schema);
}
// Messaggio per un valore rifiutato (i campi con un indirizzo ne hanno uno specifico).
export const erroreValore = (spec, campo) => spec.erroreValore ?? `Valore non valido per "${campo}"`;

export function valoreValido(spec, v) {
  switch (spec.tipo) {
    case 'scelta': return spec.valori.includes(v);
    case 'interruttore': return typeof v === 'boolean';
    case 'numero': return Number.isInteger(v) && v >= spec.min && v <= spec.max;
    case 'testoRicco': return eTestoRicco(v);
    default: return typeof v === 'string' && (!spec.indirizzo || indirizzoAmmesso(v, spec.indirizzo));
  }
}
// Il valore da memorizzare: i testi ricchi in forma canonica, il resto invariato.
export const valoreCanonico = (spec, v) => (spec.tipo === 'testoRicco' ? normalizza(v) : v);
const eTesto = (spec) => spec.tipo === 'testo' || spec.tipo === 'testoRicco';

// Chiavi non dichiarate dal registro = JSON alterato: si rifiutano (un campo estraneo con un tipo sbagliato bloccherebbe i comandi).
function controllaChiavi(oggetto, ammesse, prefisso, errori) {
  for (const k of Object.keys(oggetto)) if (!ammesse.includes(k)) errori.push(`${prefisso}Campo non previsto: "${k}"`);
}

function controllaCampi(campi, oggetto, prefisso, errori, avvisi) {
  for (const [nome, spec] of Object.entries(campi)) {
    const v = oggetto[nome];
    if (!valoreValido(spec, v)) errori.push(`${prefisso}Campo "${nome}" non valido`);
    else if (spec.richiesto && testoSemplice(v).trim() === '') avvisi.push(`${prefisso}${spec.avvisoMancante ?? `${spec.etichetta}: da completare`}`);
  }
}

const ALT_MANCANTE = { avvisoMancante: 'Manca il testo alternativo: chi non vede l\'immagine non sapra cosa mostra' };

function definisci(d) {
  const { campi, voci = null } = d;
  // Valori di partenza dei campi: `predefinito` del registro, '' per i testi; `iniziale()` aggiunge il resto (immagini, voci).
  const partenza = () => ({
    ...Object.fromEntries(Object.entries(campi).map(([n, s]) => [n, s.predefinito ?? ''])), ...d.iniziale(),
  });
  const base = partenza();
  const pannello = Object.freeze(Object.entries(campi).filter(([, s]) => s.pannello).map(([nome, s]) => Object.freeze({ nome, ...s, predefinito: base[nome] })));
  return {
    voci,
    gruppi: [],
    parole: [],
    ...d,
    campi,
    testoPrincipale: (b) => testoSemplice(d.testoPrincipale(b)),
    pannello,
    // Blocco nuovo con id unico. `sovrascritture` serve a modelli e demo; i campi non ammessi sono un errore di programma.
    crea(sov = {}) {
      for (const k of Object.keys(sov)) {
        if (k !== 'id' && k !== 'voci' && !Object.hasOwn(campi, k)) throw new Error(`Campo non ammesso per ${d.id}: ${k}`);
      }
      const blocco = { id: nuovoId('b'), tipo: d.id, ...partenza(), ...sov, tipo: d.id };
      for (const [n, s] of Object.entries(campi)) if (s.tipo === 'testoRicco' && eTestoRicco(blocco[n])) blocco[n] = normalizza(blocco[n]);
      if (voci) {
        blocco.voci = (sov.voci ?? base.voci).map((v, i) => {
          const voce = { id: nuovoId('v'), ...voci.crea(i + 1), ...v };
          for (const [n, s] of Object.entries(voci.campi)) if (s.tipo === 'testoRicco' && eTestoRicco(voce[n])) voce[n] = normalizza(voce[n]);
          return voce;
        });
      }
      return blocco;
    },
    // Blocco salvato con una versione precedente: aggiunge i campi nuovi con il loro valore di partenza e normalizza i testi.
    migra(b) {
      const n = { ...b };
      for (const [nome, s] of Object.entries(campi)) {
        if (!(nome in n) && s.predefinito !== undefined) n[nome] = s.predefinito;
        else if (s.tipo === 'testoRicco' && eTestoRicco(n[nome])) n[nome] = normalizza(n[nome]);
      }
      if (voci && Array.isArray(n.voci)) {
        n.voci = n.voci.map((v) => {
          if (!v || typeof v !== 'object') return v;
          const m = { ...v };
          for (const [nome, s] of Object.entries(voci.campi)) if (s.tipo === 'testoRicco' && eTestoRicco(m[nome])) m[nome] = normalizza(m[nome]);
          return m;
        });
      }
      return n;
    },
    valida(b) {
      const errori = [], avvisi = [];
      if (!b || typeof b !== 'object' || b.tipo !== d.id) return { ok: false, errori: ['Tipo non coerente'], avvisi };
      if (typeof b.id !== 'string' || !b.id) errori.push('Manca l\'id');
      controllaChiavi(b, ['id', 'tipo', ...Object.keys(campi), ...(voci ? ['voci'] : [])], '', errori);
      controllaCampi(campi, b, '', errori, avvisi);
      if (voci) {
        if (!Array.isArray(b.voci)) errori.push('Mancano le voci');
        else {
          if (b.voci.length < voci.min) errori.push(`Servono almeno ${voci.min} ${voci.plurale}`);
          if (new Set(b.voci.map((v) => v?.id)).size !== b.voci.length || b.voci.some((v) => !v?.id)) errori.push('Id delle voci mancanti o duplicati');
          b.voci.forEach((v, i) => {
            if (!v || typeof v !== 'object') return errori.push(`${voci.nome} ${i + 1}: non valida`);
            controllaChiavi(v, ['id', ...Object.keys(voci.campi), ...(voci.extra ?? [])], `${voci.nome} ${i + 1}: `, errori);
            controllaCampi(voci.campi, v, `${voci.nome} ${i + 1}: `, errori, avvisi);
          });
        }
      }
      if (errori.length === 0) d.controlli?.(b, errori, avvisi);
      return { ok: errori.length === 0, errori, avvisi };
    },
  };
}

const vociTitoloTesto = (nome, plurale, etichettaN) => ({
  nome, plurale, min: 1,
  campi: { titolo: testo('Titolo', 'Titolo', true), testo: testoRicco('Testo', 'Scrivi il contenuto', true) },
  crea: (n) => ({ titolo: `${etichettaN} ${n}`, testo: '' }),
});

const DEFS = [
  definisci({
    id: 'titolo', nome: 'Titolo', categoria: 'testo', icona: 'heading', gruppi: ['testo'],
    descrizione: 'Un titolo per aprire una sezione della lezione.',
    parole: ['intestazione', 'heading', 'sezione'],
    campi: { testo: testo('Titolo', 'Scrivi un titolo', true), livello: scelta('Dimensione', [1, 2, 3], 2, 'Dimensione del titolo (h1, h2, h3)') },
    iniziale: () => ({}),
    testoPrincipale: (b) => b.testo,
  }),
  definisci({
    id: 'paragrafo', nome: 'Paragrafo', categoria: 'testo', icona: 'text', gruppi: ['testo'],
    descrizione: 'Testo libero, con grassetto, corsivo e collegamenti.',
    parole: ['testo', 'spiegazione', 'contenuto'],
    campi: { testo: testoRicco('Testo', 'Scrivi qui il testo, oppure premi / per inserire un blocco', true) },
    iniziale: () => ({}),
    testoPrincipale: (b) => b.testo,
  }),
  definisci({
    id: 'immagine', nome: 'Immagine', categoria: 'media', icona: 'image', gruppi: ['immagine'],
    descrizione: 'Una fotografia o un\'illustrazione a tutta larghezza.',
    parole: ['foto', 'figura', 'illustrazione'],
    campi: {
      src: sorgente(),
      alt: nelPannello({ ...testo('Descrizione per chi non vede l\'immagine', 'Descrivi cosa mostra l\'immagine', true), ...ALT_MANCANTE }, 'Attributo alt dell\'immagine (obbligatorio)'),
      didascalia: nelPannello(testo('Didascalia', 'Aggiungi una didascalia'), 'Testo sotto l\'immagine (figcaption); vuoto = nessuna didascalia'),
      proporzione: scelta('Proporzioni', ['tema', '16:9', '4:3', '1:1', 'originale'], 'tema', 'Proporzioni dell\'immagine; "tema" usa quelle del tema (proporzioneImmagine)', true),
    },
    iniziale: () => ({ src: svgSegnaposto('Immagine') }),
    testoPrincipale: (b) => b.didascalia || b.alt,
  }),
  definisci({
    id: 'immagine-testo', nome: 'Immagine e testo', categoria: 'media', icona: 'image-text', gruppi: ['immagine'],
    descrizione: 'Immagine affiancata a un titolo e a un testo.',
    parole: ['foto', 'affiancato', 'colonne'],
    campi: {
      src: sorgente(),
      alt: nelPannello({ ...testo('Descrizione per chi non vede l\'immagine', 'Descrivi cosa mostra l\'immagine', true), ...ALT_MANCANTE }, 'Attributo alt dell\'immagine (obbligatorio)'),
      titolo: testo('Titolo', 'Titolo'), testo: testoRicco('Testo', 'Scrivi il testo', true),
      posizione: scelta('Posizione dell\'immagine', ['sinistra', 'destra'], 'sinistra', 'Immagine a sinistra o a destra del testo'),
    },
    iniziale: () => ({ src: svgSegnaposto('Immagine e testo', 1) }),
    testoPrincipale: (b) => b.titolo || b.testo,
  }),
  definisci({
    id: 'video', nome: 'Video', categoria: 'media', icona: 'video', gruppi: [],
    descrizione: 'Un video da riprodurre dentro la lezione.',
    parole: ['filmato', 'youtube', 'vimeo', 'dimostrativo'],
    // Nessuna "partenza automatica": i browser la bloccano e toglie il controllo a chi guarda (WCAG 1.4.2): non e un'impostazione.
    campi: {
      url: nelPannello({ ...testo('Indirizzo del video', 'Incolla l\'indirizzo del video', true), indirizzo: 'video', erroreValore: 'Indirizzo non ammesso: usa http o https' }, 'Indirizzo del video: l\'anteprima mostra il sito e un link "Apri il video"'),
      titolo: nelPannello(testo('Titolo', 'Titolo del video'), 'Titolo accessibile del video (title dell\'iframe/video)'),
      didascalia: nelPannello(testo('Didascalia', 'Aggiungi una didascalia'), 'Testo sotto il video (figcaption); vuoto = nessuna didascalia'),
    },
    iniziale: () => ({}),
    testoPrincipale: (b) => b.titolo || b.url,
    controlli: (b, errori, avvisi) => {
      if (b.url && !/^\s*(https?:\/\/|demo:)/i.test(b.url)) avvisi.push('Indirizzo del video non riconosciuto: serve un indirizzo http o https');
    },
  }),
  definisci({
    id: 'avviso', nome: 'Avviso', categoria: 'testo', icona: 'callout', gruppi: ['testo'],
    descrizione: 'Un riquadro per evidenziare un consiglio o un punto importante.',
    parole: ['nota', 'attenzione', 'suggerimento', 'callout', 'importante'],
    campi: {
      variante: scelta('Tono', ['info', 'suggerimento', 'attenzione', 'importante'], 'info', 'Colore e icona del riquadro (data-variante)'),
      titolo: testo('Titolo', 'Titolo (facoltativo)'), testo: testoRicco('Testo', 'Scrivi il messaggio', true),
    },
    iniziale: () => ({}),
    testoPrincipale: (b) => b.titolo || b.testo,
  }),
  definisci({
    id: 'elenco', nome: 'Elenco', categoria: 'testo', icona: 'list', gruppi: ['testo'],
    descrizione: 'Un elenco puntato o numerato.',
    parole: ['lista', 'punti', 'passaggi', 'numerato'],
    campi: { stile: scelta('Stile', ['puntato', 'numerato'], 'puntato', 'Elenco puntato (ul) o numerato (ol)') },
    voci: { nome: 'voce', plurale: 'voci', min: 1, campi: { testo: testoRicco('Testo', 'Scrivi una voce', true) }, crea: () => ({ testo: '' }) },
    iniziale: () => ({ voci: [{}, {}, {}] }),
    testoPrincipale: (b) => b.voci[0]?.testo ?? '',
  }),
  definisci({
    id: 'schede', nome: 'Schede', categoria: 'interattivi', icona: 'tabs', gruppi: ['voci'],
    descrizione: 'Contenuti organizzati in schede da sfogliare.',
    parole: ['tab', 'linguette', 'sezioni'],
    campi: { orientamento: scelta('Orientamento', ['automatico', 'orizzontale', 'verticale'], 'automatico', 'Linguette in orizzontale o in verticale; "automatico" passa in verticale sugli schermi stretti', true) },
    voci: vociTitoloTesto('scheda', 'schede', 'Scheda'),
    iniziale: () => ({ voci: [{}, {}, {}] }),
    testoPrincipale: (b) => b.voci[0]?.titolo ?? '',
  }),
  definisci({
    id: 'fisarmonica', nome: 'Fisarmonica', categoria: 'interattivi', icona: 'accordion', gruppi: ['voci'],
    descrizione: 'Sezioni che si aprono e si chiudono al clic.',
    parole: ['accordion', 'espandi', 'domande frequenti', 'faq'],
    campi: {
      apriPrima: interruttore('Apri la prima voce', 'All\'apertura della pagina la prima voce e aperta (vociAperteIniziali)'),
      numera: interruttore('Numera le voci', 'Mostra 1, 2, 3... davanti al titolo di ogni voce'),
      apertureMultiple: interruttore('Consenti piu voci aperte', 'Aprire una voce non chiude le altre (alternaVoce)'),
    },
    voci: vociTitoloTesto('sezione', 'sezioni', 'Sezione'),
    iniziale: () => ({ voci: [{}, {}, {}] }),
    testoPrincipale: (b) => b.voci[0]?.titolo ?? '',
  }),
  definisci({
    id: 'flashcard', nome: 'Flashcard', categoria: 'interattivi', icona: 'flashcard', gruppi: ['voci'],
    descrizione: 'Carte da girare: una domanda davanti, la risposta dietro.',
    parole: ['carte', 'memoria', 'ripasso', 'girevoli'],
    campi: { mescola: interruttore('Mescola le carte', 'Le carte compaiono in ordine casuale a ogni apertura (ordineVoci)') },
    voci: {
      nome: 'carta', plurale: 'carte', min: 1,
      campi: { fronte: testoRicco('Fronte', 'Scrivi il fronte', true), retro: testoRicco('Retro', 'Scrivi il retro', true) },
      crea: () => ({ fronte: '', retro: '' }),
    },
    iniziale: () => ({ voci: [{}, {}] }),
    testoPrincipale: (b) => b.voci[0]?.fronte ?? '',
  }),
  definisci({
    id: 'quiz', nome: 'Quiz', categoria: 'verifica', icona: 'quiz', gruppi: [],
    descrizione: 'Una domanda a risposta singola con spiegazione.',
    parole: ['domanda', 'test', 'verifica', 'risposta singola', 'valutazione'],
    campi: {
      domanda: testo('Domanda', 'Scrivi la domanda', true), spiegazione: testo('Spiegazione dopo la risposta', 'Spiega perche la risposta e corretta'),
      mescola: interruttore('Mescola le risposte', 'Le risposte compaiono in ordine casuale a ogni apertura (ordineVoci)'),
      messaggioGiusto: nelPannello(impostazione({ ...testo('Messaggio se la risposta e giusta', 'Es. Bravo!'), predefinito: 'Risposta corretta!' }), 'Messaggio mostrato dopo una risposta giusta (esitoQuiz); vuoto = nessun messaggio'),
      messaggioSbagliato: nelPannello(impostazione({ ...testo('Messaggio se la risposta e sbagliata', 'Es. Riprova'), predefinito: 'Risposta non corretta.' }), 'Messaggio mostrato dopo una risposta sbagliata (esitoQuiz); vuoto = nessun messaggio'),
      punti: numero('Punti', 0, 100, 10, 'Punti assegnati per la risposta giusta, da 0 a 100 (esitoQuiz); 0 = non valutato'),
    },
    voci: {
      nome: 'risposta', plurale: 'risposte', min: 2, extra: ['corretta'],
      campi: { testo: testoRicco('Risposta', 'Scrivi la risposta', true) },
      crea: () => ({ testo: '', corretta: false }),
    },
    iniziale: () => ({ voci: [{ corretta: true }, {}, {}] }),
    testoPrincipale: (b) => b.domanda,
    controlli: (b, errori, avvisi) => {
      if (b.voci.some((v) => typeof v.corretta !== 'boolean')) return errori.push('Risposta senza stato corretto/errato');
      const n = b.voci.filter((v) => v.corretta).length;
      if (n > 1) errori.push('Piu di una risposta corretta');
      if (n === 0) avvisi.push('Nessuna risposta corretta: scegline una');
    },
  }),
  definisci({
    id: 'separatore', nome: 'Separatore', categoria: 'struttura', icona: 'divider', gruppi: [],
    descrizione: 'Una linea o uno spazio per dividere le sezioni.',
    parole: ['linea', 'spazio', 'divisore', 'pausa'],
    campi: { stile: scelta('Stile', ['linea', 'spazio', 'puntini'], 'linea', 'Linea, spazio vuoto o tre puntini fra le sezioni') },
    iniziale: () => ({}),
    testoPrincipale: () => '',
  }),
];

export const TIPI = Object.freeze(Object.fromEntries(DEFS.map((d) => [d.id, d])));
export const ELENCO_TIPI = Object.freeze(DEFS.map((d) => d.id));

export const eTipo = (id) => typeof id === 'string' && Object.hasOwn(TIPI, id);
export const creaBlocco = (tipo, sovrascritture) => TIPI[tipo].crea(sovrascritture);
export const validaBlocco = (b) => (b && eTipo(b.tipo) ? TIPI[b.tipo].valida(b) : { ok: false, errori: ['Tipo sconosciuto'], avvisi: [] });
export const campiPannello = (tipo) => (eTipo(tipo) ? TIPI[tipo].pannello : []);
export const migraBlocco = (b) => (b && typeof b === 'object' && eTipo(b.tipo) ? TIPI[b.tipo].migra(b) : b);
export const testoPrincipale = (b) => (b && eTipo(b.tipo) ? TIPI[b.tipo].testoPrincipale(b) : '');

// Tutto il testo del blocco (campi + voci), per ricerca e controlli di conservazione dei dati.
export function tuttoIlTesto(b) {
  const def = TIPI[b.tipo];
  const parti = Object.entries(def.campi).filter(([, s]) => eTesto(s) && !s.media && !s.impostazione).map(([n]) => b[n]);
  for (const v of b.voci ?? []) for (const n of Object.keys(def.voci.campi)) parti.push(v[n]);
  return parti.map(testoSemplice).filter(Boolean).join('\n');
}

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Ricerca per la libreria: nome, descrizione e parole chiave, senza accenti. Query vuota = tutti.
export function cercaTipi(query = '') {
  const q = norm(query.trim());
  if (!q) return [...ELENCO_TIPI];
  return ELENCO_TIPI.filter((id) => norm([TIPI[id].nome, TIPI[id].descrizione, ...TIPI[id].parole].join(' ')).includes(q));
}
