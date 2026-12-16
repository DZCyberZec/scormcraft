# COLLAUDO indipendente - spike "Lezione continua" (demo/)

- Data: 2026-12-15. Collaudatore indipendente: non ho scritto il codice e non l'ho modificato.
- Server: `python3 -m http.server 4173 --bind 127.0.0.1` da `demo/`, spento a fine collaudo.
- Browser: Chrome reale tramite l'estensione Claude in Chrome, scheda nuova, solo 127.0.0.1:4173. devicePixelRatio 2.
- Viewport della scheda: 1366x725 (la barra del browser toglie altezza; non ho ridimensionato la finestra per non toccare le altre schede).
- Misure a larghezza esatta: iframe della pagina vera (`/index.html` o `/player-solo.html`) alla misura voluta, dentro una pagina della stessa origine, ridotto solo con `transform: scale` per lo screenshot. Le media query e le misure CSS dentro l'iframe sono quelle della misura dichiarata. Stesso principio di `prove/cornice.html`, che non ho potuto usare perché vive fuori da `demo/`.
- Zoom 200%: emulato con un viewport CSS dimezzato (1366x768 diventa 683x384, 1440x900 diventa 720x450). Le scorciatoie di zoom del browser non sono disponibili nello strumento.
- Tastiera: tasti veri (Tab, Shift+Tab, frecce, Home/End, Invio, Spazio, Esc, Cmd+Z, Cmd+Maiusc+Z). Ho letto lo stato (DOM, `aria-*`, `document.activeElement`, `window.__stato`) da console dopo ogni tasto. I clic da script li ho usati solo per preparare i casi di stress e le misure, non come prova di tastiera.
- Evidenze: `prove/collaudo/*.jpg`.

## Risultati

