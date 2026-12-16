// Dati sintetici del corso "Accoglienza in azienda". Modulo ES: browser (script type=module) e Node.
// Ogni funzione restituisce una copia nuova: chi la modifica non sporca le altre.
// Tutti gli id (pagina, blocco, voce, risposta, punto) sono unici nel corso e non cambiano.

const SVG_INGRESSO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="#E6EEF8"/><rect x="0" y="360" width="800" height="90" fill="#CBD5E1"/><rect x="120" y="90" width="560" height="270" fill="#F8FAFC" stroke="#94A3B8" stroke-width="4"/><rect x="330" y="200" width="140" height="160" fill="#BFD3EE" stroke="#1D4ED8" stroke-width="4"/><line x1="400" y1="200" x2="400" y2="360" stroke="#1D4ED8" stroke-width="4"/><rect x="150" y="130" width="120" height="70" fill="#DBEAFE" stroke="#94A3B8" stroke-width="3"/><rect x="530" y="130" width="120" height="70" fill="#DBEAFE" stroke="#94A3B8" stroke-width="3"/><rect x="300" y="110" width="200" height="50" rx="6" fill="#0F766E"/><text x="400" y="143" font-family="sans-serif" font-size="26" fill="#FFFFFF" text-anchor="middle">Ingresso</text></svg>`;

const SVG_PIANTA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><rect width="800" height="450" fill="#F8FAFC"/><rect x="40" y="40" width="720" height="370" fill="#FFFFFF" stroke="#64748B" stroke-width="5"/><line x1="40" y1="270" x2="260" y2="270" stroke="#64748B" stroke-width="4"/><rect x="310" y="140" width="180" height="80" rx="8" fill="#BFD3EE" stroke="#1D4ED8" stroke-width="3"/><text x="400" y="188" font-family="sans-serif" font-size="22" fill="#172033" text-anchor="middle">Reception</text><rect x="540" y="60" width="200" height="130" fill="#E2E8F0" stroke="#64748B" stroke-width="3"/><text x="640" y="132" font-family="sans-serif" font-size="22" fill="#172033" text-anchor="middle">Sala benvenuto</text><rect x="100" y="396" width="90" height="14" fill="#0F766E"/><text x="145" y="250" font-family="sans-serif" font-size="22" fill="#172033" text-anchor="middle">Atrio</text></svg>`;

const PARAGRAFO_LUNGO =
  "Il primo giorno in azienda serve a conoscere le persone e i luoghi. Alla reception ricevi il badge temporaneo, che ti permette di entrare e muoverti nelle aree comuni. Poi incontri il tuo referente, che ti accompagna alla postazione.";

const blocco = (id, tipo, resto) => ({ id, tipo, ...resto });

function paginaCompleta() {
  return {
    id: "p4", capitoloId: "c2", titolo: "Il primo giorno", tipo: "Lezione",
    blocchi: [
      blocco("p4-titolo", "titolo", { testo: "Il primo giorno" }),
      blocco("p4-immagine", "immagine", {
        immagineId: "img-ingresso", didascalia: "L'ingresso della sede, visto dal parcheggio.",
      }),
      blocco("p4-testo", "paragrafo", { testo: PARAGRAFO_LUNGO }),
      blocco("p4-schede", "schede", {
        voci: [
          { id: "p4-scheda-1", etichetta: "Prima di arrivare", testo: "Il giorno prima ricevi un'e-mail con l'orario di arrivo e il nome del tuo referente. Porta un documento d'identità valido: serve per preparare il badge." },
          { id: "p4-scheda-2", etichetta: "All'ingresso", testo: "Presentati alla reception e di' il tuo nome. Il badge temporaneo ti viene consegnato dopo il controllo del documento." },
          { id: "p4-scheda-3", etichetta: "A chi rivolgersi per ricevere il badge temporaneo", testo: "Per il badge temporaneo rivolgiti alla reception. Se è chiusa, chiama il numero interno 100 e aspetta all'ingresso." },
        ],
      }),
      blocco("p4-fisarmonica", "fisarmonica", {
        voci: [
          { id: "p4-fisa-1", titolo: "Cosa portare con sé", testo: "Documento d'identità, codice fiscale e IBAN per l'amministrazione." },
          { id: "p4-fisa-2", titolo: "Dove parcheggiare", testo: "Il parcheggio visitatori è davanti all'ingresso principale ed è gratuito il primo giorno. Dal secondo giorno il badge definitivo apre il parcheggio dei dipendenti, nel cortile sul retro." },
          { id: "p4-fisa-3", titolo: "Orari e pause", testo: "Si entra tra le 8:30 e le 9:30. La pausa pranzo è alle 13:00, nella mensa al primo piano." },
        ],
      }),
      blocco("p4-flashcard", "flashcard", {
        voci: [
          { id: "p4-flash-1", domanda: "A che ora è consigliato arrivare il primo giorno?", risposta: "Tra le 8:30 e le 9:30." },
          { id: "p4-flash-2", domanda: "Per quanto tempo è valido il badge temporaneo?", risposta: "Per tutta la prima settimana." },
          { id: "p4-flash-3", domanda: "Dove si trova il punto di raccolta in caso di emergenza?", risposta: "Nel cortile, davanti all'ingresso." },
        ],
      }),
      blocco("p4-punti", "immagine-punti", {
        immagineId: "img-pianta",
        punti: [
          { id: "p4-punto-1", numero: 1, x: 18, y: 88, titolo: "Ingresso principale", dettaglio: "Da qui si entra in sede. La porta è automatica e resta aperta in orario di lavoro." },
          { id: "p4-punto-2", numero: 2, x: 50, y: 40, titolo: "Reception", dettaglio: "Qui si ritira il badge temporaneo e si annuncia il proprio arrivo." },
          { id: "p4-punto-3", numero: 3, x: 80, y: 30, titolo: "Sala benvenuto", dettaglio: "Il referente ti aspetta qui per la presentazione del programma." },
        ],
      }),
      blocco("p4-quiz", "quiz", {
        domanda: "Dove ritiri il badge?",
        risposte: [
          { id: "p4-risp-1", testo: "In reception", corretta: true },
          { id: "p4-risp-2", testo: "Nell'ufficio del personale", corretta: false },
          { id: "p4-risp-3", testo: "Al parcheggio", corretta: false },
          { id: "p4-risp-4", testo: "In mensa", corretta: false },
        ],
      }),
      blocco("p4-video", "video", {
        titolo: "Come si ritira il badge alla reception", durataSec: 300, descrizione: "Esempio con durata nota, 5 minuti.",
      }),
    ],
  };
}

