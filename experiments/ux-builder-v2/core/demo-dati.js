// Dati sintetici: corso demo "Accoglienza in azienda" e generatori per gli scenari di carico.
import { nuovoId } from './id.js';
import { TIPI, ELENCO_TIPI } from './tipi-blocco.js';
import { svgSegnaposto, URL_VIDEO_DEMO } from './segnaposto.js';

const ripeti = (frase, n) => (frase.repeat(Math.ceil(n / frase.length) + 1)).slice(0, n);
export const titoloLungo = (n = 5000) => ripeti('Titolo molto lungo senza spazi obbligati ', n).trim();
export const paragrafoEnorme = (n = 200000) => ripeti('Questo paragrafo e volutamente enorme per mettere alla prova il rendering e la modifica del testo. ', n).trim();

// ---------- corso demo (id fissi: stesso contenuto a ogni chiamata) ----------
export function corsoDemo() {
  let n = 0;
  const id = (p) => `demo-${p}${++n}`;
  const b = (tipo, sov = {}) => TIPI[tipo].crea({ ...sov, id: id('b'), ...(sov.voci && { voci: sov.voci.map((v) => ({ id: id('v'), ...v })) }) });
  const lez = (titolo, blocchi = []) => ({ id: id('l'), titolo, blocchi });
  const breve = (titolo, testo) => lez(titolo, [b('titolo', { testo: titolo, livello: 1 }), b('paragrafo', { testo })]);

  const primoGiorno = lez('Il tuo primo giorno', [
    b('titolo', { testo: 'Il tuo primo giorno', livello: 1 }),
    b('paragrafo', { testo: 'Benvenuta, benvenuto! Il primo giorno serve a conoscere le persone, gli spazi e le regole di base. Non devi ricordare tutto subito: questa lezione resta sempre a disposizione.' }),
    b('immagine', { src: svgSegnaposto('La nostra sede', 0), alt: 'Ingresso della sede aziendale', didascalia: 'L\'ingresso principale, dove ti aspetta il tuo referente.' }),
    b('titolo', { testo: 'La giornata tipo', livello: 2 }),
    b('immagine-testo', { src: svgSegnaposto('Accoglienza', 2), alt: 'Due colleghi si stringono la mano', titolo: 'Accoglienza', testo: 'Alle 9 incontri il tuo referente, che ti accompagna in un giro degli uffici e ti presenta al team.', posizione: 'sinistra' }),
    b('video', { url: URL_VIDEO_DEMO, titolo: 'Un giorno in azienda', didascalia: 'Durata: 2 minuti' }),
    b('avviso', { variante: 'suggerimento', titolo: 'Un consiglio', testo: 'Porta con te un documento d\'identita: serve per ritirare il badge.' }),
    b('elenco', { stile: 'numerato', voci: [{ testo: 'Ritira il badge alla reception' }, { testo: 'Incontra il tuo referente' }, { testo: 'Configura il computer con il supporto informatico' }] }),
    b('separatore', { stile: 'linea' }),
    b('titolo', { testo: 'Scopri di piu', livello: 2 }),
    b('schede', { voci: [
      { titolo: 'Orari', testo: 'L\'orario di lavoro e dalle 9 alle 18, con pausa pranzo flessibile.' },
      { titolo: 'Sedi', testo: 'Hai accesso alla sede principale e agli spazi di lavoro condivisi.' },
      { titolo: 'Contatti utili', testo: 'Per ogni dubbio scrivi alla casella accoglienza: ti risponde entro un giorno.' },
    ] }),
    b('fisarmonica', { voci: [
      { titolo: 'Dove si pranza?', testo: 'C\'e una mensa al piano terra e una zona ristoro in ogni piano.' },
      { titolo: 'Come si prenotano le sale riunioni?', testo: 'Dal calendario condiviso: scegli la sala e l\'orario libero.' },
      { titolo: 'A chi chiedo aiuto con il computer?', testo: 'Al supporto informatico, dal portale interno o al secondo piano.' },
    ] }),
    b('flashcard', { voci: [
      { fronte: 'Chi e il tuo referente?', retro: 'La persona che ti accompagna nelle prime settimane.' },
      { fronte: 'Dove ritiri il badge?', retro: 'Alla reception, il primo giorno.' },
      { fronte: 'A chi scrivi per un dubbio?', retro: 'Alla casella accoglienza.' },
    ] }),
    b('quiz', { domanda: 'Dove ritiri il badge il primo giorno?', spiegazione: 'Il badge si ritira alla reception, mostrando un documento.', voci: [
      { testo: 'Alla reception', corretta: true }, { testo: 'Dal supporto informatico', corretta: false }, { testo: 'In mensa', corretta: false },
    ] }),
  ]);

  return {
    id: 'demo-corso', titolo: 'Accoglienza in azienda',
    capitoli: [
      { id: id('c'), titolo: 'Benvenuti in azienda', lezioni: [primoGiorno, breve('Chi siamo', 'Siamo una piccola azienda di servizi: lavoriamo per i nostri clienti con attenzione e continuita.'), breve('I valori', 'Rispetto, trasparenza e voglia di imparare guidano il modo in cui lavoriamo ogni giorno.')] },
      { id: id('c'), titolo: 'Come lavoriamo', lezioni: [breve('Organizzazione dei team', 'I team sono piccoli e ognuno ha un responsabile di riferimento.'), breve('Comunicazione interna', 'Per le richieste veloci usiamo la chat, per le decisioni la posta elettronica.')] },
      { id: id('c'), titolo: 'Sicurezza e regole di base', lezioni: [breve('Sicurezza sul lavoro', 'Conosci le uscite di emergenza e i punti di raccolta: sono indicati su ogni piano.'), lez('Protezione dei dati', [])] },
      { id: id('c'), titolo: 'Le prime settimane', lezioni: [breve('Il tuo piano di inserimento', 'Nelle prime settimane affianchi il tuo referente e impari gli strumenti passo dopo passo.')] },
    ],
  };
}