| # | Prova | Ambiente | Atteso | Osservato | Esito | Evidenza |
|---|---|---|---|---|---|---|
| 1 | Percorso, passo 1: titolo + Annulla/Ripristina | scheda 1366x725, clic e tasti veri | "Il primo giorno in sede", indice aggiornato, Annulla/Ripristina con pulsanti e con Cmd+Z / Cmd+Maiusc+Z | Titolo e voce dell'indice aggiornati. Pulsante Annulla torna a "Il primo giorno" e Ripristina lo rimette. Cmd+Z e Cmd+Maiusc+Z fanno lo stesso. `aria-disabled` di Annulla/Ripristina coerente | superata | - |
| 2 | Passo 2: 3 righe nella 2ª voce della fisarmonica, poi titolo della 3ª scheda | come sopra | testo con 3 righe salvato al cambio di blocco; etichetta cambiata, testo della scheda intatto | `voci[1].testo` contiene le 3 righe. La 3ª scheda diventa "Badge temporaneo", il testo non cambia, il fuoco torna su "Modifica titolo" | superata | 01 |
| 3 | Passo 3: quiz senza risposta corretta | come sopra | avviso subito, poi correzione | "Togli la risposta corretta": tutte `corretta:false`, "Seleziona almeno una risposta corretta" nella pagina e nel pannello (`role=alert`). "Segna come corretta" su "In reception": avviso sparito. Modificata anche la risposta "In mensa" in "In mensa aziendale" | superata | 02 |
| 4 | Passo 4: attesa per tutti i dispositivi | come sopra | ambito Intero corso, spiegazione della pausa, 5 minuti | Pillola "tutti i dispositivi". Il pannello dice che il timer continua in pausa e non attesta la visione, "Esempio con durata nota, 5 minuti" | superata | 03 |
| 5 | Passo 5: Smartphone e ritorno | come sopra | il player mostra le modifiche; il ritorno conserva pagina, blocco e scorrimento | Player 390x844 (mostrato al 64%): titolo, fisarmonica con 3 righe, "In mensa aziendale", scheda rinominata. 0 elementi modificabili. Ritorno: scroll 2673,5 = 2673,5, selezione `p4-video`, pagina p4. Le schede però sono orizzontali con parole spezzate (vedi prova 18b) e il fuoco torna su "Anteprima" invece che su "Smartphone" (B1) | superata (con difetti A1, B1) | 04, 05, 06, 07 |
| 6 | Passo 6: Esporta SCORM | come sopra | SCORM 1.2, "Demo con dati di esempio", avvisi, nessun pacchetto, fuoco nel dialogo, Esc | `<dialog>` modale, SCORM 1.2 selezionato, 2004 "non disponibile in questa demo", "Pacchetto: Nessuno: è una simulazione", avviso sull'attesa. Con il quiz senza corretta compare anche l'avviso relativo. Tab e Shift+Tab restano nel dialogo. Esc chiude e il fuoco torna su "Esporta SCORM" | superata | 08 |
| 7 | Annulla/Ripristina, catena completa | come sopra | ogni modifica si annulla e si ripristina, lo stato finale è identico | 6 annullamenti portano allo stato iniziale, 6 ripristini allo stato finale (JSON dei contenuti identico). Cmd+Z mentre scrivo nel paragrafo annulla prima il testo in corso, poi la modifica precedente; DOM e stato restano allineati. Note: l'attesa non entra nella cronologia (B2); l'annullamento non porta in vista il blocco cambiato (B3) | superata | - |
| 8 | Cambio dispositivo che conserva modifiche e punto di lavoro | come sopra | modifiche e posizione conservate | vedi prova 5: contenuti identici, scroll e selezione invariati | superata | 07 |
| 9 | Schede nell'editor da tastiera | come sopra | frecce spostano e selezionano, Tab entra nel testo, fuoco visibile | ArrowRight: 2ª `aria-selected=true` e `tabindex=0`, le altre `false/-1`, pannello e `sessione.schedaAttivaId` aggiornati. ArrowLeft dalla 1ª passa alla 3ª. Tab porta al testo della scheda. Contorno 3px #1D4ED8 | superata | 09 |
| 10 | Schede nel player da tastiera | `player-solo.html`, 1366x725 | tablist, frecce, Home/End, aria-selected, visitata/completata | ArrowRight, End, Home, ArrowLeft (giro): `aria-selected` e `tabindex` corretti, un solo `tabpanel` visibile. Puntino e "visitata" sulle viste. Spazio su "Segna come completata": "completata" solo sulla 3ª, annuncio "Scheda completata" | superata | 10 |
| 11 | Fisarmonica da tastiera | come sopra | ≥56 px, aria-expanded, il contenuto spinge giù | 3 intestazioni da 56 px. Invio apre la 1ª (`aria-expanded=true`, pannello non `hidden`) e la 3ª scende di 48 px. Spazio sulla 3ª apre la 3ª e chiude la 1ª. Shift+Tab torna indietro | superata | 11 |
| 12 | Flashcard da tastiera | come sopra | Mostra risposta / Torna alla domanda, contatore, fuoco, 2 colonne | Invio: "Risposta", testo e "Torna alla domanda", il fuoco resta sul pulsante, la regione `aria-live` dice "Risposta: Tra le 8:30 e le 9:30.". Spazio torna alla domanda. Griglia 384+384 px, "Carta n di 3" | superata | 12 |
| 13 | Punti sull'immagine da tastiera | come sopra | Invio apre il dettaglio vicino al punto, Esc chiude e restituisce il fuoco | Dal punto 2: dialogo non modale accanto al punto, fuoco sul dettaglio, `aria-expanded=true` sul punto e sulla voce dell'elenco. Esc chiude e il fuoco torna su "Punto 2". Aperto dalla voce "2 Reception" dell'elenco: Esc manda il fuoco al punto sull'immagine, non alla voce da cui l'ho aperto (M1) | fallita | 13 |
| 14 | Editor 1366x768 | iframe 1366x768 | nessuno scroll orizzontale, indice 208, proprietà 300 | `scrollWidth = clientWidth = 1366` con e senza pannello. Indice 208 px, proprietà 300 px, pagina 795 px, colonna del testo 540 px. Unico elemento fuori schermo: "Carica 80 pagine" nascosto a -9999 px finché non riceve il fuoco (voluto) | superata | - |
| 15 | Editor 1440x900 | iframe 1440x900 | come sopra | 1440 = 1440. Indice 208, proprietà 300, pagina 840. La barra del blocco copre per 2 px la riga sopra: didascalia, ultima riga del blocco precedente, "Punti..." del quiz (B6) | superata | 14 |
| 16 | Player 360x800 | iframe 360x800 + pulsante "360" | nessuno scroll orizzontale, titolo 26 px, schede verticali, 1 colonna | documento 360/360, player 360/360, `aria-orientation=vertical`, h1 26 px, flashcard 1 colonna (313 px), nessun bersaglio sotto 48 px | superata | 15 |
| 17 | Player 390x844 | iframe 390x844 + "390" | come sopra | 390/390, schede verticali, h1 26 px, flashcard 343 px | superata | - |
| 18 | Player 768x1024 | iframe 768x1024 + "768" | come sopra | 768/768, schede verticali, flashcard 2 colonne (320,5 px ciascuna) | superata | - |
| 18b | Anteprima Smartphone dentro l'editor (il percorso vero) | scheda 1366x725 e iframe 1366x768 | stesse regole del player: titoli completi, verticale se non stanno in 2 righe | Con le etichette originali è verticale. Dopo il passo 2 ("Badge temporaneo") è orizzontale: "All'ingress/o" e "temporan/eo" sono spezzate a metà parola su 2-3 righe. Causa misurata: `player.js:384` divide `getBoundingClientRect().height` (ridotta dal `transform: scale(0.64-0.69)` della cornice) per l'interlinea. Righe vere [2,2,3], righe misurate [1,4; 1,4; 2,1] < 2,2, quindi resta orizzontale (A1) | fallita | 04 |
| 19 | Zoom 200% editor | iframe 683x384 e 720x450 | nessuno scroll orizzontale, tutto raggiungibile | 683/683 e 720/720, nessun elemento fuori. Testata su 2 righe (105 px), area della pagina alta 246 px. Selezionando un blocco il pannello Proprietà (340 px) si apre da solo sopra la pagina e copre i controlli "Segna come corretta" (M4). La testata resta senza testo visibile (B5) | superata (con difetti M4, B5) | 16 |
| 20 | Zoom 200% player | iframe 683x384, modo desktop | nessuno scroll orizzontale | 683/683, schede verticali, flashcard 278+278 px, nessun bersaglio sotto 48 px | superata | 17 |
| 21 | Stress nell'editor: paragrafo x3, titolo di 82 caratteri, sequenza senza spazi di 220 caratteri (etichetta della 2ª scheda) | iframe 1366x768 e 683x384, modifiche con le funzioni di `stato.js` | nessuna perdita di testo, sovrapposizione o scroll orizzontale | Testo nel DOM identico allo stato (titolo, paragrafo di lunghezza 3L+2, scheda, indice). Nessun elemento oltre la colonna, nessun elemento modificabile che trabocca, documento senza scroll orizzontale, anche con il pannello Schede aperto (la sequenza va a capo nel pannello) | superata | 18 |
| 22 | Stress nel player e nell'anteprima | `player-solo` 360/390/768 con "Paragrafo x3", "Titolo 80 caratteri", etichetta senza spazi, poi "Sequenza senza spazi"; anteprima Smartphone dell'editor con gli stessi dati | come sopra | scroll orizzontale 0 in tutti i casi, niente fuori dal player, h1 uguale allo stato, sequenza presente. Unico trabocco interno: un elemento solo per lettori di schermo largo 1 px (voluto) | superata | - |
| 23 | Indice con 80 pagine | iframe 1366x768, pulsante "Carica 80 pagine di prova" | 80 pagine, nessuno scroll orizzontale, ricerca | 80 pagine in 10 capitoli, 80 voci, l'indice scorre in verticale (808/678), ricerca "sintetica 7" = "10 pagine trovate", documento 1366/1366. Il caricamento cancella senza avviso le modifiche fatte e la cronologia (M2) | superata (con difetto M2) | 19 |
| 24 | Contrasto del testo nell'editor | iframe 1366x768, quiz selezionato, dialogo Esporta aperto; formula WCAG su colore e fondo calcolati (opacità e fondi trasparenti composti) | ≥4,5:1 (≥3:1 per testo grande) | 126 testi, minimo 5,47:1 sui testi attivi. Dialogo: minimo 5,82. Segnaposto della ricerca 6,36. Unico sotto soglia: "Aggiungi risposta" disattivato 2,65 (esente da WCAG perché inattivo) | superata | - |
| 25 | Contrasto del testo nel player, stati inclusi | `player-solo` desktop: attesa "tutti", carta girata, punto aperto, quiz sbagliato e poi giusto | ≥4,5:1 | 112 testi, minimo 5,47. Avanti bloccato: #526078 su #E9EDF2 | superata | - |
| 26 | Contrasto dei controlli e degli stati (hover, focus, disattivato, selezionato) | editor iframe 1366x768, hover con il mouse vero | ≥3:1 | Bordi di pulsanti secondari e ricerca #7A869B 3,68. Chip e "Aggiungi contenuto" 6,7. Linea della scheda attiva 5,47. Fuoco 3 px #1D4ED8 6,7 con anello bianco. Hover: Anteprima #172033 su #E8EEFC, Esporta bianco su #1A44BC, Avanzata #526078 su #F3F5F8 (tutti >4,5). Nei segmenti Desktop/Smartphone e Semplice/Avanzata l'opzione premuta si distingue solo per il fondo bianco su #F3F5F8 (1,09:1) e l'icona #172033 contro #526078 (circa 2,6:1). Per Desktop/Smartphone, solo icone, il peso del testo non aiuta (M3) | fallita | - |
| 27 | Bersagli del corsista ≥48x48 | player 360, 390, 768, 683, desktop | ≥48 px dove possibile | tutti i pulsanti e le schede ≥48 px. Radio e casella "Demo veloce" sono native da 24 px dentro etichette cliccabili alte 48 px e larghe quanto la riga | superata | - |
| 28 | prefers-reduced-motion | Chrome reale | animazioni disattivate con la preferenza | Non ho potuto emulare la preferenza: l'estensione non dà accesso a DevTools, e `matchMedia` restituisce false. Al posto della prova: ho copiato le regole del blocco `@media (prefers-reduced-motion: reduce)` di `player.css` in uno stile senza condizione. Animazione della carta = `none`, transizione del chevron = `0s`. `editor.css` mette le transizioni dentro `no-preference` | non eseguita | - |
| 29 | Onestà della demo | editor, anteprima, dialogo | nessun "Salvato su server", "Demo con dati di esempio" anche nell'export, cose simulate dichiarate, pulsanti non implementati nascosti o dichiarati | Testata "Modifiche nella demo", piede "Demo con dati di esempio: le modifiche restano solo in memoria...", nessuna occorrenza di "salvato" nella pagina. Dialogo: "Demo con dati di esempio", "Nessuno: è una simulazione". Player: "Simulazione: non c'è nessun file video.", "Demo veloce: 5 minuti diventano 10 secondi". "Avanzata" porta la scritta "illustrativa". Diapositiva libera, SCORM 2004 e le voci di "Aggiungi contenuto" dicono a vista "non disponibile in questa demo". "Aggiungi risposta" e "Rimuovi scheda" sono solo grigi: la dicitura c'è solo per i lettori di schermo, a vista compare in un avviso dopo il clic (B4) | superata (con difetto B4) | 02, 08 |
| 30 | Nessun dato inviato | `performance.getEntriesByType('resource')` dopo editor, anteprima ed export | solo l'origine locale | un'unica origine: http://127.0.0.1:4173 | superata | - |
| 31 | Perimetro del ramo | `git diff --name-only 7fb80cd HEAD`, `git status` nel worktree | solo `experiments/ux-articulate/` | 53 file cambiati, tutti in `experiments/ux-articulate/`; 0 fuori. Non tracciati: solo `prove/collaudo/` e `docs/COLLAUDO.md` (questo collaudo) | superata | - |
| 32 | Copia principale invariata | `git -C <main> status --short` | solo i soliti `??` | Ramo `sviluppo` a 7fb80cd, nessun file tracciato modificato, solo `??`: `.claude/`, 8 zip, `media/`, `scormcraft.db*`, `crates/render/src/icons.rs`. `icons.rs` è del 15/12 alle 16:21, prima della creazione dello spike (STATO.md alle 16:52), e non esiste nel worktree: non viene dallo spike. Però `docs/MAPPA-CODICE.md` lo cita come presente allo SHA 7fb80cd, e non lo è (B7) | superata | - |

