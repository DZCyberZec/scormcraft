# Matrice Rise 360 → SCORMCraft

Generata da `genera_matrice.py` (giudizi in `matrice_dati.py`) su `RISE.md`. Stato del ramo `spike/builder-import-20261216`.

## Metodo

- Voci e ID da `RISE.md`; "Funzione" e il titolo della voce. Categoria dal campo "Tipo": "specifica Articulate" = ESCLUDERE (si tiene il bisogno e l'equivalente indipendente), il resto RIPROPORRE.
- **Stato** = cosa fa oggi il prodotto (Studio, player, export). Per le voci escluse e lo stato dell'equivalente. Il builder v2 e un prototipo non collegato al prodotto: e citato ma non vale da solo come "si".
- **Crea** = un autore la ottiene da zero in Studio oggi. **Recupera** = l'import Rise la porta. **Modifica** = si cambia in Studio. **Salva** = il formato del corso la conserva. **Riesporta** = arriva nel pacchetto e funziona nel player. n.a. = la capacita non ha senso per quella voce.
- "parziale" = esiste un equivalente piu povero, manuale (es. pulsanti + livelli + trigger al posto di un blocco) o solo in un livello (schema o player senza UI).
- Evidenza = prima riga del file che corrisponde a un'ancora cercata dallo script. Indica dove guardare, non dimostra da sola il giudizio. Per i "no" l'assenza viene da ricerche testuali nel codice, non da prove nell'app.
- Nessuna prova nell'interfaccia, nessun LMS, nessun corso Rise nuovo importato per questa matrice. I giudizi vengono dalla lettura del codice.
- Un solo controllo eseguito: `scormcraft_render::html::sanitize` su una tabella e un link http restituisce `ab` (griglia persa) e il link senza `href`.
- Priorita: P1 = 30 voci che servono alla fedelta dei corsi importati o sono la base del builder; P2 = utile al formatore; P3 = di nicchia; "-" = niente da fare.
- "Dove e come": posizioni nella struttura di `experiments/ux-builder-v2` (libreria blocchi, barra blocco, pannello proprieta, indice, intestazione) piu "Impostazioni corso", che in v2 non esiste ancora.
- Nei corsi campione (`locale/censimento.jsonl`, 8 cartelle) i blocchi piu usati sono continua, titoli, video e domande a scelta; le lezioni sono tutte a blocchi.

## Conteggi

Voci: 410. RIPROPORRE 356, ESCLUDERE ecosistema 54.

| Stato attuale | RIPROPORRE | ESCLUDERE (equivalente) | Totale |
|---|---|---|---|
| si | 55 | 0 | 55 |
| parziale | 203 | 19 | 222 |
| no | 88 | 34 | 122 |
| non verificato | 10 | 1 | 11 |

| Priorita | Voci |
|---|---|
| P1 | 30 |
| P2 | 122 |
| P3 | 233 |
| - | 25 |

| Capacita | si | parziale | no | ? | n.a. |
|---|---|---|---|---|---|
| Crea | 136 | 104 | 122 | 0 | 48 |
| Recupera | 23 | 54 | 167 | 4 | 162 |
| Modifica | 156 | 98 | 103 | 0 | 53 |
| Salva | 208 | 35 | 108 | 0 | 59 |
| Riesporta | 161 | 109 | 110 | 0 | 30 |

| Area | Voci | si | parziale | no | non verificato | P1 |
|---|---|---|---|---|---|---|
| STR | 19 | 8 | 6 | 5 | 0 | 2 |
| LEZ | 18 | 1 | 13 | 4 | 0 | 2 |
| BLK | 19 | 5 | 11 | 3 | 0 | 2 |
| TXT | 34 | 3 | 21 | 10 | 0 | 3 |
| IMG | 23 | 4 | 10 | 9 | 0 | 1 |
| MED | 35 | 3 | 21 | 10 | 1 | 2 |
| INT | 47 | 1 | 34 | 11 | 1 | 5 |
| CUS | 14 | 1 | 6 | 7 | 0 | 0 |
| DIV | 10 | 1 | 8 | 1 | 0 | 2 |
| KC | 9 | 3 | 5 | 1 | 0 | 1 |
| QZ | 16 | 5 | 9 | 2 | 0 | 2 |
| QS | 26 | 2 | 11 | 11 | 2 | 2 |
| NAV | 15 | 3 | 7 | 5 | 0 | 1 |
| THM | 15 | 2 | 11 | 2 | 0 | 0 |
| ACC | 14 | 1 | 6 | 3 | 4 | 0 |
| PRE | 6 | 1 | 5 | 0 | 0 | 1 |
| PUB | 23 | 6 | 6 | 10 | 1 | 1 |
| TRK | 17 | 3 | 3 | 10 | 1 | 3 |
| AI | 27 | 0 | 20 | 6 | 1 | 0 |
| COL | 12 | 2 | 7 | 3 | 0 | 0 |
| TRA | 11 | 0 | 2 | 9 | 0 | 0 |

## I 30 P1, in ordine di lavoro

Fondamenta citate nelle dipendenze:

- **F-A**: builder collegato al formato Course (apri, salva, riesporta con crates/core, crates/edit, crates/export); oggi v2 salva solo JSON in localStorage
- **F-B**: lezione continua come slide a flusso che scorre (misurare editor e player con 30 blocchi, INTEGRAZIONE.md passo C)
- **F-C**: blocco a voci modificabile (pulsanti + livelli + trigger generati, oppure nuovo tipo di schema)
- **F-D**: testo ricco in pagina e allowlist di render/html.rs (tabelle, http)
- **F-E**: pannello "Impostazioni corso" nel builder (v2 ha solo il pannello tema)
- **F-F**: modello del quiz: blocco in pagina contro slide quiz (RIUSO-CORE.md sezione 3)
- **F-G**: campo di schema facoltativo nuovo, con prova di compatibilita (docs/decisions/0001)

| # | ID | Funzione | Stato | Recupera da Rise | Cosa fare | Dipende da |
|---|---|---|---|---|---|---|
| 1 | R-PUB-1 | SCORM 1.2 | si | n.a. | Intestazione builder: Esporta → SCORM 1.2 (riusa crates/export) | F-A |
| 2 | R-BLK-1 | Libreria blocchi e barra rapida | si | n.a. | Libreria blocchi v2 ("Aggiungi blocco", "+", "/") | F-A |
| 3 | R-LEZ-1 | Lezione a blocchi | parziale | parziale | Il foglio v2 e la lezione a blocchi; nel prodotto = slide a flusso. Import oggi taglia in slide fisse | F-A, F-B |
| 4 | R-BLK-18 | Annulla e ripeti | si | n.a. | Intestazione: annulla/ripristina (crates/edit, gia presente) | F-A |
| 5 | R-PRE-1 | Anteprima corso o lezione | si | n.a. | Intestazione: Anteprima corso o lezione (v2 gia) | F-A |
| 6 | R-TXT-1 | Paragrafo | si | si | Libreria testo: Paragrafo | R-BLK-1 |
| 7 | R-TXT-15 | Collegamenti | parziale | parziale | Barra testo: link a URL, lezione, blocco. Difetto: import tiene http, il player lo toglie (solo https e mailto) | F-D |
| 8 | R-TXT-19 | Blocco tabella | no | parziale | Libreria: Tabella. Difetto: render/html.rs non ammette table/tr/td, le tabelle importate perdono la griglia | F-D |
| 9 | R-IMG-13 | Testo alternativo | si | no | Pannello immagine: alt obbligatorio (v2 gia). Difetto: import Rise scrive alt vuoto | nessuna (correzione in rise.rs) |
| 10 | R-STR-6 | Sezioni | si | no | Indice v2: capitoli (= scene). Import: la riga Rise di tipo sezione va trasformata in scena; oggi scartata senza nota | nessuna (correzione in rise.rs) |
| 11 | R-STR-9 | Riordino per trascinamento | si | n.a. | Indice: trascinamento e tastiera (v2 gia prototipato) | F-A, R-STR-6 |
| 12 | R-MED-1 | Video caricato | si | si | Libreria media: Video con file proprio (v2 oggi solo indirizzo) | R-BLK-1 |
| 13 | R-MED-14 | File VTT propri | parziale | parziale | Proprieta video: carica VTT per lingua. Import non riporta i sottotitoli, Studio non li carica | R-MED-1 |
| 14 | R-INT-1 | Accordion | parziale | parziale | Libreria interattivi: Fisarmonica (v2). Import: pulsanti e livelli, 2-8 voci | F-C |
| 15 | R-INT-3 | Tab | parziale | parziale | Libreria interattivi: Schede (v2), scambiabili con fisarmonica | F-C, R-INT-1 |
| 16 | R-INT-5 | Grafico con marcatori | parziale | parziale | Libreria interattivi: Immagine con punti | F-C |
| 17 | R-INT-30 | Flashcard a griglia | parziale | parziale | Libreria interattivi: Flashcard (v2). Import: una scheda per carta, niente rotazione | F-C |
| 18 | R-INT-10 | Processo | parziale | parziale | Libreria interattivi: Processo a passi | F-C |
| 19 | R-QZ-1 | Domanda a scelta singola | si | si | Blocco/slide Domanda (v2 ha gia la scelta singola) | F-F |
| 20 | R-QZ-2 | Domanda a scelta multipla | si | si | Stessa domanda con "piu risposte corrette" (v2 oggi ne ammette una) | R-QZ-1 |
| 21 | R-KC-6 | Feedback del knowledge check | si | parziale | Proprieta domanda: feedback unico, giusto/errato, per scelta. Import tiene solo quello per scelta | R-QZ-1 |
| 22 | R-LEZ-2 | Lezione quiz | parziale | no | Indice: tipo lezione "Verifica" (scena di slide quiz + risultati). Import: la lezione quiz Rise e ESCLUSA | F-F, R-QZ-1 |
| 23 | R-QS-1 | Punteggio di superamento | parziale | parziale | Proprieta Verifica: punteggio minimo (oggi solo per corso; import usa 80%) | R-LEZ-2 |
| 24 | R-QS-2 | Tentativi | parziale | parziale | Proprieta Verifica: tentativi (oggi per domanda e per corso, non per lezione) | R-LEZ-2 |
| 25 | R-DIV-1 | Blocco Continue senza requisiti | parziale | no | Libreria struttura: Continua (rivela il seguito). Import: taglia la slide, non blocca | R-LEZ-1, F-B |
| 26 | R-DIV-2 | Continue: completare il blocco sopra | parziale | no | Proprieta Continua: "completa il blocco sopra" (import: blocca solo video, audio, quiz) | R-DIV-1, F-G |
| 27 | R-NAV-7 | Navigazione vincolata | si | parziale | Impostazioni corso: navigazione vincolata (Linear); import "restricted" → linear | F-E |
| 28 | R-TRK-1 | Completamento per percentuale vista | si | si | Impostazioni corso: completa al N% visto (presente in Studio) | F-E |
| 29 | R-TRK-9 | Interazioni quiz inviate | parziale | n.a. | Player: scrivere cmi.interactions in SCORM 1.2/2004 (oggi solo xAPI) | R-QZ-1 |
| 30 | R-TRK-2 | Completamento e superamento da quiz | parziale | no | Impostazioni corso: quale verifica decide l'esito (oggi punteggio dell'intero corso) | R-LEZ-2, F-E |

## Matrice completa

### STR

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-STR-1 | Titolo del corso | RIPROPORRE | si | crates/core/src/schema/course.rs:527; crates/scorm/src/rise.rs:228 | si | si | si | si | si | Impostazioni corso e indice (v2: doppio clic sul nome) | P2 | - |
| R-STR-2 | Descrizione del corso | RIPROPORRE | si | crates/core/src/schema/course.rs:527; crates/scorm/src/rise.rs:295 | si | si | si | si | si | Impostazioni corso: descrizione; mostrarla in copertina | P2 | - |
| R-STR-3 | Autore visualizzato | RIPROPORRE | parziale | crates/core/src/schema/course.rs:527 | parziale | no | parziale | si | parziale | Impostazioni corso: autore e organizzazione (campi gia in schema, nessuna UI ne resa verificata); leggere course.author da Rise | P3 | F-E |
| R-STR-4 | Autore nascosto per singola lezione | RIPROPORRE | no | - | no | no | no | no | no | Proprieta lezione: interruttore autore | P3 | F-G |
| R-STR-5 | Pagina di copertina | RIPROPORRE | parziale | crates/scorm/src/rise.rs:557; apps/studio/src/editor/actions.rs:363 | parziale | parziale | si | si | si | Modello "Copertina" (prima lezione) con immagine, descrizione, indice, Inizia | P2 | - |
| R-STR-6 | Sezioni | RIPROPORRE | si | apps/studio/src/editor/thumbnails.rs:59; crates/core/src/schema/course.rs:617; crates/scorm/src/rise.rs:240 | si | no | si | si | si | Indice v2: capitoli (= scene). Import: la riga Rise di tipo sezione va trasformata in scena; oggi scartata senza nota | P1 | nessuna (correzione in rise.rs) |
| R-STR-7 | Lezioni illimitate | RIPROPORRE | si | crates/core/src/schema/course.rs:617; crates/scorm/src/rise.rs:819 | si | si | si | si | si | Indice: nessun lavoro (limiti del prodotto in core/limits.rs) | P2 | - |
| R-STR-8 | Aggiunta e inserimento | RIPROPORRE | si | apps/studio/src/editor/thumbnails.rs:59; experiments/ux-builder-v2/core/tipi-blocco.js:150 | si | n.a. | si | si | si | Indice: "Nuova lezione"/"+" fra le voci | P2 | - |
| R-STR-9 | Riordino per trascinamento | RIPROPORRE | si | apps/studio/src/editor/thumbnails.rs:209; apps/studio/src/editor/thumbnails.rs:59 | si | n.a. | si | si | si | Indice: trascinamento e tastiera (v2 gia prototipato) | P1 | F-A, R-STR-6 |
| R-STR-10 | Rinomina ed elimina | RIPROPORRE | si | apps/studio/src/editor/thumbnails.rs:209; apps/studio/src/editor/actions.rs:523 | si | n.a. | si | si | si | Indice: menu "..." della voce | P2 | - |
| R-STR-11 | Duplica lezione | RIPROPORRE | si | apps/studio/src/editor/actions.rs:510 | si | n.a. | si | si | si | Indice: menu "..." (v2: duplicaLezione) | P2 | - |
| R-STR-12 | Copia lezione in altro corso | RIPROPORRE | no | - | no | n.a. | no | no | no | Menu lezione: "Copia in altro corso" (assets inclusi) | P3 | F-A |
| R-STR-13 | Icona della lezione | RIPROPORRE | no | - | no | no | no | no | no | Proprieta lezione: icona nell'indice | P3 | F-G |
| R-STR-14 | Modelli di corso | ESCLUDERE: legata all'ecosistema Articulate; bisogno: modelli di partenza riusabili | parziale | apps/studio/src/editor/actions.rs:499; apps/studio/src/editor/designs.rs:7 | si | n.a. | si | si | si | Galleria modelli (v2 ha 5 modelli lezione); equivalente: modelli SCORMCraft salvabili come corso | P3 | - |
| R-STR-15 | Modelli di lezione | ESCLUDERE: legata all'ecosistema Articulate; bisogno: modelli di lezione | parziale | apps/studio/src/editor/actions.rs:499; apps/studio/src/editor/designs.rs:7 | si | n.a. | si | si | si | Galleria modelli lezione (v2 gia prototipata) | P2 | - |
| R-STR-16 | Duplica corso | RIPROPORRE | no | apps/server/src/courses.rs:1 | no | n.a. | no | no | no | Libreria corsi: "Duplica corso" | P2 | F-A |
| R-STR-17 | Invio di una copia | ESCLUDERE: legata all'ecosistema Articulate; bisogno: esportare e importare il sorgente | parziale | crates/export/src/lib.rs:82; crates/scorm/src/lib.rs:57 | si | si | no | si | si | Equivalente: esporta il pacchetto e reimportalo (course.json incluso, senza perdite) | P3 | - |
| R-STR-18 | Cartelle e scorciatoie | RIPROPORRE | no | - | no | n.a. | no | no | no | Libreria corsi: cartelle | P3 | - |
| R-STR-19 | Cestino | RIPROPORRE | parziale | apps/studio/src/library.rs:491; crates/store/src/courses.rs:1 | no | n.a. | no | no | no | Libreria corsi: cestino e ripristino (lo store usa deleted_at, manca la UI) | P2 | - |

