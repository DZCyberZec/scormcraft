# Percorso di prova (2 minuti) - editor "Lezione continua"

Avvio: `python3 -m http.server 4173 --bind 127.0.0.1` dalla cartella `demo/`, poi http://127.0.0.1:4173/ in Chrome.
Per provare a una finestra di dimensioni esatte: `prove/cornice.html?w=1366&h=768&z=0.9167` servita dalla cartella `experiments/ux-articulate/` (porta a scelta). `z` riduce solo la vista, la finestra interna resta w x h.
Il test e manuale. Esito: sezione "Esito" qui sotto, eseguito nel Chrome reale il 2026-12-15 (1366x768).

| # | Azione | Atteso | Esito |
|---|--------|--------|-------|
| 1 | Pagina 4: clic sul titolo, scrivere " in sede", Invio. Poi Annulla, poi Ripristina (anche Cmd/Ctrl+Z, Cmd/Ctrl+Maiusc+Z). | Titolo "Il primo giorno in sede"; la voce dell'indice si aggiorna; Annulla riporta "Il primo giorno"; Ripristina lo rimette. | Superata |
| 2 | 2a voce della fisarmonica ("Dove parcheggiare"): clic nel testo, aggiungere 3 righe (Invio fra le righe). Clic sulla 3a scheda (cambia il blocco, il testo viene salvato). Pannello a destra: "Modifica titolo", scrivere un titolo nuovo, Invio. | Il testo della fisarmonica resta con le 3 righe; la 3a scheda cambia etichetta, il suo testo e intatto; il fuoco torna su "Modifica titolo". | Superata |
| 3 | Quiz "Dove ritiri il badge?": "Segna come corretta" su "Nell'ufficio del personale", poi "Togli la risposta corretta" nel pannello, poi di nuovo "Segna come corretta" su "In reception". | Con nessuna corretta compare subito "Seleziona almeno una risposta corretta" (pagina e pannello); torna a posto appena ne segni una. | Superata |
| 4 | Selezionare il video; "Attesa prima di proseguire": "Tutti i dispositivi". | La pillola sotto il video dice "tutti i dispositivi"; il pannello spiega che il timer continua in pausa e non attesta la visione e riporta "Esempio con durata nota, 5 minuti". Ambito: Intero corso. | Superata |
| 5 | Barra: Smartphone. Controllare titolo, fisarmonica, quiz modificati. "Torna all'editor". | Il player mostra i contenuti modificati in un riquadro 390x844 (ridotto per stare nella finestra, con l'indicazione della percentuale); al ritorno stesse pagina, blocco selezionato e posizione di scorrimento. | Superata (titolo, scheda e attesa verificati; fisarmonica e quiz non riaperti nel player da questa prova) |
| 6 | Esporta SCORM. Tab per 3 volte, poi Esc. | Dialogo con "Demo con dati di esempio", SCORM 1.2 selezionato, formato/pagine/capitoli, avviso sull'attesa attiva (e sul quiz senza corretta se manca), "Nessun pacchetto"; il fuoco resta nel dialogo; con Esc o "Chiudi simulazione" si chiude e il fuoco torna su "Esporta SCORM". | Superata |

## Prove aggiuntive eseguite
- 1000x700: nessuno scorrimento orizzontale (larghezza documento 1000), indice chiuso di partenza e riapribile dal pulsante "Indice"; il pannello proprieta si apre da solo alla selezione e si chiude con Esc o X. A questa larghezza i pannelli coprono la pagina: la barra dei blocchi puo restare sotto il pannello finche non lo si chiude.
- 683x384 (equivale al 200% su 1366x768): nessuno scorrimento orizzontale, intestazione su due righe.
- Titolo di 80 caratteri, sequenza senza spazi di 300 caratteri, paragrafo triplicato: nessuno scorrimento orizzontale, nessun elemento fuori dalla colonna.
- "Carica 80 pagine di prova" (pulsante nascosto, compare con Tab sull'indice; oppure `?scala=1`): 80 pagine in 10 capitoli, ricerca "sintetica 7" = 10 pagine, modifica sull'ultima pagina in meno di 1 ms.
- Schede da tastiera: frecce spostano e selezionano, Tab porta nel testo; la larghezza del grassetto e riservata (nessuno spostamento del testo).
- Sposta su/giu, Duplica, Rimuovi, Aggiungi contenuto (Paragrafo e Titolo sono reali, gli altri tipi dichiarano "non disponibile in questa demo"), Esc chiude il menu e restituisce il fuoco al pulsante: provati.

## Non provato
- Lettore di schermo, zoom reale del browser al 200%, Safari/Firefox, tocco, 360x800 e 768x1024 per il player.
- Fisarmonica e quiz dentro il player su smartphone dopo le modifiche (il player e di un altro incarico).