// ---------- generatori per i test di carico (id nuovi a ogni chiamata) ----------
const ESEMPI = {
  titolo: (i, o) => ({ testo: o.caratteriTitolo ? titoloLungo(o.caratteriTitolo) : `Sezione ${i + 1}`, livello: 2 }),
  paragrafo: (i, o) => ({ testo: o.caratteriParagrafo ? paragrafoEnorme(o.caratteriParagrafo) : `Paragrafo ${i + 1}: un testo di esempio abbastanza lungo da occupare qualche riga e mostrare come si comporta l'impaginazione.` }),
  immagine: (i) => ({ src: svgSegnaposto(`Immagine ${i + 1}`, i), alt: `Immagine di esempio ${i + 1}`, didascalia: 'Didascalia di esempio' }),
  'immagine-testo': (i) => ({ src: svgSegnaposto(`Immagine ${i + 1}`, i + 1), alt: `Immagine di esempio ${i + 1}`, titolo: 'Titolo', testo: 'Testo accanto all\'immagine.', posizione: i % 2 ? 'destra' : 'sinistra' }),
  video: () => ({ url: URL_VIDEO_DEMO, titolo: 'Video di esempio' }),
  avviso: (i) => ({ variante: ['info', 'suggerimento', 'attenzione', 'importante'][i % 4], titolo: 'Nota', testo: 'Un avviso di esempio.' }),
  elenco: () => ({ voci: [{ testo: 'Primo punto' }, { testo: 'Secondo punto' }, { testo: 'Terzo punto' }] }),
  schede: () => ({ voci: [{ titolo: 'Prima', testo: 'Contenuto della prima scheda.' }, { titolo: 'Seconda', testo: 'Contenuto della seconda scheda.' }] }),
  fisarmonica: () => ({ voci: [{ titolo: 'Prima sezione', testo: 'Testo della prima sezione.' }, { titolo: 'Seconda sezione', testo: 'Testo della seconda sezione.' }] }),
  flashcard: () => ({ voci: [{ fronte: 'Domanda?', retro: 'Risposta.' }, { fronte: 'Altra domanda?', retro: 'Altra risposta.' }] }),
  quiz: (i) => ({ domanda: `Domanda ${i + 1}?`, voci: [{ testo: 'Giusta', corretta: true }, { testo: 'Sbagliata', corretta: false }, { testo: 'Altra sbagliata', corretta: false }] }),
  separatore: () => ({}),
};

// Lezione (non corso) con nBlocchi blocchi che ciclano su tutti i 12 tipi.
// opzioni: { titolo, caratteriTitolo, caratteriParagrafo } per titoli lunghissimi e paragrafi enormi.
export function generaLezione(nBlocchi = 30, opzioni = {}) {
  const blocchi = Array.from({ length: nBlocchi }, (_, i) => {
    const tipo = ELENCO_TIPI[i % ELENCO_TIPI.length];
    return TIPI[tipo].crea(ESEMPI[tipo](i, opzioni));
  });
  const titolo = opzioni.titolo ?? (opzioni.caratteriTitolo ? titoloLungo(opzioni.caratteriTitolo) : `Lezione di prova (${nBlocchi} blocchi)`);
  return { id: nuovoId('l'), titolo, blocchi };
}

// Corso con nLezioni lezioni ripartite in capitoli da `lezioniPerCapitolo`.
export function generaCorso(nLezioni = 100, { blocchiPerLezione = 5, lezioniPerCapitolo = 10 } = {}) {
  const capitoli = [];
  for (let k = 0; k < nLezioni; k++) {
    if (k % lezioniPerCapitolo === 0) capitoli.push({ id: nuovoId('c'), titolo: `Capitolo ${capitoli.length + 1}`, lezioni: [] });
    capitoli[capitoli.length - 1].lezioni.push({ ...generaLezione(blocchiPerLezione), titolo: `Lezione ${k + 1}` });
  }
  return { id: nuovoId('k'), titolo: `Corso di prova (${nLezioni} lezioni)`, capitoli };
}