**Conteggio: 33 prove. 29 superate (7 con un difetto annotato: 5, 7, 15, 19, 23, 29, 32), 3 fallite (13, 18b, 26), 1 non eseguita (28).**

## Dichiarato dai costruttori e non confermato
- `prove/ESITO-PLAYER.md` riga 3 ("360/390... aria-orientation vertical"): vero in `player-solo.html`, falso nell'anteprima Smartphone dell'editor dopo il passo 2 del percorso (prova 18b).
- `prove/ESITO-PLAYER.md` riga 8 ("Esc chiude e restituisce il focus al punto"): vero se apri dal punto; se apri dall'elenco il fuoco non torna dove eri (prova 13).
- `prove/PERCORSO-2-MINUTI.md` passo 5 "Superata": i contenuti sì, ma le schede nell'anteprima escono spezzate (prova 18b).
- `docs/MAPPA-CODICE.md`: `crates/render/src/icons.rs` non è nello SHA 7fb80cd.

## Difetti, per gravità

Bloccanti: nessuno.

### Alta
**A1 - Anteprima Smartphone dell'editor: schede orizzontali con parole spezzate a metà.**
Riproduzione: apri `index.html` in una finestra alta circa 725-768 px. Seleziona le Schede, "Modifica titolo" sulla 3ª, scrivi "Badge temporaneo", Invio. Premi Smartphone. Risultato: "All'ingress/o" e "temporan/eo" su 2-3 righe, `aria-orientation=horizontal`. Dipende dalla scala della cornice: con una scala più alta il problema può sparire.
Causa: `player.js:384` misura le righe con `getBoundingClientRect().height`, che include il `transform: scale` di `#ap-cornice`.
Correzione minima: usare `t.offsetHeight` (in px di layout, senza trasformazioni) al posto di `getBoundingClientRect().height` in quella riga. In più si può valutare `overflow-wrap: break-word` al posto di `anywhere` sulle etichette delle schede, così le parole si spezzano solo quando non c'è altro modo.