### LEZ

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-LEZ-1 | Lezione a blocchi | RIPROPORRE | parziale | crates/core/src/schema/slides.rs:556; crates/core/src/schema/blocks.rs:1117; crates/scorm/src/rise.rs:819 | parziale | parziale | parziale | si | parziale | Il foglio v2 e la lezione a blocchi; nel prodotto = slide a flusso. Import oggi taglia in slide fisse | P1 | F-A, F-B |
| R-LEZ-2 | Lezione quiz | RIPROPORRE | parziale | crates/scorm/src/rise.rs:240; crates/core/src/schema/interactions.rs:295; apps/studio/src/editor/ribbon/insert.rs:73 | parziale | no | parziale | si | parziale | Indice: tipo lezione "Verifica" (scena di slide quiz + risultati). Import: la lezione quiz Rise e ESCLUSA | P1 | F-F, R-QZ-1 |
| R-LEZ-3 | Riassunto generato come lezione | ESCLUDERE: legata all'ecosistema Articulate; bisogno: lezione di riepilogo | parziale | crates/scorm/src/rise.rs:240; apps/studio/src/editor/actions.rs:363 | no | no | si | si | si | Equivalente: modello "Riepilogo" scritto dal formatore (o via MCP) | P3 | - |
| R-LEZ-4 | Formato corso | RIPROPORRE | si | crates/core/src/schema/course.rs:617 | si | si | si | si | si | Corso = capitoli + lezioni (gia cosi) | P2 | - |
| R-LEZ-5 | Microlearning a scorrimento continuo | RIPROPORRE | parziale | crates/core/src/schema/slides.rs:556 | parziale | parziale | si | si | si | Opzione corso "pagina unica": una lezione a flusso | P3 | F-B |
| R-LEZ-6 | Microlearning a passi | RIPROPORRE | parziale | crates/core/src/schema/player_layout.rs:107; crates/player-ui/src/chrome.rs:192 | si | no | si | si | si | Lettura a passi = slide; stile indicatore nel player (Progress/SlideCounter) | P3 | - |
| R-LEZ-7 | Connect/Disconnect dei passi | RIPROPORRE | no | - | no | no | no | no | no | Proprieta blocco: "Nuovo passo da qui" | P3 | R-DIV-1 |
| R-LEZ-8 | Microlearning senza quiz | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | parziale | crates/core/src/schema/interactions.rs:980 | si | si | si | si | si | Equivalente: regola "tutte le slide viste"; nessun limite di formato da copiare | - | - |
| R-LEZ-9 | Guida (procedura) | ESCLUDERE: legata all'ecosistema Articulate; bisogno: guida operativa passo-passo | no | - | no | no | no | no | no | Equivalente: modello "Procedura a passi" (immagine + testo numerato); cattura da video fuori perimetro | P3 | - |
| R-LEZ-10 | Blocco Step della guida | ESCLUDERE: legata all'ecosistema Articulate; bisogno: procedura a passi | parziale | apps/studio/src/editor/actions.rs:363; crates/core/src/schema/slides.rs:294 | parziale | parziale | parziale | parziale | parziale | Libreria blocchi: "Passo" nel blocco Processo | P3 | F-C |
| R-LEZ-11 | Annotazioni sulle immagini della guida | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1000; crates/core/src/schema/blocks.rs:1071 | parziale | no | parziale | si | parziale | Editor immagine: frecce, forme, etichette; sfocatura dati sensibili mancante | P3 | - |
| R-LEZ-12 | Video interattivo | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:976; crates/render/src/components/video.rs:17 | parziale | no | parziale | si | parziale | Proprieta video: capitoli e trascrizione (player pronto, Studio senza UI) | P3 | R-MED-14 |
| R-LEZ-13 | Checkpoint nel video | RIPROPORRE | no | crates/core/src/schema/interactions.rs:954; crates/core/src/schema/player_layout.rs:107 | no | no | no | no | no | Proprieta video: "Domande al minuto" (cue point + livello) | P3 | F-G |
| R-LEZ-14 | Capitoli e trascrizione mostrabili | RIPROPORRE | parziale | crates/render/src/components/video.rs:17 | no | no | no | si | parziale | Proprieta video: mostra capitoli / trascrizione | P3 | R-LEZ-12 |
| R-LEZ-15 | Scenario come formato | ESCLUDERE: legata all'ecosistema Articulate; bisogno: simulazione a dialogo | parziale | crates/core/src/schema/interactions.rs:780; crates/core/src/schema/slides.rs:294 | parziale | no | parziale | si | parziale | Libreria: "Dialogo a scelte" con personaggio, scene e risposte | P3 | F-C |
| R-LEZ-16 | Training deck | ESCLUDERE: legata all'ecosistema Articulate; bisogno: slide per aula | parziale | apps/studio/src/editor/actions.rs:363; apps/studio/src/editor/designs.rs:7 | si | si | si | si | si | Equivalente: modalita presentazione con slide classiche di Studio | P3 | - |
| R-LEZ-17 | Note relatore e vista presentatore | RIPROPORRE | parziale | crates/core/src/schema/player_layout.rs:107 | si | no | si | si | si | Note slide gia presenti; vista presentatore mancante | P3 | - |
| R-LEZ-18 | Sessioni live | ESCLUDERE: legata all'ecosistema Articulate; bisogno: interazione in aula | no | - | no | n.a. | no | no | no | Fuori dal builder: richiede un servizio online | - | - |

### BLK

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-BLK-1 | Libreria blocchi e barra rapida | RIPROPORRE | si | experiments/ux-builder-v2/core/tipi-blocco.js:150; apps/studio/src/editor/ribbon/insert.rs:56 | si | n.a. | si | si | si | Libreria blocchi v2 ("Aggiungi blocco", "+", "/") | P1 | F-A |
| R-BLK-2 | Sposta su/giù | RIPROPORRE | si | apps/studio/src/editor/flow.rs:30; apps/studio/src/editor/actions.rs:296 | si | n.a. | si | si | si | Barra blocco: su/giu (v2 gia; in Studio nei contenitori a flusso) | P2 | - |
| R-BLK-3 | Gestione in blocco | RIPROPORRE | parziale | apps/studio/src/editor/actions.rs:296; apps/studio/src/editor/actions.rs:234 | parziale | n.a. | parziale | parziale | parziale | Foglio: selezione multipla con conferma eliminazione (Studio si, v2 no) | P2 | - |
| R-BLK-4 | Duplica blocco | RIPROPORRE | si | apps/studio/src/editor/actions.rs:250 | si | n.a. | si | si | si | Barra blocco: duplica (v2 gia) | P2 | - |
| R-BLK-5 | Elimina e annulla | RIPROPORRE | si | experiments/ux-builder-v2/core/stato.js:143; apps/studio/src/editor/actions.rs:296 | si | n.a. | si | si | si | Barra blocco: elimina con "Annulla" (v2 gia) | P2 | - |
| R-BLK-6 | Copia verso altro corso o lezione | RIPROPORRE | parziale | apps/studio/src/editor/actions.rs:234 | parziale | n.a. | parziale | parziale | parziale | Barra blocco: copia/incolla fra lezioni e corsi (oggi appunti solo nel corso aperto) | P2 | F-A |
| R-BLK-7 | Link al singolo blocco | RIPROPORRE | no | - | no | n.a. | no | no | no | Barra blocco: "Copia collegamento"; azione pulsante "vai al blocco" | P3 | F-G |
| R-BLK-8 | Cambio variante/tipo | RIPROPORRE | parziale | apps/studio/src/editor/designs.rs:7 | si | no | si | si | si | Barra blocco "Trasforma in" (v2: trasformazioni.js; Studio: design di slide senza perdita di testo) | P2 | F-C |
| R-BLK-9 | Conversione istantanea con AI | ESCLUDERE: legata all'ecosistema Articulate; bisogno: conversione fra tipi di blocco | no | apps/cli/src/mcp.rs:308 | no | n.a. | no | no | no | Equivalente: "Trasforma in" deterministico (R-BLK-8); AI solo via MCP | P3 | - |
| R-BLK-10 | Spaziatura sopra e sotto | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117 | si | no | si | si | si | Pannello blocco: spazio sopra/sotto S/M/L (contenitore: gap e padding) | P2 | - |
| R-BLK-11 | Sfondo del blocco | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; apps/studio/src/editor/inspector/block.rs:161 | si | no | si | si | si | Pannello blocco: sfondo (tema, tinta, immagine). Import non lo riporta (nota in rise.rs) | P2 | - |
| R-BLK-12 | Colore personalizzato e contrasto | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; apps/studio/src/editor/accessibility.rs:131 | parziale | no | si | si | si | Pannello blocco: colore con avviso di contrasto automatico | P2 | - |
| R-BLK-13 | Sfondo immagine con velatura | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566 | parziale | no | parziale | si | parziale | Pannello blocco: immagine di sfondo con velatura | P3 | - |
| R-BLK-14 | Colori di numeri, punti, pulsanti, marcatori | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1071; apps/studio/src/editor/styles.rs:73 | si | no | si | si | si | Pannello blocco: colore di numeri, marcatori e pulsanti | P3 | - |
| R-BLK-15 | Larghezza del contenuto | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117; apps/studio/src/editor/inspector/block.rs:209 | si | no | si | si | si | Pannello blocco: larghezza stretta/normale/ampia | P3 | - |
| R-BLK-16 | Modelli di blocco | RIPROPORRE | parziale | apps/studio/src/editor/actions.rs:160; apps/studio/src/editor/actions.rs:499 | parziale | n.a. | si | si | si | Barra blocco: "Salva come modello" (oggi componenti e stili nel corso, non libreria personale) | P2 | - |
| R-BLK-17 | Modelli di blocco condivisi | ESCLUDERE: legata all'ecosistema Articulate; bisogno: libreria condivisa | no | - | no | n.a. | no | no | no | Equivalente: libreria modelli esportabile come file | P3 | - |
| R-BLK-18 | Annulla e ripeti | RIPROPORRE | si | experiments/ux-builder-v2/core/stato.js:143; apps/studio/src/editor/history.rs:1 | si | n.a. | si | si | si | Intestazione: annulla/ripristina (crates/edit, gia presente) | P1 | F-A |
| R-BLK-19 | Animazione di entrata dei blocchi | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; crates/player-ui/src/app.rs:1028 | si | no | si | si | si | Impostazioni corso: animazioni blocchi on/off (nel player: per oggetto e riduzione movimento) | P3 | - |

