// Modelli di lezione: elenchi di blocchi gia compilati con testi d'esempio da adattare.
import { TIPI } from './tipi-blocco.js';
import { svgSegnaposto, URL_VIDEO_DEMO } from './segnaposto.js';
import { trovaLezione, sostituisciLezione } from './contenuti.js';

const voci = (...righe) => righe.map((r) => (Array.isArray(r) ? { titolo: r[0], testo: r[1] } : { testo: r }));
const carte = (...coppie) => coppie.map(([fronte, retro]) => ({ fronte, retro }));
const risposte = (corretta, ...testi) => testi.map((testo, i) => ({ testo, corretta: i === corretta }));

const MODELLI_DATI = [
  {
    id: 'introduzione', nome: 'Introduzione',
    descrizione: 'Apre il corso: benvenuto, obiettivi e come muoversi.',
    blocchi: [
      ['titolo', { testo: 'Benvenuti!', livello: 1 }],
      ['immagine', { src: svgSegnaposto('Benvenuti', 0), alt: 'Illustrazione di benvenuto al corso', didascalia: 'Un corso pensato per iniziare con il piede giusto.' }],
      ['paragrafo', { testo: 'In questo corso troverai tutto cio che serve per iniziare. Le lezioni sono brevi: puoi seguirle con calma e riprenderle quando vuoi.' }],
      ['titolo', { testo: 'Cosa imparerai', livello: 2 }],
      ['elenco', { stile: 'puntato', voci: voci('Capire gli obiettivi del corso', 'Conoscere gli argomenti principali', 'Sapere come verificare quello che hai imparato') }],
      ['avviso', { variante: 'suggerimento', titolo: 'Come muoverti', testo: 'Usa il menu del corso per passare da una lezione all\'altra. Il tuo avanzamento viene salvato automaticamente.' }],
      ['separatore', { stile: 'linea' }],
      ['paragrafo', { testo: 'Quando sei pronto, passa alla prossima lezione.' }],
    ],
  },
  {
    id: 'teorica', nome: 'Lezione teorica',
    descrizione: 'Spiega un argomento: concetti chiave, esempio e approfondimenti.',
    blocchi: [
      ['titolo', { testo: 'Titolo dell\'argomento', livello: 1 }],
      ['paragrafo', { testo: 'Presenta l\'argomento in poche righe: di cosa si parla, perche e importante e a chi serve.' }],
      ['titolo', { testo: 'I concetti chiave', livello: 2 }],
      ['schede', { voci: voci(['Definizione', 'Spiega con parole semplici che cos\'e e come si usa.'], ['Perche conta', 'Racconta cosa cambia nel lavoro di tutti i giorni.'], ['Quando si applica', 'Indica le situazioni in cui serve davvero.']) }],
      ['immagine-testo', { src: svgSegnaposto('Esempio', 1), alt: 'Schema che illustra l\'esempio', titolo: 'Un esempio concreto', testo: 'Descrivi una situazione reale in cui il concetto viene applicato, passo dopo passo.', posizione: 'sinistra' }],
      ['avviso', { variante: 'importante', titolo: 'Da ricordare', testo: 'Riassumi in una frase il punto che non deve sfuggire.' }],
      ['titolo', { testo: 'Per approfondire', livello: 2 }],
      ['fisarmonica', { voci: voci(['Domande frequenti', 'Raccogli qui i dubbi piu comuni, con la risposta.'], ['Errori da evitare', 'Elenca gli errori piu frequenti e come prevenirli.'], ['Dove trovare altre informazioni', 'Indica documenti, procedure o persone di riferimento.']) }],
    ],
  },
  {
    id: 'video', nome: 'Lezione con video',
    descrizione: 'Un video da guardare, con i punti da osservare e un ripasso.',
    blocchi: [
      ['titolo', { testo: 'Guarda il video', livello: 1 }],
      ['paragrafo', { testo: 'In questo video vedrai come si svolge l\'attivita. Dura pochi minuti: guardalo con attenzione, puoi rivederlo quando vuoi.' }],
      ['video', { url: URL_VIDEO_DEMO, titolo: 'Dimostrazione dell\'attivita', didascalia: 'Durata: 3 minuti' }],
      ['avviso', { variante: 'info', titolo: 'Mentre guardi', testo: 'Prendi nota dei passaggi: li ritroverai nel ripasso qui sotto.' }],
      ['elenco', { stile: 'numerato', voci: voci('Prepara quanto serve prima di iniziare', 'Segui i passaggi nell\'ordine mostrato', 'Controlla il risultato alla fine') }],
      ['titolo', { testo: 'Ripassa con le carte', livello: 2 }],
      ['flashcard', { voci: carte(['Qual e il primo passaggio?', 'Preparare tutto il necessario prima di iniziare.'], ['Cosa si controlla alla fine?', 'Che il risultato corrisponda a quanto atteso.']) }],
    ],
  },
  {
    id: 'caso-pratico', nome: 'Caso pratico',
    descrizione: 'Una situazione reale da analizzare, con domanda finale e soluzione.',
    blocchi: [
      ['titolo', { testo: 'Caso pratico', livello: 1 }],
      ['immagine-testo', { src: svgSegnaposto('La situazione', 2), alt: 'Scena che rappresenta la situazione del caso', titolo: 'La situazione', testo: 'Descrivi il contesto: chi e coinvolto, cosa e successo e qual e il problema da risolvere.', posizione: 'destra' }],
      ['avviso', { variante: 'attenzione', titolo: 'Il problema', testo: 'Formula in una frase la difficolta che i partecipanti devono affrontare.' }],
      ['fisarmonica', { voci: voci(['Cosa e successo', 'Ricostruisci i fatti nell\'ordine in cui sono avvenuti.'], ['Cosa si poteva fare', 'Indica le alternative a disposizione e le loro conseguenze.']) }],
      ['quiz', { domanda: 'Come ti comporteresti nella stessa situazione?', spiegazione: 'La prima opzione risolve il problema senza creare nuovi rischi.', voci: risposte(0, 'Segui la procedura e informi il responsabile', 'Aspetti che qualcuno se ne accorga', 'Risolvi da solo senza dire nulla') }],
      ['avviso', { variante: 'suggerimento', titolo: 'Cosa porti a casa', testo: 'Riassumi la regola o il comportamento da ricordare per situazioni simili.' }],
    ],
  },
  {
    id: 'verifica', nome: 'Verifica finale',
    descrizione: 'Quattro domande a risposta singola per chiudere il percorso.',
    blocchi: [
      ['titolo', { testo: 'Verifica finale', livello: 1 }],
      ['paragrafo', { testo: 'Rispondi alle domande qui sotto per verificare quanto hai imparato. Per ogni domanda c\'e una sola risposta corretta.' }],
      ['avviso', { variante: 'info', titolo: 'Prima di iniziare', testo: 'Puoi rivedere le lezioni quando vuoi. Ti consigliamo di rispondere con calma.' }],
      ['quiz', { domanda: 'Qual e l\'obiettivo principale del corso?', spiegazione: 'Il corso serve a lavorare in modo corretto e consapevole.', voci: risposte(1, 'Superare l\'esame il piu in fretta possibile', 'Lavorare in modo corretto e consapevole', 'Conoscere tutti i colleghi') }],
      ['quiz', { domanda: 'Cosa fai se hai un dubbio su una procedura?', spiegazione: 'Chiedere conferma evita errori che poi costano di piu.', voci: risposte(0, 'Chiedo conferma al responsabile', 'Provo a indovinare', 'Rimando e spero che passi') }],
      ['quiz', { domanda: 'Dove trovi i documenti di riferimento?', spiegazione: 'I documenti ufficiali sono sempre nell\'area condivisa.', voci: risposte(2, 'In una chat privata', 'Nella casella di posta di un collega', 'Nell\'area condivisa dell\'azienda') }],
      ['quiz', { domanda: 'Quando conviene rivedere una lezione?', spiegazione: 'Rivedere la lezione e sempre possibile e utile ogni volta che serve.', voci: risposte(1, 'Mai', 'Ogni volta che serve', 'Solo il giorno dell\'esame') }],
      ['separatore', { stile: 'puntini' }],
      ['paragrafo', { testo: 'Hai finito! Grazie per aver seguito il corso.' }],
    ],
  },
];