### Media
**M1 - Punti: Esc dopo l'apertura dall'elenco porta il fuoco al punto sull'immagine.**
Riproduzione: in `player-solo.html` vai con Tab alla voce "2 Reception" dell'elenco, premi Invio, poi Esc. Il fuoco va su "Punto 2: Reception" sopra l'immagine, più in alto nella pagina.
Correzione minima: in `bloccoPunti` (player.js) `apri()` riceve l'origine ("punto-" o "el-") e la salva. `chiudi()` usa quell'origine per `focoPendente`.

**M2 - "Carica 80 pagine di prova" cancella senza avviso modifiche e cronologia.**
Riproduzione: modifica il titolo, poi Tab fino a "Carica 80 pagine di prova" e premi Invio. La modifica sparisce, Annulla è disattivato e l'avviso dice solo "Caricate 80 pagine di prova".
Correzione minima: un avviso esplicito ("Le modifiche della sessione sono state sostituite dai dati di prova") oppure un `confirm()` se `puoAnnullare(stato)`. In alternativa lasciare solo `?scala=1`.

**M3 - Lo stato premuto di Desktop/Smartphone (e di Semplice/Avanzata) ha contrasto sotto 3:1.**
Riproduzione: guarda la testata. Fondo dell'opzione premuta #FFFFFF su #F3F5F8 = 1,09:1; icona #172033 contro #526078 ≈ 2,6:1. Le opzioni del dispositivo sono solo icone, quindi il grassetto non aiuta.
Correzione minima: sull'opzione `[aria-pressed=true]` aggiungere un bordo di 2 px #1D4ED8 (oppure fondo #1D4ED8 e icona bianca).