### TXT

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-TXT-1 | Paragrafo | RIPROPORRE | si | crates/core/src/schema/blocks.rs:959; crates/scorm/src/rise.rs:760; apps/studio/src/editor/ribbon/insert.rs:56 | si | si | si | si | si | Libreria testo: Paragrafo | P1 | R-BLK-1 |
| R-TXT-2 | Paragrafo con titolo | RIPROPORRE | si | crates/core/src/schema/blocks.rs:959; crates/scorm/src/rise.rs:760 | si | si | si | si | si | Libreria testo: modello "Titolo + paragrafo" (due blocchi) | P2 | - |
| R-TXT-3 | Paragrafo con sottotitolo | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:959; crates/scorm/src/rise.rs:760 | si | parziale | si | si | si | Libreria testo: sottotitolo + testo; import non distingue il livello | P2 | - |
| R-TXT-4 | Titolo | RIPROPORRE | si | crates/core/src/schema/blocks.rs:959; crates/scorm/src/rise.rs:760 | si | si | si | si | si | Libreria testo: Titolo (v2 con livello) | P2 | - |
| R-TXT-5 | Sottotitolo | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:959; crates/scorm/src/rise.rs:760 | si | parziale | si | si | si | Titolo con livello 2/3; import usa un solo stile titolo | P2 | - |
| R-TXT-6 | Colonne | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117 | si | no | si | si | si | Libreria testo: Colonne (contenitore a griglia) | P2 | - |
| R-TXT-7 | Spazio dopo il titolo | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117 | si | no | si | si | si | Pannello blocco: spazio sotto il titolo | P3 | - |
| R-TXT-8 | Font, dimensione, stile paragrafo | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:959; apps/studio/src/editor/inspector/block.rs:294; crates/render/src/html.rs:54 | parziale | no | parziale | si | parziale | Barra testo: stile paragrafo e dimensione (oggi per tutto il riquadro) | P3 | F-D |
| R-TXT-9 | Colore testo ed evidenziazione | RIPROPORRE | parziale | crates/render/src/html.rs:54; apps/studio/src/editor/inspector/block.rs:294; crates/scorm/src/html.rs:276 | parziale | no | parziale | si | parziale | Barra testo: colore e evidenziazione sulla selezione; l'import perde i colori in linea | P2 | F-D |
| R-TXT-10 | Grassetto, corsivo, sottolineato, barrato, apice, pedice | RIPROPORRE | parziale | crates/render/src/html.rs:16; crates/scorm/src/html.rs:276; apps/studio/src/editor/canvas/inline_text.rs:49 | parziale | parziale | parziale | si | parziale | Barra testo: B I U S apice pedice (import perde il barrato) | P2 | F-D |
| R-TXT-11 | Interlinea e spaziatura lettere | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:959; crates/render/src/html.rs:54 | no | no | no | si | parziale | Pannello testo: interlinea e spaziatura (schema si, UI Studio non trovata) | P3 | - |
| R-TXT-12 | Allineamento e rientri | RIPROPORRE | parziale | apps/studio/src/editor/inspector/block.rs:294; crates/scorm/src/html.rs:276 | parziale | parziale | parziale | parziale | parziale | Barra testo: allineamento e rientri (import conserva solo il centrato) | P3 | - |
| R-TXT-13 | Pulisci formattazione e incolla senza stile | RIPROPORRE | parziale | apps/studio/src/editor/canvas/inline_text.rs:49; crates/render/src/html.rs:16 | parziale | n.a. | parziale | parziale | parziale | Barra testo: incolla pulito e "pulisci formattazione" (oggi sanitize al salvataggio) | P2 | F-D |
| R-TXT-14 | Scorciatoie da tastiera | RIPROPORRE | parziale | apps/studio/src/editor/canvas/inline_text.rs:49 | parziale | n.a. | parziale | n.a. | n.a. | Scorciatoie Ctrl/Cmd+B I K (v2: barra-formattazione.js) | P3 | F-D |
| R-TXT-15 | Collegamenti | RIPROPORRE | parziale | crates/scorm/src/html.rs:440; crates/render/src/html.rs:26; apps/studio/src/editor/inspector/block.rs:413 | parziale | parziale | parziale | si | parziale | Barra testo: link a URL, lezione, blocco. Difetto: import tiene http, il player lo toglie (solo https e mailto) | P1 | F-D |
| R-TXT-16 | Formule matematiche | RIPROPORRE | no | - | no | no | no | no | no | Libreria: Formula (LaTeX → MathML sanificato) | P3 | F-D |
| R-TXT-17 | Inserimento rapido | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Comando "/" nel testo: elenco, tabella, formula | P3 | R-TXT-19 |
| R-TXT-18 | Livelli di intestazione | RIPROPORRE | parziale | crates/render/src/html.rs:16 | parziale | no | parziale | si | parziale | Barra testo: stile Titolo 2-5 (tag ammessi, nessuna UI) | P2 | F-D |
| R-TXT-19 | Blocco tabella | RIPROPORRE | no | crates/scorm/src/html.rs:323; crates/render/src/html.rs:16 | no | parziale | no | parziale | no | Libreria: Tabella. Difetto: render/html.rs non ammette table/tr/td, le tabelle importate perdono la griglia | P1 | F-D |
| R-TXT-20 | Righe e colonne | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Editor tabella: righe e colonne | P2 | R-TXT-19 |
| R-TXT-21 | Unisci e dividi celle | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Editor tabella: unisci/dividi celle | P3 | R-TXT-19 |
| R-TXT-22 | Intestazione ombreggiata, righe alternate, bordi | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Pannello tabella: intestazione, righe alternate, bordi | P3 | R-TXT-19 |
| R-TXT-23 | Sfondo cella e allineamento | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Pannello tabella: sfondo e allineamento cella | P3 | R-TXT-19 |
| R-TXT-24 | Padding celle e larghezza tabella | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Pannello tabella: padding e larghezza | P3 | R-TXT-19 |
| R-TXT-25 | Limiti della tabella | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | no | n.a. | no | no | no | Nessuna: e un limite di Rise, non una funzione | - | - |
| R-TXT-26 | Elenco numerato | RIPROPORRE | parziale | crates/scorm/src/rise.rs:829; apps/studio/src/editor/inspector/block.rs:294 | parziale | parziale | parziale | parziale | parziale | Libreria testo: Elenco numerato (v2 gia; Studio solo HTML) | P2 | - |
| R-TXT-27 | Elenco puntato | RIPROPORRE | parziale | crates/scorm/src/rise.rs:829; apps/studio/src/editor/inspector/block.rs:294 | parziale | parziale | parziale | parziale | parziale | Libreria testo: Elenco puntato (v2 gia; Studio solo HTML) | P2 | - |
| R-TXT-28 | Elenco con caselle | RIPROPORRE | no | crates/scorm/src/rise.rs:829 | no | no | no | no | no | Libreria: Checklist interattiva. Import: diventa elenco puntato senza nota | P2 | F-C |
| R-TXT-29 | Affermazione A-D | ESCLUDERE: legata all'ecosistema Articulate; bisogno: frase in evidenza | parziale | crates/core/src/schema/blocks.rs:959; crates/scorm/src/rise.rs:760 | si | no | si | si | si | Equivalente: blocco "Frase in evidenza" | P3 | - |
| R-TXT-30 | Nota | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117; crates/scorm/src/rise.rs:760 | parziale | parziale | si | si | si | Libreria testo: Avviso/Nota con icona (v2 gia); import tiene solo il testo | P2 | - |
| R-TXT-31 | Citazione A-D | ESCLUDERE: legata all'ecosistema Articulate; bisogno: citazione con autore | parziale | crates/core/src/schema/blocks.rs:959; crates/scorm/src/rise.rs:130 | si | parziale | si | si | si | Equivalente: blocco "Citazione" con autore (import: testo e autore come paragrafi) | P2 | - |
| R-TXT-32 | Citazione su immagine | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; crates/scorm/src/rise.rs:760 | si | parziale | si | si | si | Modello: citazione sopra immagine | P3 | - |
| R-TXT-33 | Carosello di citazioni | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912 | no | parziale | parziale | si | parziale | Citazioni scorrevoli (stesso motore del carosello) | P3 | F-C |
| R-TXT-34 | Frammento di codice | RIPROPORRE | parziale | crates/render/src/html.rs:16 | parziale | parziale | parziale | si | parziale | Blocco "Codice" (tag pre/code ammessi) | P3 | F-D |

### IMG

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-IMG-1 | Immagine centrata | RIPROPORRE | si | crates/core/src/schema/blocks.rs:965; apps/studio/src/editor/ribbon/insert.rs:82; crates/scorm/src/rise.rs:717 | si | si | si | si | si | Libreria media: Immagine | P2 | - |
| R-IMG-2 | Immagine a tutta larghezza | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:965 | si | parziale | si | si | si | Pannello immagine: larghezza piena (import non riporta la larghezza) | P3 | - |
| R-IMG-3 | Banner | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:965; crates/scorm/src/rise.rs:717 | si | parziale | si | si | si | Variante "fascia" (ritaglio fisso) | P3 | - |
| R-IMG-4 | Immagine e testo | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117; crates/scorm/src/rise.rs:760 | si | parziale | si | si | si | Libreria media: Immagine e testo (v2 gia). Import impila testo e immagine | P2 | - |
| R-IMG-5 | Testo su immagine | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; crates/core/src/schema/blocks.rs:959 | si | no | si | si | si | Libreria media: Testo su immagine con velatura | P3 | - |
| R-IMG-6 | Zoom al clic | RIPROPORRE | no | crates/render/src/components/content.rs:156 | no | no | no | no | no | Pannello immagine: "Ingrandisci al clic" nel player (con Esc e fuoco) | P2 | F-G |
| R-IMG-7 | Angoli arrotondati | RIPROPORRE | si | crates/core/src/schema/blocks.rs:566; apps/studio/src/editor/inspector/block.rs:161; crates/scorm/src/rise.rs:557 | si | si | si | si | si | Pannello immagine: angoli (da tema) | P3 | - |
| R-IMG-8 | Carica, sostituisci, rimuovi | RIPROPORRE | si | apps/studio/src/editor/ribbon/insert.rs:82; apps/studio/src/editor/inspector/block.rs:353 | si | n.a. | si | si | si | Pannello immagine: carica, sostituisci, rimuovi | P2 | - |
| R-IMG-9 | Ritaglio | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:965; crates/render/src/components/content.rs:156 | no | no | no | si | parziale | Pannello immagine: ritaglio (schema e player pronti, nessuna UI) | P2 | - |
| R-IMG-10 | Ottimizzata o originale | RIPROPORRE | no | - | no | no | no | no | no | Caricamento: ottimizza o conserva originale | P3 | - |
| R-IMG-11 | Limite dimensione immagine | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | parziale | apps/server/src/courses.rs:1 | n.a. | n.a. | si | si | n.a. | Nessuna: usare i limiti propri (core/limits.rs, max upload server) | - | - |
| R-IMG-12 | Libreria stock | ESCLUDERE: legata all'ecosistema Articulate; bisogno: libreria di immagini libere | no | - | no | n.a. | no | no | no | Equivalente: raccolta di immagini libere con licenza inclusa | P3 | - |
| R-IMG-13 | Testo alternativo | RIPROPORRE | si | apps/studio/src/editor/inspector/block.rs:353; crates/scorm/src/rise.rs:724; apps/studio/src/editor/accessibility.rs:83 | si | no | si | si | si | Pannello immagine: alt obbligatorio (v2 gia). Difetto: import Rise scrive alt vuoto | P1 | nessuna (correzione in rise.rs) |
| R-IMG-14 | Immagine decorativa | RIPROPORRE | parziale | apps/studio/src/editor/accessibility.rs:83; crates/core/src/schema/blocks.rs:566 | si | no | si | si | si | Pannello immagine: casella "decorativa" (Studio: correzione in Accessibilita) | P2 | - |
| R-IMG-15 | Carosello di immagini | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912 | no | parziale | parziale | si | parziale | Libreria media: Carosello (import: pulsanti e livelli, 2-8 voci) | P2 | F-C |
| R-IMG-16 | Griglia di immagini | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117 | parziale | parziale | parziale | parziale | parziale | Libreria media: Galleria 2/3/4 colonne (import impila) | P2 | - |
| R-IMG-17 | Cambio modello galleria senza perdita | RIPROPORRE | no | - | no | n.a. | no | no | no | "Trasforma in" della galleria senza perdere immagini | P3 | R-IMG-16 |
| R-IMG-18 | Didascalie dentro accordion e tab | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912 | no | no | parziale | si | parziale | Didascalia nelle voci di accordion e tab | P3 | R-INT-1 |
| R-IMG-19 | Grafico a barre | RIPROPORRE | no | - | no | no | no | no | no | Libreria: Grafico a barre (dati → SVG con tabella alternativa) | P3 | - |
| R-IMG-20 | Grafico a linee | RIPROPORRE | no | - | no | no | no | no | no | Libreria: Grafico a linee | P3 | R-IMG-19 |
| R-IMG-21 | Grafico a torta | RIPROPORRE | no | - | no | no | no | no | no | Libreria: Grafico a torta | P3 | R-IMG-19 |
| R-IMG-22 | Dati del grafico | RIPROPORRE | no | - | no | no | no | no | no | Editor dati del grafico | P3 | R-IMG-19 |
| R-IMG-23 | Accessibilità dei grafici | RIPROPORRE | no | - | no | no | no | no | no | Tabella dati sempre presente per lettori di schermo | P3 | R-IMG-19 |