export const MODELLI = Object.freeze(MODELLI_DATI.map((m) => Object.freeze({
  id: m.id, nome: m.nome, descrizione: m.descrizione, tipi: m.blocchi.map(([t]) => t),
})));

// Blocchi nuovi (id nuovi a ogni chiamata) del modello; null se il modello non esiste.
export function creaBlocchiModello(modelloId) {
  const m = MODELLI_DATI.find((x) => x.id === modelloId);
  return m ? m.blocchi.map(([tipo, sov]) => TIPI[tipo].crea(sov)) : null;
}

// modo 'aggiungi' (predefinito): i blocchi vanno in fondo; 'sostituisci': prende il posto dei blocchi esistenti.
export function applicaModello(stato, lezioneId, modelloId, { modo = 'aggiungi' } = {}) {
  if (!stato || !Array.isArray(stato.capitoli)) return { ok: false, stato, errore: 'Corso non valido' };
  const p = trovaLezione(stato, lezioneId);
  if (!p) return { ok: false, stato, errore: 'Lezione non trovata' };
  const blocchi = creaBlocchiModello(modelloId);
  if (!blocchi) return { ok: false, stato, errore: 'Modello sconosciuto' };
  if (modo !== 'aggiungi' && modo !== 'sostituisci') return { ok: false, stato, errore: 'Modo non valido' };
  const sostituiti = modo === 'sostituisci' ? p.lezione.blocchi.length : 0;
  const nuovi = modo === 'sostituisci' ? blocchi : [...p.lezione.blocchi, ...blocchi];
  return {
    ok: true, lezioneId,
    stato: sostituisciLezione(stato, p.ci, p.li, { ...p.lezione, blocchi: nuovi }),
    ids: blocchi.map((b) => b.id),
    ...(sostituiti && { avviso: `Sostituiti ${sostituiti} blocchi con il modello` }),
  };
}