**M4 - A zoom 200% il pannello Proprietà si apre da solo e copre i controlli del blocco.**
Riproduzione: viewport 683x384, seleziona il quiz. Il pannello di 340 px si apre sopra la pagina e nasconde "Segna come corretta". Ogni volta bisogna chiuderlo. La SPEC chiede che il pannello non copra il contenuto.
Correzione minima: sotto 1100 px non aprire il pannello alla selezione; aprirlo solo con il pulsante "Proprietà" della pagina.

### Bassa
**B1 - Uscendo dall'anteprima il fuoco va su "Anteprima" anche se l'avevi aperta con "Smartphone".**
Riproduzione: Smartphone, poi "Torna all'editor": il fuoco è su "Anteprima".
Correzione: ricordare il pulsante d'origine in `apriAnteprima` e rimettere lì il fuoco in `tornaEditor`.

**B2 - L'attesa prima di proseguire (impostazione dell'intero corso) non entra in Annulla/Ripristina e sta in `stato.sessione`, non nei contenuti.**
Riproduzione: imposta "Tutti i dispositivi" e premi Annulla: si annulla la modifica precedente, l'attesa resta.
Correzione: spostare l'attesa nei contenuti (impostazioni del corso) e registrarla nella cronologia, oppure dichiararlo nel pannello.