### MED

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-MED-1 | Video caricato | RIPROPORRE | si | crates/core/src/schema/blocks.rs:976; crates/render/src/components/content.rs:196; crates/scorm/src/rise.rs:717; crates/scorm/tests/import.rs:103 | si | si | si | si | si | Libreria media: Video con file proprio (v2 oggi solo indirizzo) | P1 | R-BLK-1 |
| R-MED-2 | Video dentro altri blocchi | RIPROPORRE | parziale | crates/core/src/schema/slides.rs:294; crates/scorm/src/rise.rs:717 | parziale | parziale | parziale | parziale | parziale | Video dentro le voci dei blocchi interattivi | P2 | F-C |
| R-MED-3 | Compressione e requisiti video | RIPROPORRE | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Caricamento: avviso su formato e peso; conversione fuori perimetro | P3 | - |
| R-MED-4 | Conserva qualità originale | RIPROPORRE | parziale | apps/server/src/courses.rs:1 | n.a. | n.a. | si | si | si | Il file e gia conservato com'e (nessuna ricompressione) | P3 | - |
| R-MED-5 | Larghezza, spaziatura, angoli del video | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; apps/studio/src/editor/inspector/block.rs:161 | si | no | si | si | si | Pannello video: larghezza e angoli | P3 | - |
| R-MED-6 | Miniatura | RIPROPORRE | no | crates/core/src/schema/blocks.rs:976 | no | no | no | no | no | Pannello video: immagine di anteprima (manca il campo poster) | P2 | F-G |
| R-MED-7 | Blocco dell'avanzamento video | RIPROPORRE | parziale | crates/core/src/schema/course.rs:94; crates/scorm/src/rise.rs:346; crates/scorm/tests/import.rs:103 | parziale | parziale | parziale | si | parziale | Impostazioni corso: protezione video (blocca Avanti, non il cursore) | P2 | F-E |
| R-MED-8 | Velocità di riproduzione | RIPROPORRE | parziale | crates/player-ui/src/chrome.rs:394; crates/core/src/schema/player_layout.rs:107 | si | parziale | si | n.a. | si | Impostazioni player: comando velocita on/off | P3 | - |
| R-MED-9 | Picture-in-picture | RIPROPORRE | parziale | crates/render/src/components/content.rs:196 | n.a. | n.a. | si | n.a. | si | Nessun lavoro: controlli nativi del browser | - | - |
| R-MED-10 | Niente download del video | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessuna: non promettere protezione dal download | - | - |
| R-MED-11 | Ripresa della posizione | RIPROPORRE | no | crates/player/src/lms.rs:189 | no | n.a. | no | no | no | Player: ricordare la posizione del media | P3 | - |
| R-MED-12 | Avatar video AI | ESCLUDERE: legata all'ecosistema Articulate; bisogno: video con voce senza riprese | no | crates/tts/src/lib.rs:16 | no | no | no | no | no | Equivalente: immagine + voce sintetica Kokoro | P3 | - |
| R-MED-13 | Sottotitoli automatici | RIPROPORRE | no | - | no | no | no | no | no | Proprieta video: sottotitoli automatici da trascrizione locale | P3 | R-MED-14 |
| R-MED-14 | File VTT propri | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:976; crates/render/src/components/content.rs:196; crates/scorm/src/rise.rs:717 | no | parziale | no | si | parziale | Proprieta video: carica VTT per lingua. Import non riporta i sottotitoli, Studio non li carica | P1 | R-MED-1 |
| R-MED-15 | Editor dei sottotitoli | RIPROPORRE | parziale | apps/studio/src/editor/voiceover/mod.rs:122; apps/studio/src/editor/voiceover/subtitles.rs:72 | parziale | no | parziale | si | parziale | Editor sottotitoli (esiste per la voce di slide, non per i video) | P2 | R-MED-14 |
| R-MED-16 | Tempi dei sottotitoli | RIPROPORRE | parziale | apps/studio/src/editor/voiceover/mod.rs:122 | parziale | no | parziale | si | parziale | Editor: tempi dei cue | P3 | R-MED-15 |
| R-MED-17 | Scarica o elimina sottotitoli | RIPROPORRE | parziale | apps/studio/src/editor/voiceover/subtitles.rs:72 | parziale | no | parziale | si | parziale | Editor: esporta SRT/VTT, elimina | P3 | R-MED-15 |
| R-MED-18 | Sottotitoli on/off per il corsista | RIPROPORRE | parziale | crates/player-ui/src/chrome.rs:410; crates/render/src/components/content.rs:196 | n.a. | n.a. | si | n.a. | si | Player: interruttore CC (presente) | P2 | - |
| R-MED-19 | Niente audiodescrizione nel player | RIPROPORRE | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Audiodescrizione come traccia alternativa (superare il limite) | P3 | - |
| R-MED-20 | Audio caricato | RIPROPORRE | si | crates/core/src/schema/blocks.rs:988; crates/render/src/components/content.rs:246; crates/scorm/src/rise.rs:717 | si | si | si | si | si | Libreria media: Audio | P2 | - |
| R-MED-21 | Audio registrato nel browser | RIPROPORRE | no | apps/studio/src/editor/voiceover/subtitles.rs:72 | no | n.a. | no | no | no | Proprieta audio: registra dal microfono | P3 | - |
| R-MED-22 | Audio dentro altri blocchi | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:988; crates/core/src/schema/slides.rs:294; crates/scorm/src/rise.rs:717 | parziale | parziale | parziale | parziale | parziale | Audio per voce nei blocchi interattivi e nelle domande | P3 | F-C |
| R-MED-23 | Posizione dell'audio | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; apps/studio/src/editor/inspector/block.rs:136 | si | no | si | si | si | Pannello audio: posizione del lettore | P3 | - |
| R-MED-24 | Blocco avanzamento audio | RIPROPORRE | no | crates/core/src/schema/course.rs:94 | no | no | no | no | no | Protezione anche per audio (regola media completato) | P3 | R-MED-7 |
| R-MED-25 | Volume e muto | RIPROPORRE | si | crates/player-ui/src/chrome.rs:358 | n.a. | n.a. | si | n.a. | si | Player: volume e muto (presente) | P3 | - |
| R-MED-26 | Trascrizione audio | RIPROPORRE | parziale | crates/player-ui/src/panels.rs:386; apps/studio/src/editor/voiceover/mod.rs:122 | parziale | n.a. | parziale | si | parziale | Trascrizione mostrabile (pannello Transcript del player) | P2 | - |
| R-MED-27 | Narrazione con voce sintetica | ESCLUDERE: legata all'ecosistema Articulate; bisogno: sintesi vocale | parziale | crates/tts/src/lib.rs:16; apps/studio/src/editor/voiceover/mod.rs:122 | si | no | si | si | si | Equivalente: voce sintetica locale Kokoro (presente) | P2 | - |
| R-MED-28 | Regolazione della voce | ESCLUDERE: legata all'ecosistema Articulate; bisogno: sintesi vocale regolabile | parziale | crates/tts/src/lib.rs:16 | parziale | no | parziale | si | parziale | Equivalente: voce e velocita di Kokoro; pause nel copione | P3 | - |
| R-MED-29 | Velocità dell'audio sintetico | RIPROPORRE | parziale | crates/player-ui/src/chrome.rs:394 | n.a. | n.a. | si | n.a. | si | Player: velocita (presente) | P3 | - |
| R-MED-30 | Effetti sonori AI | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | no | no | no | no | no | Nessuna: effetti audio si caricano come file | - | - |
| R-MED-31 | Contenuto web incorporato | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1029; crates/render/src/components/content.rs:338; apps/studio/src/editor/inspector/block.rs:435 | si | no | si | si | si | Libreria media: Incorpora (iframe sandbox). Import Rise non legge gli embed | P2 | - |
| R-MED-32 | Requisito HTTPS per embed | RIPROPORRE | parziale | crates/render/src/components/content.rs:338 | n.a. | n.a. | si | n.a. | si | Avviso nel pannello se l'indirizzo non e https | P3 | - |
| R-MED-33 | Embed senza pausa automatica | RIPROPORRE | non verificato | - | n.a. | n.a. | n.a. | n.a. | n.a. | Verificare nel player se l'iframe si ferma al cambio slide | P3 | - |
| R-MED-34 | Allegato scaricabile | RIPROPORRE | parziale | crates/scorm/src/rise.rs:743; apps/studio/src/editor/player_content.rs:218 | parziale | parziale | parziale | parziale | parziale | Libreria: Allegato scaricabile (oggi pannello Risorse; import: PDF, immagini, audio, video) | P2 | - |
| R-MED-35 | Nome visibile e di scarico | RIPROPORRE | parziale | crates/scorm/src/rise.rs:743; apps/studio/src/editor/player_content.rs:218 | si | si | si | si | si | Proprieta allegato: nome visibile e nome file | P3 | R-MED-34 |

### INT

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-INT-1 | Accordion | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912; crates/core/src/schema/slides.rs:294; experiments/ux-builder-v2/core/tipi-blocco.js:150 | parziale | parziale | parziale | parziale | parziale | Libreria interattivi: Fisarmonica (v2). Import: pulsanti e livelli, 2-8 voci | P1 | F-C |
| R-INT-2 | Comportamento dell'accordion | RIPROPORRE | no | experiments/ux-builder-v2/core/tipi-blocco.js:150 | no | n.a. | no | no | no | Pannello: prima voce aperta, piu voci aperte (v2 gia) | P3 | R-INT-1 |
| R-INT-3 | Tab | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912; crates/core/src/schema/slides.rs:294; experiments/ux-builder-v2/core/tipi-blocco.js:150 | parziale | parziale | parziale | parziale | parziale | Libreria interattivi: Schede (v2), scambiabili con fisarmonica | P1 | F-C, R-INT-1 |
| R-INT-4 | Contenuto di accordion e tab | RIPROPORRE | parziale | crates/scorm/src/rise.rs:760; crates/core/src/schema/slides.rs:294 | parziale | parziale | parziale | parziale | parziale | Voce: immagine con alt, video, audio | P2 | R-INT-1 |
| R-INT-5 | Grafico con marcatori | RIPROPORRE | parziale | crates/scorm/src/rise.rs:999; crates/core/src/schema/blocks.rs:1071; apps/studio/src/editor/ribbon/insert.rs:56 | parziale | parziale | parziale | parziale | parziale | Libreria interattivi: Immagine con punti | P1 | F-C |
| R-INT-6 | Immagine del grafico | RIPROPORRE | parziale | crates/scorm/src/rise.rs:999; crates/core/src/schema/blocks.rs:965 | parziale | parziale | parziale | parziale | parziale | Pannello: sostituisci, alt, larghezza, angoli | P2 | R-INT-5 |
| R-INT-7 | Gestione dei marcatori | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1071; apps/studio/src/editor/ribbon/insert.rs:56 | parziale | n.a. | parziale | parziale | parziale | Foglio: clic per aggiungere il punto, trascina, riordina | P2 | R-INT-5 |
| R-INT-8 | Stile e colore dei marcatori | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1071 | parziale | no | parziale | si | parziale | Pannello: numero o icona, colore | P3 | R-INT-5 |
| R-INT-9 | Contenuto del marcatore | RIPROPORRE | parziale | crates/scorm/src/rise.rs:999; crates/core/src/schema/blocks.rs:1071 | parziale | parziale | parziale | si | parziale | Punto: titolo, testo, media, audio (import toglie i media del punto) | P2 | R-INT-5 |
| R-INT-10 | Processo | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912; crates/core/src/schema/slides.rs:294 | parziale | parziale | parziale | parziale | parziale | Libreria interattivi: Processo a passi | P1 | F-C |
| R-INT-11 | Introduzione e sintesi del processo | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912 | no | parziale | parziale | si | parziale | Processo: introduzione e sintesi facoltative | P3 | R-INT-10 |
| R-INT-12 | Passi del processo | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912 | parziale | parziale | parziale | parziale | parziale | Processo: aggiungi/riordina passi con rinumerazione | P2 | R-INT-10 |
| R-INT-13 | Etichetta del passo | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912 | no | no | parziale | parziale | parziale | Processo: etichetta del passo | P3 | R-INT-10 |
| R-INT-14 | Timeline | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912; crates/scorm/src/rise.rs:130 | parziale | parziale | parziale | si | parziale | Libreria interattivi: Linea del tempo. Import non legge il campo data | P2 | F-C |
| R-INT-15 | Eventi della timeline | RIPROPORRE | parziale | crates/scorm/src/rise.rs:912 | parziale | parziale | parziale | parziale | parziale | Timeline: aggiungi, riordina, media | P3 | R-INT-14 |
| R-INT-16 | Scenario ramificato | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780; crates/core/src/schema/slides.rs:294 | parziale | no | parziale | si | parziale | Libreria: Scenario ramificato (scene, personaggio, risposte) | P2 | F-C |
| R-INT-17 | Gestione delle scene | RIPROPORRE | parziale | apps/studio/src/editor/story/graph.rs:151; crates/core/src/schema/interactions.rs:780 | parziale | no | parziale | si | parziale | Editor scene dello scenario (vista a grafo come Story View) | P3 | R-INT-16 |
| R-INT-18 | Dialogo con risposte | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780 | parziale | no | parziale | si | parziale | Scena: fino a tre risposte con feedback | P3 | R-INT-16 |
| R-INT-19 | Destinazione della risposta | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780 | si | no | si | si | si | Risposta: destinazione (scena, fine, riprova) | P3 | R-INT-16 |
| R-INT-20 | Passaggio di solo testo | RIPROPORRE | parziale | crates/core/src/schema/slides.rs:294 | si | no | si | si | si | Scena di solo testo | P3 | R-INT-16 |
| R-INT-21 | Sfondo e personaggio | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:965 | parziale | no | parziale | si | parziale | Sfondo e personaggio (immagini proprie) | P3 | R-INT-16 |
| R-INT-22 | Fine scenario e ricomincia | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780 | parziale | no | parziale | si | parziale | Schermata finale e "ricomincia" | P3 | R-INT-16 |
| R-INT-23 | Descrizioni di scena | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566 | si | no | si | si | si | Descrizione di scena per lettori di schermo | P3 | R-INT-16 |
| R-INT-24 | Anteprima dello scenario | RIPROPORRE | parziale | apps/studio/src/editor/preview.rs:15 | parziale | n.a. | parziale | n.a. | n.a. | Anteprima dal punto corrente | P3 | R-INT-16 |
| R-INT-25 | Attività di smistamento | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:196; crates/player/src/grade.rs:53; apps/studio/src/editor/ribbon/insert.rs:73 | si | no | si | si | si | Libreria verifica: Smistamento (slide "Drag and drop" di Studio). Contenuto Rise: import da verificare | P2 | F-F |
| R-INT-26 | Limiti dello smistamento | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessuna: limiti di Rise; usare i limiti del prodotto | - | - |
| R-INT-27 | Inserimento multiplo | RIPROPORRE | no | - | no | no | no | no | no | Editor voci: incolla un elenco | P3 | R-INT-25 |
| R-INT-28 | Feedback dello smistamento | RIPROPORRE | parziale | crates/player/src/grade.rs:53; crates/core/src/schema/interactions.rs:196 | parziale | no | parziale | si | parziale | Smistamento non valutato con conteggio al primo colpo | P3 | R-INT-25 |
| R-INT-29 | Smistamento da tastiera e clic | RIPROPORRE | non verificato | crates/core/src/schema/interactions.rs:196 | n.a. | n.a. | si | n.a. | si | Verificare tastiera e annunci del drag-drop nel player | P2 | R-INT-25 |
| R-INT-30 | Flashcard a griglia | RIPROPORRE | parziale | crates/scorm/src/rise.rs:896; experiments/ux-builder-v2/core/tipi-blocco.js:150 | parziale | parziale | parziale | parziale | parziale | Libreria interattivi: Flashcard (v2). Import: una scheda per carta, niente rotazione | P1 | F-C |
| R-INT-31 | Flashcard a pila | RIPROPORRE | no | crates/scorm/src/rise.rs:896 | no | no | no | no | no | Flashcard: variante a pila | P3 | R-INT-30 |
| R-INT-32 | Fronte e retro | RIPROPORRE | parziale | crates/scorm/src/rise.rs:896 | parziale | parziale | parziale | parziale | parziale | Carta: fronte/retro con testo, immagine, alt, audio (import mostra un solo media) | P2 | R-INT-30 |
| R-INT-33 | Gestione delle carte | RIPROPORRE | parziale | crates/scorm/src/rise.rs:896; experiments/ux-builder-v2/core/tipi-blocco.js:150 | parziale | parziale | parziale | parziale | parziale | Carte: aggiungi, elimina, riordina | P2 | R-INT-30 |
| R-INT-34 | Dimensione e suggerimento di rotazione | RIPROPORRE | no | - | no | no | no | no | no | Pannello: dimensione e suggerimento "gira" | P3 | R-INT-30 |
| R-INT-35 | Pulsante singolo | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1009; apps/studio/src/editor/inspector/block.rs:517 | si | ? | si | si | si | Libreria: Pulsante (presente in Studio) | P2 | - |
| R-INT-36 | Pila di pulsanti | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1009; crates/core/src/schema/blocks.rs:1117 | si | ? | si | si | si | Libreria: Gruppo di pulsanti | P3 | - |
| R-INT-37 | Destinazione: pagina web o URL relativo | RIPROPORRE | si | apps/studio/src/editor/inspector/block.rs:413; crates/core/src/schema/blocks.rs:1009 | si | ? | si | si | si | Pannello pulsante: apri pagina web | P2 | - |
| R-INT-38 | Destinazione: email | RIPROPORRE | parziale | crates/scorm/src/html.rs:440 | no | no | parziale | si | parziale | Pannello pulsante: email (link mailto nel testo) | P3 | - |
| R-INT-39 | Destinazione: altra lezione | RIPROPORRE | parziale | apps/studio/src/editor/inspector/block.rs:413 | si | no | si | si | si | Pannello pulsante: vai a lezione (import perde la destinazione interna) | P2 | - |
| R-INT-40 | Destinazione: esci dal corso | RIPROPORRE | parziale | apps/studio/src/editor/triggers/kinds.rs:61; crates/player-ui/src/chrome.rs:305 | si | no | si | n.a. | si | Pannello pulsante: esci dal corso (azione trigger ExitCourse) | P3 | - |
| R-INT-41 | Aspetto del pulsante | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1009; apps/studio/src/editor/inspector/block.rs:517; apps/studio/src/editor/styles.rs:73 | si | no | si | si | si | Pannello pulsante: colore, angoli, larghezza | P3 | - |
| R-INT-42 | Sondaggio: scala lineare | RIPROPORRE | no | - | no | no | no | no | no | Libreria verifica: Sondaggio a scala | P3 | F-G |
| R-INT-43 | Sondaggio: sentiment | RIPROPORRE | no | - | no | no | no | no | no | Sondaggio a sentiment | P3 | R-INT-42 |
| R-INT-44 | Sondaggio: scelta singola o multipla | RIPROPORRE | no | - | no | no | no | no | no | Sondaggio a scelta | P3 | R-INT-42 |
| R-INT-45 | Sondaggio: risposta breve o lunga | RIPROPORRE | no | - | no | no | no | no | no | Risposta aperta | P3 | R-INT-42 |
| R-INT-46 | Sondaggio obbligatorio | RIPROPORRE | no | - | no | no | no | no | no | Sondaggio obbligatorio | P3 | R-INT-42 |
| R-INT-47 | Sondaggio anonimo | RIPROPORRE | no | - | no | no | no | no | no | Anonimato dichiarato in modo onesto | P3 | R-INT-42 |

