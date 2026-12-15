# Alternativa A - Lezione continua (schermata statica 1366x768)

Apri `index.html` direttamente nel browser (nessun server, nessuna dipendenza, nessun CDN). Stato solo in memoria: un refresh azzera tutto.

Schermate (Chrome headless, 1366x768):
- `schermata-1366x768.png` - parte alta, blocco Schede selezionato (barra contestuale + pannello destro).
- `schermata-1366x768-fisarmonica.png` - `index.html?sel=fisarmonica#fisarmonica`, 2a voce aperta che spinge giu il resto.
- `schermata-1366x768-quiz-video.png` - `index.html?sel=video#quiz`, quiz e video con "Attesa prima di proseguire" nel pannello.

La pagina e piu alta di 768 px: una sola immagine non contiene tutti i blocchi, da qui le tre viste. `?sel=<id blocco>` serve solo a preselezionare per la cattura.

## Contenuto (da tenere uguale in B)
- Corso "Accoglienza in azienda", capitolo 2, pagina 4 di 12. Indice: 4 capitoli x 3 pagine (Benvenuto; Il primo giorno; Sicurezza; Strumenti e contatti).
- Titolo "Il primo giorno"; illustrazione `assets/illustrazione.svg`; paragrafo: "Il primo giorno in azienda serve a conoscere le persone e i luoghi. Alla reception ricevi il badge temporaneo, che ti permette di entrare e muoverti nelle aree comuni. Poi incontri il tuo referente, che ti accompagna alla postazione."
- Schede: "Prima di arrivare", "All'ingresso", "A chi rivolgersi per ricevere il badge temporaneo" (testi nel file).
- Fisarmonica (testo inventato, la SPEC non lo fissa): "Cosa portare con sé", "Dove parcheggiare" (aperta), "Orari e pause".
- Quiz "Dove ritiri il badge?": "In reception" (corretta), "Nell'ufficio del personale", "Al parcheggio"; punti 1 dopo le risposte.
- Video "Come si ritira il badge alla reception", 5:00; attesa: ambito "Intero corso", Disattivata / Solo smartphone e tablet / Tutti i dispositivi.
- Se B ha fisarmonica, risposte errate o titolo del video diversi, vanno allineati: la SPEC non li impone.

## Scelte
- Pannello destro (300 px) presente solo con un blocco selezionato; senza selezione la pagina si allarga (margini elastici, colonna di lettura max 780 px; a 1366 con pannello e 762 px). Esc, clic fuori o X lo chiudono.
- Barra contestuale unica, spostata sul blocco selezionato: formattazione (solo sui blocchi di testo) + Sposta su / Sposta giu / Duplica / Rimuovi con icona e testo. Fluttua sopra il blocco, senza spostare il layout.
- "Aggiungi contenuto": pulsante tra i blocchi, visibile dopo il blocco selezionato e al passaggio/focus; raggiungibile da tastiera (resta nel flusso del Tab).
- Quiz: domanda, risposte, poi punti. Il pannello propone "Serve almeno una risposta corretta" come avviso fisso, non come reazione vera alla rimozione.
- Video: l'attesa e nel pannello (Semplice); nella pagina solo una pillola di stato. Testo: "Il timer continua in pausa e non attesta la visione. Non cambia le regole di completamento." + "Esempio con durata nota, 5 minuti".
- Colore di marca del corso (teal #0E7C66: linea scheda, pallino quiz, quadratino nel percorso, poster) distinto dall'azione dell'editor (blu #1D4ED8).
- Avanzata: segmento con la dicitura "illustrativa"; il clic mostra una nota e non cambia nulla.
- JS minimo (inline): selezione blocco, schede (clic e frecce), fisarmonica, voce attesa video, interruttore modalita. Il resto e markup.

## Punti deboli onesti
- Non si vede tutto in un colpo: a 1366x768 la lezione supera la finestra; la barra e il pannello funzionano, ma servono 3 viste per mostrare i sette blocchi. E un limite reale dell'approccio "pagina lunga" per chi valuta A a colpo d'occhio.
- Sposta/Duplica/Rimuovi, Aggiungi contenuto, Annulla/Ripristina, Anteprima, Esporta, ricerca e "Modifica titolo" sono solo visivi (nessun effetto). Il testo contenteditable non e collegato a uno stato (niente stato.js).
- L'inserter sopra il blocco selezionato e nascosto perche la barra occupa quel posto: chi vuole inserire sopra deve usare quello del blocco precedente.
- Sotto 1100 px l'indice sparisce senza modo di riaprirlo; il pannello destro resta fisso. "Pannelli richiudibili" non realizzato (solo X sul destro).
- Cambiare scheda sposta il testo (peso 400 -> 600) e puo riandare a capo in modo diverso; nessuna distinzione grafica visita/completamento (volutamente nessuna spunta).
- Scheda a 3 colonne: a 1366 con pannello i titoli lunghi stanno su 2 righe; con piu schede o testo piu largo serve la lista verticale, non implementata.
- Il tipo di pagina nell'indice e testo semplice (niente icone); l'illustrazione e ritagliata 5:1 per risparmiare altezza.
- Contrasti calcolati a mano, non misurati con strumento; navigazione da tastiera provata solo leggendo il codice e dalle schermate (focus visibile non catturato).
- Nessuna prova su 1440x900, 200% di zoom, testo lungo, 80 pagine di indice.