**B3 - Annulla e Ripristina non mostrano cosa hanno cambiato.**
Riproduzione: modifica una risposta del quiz, torna in cima alla pagina e premi Annulla. La pagina non scorre e l'avviso dice solo "Annullato".
Correzione: dopo annulla/ripristina, `scrollIntoView` sul blocco toccato e un avviso con il nome del blocco.

**B4 - "Aggiungi risposta" e "Rimuovi scheda" sono solo grigi a vista.**
La dicitura "non disponibile in questa demo" ha la classe `vh` (solo lettori di schermo).
Correzione: in `editor.js:274` e `:287` usare la classe `nd`, visibile, come per le altre voci.

**B5 - A 200% la testata mostra solo icone.**
Spariscono i testi "Modifiche nella demo", Anteprima, Esporta SCORM, Desktop, Smartphone. Il nome accessibile resta; manca un `title` su Anteprima, Esporta e sui dispositivi.
Correzione: aggiungere `title`, oppure tenere visibili almeno "Esporta SCORM" e la pillola della demo.

**B6 - La barra del blocco selezionato copre per 2 px la riga sopra.**
Succede con didascalia, paragrafo e quiz a 1366 e 1440.
Correzione: 4 px di spazio in più sopra la barra (`top`/`margin`).

**B7 (documentazione) - `docs/MAPPA-CODICE.md` cita `crates/render/src/icons.rs` come presente nello SHA 7fb80cd.**
Il file non c'è: è un file non tracciato della copia principale.
Correzione: togliere la riga o segnarla come "fuori dallo SHA".

## Ripetizione dopo le correzioni