### CUS

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-CUS-1 | Blocco codice scritto a mano | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1029; apps/studio/src/editor/inspector/block.rs:435; crates/render/src/components/content.rs:338 | parziale | no | parziale | si | parziale | Libreria avanzati: Codice HTML (campo "Embed", sandbox); anteprima dal vivo mancante | P3 | - |
| R-CUS-2 | Blocco da progetto ZIP | RIPROPORRE | no | - | no | no | no | no | no | Libreria avanzati: pacchetto ZIP con index.html | P3 | - |
| R-CUS-3 | Segnale di completamento dal codice | RIPROPORRE | no | crates/render/src/components/content.rs:338 | no | no | no | no | no | Messaggio di completamento dall'iframe verso il player | P3 | F-G |
| R-CUS-4 | Aspetto del blocco codice | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566 | si | no | si | si | si | Pannello blocco: sfondo, spazio, altezza | P3 | - |
| R-CUS-5 | Limiti del blocco codice | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessuna: limiti di Rise | - | - |
| R-CUS-6 | Editor blocco custom | RIPROPORRE | si | apps/studio/src/editor/ribbon/insert.rs:56; crates/core/src/schema/blocks.rs:1117 | si | n.a. | si | si | si | Gia coperto: e l'editor di slide di Studio | P3 | - |
| R-CUS-7 | Layout responsive o fisso | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1117; crates/core/src/schema/slides.rs:556 | si | no | si | si | si | Slide libera o a flusso | P3 | - |
| R-CUS-8 | Trigger al clic | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780 | si | no | si | si | si | Trigger: mostra/nascondi/alterna (presenti) | P3 | - |
| R-CUS-9 | Ordine del focus e alt nei custom | RIPROPORRE | parziale | crates/core/src/schema/a11y.rs:22; crates/core/src/schema/blocks.rs:566; apps/studio/src/editor/accessibility.rs:83 | parziale | n.a. | parziale | parziale | parziale | Accessibilita: ordine del focus e alt degli oggetti | P2 | - |
| R-CUS-10 | Modelli custom predefiniti | ESCLUDERE: legata all'ecosistema Articulate; bisogno: modelli pronti | parziale | apps/studio/src/editor/designs.rs:7; apps/studio/src/editor/actions.rs:499 | parziale | n.a. | si | si | si | Equivalente: galleria di design SCORMCraft (presente) | P3 | - |
| R-CUS-11 | Blocco Storyline | ESCLUDERE: legata all'ecosistema Articulate; bisogno: interazione autonoma da strumento esterno | no | crates/render/src/components/content.rs:338 | no | no | no | no | no | Equivalente: pacchetto ZIP autonomo (R-CUS-2) o import del file .story | P3 | - |
| R-CUS-12 | Larghezza e stile Storyline | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | crates/core/src/schema/blocks.rs:566 | no | no | no | no | no | Larghezza del blocco (vale R-CUS-4) | - | - |
| R-CUS-13 | Completamento e tracciamento Storyline | ESCLUDERE: legata all'ecosistema Articulate; bisogno: completamento da un'attività incorporata | no | crates/core/src/schema/interactions.rs:954 | no | no | no | no | no | Equivalente: completamento da attivita incorporata (R-CUS-3) | P3 | R-CUS-3 |
| R-CUS-14 | Ripresa Storyline | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessuna: e un limite | - | - |

### DIV

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-DIV-1 | Blocco Continue senza requisiti | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1009; crates/scorm/src/rise.rs:819 | si | no | si | si | si | Libreria struttura: Continua (rivela il seguito). Import: taglia la slide, non blocca | P1 | R-LEZ-1, F-B |
| R-DIV-2 | Continue: completare il blocco sopra | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780; crates/core/src/schema/interactions.rs:954; crates/scorm/src/rise.rs:292 | parziale | no | parziale | si | parziale | Proprieta Continua: "completa il blocco sopra" (import: blocca solo video, audio, quiz) | P1 | R-DIV-1, F-G |
| R-DIV-3 | Continue: completare tutto sopra | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:954; apps/studio/src/editor/slide_props.rs:180 | parziale | no | parziale | si | parziale | Proprieta Continua: "completa tutto sopra" | P2 | R-DIV-2 |
| R-DIV-4 | Etichetta e suggerimento del Continue | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1009; apps/studio/src/editor/inspector/block.rs:517 | si | no | si | si | si | Proprieta Continua: etichetta e suggerimento | P3 | R-DIV-1 |
| R-DIV-5 | Stile del Continue | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1009 | si | no | si | si | si | Proprieta Continua: stile da tema | P3 | R-DIV-1 |
| R-DIV-6 | Blocchi che si possono rendere obbligatori | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:954; apps/studio/src/editor/slide_props.rs:180 | parziale | no | parziale | si | parziale | Regola "obbligatorio" su ogni blocco interattivo | P2 | R-DIV-2 |
| R-DIV-7 | Continue in fondo alla lezione | RIPROPORRE | si | crates/player-ui/src/chrome.rs:247 | si | n.a. | si | n.a. | si | Player: Avanti a fine lezione (presente) | P3 | - |
| R-DIV-8 | Divisore | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1000; experiments/ux-builder-v2/core/tipi-blocco.js:150; crates/scorm/src/rise.rs:819 | si | no | si | si | si | Libreria struttura: Separatore (v2). Import lo scarta | P3 | - |
| R-DIV-9 | Divisore numerato | RIPROPORRE | no | crates/scorm/src/rise.rs:819 | no | no | no | no | no | Separatore numerato | P3 | R-DIV-8 |
| R-DIV-10 | Spaziatore | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:1000; experiments/ux-builder-v2/core/tipi-blocco.js:150 | si | no | si | si | si | Separatore "spazio" (v2) | P3 | - |

### KC

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-KC-1 | Scelta singola | RIPROPORRE | si | apps/studio/src/editor/ribbon/insert.rs:73; crates/scorm/src/rise.rs:1040; crates/player/src/grade.rs:53 | si | si | si | si | si | Libreria verifica: Domanda (v2 "Quiz"); import → slide quiz | P2 | F-F |
| R-KC-2 | Scelta multipla | RIPROPORRE | si | crates/core/src/schema/interactions.rs:196; crates/scorm/src/rise.rs:1040; apps/studio/src/editor/inspector/question_settings.rs:35 | si | si | si | si | si | Domanda a risposta multipla | P2 | - |
| R-KC-3 | Completamento testo | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:196; crates/scorm/src/rise.rs:1040; apps/studio/src/editor/ribbon/insert.rs:73 | si | parziale | si | si | si | Completamento testo (import: solo testo) | P2 | F-F |
| R-KC-4 | Abbinamento | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:196; crates/scorm/src/rise.rs:1040; apps/studio/src/editor/ribbon/insert.rs:73 | si | parziale | si | si | si | Abbinamento (import: solo testo) | P2 | F-F |
| R-KC-5 | Domanda pescata dalla banca | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:295; apps/studio/src/editor/ribbon/insert.rs:78; crates/player/src/engine.rs:1873 | si | no | si | si | si | Blocco "Domanda dalla banca" | P3 | F-F |
| R-KC-6 | Feedback del knowledge check | RIPROPORRE | si | crates/core/src/schema/interactions.rs:117; crates/scorm/src/rise.rs:1040; apps/studio/src/editor/inspector/question_settings.rs:35 | si | parziale | si | si | si | Proprieta domanda: feedback unico, giusto/errato, per scelta. Import tiene solo quello per scelta | P1 | R-QZ-1 |
| R-KC-7 | Senza punteggio né impostazioni quiz | RIPROPORRE | parziale | crates/core/src/schema/course.rs:49 | si | no | si | si | si | Verifica di allenamento non valutata (oggi modalita per tutto il corso) | P2 | F-G |
| R-KC-8 | Audio nelle domande | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:988; apps/studio/src/editor/voiceover/mod.rs:122 | no | no | parziale | si | parziale | Audio sulla domanda (voce della slide) | P3 | - |
| R-KC-9 | Analisi dei knowledge check | ESCLUDERE: legata all'ecosistema Articulate; bisogno: statistiche per domanda | no | crates/player/src/xapi.rs:320 | no | no | no | no | no | Report per domanda (da dati LMS o xAPI) | P3 | R-TRK-9 |

### QZ

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-QZ-1 | Domanda a scelta singola | RIPROPORRE | si | crates/core/src/schema/interactions.rs:196; crates/scorm/src/rise.rs:1040; apps/studio/src/editor/inspector/question_settings.rs:35; crates/player/src/grade.rs:53 | si | si | si | si | si | Blocco/slide Domanda (v2 ha gia la scelta singola) | P1 | F-F |
| R-QZ-2 | Domanda a scelta multipla | RIPROPORRE | si | crates/core/src/schema/interactions.rs:196; crates/scorm/src/rise.rs:1040; apps/studio/src/editor/inspector/question_settings.rs:35 | si | si | si | si | si | Stessa domanda con "piu risposte corrette" (v2 oggi ne ammette una) | P1 | R-QZ-1 |
| R-QZ-3 | Cambio fra scelta singola e multipla | RIPROPORRE | si | apps/studio/src/editor/inspector/question_settings.rs:35; crates/core/src/schema/interactions.rs:196 | si | n.a. | si | si | si | Proprieta domanda: interruttore singola/multipla | P2 | - |
| R-QZ-4 | Completamento testo | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:196; crates/player/src/grade.rs:53 | si | no | si | si | si | Completamento testo con risposte accettate | P2 | - |
| R-QZ-5 | Maiuscole significative | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:196 | si | no | si | si | si | Casella "maiuscole significative" | P3 | - |
| R-QZ-6 | Abbinamento | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:196; crates/player/src/grade.rs:53 | si | no | si | si | si | Abbinamento | P2 | - |
| R-QZ-7 | Mescolamento dell'abbinamento | RIPROPORRE | si | crates/player-ui/src/quiz.rs:305 | n.a. | n.a. | si | n.a. | si | Player: colonna mescolata (presente) | P3 | - |
| R-QZ-8 | Riordino opzioni | RIPROPORRE | no | crates/core/src/schema/interactions.rs:196 | no | n.a. | no | no | no | Editor domanda: trascina le opzioni | P2 | - |
| R-QZ-9 | Inserimento di più opzioni | RIPROPORRE | parziale | apps/studio/src/editor/ribbon/insert.rs:79 | no | n.a. | no | no | no | Incolla un elenco di opzioni (oggi: domande da foglio di calcolo) | P3 | - |
| R-QZ-10 | Media nella domanda | RIPROPORRE | parziale | crates/core/src/schema/blocks.rs:566; apps/studio/src/editor/ribbon/insert.rs:82 | parziale | no | parziale | si | parziale | Domanda con immagine o video sulla slide | P2 | - |
| R-QZ-11 | Feedback unico | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:117 | parziale | no | parziale | si | parziale | Feedback unico (stesso testo nei due campi) | P3 | - |
| R-QZ-12 | Feedback corretto/errato | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:117; apps/studio/src/editor/inspector/question_settings.rs:35; crates/player-ui/src/quiz.rs:342 | si | no | si | si | si | Due campi giusto/errato (v2 gia) | P2 | - |
| R-QZ-13 | Feedback per scelta | RIPROPORRE | si | crates/core/src/schema/interactions.rs:196; crates/scorm/src/rise.rs:1040; apps/studio/src/editor/inspector/question_settings.rs:35 | si | si | si | si | si | Feedback per scelta | P2 | - |
| R-QZ-14 | Formattazione del testo nel quiz | RIPROPORRE | no | crates/core/src/schema/interactions.rs:117 | no | no | no | no | no | Testo ricco in domanda e risposte (nel prodotto testo semplice) | P3 | F-D |
| R-QZ-15 | Duplica, elimina, salva in banca | RIPROPORRE | parziale | apps/studio/src/editor/actions.rs:510; apps/studio/src/editor/ribbon/insert.rs:78 | parziale | n.a. | parziale | parziale | parziale | Menu domanda: duplica, elimina, salva in banca | P3 | - |
| R-QZ-16 | Nessun peso per domanda | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:117; crates/player/src/grade.rs:53 | si | no | si | si | si | Punti per domanda: SCORMCraft li ha gia (vantaggio) | P2 | - |