const PAGINE_BREVI = [
  [1, "c1", "Chi siamo"], [2, "c1", "La nostra storia"], [3, "c1", "Come funziona il corso"],
  [5, "c2", "La tua postazione"], [6, "c2", "Chi incontrerai"], [7, "c2", "Accessi e password"], [8, "c2", "A chi scrivere"],
  [9, "c3", "Percorsi di emergenza"], [10, "c3", "Regole in sede"], [11, "c3", "Verifica di sicurezza"], [12, "c3", "Verifica finale"],
];

const paginaBreve = (id, capitoloId, titolo, tipo = "Lezione") => ({
  id, capitoloId, titolo, tipo,
  blocchi: [
    blocco(`${id}-titolo`, "titolo", { testo: titolo }),
    blocco(`${id}-testo`, "paragrafo", { testo: `Contenuto di esempio della pagina "${titolo}".` }),
  ],
});

export function creaDati() {
  const brevi = Object.fromEntries(PAGINE_BREVI.map(([n, c, t]) => [n, paginaBreve(`p${n}`, c, t, n === 12 ? "Quiz" : "Lezione")]));
  return {
    corso: { id: "corso-accoglienza", titolo: "Accoglienza in azienda", coloreMarca: "#0F766E" },
    capitoli: [
      { id: "c1", titolo: "Benvenuto" },
      { id: "c2", titolo: "Il primo giorno" },
      { id: "c3", titolo: "Le prime settimane" },
    ],
    pagine: Array.from({ length: 12 }, (_, i) => (i === 3 ? paginaCompleta() : brevi[i + 1])),
    immagini: {
      "img-ingresso": { id: "img-ingresso", alt: "Illustrazione dell'ingresso della sede con la porta principale al centro.", svg: SVG_INGRESSO },
      "img-pianta": { id: "img-pianta", alt: "Pianta schematica dell'ingresso: atrio, reception e sala benvenuto.", svg: SVG_PIANTA },
    },
  };
}

// Test di scala: il corso di base più pagine sintetiche, fino a `n` pagine in tutto (10 per capitolo).
export function creaDatiScala(n = 80) {
  const dati = creaDati();
  for (let i = dati.pagine.length + 1; i <= n; i++) {
    const capitoloId = `c${3 + Math.ceil((i - 12) / 10)}`;
    if (!dati.capitoli.some((c) => c.id === capitoloId)) {
      dati.capitoli.push({ id: capitoloId, titolo: `Modulo sintetico ${capitoloId.slice(1)}` });
    }
    dati.pagine.push(paginaBreve(`g${i}`, capitoloId, `Pagina sintetica ${i}`));
  }
  return dati;
}

// Indirizzo utilizzabile in <img src> (nessun file esterno, nessuna rete).
export function urlImmagine(img) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(img.svg);
}