- Data: 2026-12-15. Stesso metodo del collaudo: Chrome reale (scheda nuova, chiusa a fine prova), server locale su 127.0.0.1:4173 da `demo/` (spento a fine prova; per evitare file in cache ho servito gli stessi file con `http.server` più l'intestazione `Cache-Control: no-store`), tasti veri per Invio/Esc/Tab, iframe di larghezza esatta per lo zoom 200% (683x384, 683 px effettivi).
- `node --test prove/`: 30 test, 30 superati (aggiunto `impostaAttesa: entra nella cronologia...`). `impeccable detect demo/index.html`: nessuna segnalazione (uscita 0).
- Emulazione di `prefers-reduced-motion`: vedi `prove/collaudo/REDUCED-MOTION.md`.

| Difetto | Esito | Evidenza (misurata dopo la correzione) |
|---|---|---|
| A1 schede spezzate nell'anteprima Smartphone | **corretto** | `layout()` in `player.js` usa `offsetHeight`/`offsetWidth` (px di layout, non scalati) e una sonda per la parola più larga in grassetto. Cornice a `scale(0,63)`: etichette originali, "Badge temporaneo", "Responsabilità", "Badge di carta e colloquio con il capo" danno `aria-orientation=vertical`; "Uno/Due/Tre" resta orizzontale. Prima "Badge temporaneo" restava orizzontale a 3 righe (66 px). Limite: la soglia è prudente (28 px riservati al segno visitata/completata), quindi con 3 schede su 390 px quasi ogni parola lunga passa in verticale |
| M1 Esc dai punti aperti dall'elenco | **corretto** | Tasti veri su `player-solo.html`: dalla voce "el-p4-punto-2", Invio porta il fuoco sul dettaglio, Esc lo riporta a `el-p4-punto-2`. Dal punto sull'immagine: Esc torna a `punto-p4-punto-2` (invariato) |
| M2 "Carica 80 pagine di prova" | **corretto** | Dialogo modale `<dialog>` con titolo e descrizione (modifiche e cronologia di Annulla/Ripristina vanno perse). Invio sul pulsante: fuoco su "Annulla", nulla cambia; Esc chiude e il fuoco torna al pulsante (12 pagine, modifica intatta); "Sostituisci con le 80 pagine" carica 80 pagine, cronologia vuota, avviso "Caricate 80 pagine di prova" |
| M3 contrasto Desktop/Smartphone e Semplice/Avanzata | **corretto** | Formula WCAG sui colori calcolati. Opzione attiva: fondo #1D4ED8 contro il fondo del segmento #F3F5F8 = **6,14:1**; icona/testo bianchi su #1D4ED8 = **6,70:1** (prima 1,09:1 e circa 2,6:1). Opzione non attiva #526078 su #F3F5F8 = 5,47:1 (invariato). Bordo del segmento #7A869B su bianco 3,68:1 |
| M4 zoom 200%: il pannello Proprietà si apre da solo | **corretto** | Iframe 683x384: selezionando schede o quiz `#proprieta` resta nascosto e la barra del blocco è visibile; "Proprietà" lo apre, "Chiudi" lo chiude. Si apre da solo solo da 1100 px in su. Se lo apri tu, sotto 1100 px resta un pannello sovrapposto alla pagina (non spinge il contenuto): è una scelta, non una correzione. Dopo la revisione: se allarghi/restringi la finestra e il layout passa sotto 1100 px, anche il pannello Proprietà si chiude (`largo` change in `editor.js`), verificato in un iframe 1200 -> 900 px |
| B1 fuoco all'uscita dall'anteprima | **corretto** | Da "Smartphone" e "Torna all'editor" il fuoco torna su "Smartphone"; da "Anteprima" torna su "Anteprima" (`ui.origineAnteprima` in `editor.js`). Dopo la revisione: `ui.vista !== "editor"` ignora Annulla/Ripristina da anteprima, e il fuoco prenotato (`focusDopo`, `focoPendente`) non resta più in sospeso se la scheda è già attiva; il caso B1 non cambia |
| B2 attesa non annullabile | **corretto** | `impostaAttesa` ora passa da `modifica()`: l'attesa vive in `contenuti.impostazioni.attesa` (assente = disattivata), `sessione.attesa` ne è lo specchio e le firme non cambiano. Nel browser: "Tutti i dispositivi", Annulla riporta "Disattivata" e il radio si aggiorna. Test `impostaAttesa: entra nella cronologia...` |
| B3 annulla non mostra cosa ha cambiato | **corretto** | Dopo Annulla da cima pagina (`scrollTop` 0) il quiz è portato in vista (`scrollTop` 2261) e l'avviso dice "Annullato: Quiz". Vale anche per Ripristina e per l'attesa (porta al video) |
| B4 "Aggiungi risposta" / "Rimuovi scheda" | **corretto** | La dicitura "non disponibile in questa demo" è ora visibile (classe `nd`, colore #526078, contrasto non rimisurato) sotto l'etichetta; il pulsante non ha più opacità .6 e ha bordo tratteggiato |
| B5 testata a zoom 200% | **corretto** | Iframe 683 px: "Esporta SCORM" con testo visibile; `title` su Desktop, Smartphone, Anteprima ed Esporta. Testata alta 141 px (prima 105 px senza testo; con il solo testo di Esporta era 153 px prima di ridurre lo spazio). Area della pagina 210 px. Nessuno scroll orizzontale |
| B6 barra del blocco sulla riga sopra | **corretto** | Spazio sopra i blocchi 60 px (prima 52). Distanza tra il bordo alto della barra (46 px) e la riga sopra: 4 px su paragrafo, immagine, quiz e schede a 1512 px e a 683 px (prima -2 px, cioè sovrapposta) |
| B7 `docs/MAPPA-CODICE.md` su `icons.rs` | **corretto** | Riga separata: "aggiunto dopo lo SHA di partenza 7fb80cd, commit 4bd952c" (`git cat-file -t 4bd952c` = commit) |
| Prova 28 `prefers-reduced-motion` | **superata** (prima non eseguita) | Emulata con CDP `Emulation.setEmulatedMedia`: `matchMedia` true; animazione della carta `pl-appari` diventa `none`; transizioni del chevron e del toast da 0,2/0,15 s a 0 s. Dettagli in `prove/collaudo/REDUCED-MOTION.md` |

Non verificato qui: la finestra del browser reale era 1512x762, non 1366x725, quindi le misure a 1366 e 1440 della prova 15 non sono state rifatte (la correzione B6 è uguale a qualunque larghezza sopra 760 px).