### QS

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-QS-1 | Punteggio di superamento | RIPROPORRE | parziale | crates/core/src/schema/course.rs:49; crates/scorm/src/rise.rs:422; crates/core/src/schema/slides.rs:703 | si | parziale | parziale | si | parziale | Proprieta Verifica: punteggio minimo (oggi solo per corso; import usa 80%) | P1 | R-LEZ-2 |
| R-QS-2 | Tentativi | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:117; crates/player/src/engine.rs:1695; apps/studio/src/editor/inspector/question_settings.rs:35 | si | parziale | parziale | si | parziale | Proprieta Verifica: tentativi (oggi per domanda e per corso, non per lezione) | P1 | R-LEZ-2 |
| R-QS-3 | Superamento obbligatorio | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780; crates/player/src/engine.rs:1612 | parziale | no | parziale | si | parziale | Proprieta Verifica: "obbligatorio superarlo" | P2 | R-LEZ-2 |
| R-QS-4 | Salta avanti se superato | RIPROPORRE | no | crates/core/src/schema/interactions.rs:780 | no | no | no | no | no | Test d'ingresso: salta se superato | P3 | R-LEZ-2 |
| R-QS-5 | Salto facoltativo ed etichetta | RIPROPORRE | no | - | no | no | no | no | no | Salto facoltativo | P3 | R-QS-4 |
| R-QS-6 | Ordine casuale delle domande | RIPROPORRE | no | crates/player/src/engine.rs:1873 | no | no | no | no | no | Ordine casuale delle domande (il prelievo dalla banca e gia casuale) | P2 | R-LEZ-2 |
| R-QS-7 | Risposte mescolate | RIPROPORRE | no | crates/player-ui/src/quiz.rs:305 | no | no | no | no | no | Risposte mescolate (v2 gia prototipato) | P2 | R-QZ-1 |
| R-QS-8 | Mostra tutte le risposte | RIPROPORRE | parziale | crates/player-ui/src/quiz.rs:342; crates/core/src/schema/course.rs:49 | n.a. | no | no | no | parziale | Mostra soluzioni dopo l'invio (show_results in schema ma non letto dal player) | P2 | R-LEZ-2 |
| R-QS-9 | Mostra solo le scelte | RIPROPORRE | no | - | no | no | no | no | no | Mostra solo le proprie scelte | P3 | R-QS-8 |
| R-QS-10 | Nascondi le risposte | RIPROPORRE | no | crates/core/src/schema/course.rs:49 | no | no | no | no | no | Nascondi soluzioni | P2 | R-QS-8 |
| R-QS-11 | Timer | RIPROPORRE | no | - | no | no | no | no | no | Timer della verifica | P3 | F-G |
| R-QS-12 | Visualizzazione del timer | RIPROPORRE | no | - | no | no | no | no | no | Visualizzazione del timer | P3 | R-QS-11 |
| R-QS-13 | Invio automatico a tempo scaduto | RIPROPORRE | no | - | no | no | no | no | no | Invio automatico a tempo scaduto | P3 | R-QS-11 |
| R-QS-14 | Stile del pulsante finale | RIPROPORRE | parziale | crates/player-ui/src/chrome.rs:247; crates/core/src/schema/slides.rs:703 | si | no | si | si | si | Pulsante finale della verifica | P3 | - |
| R-QS-15 | Escludi il quiz dal conteggio lezioni | RIPROPORRE | parziale | apps/studio/src/editor/inspector/slide.rs:71 | si | no | si | si | si | Escludi dal menu (showInMenu) | P3 | - |
| R-QS-16 | Colori corretto/errato | RIPROPORRE | parziale | crates/core/src/schema/course.rs:204 | si | no | si | si | si | Colori giusto/errato dal tema | P3 | - |
| R-QS-17 | Ripresa del quiz | RIPROPORRE | si | crates/player/src/lms.rs:189; crates/player/src/lms.rs:64 | n.a. | n.a. | si | n.a. | si | Ripresa del quiz (stato salvato) | P2 | - |
| R-QS-18 | Quiz non marcabile come completo | RIPROPORRE | non verificato | crates/core/src/schema/interactions.rs:980 | n.a. | n.a. | si | n.a. | si | Nessuna marcatura manuale in SCORMCraft: da confermare | - | - |
| R-QS-19 | Banca domande | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:295; apps/studio/src/editor/ribbon/insert.rs:78 | si | no | parziale | si | parziale | Banca domande del corso (manca gestione a cartelle) | P2 | - |
| R-QS-20 | Modifica e anteprima in banca | RIPROPORRE | parziale | apps/studio/src/editor/ribbon/insert.rs:78; crates/core/src/schema/interactions.rs:295 | parziale | n.a. | parziale | parziale | parziale | Modifica in banca: tornare alla slide, poi rifare il gruppo | P3 | - |
| R-QS-21 | Condivisione della banca | ESCLUDERE: legata all'ecosistema Articulate; bisogno: banca condivisa fra autori | no | - | no | n.a. | no | no | no | Equivalente: banca esportabile/importabile fra corsi | P3 | R-QS-19 |
| R-QS-22 | Estrazione casuale nel quiz | RIPROPORRE | si | crates/core/src/schema/interactions.rs:295; crates/player/src/engine.rs:1873; apps/studio/src/editor/ribbon/insert.rs:78 | si | no | si | si | si | "Pesca N domande" (presente) | P2 | - |
| R-QS-23 | Domande specifiche dalla banca | RIPROPORRE | parziale | apps/studio/src/editor/ribbon/insert.rs:78 | parziale | n.a. | parziale | parziale | parziale | Aggiungi domande specifiche dalla banca | P3 | - |
| R-QS-24 | Escludi domanda dall'estrazione | RIPROPORRE | no | crates/core/src/schema/interactions.rs:295 | no | n.a. | no | no | no | Escludi dal prelievo | P3 | R-QS-19 |
| R-QS-25 | Aggiorna estrazione | RIPROPORRE | non verificato | crates/core/src/schema/interactions.rs:295 | n.a. | n.a. | si | n.a. | n.a. | Con banca nel corso il riallineamento non serve: da confermare | - | - |
| R-QS-26 | Più estrazioni e domande fisse | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:295; apps/studio/src/editor/ribbon/insert.rs:78 | si | no | si | si | si | Piu gruppi e domande fisse (una slide per estrazione) | P3 | - |

### NAV

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-NAV-1 | Menu a barra laterale | RIPROPORRE | si | crates/player-ui/src/panels.rs:184; crates/core/src/schema/player_layout.rs:29 | si | no | si | n.a. | si | Impostazioni corso: menu laterale (preset Panels) | P2 | F-E |
| R-NAV-2 | Menu compatto | ESCLUDERE: legata all'ecosistema Articulate; bisogno: menu a scelta | no | crates/core/src/schema/player_layout.rs:29 | no | no | no | no | no | Equivalente: scelta fra preset del player | P3 | - |
| R-NAV-3 | Menu a sovrapposizione | ESCLUDERE: legata all'ecosistema Articulate; bisogno: menu a scelta | parziale | crates/core/src/schema/player_layout.rs:29 | si | no | si | n.a. | si | Equivalente: preset Classic (menu a scorrimento) | P3 | - |
| R-NAV-4 | Navigazione disattivata | RIPROPORRE | parziale | crates/core/src/schema/course.rs:111; crates/core/src/schema/player_layout.rs:107 | si | no | si | si | si | Impostazioni player: togliere il menu | P3 | F-E |
| R-NAV-5 | Sidebar aperta all'inizio | RIPROPORRE | no | crates/core/src/schema/player_layout.rs:29 | no | no | no | no | no | Menu aperto all'avvio | P3 | - |
| R-NAV-6 | Sezioni espanse o chiuse | RIPROPORRE | no | crates/player-ui/src/panels.rs:184 | no | no | no | no | no | Sezioni chiuse/aperte nel menu | P3 | - |
| R-NAV-7 | Navigazione vincolata | RIPROPORRE | si | apps/studio/src/editor/inspector/slide.rs:433; crates/scorm/src/rise.rs:346; crates/player-ui/src/panels.rs:184 | si | parziale | si | si | si | Impostazioni corso: navigazione vincolata (Linear); import "restricted" → linear | P1 | F-E |
| R-NAV-8 | Ricerca nel corso | RIPROPORRE | no | crates/player-ui/src/panels.rs:184 | no | no | no | no | no | Ricerca nel player | P3 | - |
| R-NAV-9 | Segna lezione come completata | RIPROPORRE | no | crates/player-ui/src/panels.rs:184 | no | no | no | no | no | "Segna come completata" | P3 | F-G |
| R-NAV-10 | Pulsanti precedente/successivo | RIPROPORRE | parziale | crates/player-ui/src/chrome.rs:247; crates/core/src/schema/player_layout.rs:107 | si | no | si | si | si | Impostazioni player: Avanti/Indietro, posizione, tema | P3 | - |
| R-NAV-11 | Etichetta "lezione N di M" | RIPROPORRE | parziale | crates/player-ui/src/chrome.rs:192; crates/core/src/schema/player_layout.rs:107 | si | no | si | si | si | Contatore "N di M" on/off | P3 | - |
| R-NAV-12 | Intestazioni di lezione | RIPROPORRE | parziale | crates/player-ui/src/chrome.rs:113; crates/core/src/schema/player_layout.rs:107 | parziale | no | parziale | si | parziale | Intestazione di lezione (titolo nel player; layout con immagine no) | P3 | - |
| R-NAV-13 | Pulsante Inizia/Riprendi | RIPROPORRE | parziale | crates/scorm/src/rise.rs:557; crates/player/src/lms.rs:189 | parziale | no | parziale | si | parziale | Copertina con Inizia/Riprendi (ripresa automatica presente) | P2 | R-STR-5 |
| R-NAV-14 | Diramazioni | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:780; apps/studio/src/editor/story/graph.rs:151 | si | no | si | si | si | Diramazioni con pulsanti e trigger (piu potenti di Rise) | P2 | - |
| R-NAV-15 | Uscita dal corso | RIPROPORRE | si | crates/player-ui/src/chrome.rs:305; apps/studio/src/editor/triggers/kinds.rs:61 | si | ? | si | si | si | Pulsante Esci (presente) | P2 | - |

### THM

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-THM-1 | Brand | RIPROPORRE | parziale | crates/core/src/schema/course.rs:434; apps/studio/src/editor/themes.rs:46; crates/scorm/src/rise.rs:464 | parziale | parziale | parziale | si | parziale | Pannello tema: "Brand" (logo, colori, font) riusabile; oggi theme pack | P2 | - |
| R-THM-2 | Stile di layout | RIPROPORRE | parziale | crates/core/src/schema/player_layout.rs:29; apps/studio/src/editor/themes.rs:46 | si | no | si | si | si | Pannello tema: stile complessivo | P3 | - |
| R-THM-3 | Layout di copertina | RIPROPORRE | parziale | apps/studio/src/editor/designs.rs:7; apps/studio/src/editor/actions.rs:363 | si | no | si | si | si | Modelli di copertina | P3 | - |
| R-THM-4 | Immagine di copertina | RIPROPORRE | parziale | crates/scorm/src/rise.rs:557; apps/studio/src/editor/ribbon/insert.rs:82 | si | si | si | si | si | Copertina: immagine con velatura e alt (import senza alt) | P2 | - |
| R-THM-5 | Logo | RIPROPORRE | parziale | crates/core/src/schema/course.rs:434; crates/scorm/src/rise.rs:557 | no | parziale | no | si | parziale | Impostazioni corso: logo (campo theme.logo senza UI; import lo mette sulla copertina) | P2 | F-E |
| R-THM-6 | Colore tema | RIPROPORRE | si | crates/core/src/schema/course.rs:204; crates/scorm/src/rise.rs:464; apps/studio/src/editor/themes.rs:46 | si | si | si | si | si | Pannello tema v2: colore principale (gia) | P2 | - |
| R-THM-7 | Contrasto | RIPROPORRE | parziale | apps/studio/src/editor/accessibility.rs:131; apps/studio/src/editor/accessibility.rs:83 | n.a. | n.a. | si | n.a. | si | Controllo contrasto (presente in Accessibilita e v2) | P2 | - |
| R-THM-8 | Colore di accento in copertina | RIPROPORRE | parziale | crates/core/src/schema/course.rs:204 | si | no | si | si | si | Accento in copertina | P3 | - |
| R-THM-9 | Coppie di font | RIPROPORRE | parziale | crates/core/src/schema/course.rs:434; crates/scorm/src/rise.rs:464; apps/studio/src/editor/themes.rs:46 | si | parziale | si | si | si | Pannello tema: coppia di font | P2 | - |
| R-THM-10 | Font personalizzati | RIPROPORRE | parziale | crates/core/src/schema/media.rs:33; crates/scorm/src/rise.rs:464 | no | parziale | no | si | si | Carica font proprio (import e theme pack si, Studio no) | P3 | - |
| R-THM-11 | Etichette dell'interfaccia | RIPROPORRE | parziale | crates/core/src/schema/player_layout.rs:107 | parziale | no | parziale | si | parziale | Testi dell'interfaccia: oggi solo pulsanti del player | P3 | - |
| R-THM-12 | Lingua delle etichette | RIPROPORRE | si | crates/i18n/src/lib.rs:20; crates/core/src/schema/course.rs:527 | si | no | si | si | si | Impostazioni corso: lingua (catalogo player in 15 lingue) | P2 | F-E |
| R-THM-13 | Etichette per screen reader | RIPROPORRE | parziale | crates/i18n/src/lib.rs:20 | n.a. | n.a. | si | n.a. | si | Etichette screen reader tradotte col catalogo; non personalizzabili | P3 | - |
| R-THM-14 | Set di etichette | RIPROPORRE | no | - | no | no | no | no | no | Set di etichette per corso | P3 | R-THM-11 |
| R-THM-15 | Export/import etichette | RIPROPORRE | no | - | no | no | no | no | no | Export/import etichette | P3 | R-THM-14 |

### ACC

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-ACC-1 | Conformità dichiarata | RIPROPORRE | non verificato | apps/studio/src/editor/accessibility.rs:83 | n.a. | n.a. | n.a. | n.a. | n.a. | Fare e pubblicare un proprio rapporto di conformita (nessuno nel codice) | P2 | - |
| R-ACC-2 | Screen reader | RIPROPORRE | non verificato | crates/player-ui/src/app.rs:91 | n.a. | n.a. | si | n.a. | si | Prove reali con NVDA e VoiceOver (mai fatte) | P2 | - |
| R-ACC-3 | Tastiera: Tab, frecce, Invio, Spazio, Esc | RIPROPORRE | parziale | crates/player-ui/src/app.rs:91; crates/player-ui/src/panels.rs:184 | n.a. | n.a. | si | n.a. | si | Player: tastiera completa da collaudare per blocco | P2 | - |
| R-ACC-4 | Saltare la sidebar | RIPROPORRE | non verificato | crates/player-ui/src/app.rs:91 | n.a. | n.a. | si | n.a. | si | Verificare un salto al contenuto nel player | P3 | - |
| R-ACC-5 | Lingua del corso | RIPROPORRE | parziale | crates/core/src/schema/course.rs:527; crates/i18n/src/lib.rs:20 | si | parziale | si | n.a. | si | Lingua del corso (import: da etichette/manifest) | P2 | - |
| R-ACC-6 | Lingua di singoli passaggi | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Attributo lang su un passaggio (superare il limite) | P3 | F-D |
| R-ACC-7 | Istruzioni nelle interazioni | RIPROPORRE | non verificato | crates/player-ui/src/panels.rs:184 | n.a. | n.a. | si | n.a. | si | Testi guida integrati nelle interazioni | P3 | F-C |
| R-ACC-8 | Livelli di intestazione su tutti i blocchi | RIPROPORRE | parziale | crates/render/src/html.rs:16; apps/studio/src/editor/accessibility.rs:83 | parziale | no | parziale | si | parziale | Struttura a titoli in tutti i blocchi | P2 | R-TXT-18 |
| R-ACC-9 | Riduzione del movimento | RIPROPORRE | si | crates/player-ui/src/app.rs:619; crates/core/src/schema/a11y.rs:22 | n.a. | n.a. | si | n.a. | si | Riduzione movimento rispettata (presente) | P3 | - |
| R-ACC-10 | Zoom e immagini senza alt | RIPROPORRE | parziale | crates/render/src/components/content.rs:156; apps/studio/src/editor/accessibility.rs:83 | n.a. | n.a. | si | n.a. | si | Immagini senza zoom; alt vuoto = decorativa | P3 | - |
| R-ACC-11 | Scenario su schermi stretti | RIPROPORRE | parziale | crates/player-ui/src/app.rs:1141 | n.a. | n.a. | si | n.a. | si | Reflow su telefono per slide a flusso | P2 | - |
| R-ACC-12 | Tabelle senza didascalia programmatica | RIPROPORRE | no | crates/render/src/html.rs:16 | no | no | no | no | no | Didascalia tabella (caption/th) | P3 | R-TXT-19 |
| R-ACC-13 | PDF non taggato | RIPROPORRE | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessun export PDF: quando ci sara, taggarlo | P3 | R-PUB-15 |
| R-ACC-14 | Controlli a carico dell'autore | RIPROPORRE | parziale | apps/studio/src/editor/accessibility.rs:83; apps/studio/src/editor/accessibility.rs:131 | parziale | n.a. | parziale | n.a. | n.a. | Pannello "Problemi" nel builder: alt, contrasto, sottotitoli (presente in Studio) | P2 | F-A |

### PRE

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-PRE-1 | Anteprima corso o lezione | RIPROPORRE | si | apps/studio/src/editor/preview.rs:15; experiments/ux-builder-v2/core/tipi-blocco.js:150 | si | n.a. | si | n.a. | n.a. | Intestazione: Anteprima corso o lezione (v2 gia) | P1 | F-A |
| R-PRE-2 | Anteprima per dispositivo | RIPROPORRE | parziale | apps/studio/src/editor/phone_view.rs:89; apps/studio/src/editor/preview.rs:15 | parziale | n.a. | parziale | n.a. | n.a. | Anteprima computer e telefono; tablet mancante | P2 | - |
| R-PRE-3 | Design responsive automatico | RIPROPORRE | parziale | crates/player-ui/src/app.rs:1141 | si | n.a. | si | n.a. | si | Flusso responsive: vale solo per slide a flusso | P2 | F-B |
| R-PRE-4 | Link di anteprima | RIPROPORRE | parziale | crates/export/src/review.rs:55; apps/server/src/review.rs:1 | parziale | n.a. | parziale | parziale | parziale | Condividi per revisione (link con token o zip) | P3 | - |
| R-PRE-5 | Istantanee manuali | RIPROPORRE | parziale | crates/store/src/courses.rs:1; apps/studio/src/editor/history.rs:1 | si | n.a. | si | n.a. | n.a. | Cronologia versioni (automatica a ogni salvataggio; senza nomi) | P2 | - |
| R-PRE-6 | Istantanee automatiche | RIPROPORRE | parziale | crates/store/src/courses.rs:1 | n.a. | n.a. | si | n.a. | n.a. | Versione fissata a ogni esportazione | P3 | - |

### PUB

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-PUB-1 | SCORM 1.2 | RIPROPORRE | si | crates/export/src/lib.rs:82; crates/export/src/manifest.rs:16; apps/studio/src/editor/backstage.rs:200 | si | n.a. | n.a. | si | si | Intestazione builder: Esporta → SCORM 1.2 (riusa crates/export) | P1 | F-A |
| R-PUB-2 | SCORM 2004 | RIPROPORRE | parziale | crates/export/src/manifest.rs:16; apps/studio/src/editor/backstage.rs:200 | si | n.a. | n.a. | si | si | Esporta → SCORM 2004 (solo 4a edizione) | P2 | F-A |
| R-PUB-3 | xAPI | RIPROPORRE | si | crates/export/src/manifest.rs:16; apps/studio/src/editor/backstage.rs:200 | si | n.a. | n.a. | si | si | Esporta → xAPI | P3 | F-A |
| R-PUB-4 | AICC | RIPROPORRE | no | crates/export/src/manifest.rs:16 | no | n.a. | n.a. | no | no | AICC: solo su richiesta di un cliente | P3 | - |
| R-PUB-5 | cmi5 | RIPROPORRE | no | crates/export/src/manifest.rs:16 | no | n.a. | n.a. | no | no | cmi5 | P3 | - |
| R-PUB-6 | Pacchetto standard | RIPROPORRE | si | crates/export/src/lib.rs:82 | si | n.a. | n.a. | si | si | Pacchetto standard (e l'unico) | P2 | - |
| R-PUB-7 | Pacchetto connesso | ESCLUDERE: legata all'ecosistema Articulate; bisogno: aggiornare un corso già caricato | no | - | no | n.a. | n.a. | no | no | Equivalente: ricaricare il pacchetto conservando i progressi | P3 | R-TRK-7 |
| R-PUB-8 | Opzioni del pacchetto connesso | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | no | n.a. | n.a. | no | no | Nessuna | - | - |
| R-PUB-9 | Schermata LMS nascosta | RIPROPORRE | no | crates/export/src/manifest.rs:16 | no | n.a. | n.a. | no | no | Schermata LMS nascosta (SCORM 2004) | P3 | - |
| R-PUB-10 | Nascondi copertina | RIPROPORRE | si | crates/scorm/src/rise.rs:557 | si | n.a. | si | si | si | La copertina e una slide: si toglie | P3 | - |
| R-PUB-11 | Link di uscita | RIPROPORRE | si | crates/core/src/schema/slides.rs:145; crates/player-ui/src/chrome.rs:305 | si | n.a. | si | si | si | Impostazioni player: mostra Esci | P3 | - |
| R-PUB-12 | Raccolta dati d'uso | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | non verificato | - | n.a. | n.a. | n.a. | n.a. | n.a. | Verificare che il pacchetto non invii dati d'uso | - | - |
| R-PUB-13 | Pacchetto web | RIPROPORRE | si | crates/export/src/manifest.rs:16; apps/studio/src/editor/backstage.rs:200 | si | n.a. | n.a. | si | si | Esporta → sito web (presente) | P2 | F-A |
| R-PUB-14 | Incorporare in una pagina | RIPROPORRE | parziale | crates/export/src/manifest.rs:16 | si | n.a. | n.a. | si | si | Istruzioni per l'iframe sul pacchetto web | P3 | - |
| R-PUB-15 | PDF | RIPROPORRE | no | - | no | n.a. | n.a. | no | no | Esporta → PDF di archivio | P3 | - |
| R-PUB-16 | Pubblicazione su Review 360 | ESCLUDERE: legata all'ecosistema Articulate; bisogno: condivisione per revisione | parziale | crates/export/src/review.rs:55; apps/server/src/review.rs:1 | si | n.a. | n.a. | si | si | Equivalente: revisione propria con commenti (presente) | P3 | - |
| R-PUB-17 | Quick Share: link | ESCLUDERE: legata all'ecosistema Articulate; bisogno: distribuzione senza LMS | parziale | crates/export/src/manifest.rs:16; crates/export/src/review.rs:55 | parziale | n.a. | n.a. | si | si | Equivalente: pacchetto web su hosting proprio | P3 | - |
| R-PUB-18 | Quick Share: accesso | ESCLUDERE: legata all'ecosistema Articulate; bisogno: accesso protetto e registro lettori | parziale | apps/server/src/review.rs:1 | parziale | n.a. | n.a. | parziale | n.a. | Equivalente: accesso protetto (oggi solo link di revisione) | P3 | - |
| R-PUB-19 | Reach 360 | ESCLUDERE: legata all'ecosistema Articulate; bisogno: piattaforma di erogazione | no | - | no | n.a. | n.a. | no | no | Equivalente: l'LMS del cliente | - | - |
| R-PUB-20 | Regole di completamento su Reach | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:980; crates/scorm/src/rise.rs:422 | si | parziale | si | n.a. | si | Vale R-TRK-1/2 (regole di completamento nel pacchetto) | P3 | - |
| R-PUB-21 | Certificato, scadenze, durata stimata, coriandoli | ESCLUDERE: legata all'ecosistema Articulate; bisogno: attestato e scadenze | no | - | no | n.a. | n.a. | no | no | Equivalente: attestato e scadenze lato LMS; attestato semplice come estensione | P3 | - |
| R-PUB-22 | Thinkific | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | no | n.a. | n.a. | no | no | Nessuna: caricare il pacchetto sulla piattaforma | - | - |
| R-PUB-23 | Licenza per LMS e web | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessuna | - | - |

### TRK

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-TRK-1 | Completamento per percentuale vista | RIPROPORRE | si | crates/core/src/schema/interactions.rs:980; crates/scorm/src/rise.rs:422; crates/player/src/completion.rs:70 | si | si | si | si | si | Impostazioni corso: completa al N% visto (presente in Studio) | P1 | F-E |
| R-TRK-2 | Completamento e superamento da quiz | RIPROPORRE | parziale | crates/core/src/schema/interactions.rs:980; crates/core/src/schema/slides.rs:703; crates/player/src/lms.rs:142 | parziale | no | parziale | si | parziale | Impostazioni corso: quale verifica decide l'esito (oggi punteggio dell'intero corso) | P1 | R-LEZ-2, F-E |
| R-TRK-3 | Completamento da blocco Storyline | ESCLUDERE: legata all'ecosistema Articulate; bisogno: completamento da attività | no | crates/core/src/schema/interactions.rs:954 | no | no | no | no | no | Equivalente: completamento da attivita incorporata (R-CUS-3) | P3 | R-CUS-3 |
| R-TRK-4 | Stati inviati | RIPROPORRE | parziale | crates/player/src/lms.rs:142 | parziale | no | parziale | si | parziale | Stati calcolati dal player; la coppia non si sceglie | P3 | - |
| R-TRK-5 | Soglia 0% in SCORM 1.2 | RIPROPORRE | non verificato | crates/player/src/lms.rs:142 | n.a. | n.a. | si | n.a. | si | Collaudare soglia 0% con ripresa | P3 | - |
| R-TRK-6 | Ripresa (bookmark) | RIPROPORRE | si | crates/player/src/lms.rs:189; crates/player/src/lms.rs:64 | n.a. | n.a. | si | n.a. | si | Ripresa (presente) | P2 | - |
| R-TRK-7 | Azzeramento progressi dopo aggiornamento | RIPROPORRE | no | crates/player/src/lms.rs:64 | no | no | no | no | no | Opzione di export "azzera i progressi" | P3 | - |
| R-TRK-8 | Dati di sospensione compressi | RIPROPORRE | si | crates/player/src/lms.rs:64; crates/player/src/lms.rs:272 | n.a. | n.a. | si | n.a. | si | Compressione e riduzione per SCORM 1.2 (presente, con test) | P2 | - |
| R-TRK-9 | Interazioni quiz inviate | RIPROPORRE | parziale | crates/player/src/xapi.rs:320; crates/player/src/lms.rs:142 | n.a. | n.a. | parziale | n.a. | parziale | Player: scrivere cmi.interactions in SCORM 1.2/2004 (oggi solo xAPI) | P1 | R-QZ-1 |
| R-TRK-10 | Risposte dei sondaggi all'LMS | RIPROPORRE | no | - | no | no | no | no | no | Risposte dei sondaggi all'LMS | P3 | R-INT-42 |
| R-TRK-11 | Lingua scelta dal corsista | RIPROPORRE | no | crates/i18n/src/lib.rs:20 | n.a. | n.a. | no | n.a. | no | Registrare la lingua scelta (non c'e scelta lingua) | P3 | R-TRA-8 |
| R-TRK-12 | Modalità debug LMS | RIPROPORRE | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Modalita diagnostica LMS nel player | P2 | - |
| R-TRK-13 | File driverOptions.js | ESCLUDERE: legata all'ecosistema Articulate; bisogno: configurazione avanzata del pacchetto | no | crates/core/src/schema/slides.rs:145 | no | n.a. | n.a. | no | no | Equivalente: opzioni avanzate di export (frequenza salvataggio, endpoint xAPI) | P3 | - |
| R-TRK-14 | Analytics di distribuzione | ESCLUDERE: legata all'ecosistema Articulate; bisogno: statistiche d'uso | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Equivalente: statistiche dall'LMS o da un LRS | - | - |
| R-TRK-15 | Analytics dei quiz | ESCLUDERE: legata all'ecosistema Articulate; bisogno: statistiche quiz | no | crates/player/src/xapi.rs:320 | n.a. | n.a. | n.a. | n.a. | n.a. | Equivalente: statistiche quiz da xAPI/SCORM interactions | P3 | R-TRK-9 |
| R-TRK-16 | Registro per corsista ed export CSV | ESCLUDERE: legata all'ecosistema Articulate; bisogno: report per persona | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Equivalente: report per persona dell'LMS | - | - |
| R-TRK-17 | Tasso di coinvolgimento | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessuna | - | - |

### AI

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-AI-1 | Bozza di corso da prompt | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | no | n.a. | si | parziale | Equivalente esistente: assistente esterno via MCP che scrive il corso | P3 | - |
| R-AI-2 | Durata/formato della bozza | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | n.a. | si | parziale | Durata richiesta nel prompt all'assistente | P3 | - |
| R-AI-3 | Informazioni e obiettivi modificabili | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | parziale | si | parziale | Scheda obiettivi e pubblico nel builder, leggibile via MCP | P3 | - |
| R-AI-4 | Indice modificabile e rigenerazione | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308; apps/studio/src/editor/thumbnails.rs:209 | parziale | n.a. | parziale | si | parziale | Indice modificabile prima di generare | P3 | - |
| R-AI-5 | Solo testo o interattivo, immagini, quiz finale | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | n.a. | si | parziale | Opzioni di generazione nel prompt | P3 | - |
| R-AI-6 | Export di scheda e indice | RIPROPORRE | no | - | no | n.a. | n.a. | no | no | Esporta scheda e indice per approvazione | P3 | - |
| R-AI-7 | Genera una lezione | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | parziale | si | parziale | Genera lezione via MCP | P3 | - |
| R-AI-8 | Genera un blocco | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | parziale | si | parziale | Genera blocco via MCP | P3 | - |
| R-AI-9 | Modifica un blocco con istruzioni | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | parziale | si | parziale | Modifica blocco via MCP (annullabile) | P3 | - |
| R-AI-10 | Importazione magica di testo | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | n.a. | si | parziale | "Impagina il mio testo" senza riscrivere | P3 | F-C |
| R-AI-11 | Importazione di documento in lezione | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308; crates/scorm/src/lib.rs:57 | parziale | n.a. | n.a. | si | parziale | Importa documento (PPTX nativo presente; PDF/Word da assistente) | P2 | - |
| R-AI-12 | Importazione di quiz | RIPROPORRE | parziale | apps/studio/src/editor/ribbon/insert.rs:79 | si | n.a. | n.a. | si | si | Domande da foglio di calcolo senza AI (presente) | P2 | - |
| R-AI-13 | Genera quiz | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | n.a. | si | parziale | Genera quiz via MCP | P3 | - |
| R-AI-14 | Genera knowledge check | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | parziale | si | parziale | Genera verifica via MCP | P3 | - |
| R-AI-15 | Genera riassunto | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | n.a. | si | parziale | Riassunto via MCP | P3 | - |
| R-AI-16 | Modifica testo selezionato | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | parziale | si | parziale | Riscrittura del testo selezionato | P3 | - |
| R-AI-17 | Scrivi con AI | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | parziale | si | parziale | Testo nuovo da prompt | P3 | - |
| R-AI-18 | Fonti del corso | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308 | parziale | n.a. | n.a. | no | no | Fonti lette dall'assistente | P3 | - |
| R-AI-19 | Immagini da prompt | RIPROPORRE | no | - | no | n.a. | no | no | no | Fuori: immagini si caricano | P3 | - |
| R-AI-20 | Estrazione immagini dalle fonti | RIPROPORRE | parziale | crates/scorm/src/lib.rs:57 | parziale | n.a. | n.a. | si | parziale | Import PPTX/pacchetti conserva i media | P3 | - |
| R-AI-21 | Aggiornamento massivo con conferma | RIPROPORRE | parziale | apps/cli/src/mcp.rs:308; apps/studio/src/editor/find_replace.rs:109 | parziale | n.a. | parziale | si | parziale | Modifiche massive con anteprima (Trova e sostituisci presente) | P3 | - |
| R-AI-22 | AI Tutor per il corsista | ESCLUDERE: legata all'ecosistema Articulate; bisogno: assistente al corsista | no | - | no | n.a. | n.a. | no | no | Fuori: richiede un servizio a pagamento | - | - |
| R-AI-23 | Impostazioni AI Tutor | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | no | - | no | n.a. | n.a. | no | no | Nessuna senza R-AI-22 | - | - |
| R-AI-24 | Report AI Tutor | ESCLUDERE: legata all'ecosistema Articulate; bisogno: capire dove i corsisti si confondono | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Equivalente: domande piu sbagliate dai dati quiz | P3 | R-TRK-9 |
| R-AI-25 | Disattivazione AI da parte dell'admin | RIPROPORRE | non verificato | - | n.a. | n.a. | n.a. | n.a. | n.a. | Verificare come si disattiva MCP | P3 | - |
| R-AI-26 | Import da Google Drive e OneDrive | ESCLUDERE: legata all'ecosistema Articulate; bisogno: import di fonti dal cloud | no | - | no | n.a. | n.a. | no | no | Carica file dal computer (gia possibile) | - | - |
| R-AI-27 | Connettore MCP | ESCLUDERE: legata all'ecosistema Articulate; nessun bisogno autonomo | parziale | apps/cli/src/mcp.rs:308 | si | n.a. | si | si | si | Equivalente proprio: server MCP di SCORMCraft (presente) | P3 | - |

### COL

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-COL-1 | Co-autori | RIPROPORRE | parziale | crates/store/src/courses.rs:1 | parziale | n.a. | parziale | parziale | parziale | Oggi salvataggio con rilevamento conflitti; niente editing simultaneo | P3 | - |
| R-COL-2 | Ruoli | RIPROPORRE | parziale | crates/core/src/access.rs:17 | parziale | n.a. | parziale | parziale | parziale | Ruoli owner/admin/author/reviewer/viewer (presenti) | P3 | - |
| R-COL-3 | Blocco di modifica e presa di controllo | RIPROPORRE | no | - | no | n.a. | no | no | no | Segnale "lezione in modifica da" | P3 | - |
| R-COL-4 | Cartelle di team | RIPROPORRE | no | - | no | n.a. | no | no | no | Cartelle di team | P3 | R-STR-18 |
| R-COL-5 | Commenti nel contesto | RIPROPORRE | parziale | apps/studio/src/review.rs:259; crates/export/src/review.rs:55 | si | n.a. | si | si | parziale | Commenti su slide con punto indicato (niente schermata) | P2 | - |
| R-COL-6 | Risposte, modifica, eliminazione | RIPROPORRE | parziale | apps/server/src/review.rs:1 | si | n.a. | si | si | si | Risposte ai commenti | P3 | - |
| R-COL-7 | Risolvi e riapri | RIPROPORRE | si | apps/server/src/review.rs:1 | si | n.a. | si | si | si | Risolvi/riapri (presente) | P3 | - |
| R-COL-8 | Commenti raggruppati per lezione | RIPROPORRE | parziale | apps/studio/src/review.rs:259 | si | n.a. | si | si | si | Commenti per slide | P3 | - |
| R-COL-9 | Versioni di revisione | RIPROPORRE | parziale | crates/store/src/courses.rs:1; apps/server/src/review.rs:1 | parziale | n.a. | parziale | parziale | parziale | Versioni della revisione | P3 | - |
| R-COL-10 | Immagini dai commenti al corso | RIPROPORRE | no | - | no | n.a. | no | no | no | Allegato immagine nel commento | P3 | - |
| R-COL-11 | Commenti sincronizzati con l'editor | RIPROPORRE | si | apps/studio/src/review.rs:259; apps/server/src/review.rs:1 | si | n.a. | si | si | si | Commenti dentro l'editor (presente) | P3 | - |
| R-COL-12 | Revisori senza account e password | RIPROPORRE | parziale | apps/server/src/review.rs:1 | si | n.a. | si | si | si | Revisore senza account via link; password non verificata | P3 | - |

### TRA

| ID | Funzione | Categoria | Stato | Evidenza | Crea | Recupera | Modifica | Salva | Riesporta | Dove e come nel builder | Pri. | Dipende da |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| R-TRA-1 | Traduzione automatica multilingua | RIPROPORRE | no | crates/core/src/schema/course.rs:527 | no | no | no | no | no | Schema pronto ai testi per lingua; nessuna traduzione | P3 | - |
| R-TRA-2 | Lingue da destra a sinistra | RIPROPORRE | no | crates/i18n/src/lib.rs:20 | n.a. | n.a. | n.a. | n.a. | n.a. | Destra-sinistra in player ed editor | P3 | - |
| R-TRA-3 | Glossario | RIPROPORRE | no | apps/studio/src/editor/spelling.rs:1 | no | n.a. | no | no | no | Glossario di traduzione | P3 | R-TRA-1 |
| R-TRA-4 | Registro formale o informale | RIPROPORRE | no | - | no | n.a. | no | no | no | Registro formale/informale | P3 | R-TRA-1 |
| R-TRA-5 | Narrazione e sottotitoli tradotti | RIPROPORRE | parziale | crates/tts/src/lib.rs:16; apps/studio/src/editor/voiceover/mod.rs:122 | parziale | no | parziale | si | parziale | Voce e sottotitoli per lingua (mappe per lingua in schema) | P3 | R-TRA-1 |
| R-TRA-6 | Validazione linguistica | RIPROPORRE | no | - | no | n.a. | no | no | no | Revisione linguistica a segmenti | P3 | R-TRA-1 |
| R-TRA-7 | Aggiornamento traduzioni | RIPROPORRE | no | - | no | n.a. | no | no | no | Ritradurre solo il modificato | P3 | R-TRA-9 |
| R-TRA-8 | Un pacchetto multilingua o uno per lingua | RIPROPORRE | parziale | crates/core/src/schema/course.rs:527 | no | no | no | parziale | no | Scelta lingua all'avvio nel player | P3 | R-TRA-1 |
| R-TRA-9 | XLIFF manuale: export | RIPROPORRE | no | crates/core/src/schema/course.rs:527 | no | n.a. | no | no | no | Esporta XLIFF (testi via crates/edit find) | P3 | F-A |
| R-TRA-10 | XLIFF manuale: import | RIPROPORRE | no | - | no | n.a. | no | no | no | Importa XLIFF | P3 | R-TRA-9 |
| R-TRA-11 | Limiti XLIFF manuale | RIPROPORRE | no | - | n.a. | n.a. | n.a. | n.a. | n.a. | Nessuna: limiti di Rise | - | - |

## Esclusioni (elenco breve)

- R-STR-14 Modelli di corso: resta il bisogno "modelli di partenza riusabili"
- R-STR-15 Modelli di lezione: resta il bisogno "modelli di lezione"
- R-STR-17 Invio di una copia: resta il bisogno "esportare e importare il sorgente"
- R-LEZ-3 Riassunto generato come lezione: resta il bisogno "lezione di riepilogo"
- R-LEZ-8 Microlearning senza quiz: nessun bisogno da conservare
- R-LEZ-9 Guida (procedura): resta il bisogno "guida operativa passo-passo"
- R-LEZ-10 Blocco Step della guida: resta il bisogno "procedura a passi"
- R-LEZ-15 Scenario come formato: resta il bisogno "simulazione a dialogo"
- R-LEZ-16 Training deck: resta il bisogno "slide per aula"
- R-LEZ-18 Sessioni live: resta il bisogno "interazione in aula"
- R-BLK-9 Conversione istantanea con AI: resta il bisogno "conversione fra tipi di blocco"
- R-BLK-17 Modelli di blocco condivisi: resta il bisogno "libreria condivisa"
- R-TXT-25 Limiti della tabella: nessun bisogno da conservare
- R-TXT-29 Affermazione A-D: resta il bisogno "frase in evidenza"
- R-TXT-31 Citazione A-D: resta il bisogno "citazione con autore"
- R-IMG-11 Limite dimensione immagine: nessun bisogno da conservare
- R-IMG-12 Libreria stock: resta il bisogno "libreria di immagini libere"
- R-MED-10 Niente download del video: nessun bisogno da conservare
- R-MED-12 Avatar video AI: resta il bisogno "video con voce senza riprese"
- R-MED-27 Narrazione con voce sintetica: resta il bisogno "sintesi vocale"
- R-MED-28 Regolazione della voce: resta il bisogno "sintesi vocale regolabile"
- R-MED-30 Effetti sonori AI: nessun bisogno da conservare
- R-INT-26 Limiti dello smistamento: nessun bisogno da conservare
- R-CUS-5 Limiti del blocco codice: nessun bisogno da conservare
- R-CUS-10 Modelli custom predefiniti: resta il bisogno "modelli pronti"
- R-CUS-11 Blocco Storyline: resta il bisogno "interazione autonoma da strumento esterno"
- R-CUS-12 Larghezza e stile Storyline: nessun bisogno da conservare
- R-CUS-13 Completamento e tracciamento Storyline: resta il bisogno "completamento da un'attività incorporata"
- R-CUS-14 Ripresa Storyline: nessun bisogno da conservare
- R-KC-9 Analisi dei knowledge check: resta il bisogno "statistiche per domanda"
- R-QS-21 Condivisione della banca: resta il bisogno "banca condivisa fra autori"
- R-NAV-2 Menu compatto: resta il bisogno "menu a scelta"
- R-NAV-3 Menu a sovrapposizione: resta il bisogno "menu a scelta"
- R-PUB-7 Pacchetto connesso: resta il bisogno "aggiornare un corso già caricato"
- R-PUB-8 Opzioni del pacchetto connesso: nessun bisogno da conservare
- R-PUB-12 Raccolta dati d'uso: nessun bisogno da conservare
- R-PUB-16 Pubblicazione su Review 360: resta il bisogno "condivisione per revisione"
- R-PUB-17 Quick Share: link: resta il bisogno "distribuzione senza LMS"
- R-PUB-18 Quick Share: accesso: resta il bisogno "accesso protetto e registro lettori"
- R-PUB-19 Reach 360: resta il bisogno "piattaforma di erogazione"
- R-PUB-21 Certificato, scadenze, durata stimata, coriandoli: resta il bisogno "attestato e scadenze"
- R-PUB-22 Thinkific: nessun bisogno da conservare
- R-PUB-23 Licenza per LMS e web: nessun bisogno da conservare
- R-TRK-3 Completamento da blocco Storyline: resta il bisogno "completamento da attività"
- R-TRK-13 File driverOptions.js: resta il bisogno "configurazione avanzata del pacchetto"
- R-TRK-14 Analytics di distribuzione: resta il bisogno "statistiche d'uso"
- R-TRK-15 Analytics dei quiz: resta il bisogno "statistiche quiz"
- R-TRK-16 Registro per corsista ed export CSV: resta il bisogno "report per persona"
- R-TRK-17 Tasso di coinvolgimento: nessun bisogno da conservare
- R-AI-22 AI Tutor per il corsista: resta il bisogno "assistente al corsista"
- R-AI-23 Impostazioni AI Tutor: nessun bisogno da conservare
- R-AI-24 Report AI Tutor: resta il bisogno "capire dove i corsisti si confondono"
- R-AI-26 Import da Google Drive e OneDrive: resta il bisogno "import di fonti dal cloud"
- R-AI-27 Connettore MCP: nessun bisogno da conservare

## Estensioni originali proposte per SCORMCraft

Nate dal codice o dai bisogni emersi, non copiate da Rise.

1. **Rapporto di fedelta dell'import**: le note di `rise.rs` diventano un elenco cliccabile "perso / semplificato" per slide, con correzione guidata (oggi alcune perdite sono mute: sezioni, alt, checklist).
2. **"Ricostruisci come blocco"**: l'import genera gia pulsanti e livelli riconoscibili (`model::tabs_slide`); riconoscerli e riaprirli come Fisarmonica/Schede/Flashcard con le voci.
3. **Controllo "il corso si puo completare?"** nel builder: `crates/player/src/completion.rs` lo calcola gia, va mostrato accanto alle impostazioni.
4. **Controllo accessibilita continuo** nel foglio, con correzione in un clic (`crates/a11y`).
5. **Glossario e Risorse come blocchi**: esistono nel player, Rise non ha il glossario.
6. **Punti e penalita per domanda** (gia in schema) e **ripasso della slide dopo risposta errata** (`remediation`), esposti nel pannello domanda.
7. **Variabili e diramazioni semplificate**: "se sbaglia, mostra questo blocco", sopra i trigger esistenti.
8. **Voce locale senza servizi esterni** (Kokoro) applicata a tutta la lezione dal testo dei blocchi.
9. **Revisione senza account e senza cloud**: zip di revisione con commenti reimportabili (`crates/export/src/review.rs`).
10. **Prova di riapertura**: dopo l'export, reimportare il pacchetto e confrontare (il `course.json` incluso lo rende un controllo automatico).
11. **Attestato di completamento** generato dal player, per chi non ha un LMS che lo faccia.
