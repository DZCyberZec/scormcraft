# Prove

Eseguite il 16/12/2026 su macOS, ramo `spike/builder-import-20261216`, niente commit. F4 è una fixture reale e riservata: qui solo riferimenti "F4/lezione N/blocco M", senza testi. Log, zip, JSON e screenshot sono in `locale/prove/` (ignorato da git).

## Comandi ed esiti

Dalla radice, con `CARGO_TARGET_DIR` impostato e `$HOME/.cargo/bin` nel PATH.

| Comando | Esito |
|---|---|
| `cargo test --workspace` | 1389 passati, 0 falliti (84 suite) |
| `cargo clippy -p scormcraft-scorm -p scormcraft-cli --all-targets --no-deps -- -D warnings` | pulito |
| `node --test prove/` (in `experiments/ux-builder-v2`) | 200/200 |
| `node --test strumenti/` (in `experiments/builder-import`) | 3/3 |
| `SCORMCRAFT_BIN=$CARGO_TARGET_DIR/debug/scormcraft python3 -m unittest test_ponte` (in `ponte/`, dati sintetici) | 7/7 |
| `node reale.mjs` (in `prove/`, F4) | 26/26 |
| `node player.mjs <spike-schema-lezione>/experiments/schema-lezione/harness/lms-finto.html` | 9/9 |

Il clippy di tutto il workspace (quello della CI) si ferma in `crates/designs/src/content.rs:190` e `:309`, codice non toccato da questo lavoro (`:309` contiene un `&& false`).

`reale.mjs` e `player.mjs` vogliono `$CARGO_TARGET_DIR/release/scormcraft` e il player compilato da questo ramo (li produce `avvia.sh`).

## Correzioni dopo la revisione (16/12/2026)

| Comando | Esito |
|---|---|
| `cargo test -p scormcraft-scorm -p scormcraft-cli` | tutti verdi |
| `cargo clippy -p scormcraft-cli --all-targets --no-deps -- -D warnings` | pulito |
| `node --test prove/` / `node --test strumenti/` | 200/200, 5/5 |
| `python3 -m unittest test_ponte` | 9/9 |
| `node reale.mjs` (F4) | 26/26 |
| Chrome headless, pacchetto sintetico, script usa e getta | 14/14 |

La prova in Chrome copre: lingua scelta (`fr`) e nel riepilogo; avviso "Ricontrolla i commenti delle risposte"; commento svuotato senza chiave `feedback`, riscritto e risalvato senza conflitti; titolo lezione, testo e domanda svuotati segnalati sul campo, niente salvato.

- Un commento svuotato resta riscrivibile finché la pagina è aperta; dopo un ricaricamento il campo non c'è più (si riaggiunge in Studio).
- `origine.json` si scrive accanto a `course.json`; per un altro file `<nome>.json` è `<nome>.origine.json`.

## Modifica e aggiunta di blocchi (16/12/2026)

Richiesta: «se importo non mi fa modificare niente, sono solo in visione». Riprodotto su una copia di un corso reale importato (25 pagine, qui «il corso R»): i campi erano scrivibili ma senza alcun segnale (nessun bordo né matita), non c'era nessun comando sui blocchi, e 21 testi erano in sola lettura (12 titoli di voci, 4 titoli di interazione, 3 titoli di quiz, 1 lista, 1 copertina) più 4 pannelli con il testo delle voci non riconosciuti. Non era l'HTML di Rise: un solo campo (la lista) non faceva il giro identico.

| | prima | dopo |
|---|---|---|
| campi scrivibili | 94 | 151 |
| riquadri in sola lettura | 6 (più 4 pannelli non riconosciuti) | 0 |
| campi con segnale di modifica | 0 | tutti |
| comandi sui blocchi | nessuno | 68 «+», barra del blocco, «/», 11 tipi |

| Comando | Esito |
|---|---|
| `node --test prove/` (`ux-builder-v2`) | 200/200 |
| `node --test strumenti/` | 7/7 |
| `python3 -m unittest test_ponte` (dati sintetici) | 15/15 |
| `node reale.mjs` (F4) | 26/26 |
| `node editor.mjs <corso R> <lms-finto.html>` | 22/22 |

`editor.mjs` lavora su una copia del corso, con eventi veri: 5 testi di tipo diverso, barra di formattazione, testo, immagine e domanda aggiunti dalla libreria, «/», sposta, duplica, elimina, Ctrl+Z, Salva, ponte riavviato, riapertura, esportazione, testi non toccati identici byte per byte, player in un LMS finto a 1440x900 e 390x844 (la domanda nuova ferma «Avanti» ed entra nel punteggio). Screenshot in `locale/prove/editor-*.png`.

Limiti:
- Le pagine importate sono fisse (1280x720): un blocco che non ci sta va in una pagina nuova. Un testo che si allunga spinge i blocchi sotto; oltre il fondo il pannello scorre.
- Il nome nel menu segue il titolo o la domanda solo se coincidevano (o se la pagina è nuova).
- Nell'editor le liste numerate si vedono con i pallini.
- Punti, tentativi e posizioni libere restano a Studio. Un blocco usato da altri oggetti non si elimina.
- «Annulla» torna anche a prima di un salvataggio, finché la scheda resta aperta (il «Salva» successivo rimette sul disco quella versione col recupero del ponte); dopo averla chiusa restano i «Salvataggi precedenti».

## Importatore aggiornato e pagina di presentazione (16/12/2026)

Binario e player ricompilati da `822f2af`; corsi reimportati in cartelle temporanee (non in `locale/corsi`).

| Comando | Esito |
|---|---|
| `node --test prove/` (`ux-builder-v2`) | 200/200 |
| `node --test strumenti/` | 8/8 |
| `python3 -m unittest test_ponte` (dati sintetici) | 18/18 |
| `node reale.mjs` (F4) | 26/26 |
| `node player.mjs <lms-finto.html>` | 9/9 |
| `node editor.mjs <copia del corso 07> <lms-finto.html>` | 29/29 |
| Chrome headless, script usa e getta: immagine e testo affiancati (F1), introduzione di una domanda (07) | 3/3 |

Regressioni trovate col nuovo importatore e corrette: la presentazione era una «lezione» eliminabile; le righe dell'elenco lezioni si rompevano eliminando o spostando la prima pagina; il titolo di una voce di fisarmonica rinominava anche altri pulsanti e non si potevano aggiungere o togliere voci; le carte (flashcard) spostate o duplicate non si giravano più; una pagina «testo sopra immagine» era scambiata per la copertina.

- Pagina di presentazione: voce propria in cima all'indice, poi «Corso». Si cambiano titolo, pulsante di avvio, copertina, logo e descrizione; niente comandi sulla struttura (il ponte li rifiuta). L'elenco segue i titoli delle lezioni.
- Eliminare o spostare la prima pagina di una lezione aggiorna la riga dell'elenco; se un'altra regola del corso usa la pagina, l'eliminazione è rifiutata.
- Sostituendo un video con sottotitoli il builder chiede se toglierli o tenerli.

Limiti:
- Senza copertina o logo nel pacchetto non se ne possono aggiungere; sottotitoli nuovi si caricano in Studio.
- Il titolo della presentazione non cambia il titolo del corso nell'LMS.
- Le sezioni dell'elenco lezioni sono in sola lettura.
- Un testo con sottolineatura (per esempio F1, immagine e testo) chiede conferma prima di modificarsi.
- I corsi importati con la versione precedente hanno ancora la vecchia copertina come pagina di testo su immagine, senza protezione: conviene reimportarli.
- Non provati: eliminazione e spostamento con più lezioni su un corso reale (solo dati sintetici), LMS vero, telefono vero, Safari e Firefox. `cargo test` non rilanciato: nessun file Rust cambiato.

## Seconda revisione indipendente (16/12/2026)

Binario release, debug e player ricompilati dal ramo con le modifiche a `crates/` in corso di un altro lavoro (non ancora in un commit).

| Comando | Esito |
|---|---|
| `python3 -m unittest test_ponte` (dati sintetici, binario debug) | 24/24 |
| `node --test strumenti/` | 10/10 |
| `node --test prove/` (`ux-builder-v2`) | 200/200 |
| `node reale.mjs` (F4) | 26/26 |
| `node player.mjs <lms-finto.html>` | 9/9 |
| `node editor.mjs <copia di F2 reimportata> <lms-finto.html>` | 29/29 |
| Ogni operazione su ogni pagina, blocco, voce e risposta, F1-F8 reimportate (script usa e getta sopra `a_tappeto`) | 4214 applicate, validate dal core, 0 problemi |
| `titoloVoce` su tutte le voci di F1-F8 (script usa e getta) | 26 voci: cambiano solo i pulsanti della voce |

- Già a posto in `5204a1d`, ora coperti da prove: flashcard spostate, divise e duplicate (restava il caso di un trigger sul blocco con azioni diverse dal cambio di stato); presentazione separata dalle lezioni; pagine «testo sopra immagine» non più trattate da copertina (restava l'etichetta «Gruppo»); righe dell'elenco lezioni che seguono la prima pagina; `test_ponte` verde.
- Corretti: titoli lunghi di fisarmonica che non cambiavano il testo visibile; pulsanti delle voci trovati dai trigger e non dalla posizione; voce aggiunta alle schede con l'aspetto dell'importatore, senza ridipingere le altre né copiare la scheda aperta; errori del core in italiano.
- Allineato a `rise.rs`: non bloccano «Avanti» i video nascosti (retro di una carta, livelli chiusi); bloccano quelli del livello aperto.
- `a_tappeto` (in `ponte/test_ponte.py`) controlla: validazione del core, trigger solo verso oggetti della stessa pagina, carte che si girano, voci che rispondono al clic, nessuna pagina chiusa per sempre, blocchi non sovrapposti, righe dell'elenco.
- Limiti: le 8 fixture hanno una sola lezione e navigazione lineare (più lezioni e navigazione libera: solo dati sintetici); nell'anteprima un'operazione su un corso ritoccato in Studio può passare e venire rifiutata solo al salvataggio, con un messaggio generico in italiano.

## Parità con il builder da zero: proprietà, tema, anteprima (16/12/2026)

Richiesta: «non riesco a visualizzarlo in anteprima come invece posso fare con quello nuovo e non vedo le opzioni di proprietà». Inventario in [PARITA.md](PARITA.md): su 87 comandi ne mancavano 62 (1 a metà); ora ne mancano 20 (7 a metà).

| Comando | Esito |
|---|---|
| `node parita.mjs <copia del corso 07>` (F4 e un corso sintetico li importa da sé) | 84/84 |
| `python3 -m unittest test_ponte` (dati sintetici, binario debug) | 29/29 |
| `node --test prove/` (`ux-builder-v2`) / `node --test strumenti/` | 200/200, 11/11 |
| `node editor.mjs <corso 07 reimportato> <lms-finto.html>` | 29/29 (la libreria ora ha 12 tipi: c'è anche Flashcard) |
| `node reale.mjs` (F4) / `node player.mjs <lms-finto.html>` | 26/26, 9/9 |

Errori trovati da queste prove e corretti: la casella di ricerca era dentro l'albero dell'indice (`editor.mjs`); spostandola, Ctrl+K non la trovava più (`parita.mjs`). A 1440, 1024 e 390 px la pagina non scorre in orizzontale e «Anteprima» e «Proprietà» restano visibili.

`parita.mjs`: Chrome headless, clic e tasti veri. Eccezioni, contate a fine giro: scelta di un colore, trascinamento, un menu a tendina non pilotabile da tastiera. Ogni proprietà è controllata nel Course JSON e poi nel player servito dall'anteprima (stessi `js` e `wasm` dello zip esportato, stessi valori in `course.json`; il core aggiunge o toglie solo i predefiniti).

L'anteprima: `POST /api/corsi/<id>/prova` prepara il corso con le modifiche non salvate, lo valida con il core e lo tiene in memoria; `/prova/<token>/` lo serve in un iframe `sandbox="allow-scripts allow-popups"` (anche come intestazione CSP). L'origine `null` è ammessa solo in lettura su quei percorsi; Host controllato, solo 127.0.0.1. Il player riapre «da questa pagina» grazie a un finto LMS inserito nella pagina di anteprima, che non è nel pacchetto esportato.

Limiti:
- «Navigazione libera» in anteprima cambia una copia: l'esportazione tiene le regole del corso.
- Angoli, ombra e stile dei pulsanti del tema valgono sugli oggetti presenti, non su quelli aggiunti dopo.
- Il cambio di un colore sostituisce quel colore ovunque nei blocchi; si rifiuta se è già il colore di un altro ruolo.
- La lingua cambia le scritte del player e la chiave dei testi, non li traduce. I sottotitoli esistenti restano nella loro lingua.
- Non provati: LMS vero, telefono vero, Safari e Firefox; trascinamento con il mouse vero.

## Correzioni della prova finale (16/12/2026)

CLI (release e debug) e player ricompilati da zero (`cargo clean` della cartella di compilazione), niente commit. Il corso 07 è F2 reimportata in una cartella temporanea.

| Comando | Esito |
|---|---|
| `cargo test --workspace` | 1408 passati, 0 falliti (84 suite) |
| `python3 -m unittest test_ponte` (dati sintetici, binario debug) | 32/32 |
| `node --test prove/*.test.mjs` (`ux-builder-v2`) / `node --test strumenti/*.test.mjs` | 200/200, 11/11 |
| `node reale.mjs` (F4) / `node player.mjs <lms-finto.html>` | 26/26, 9/9 |
| `node editor.mjs <F2 reimportata> <lms-finto.html>` | 29/29 |
| `node parita.mjs <F2 reimportata>` | 104/104 |

`cargo clippy` sui pacchetti toccati segnala solo due avvisi in codice non modificato (`render/src/terms.rs:95`, `player-ui/src/app.rs:1389`). `cargo fmt --check` non è usato dal progetto.

Corretti:
- Dati di corsi reali nelle prove di `rise.rs` sostituiti con testi inventati (5 righe); percorsi temporanei assoluti resi relativi. Il confronto automatico fra righe aggiunte e testi degli 8 pacchetti trova solo frasi generiche dell'interfaccia.
- «Protezione video: Nessuna» e «Navigazione: Libera» spengono i blocchi di «Avanti» delle pagine importate e li riaccendono tornando indietro (`enabled` dei trigger, schema invariato).
- Anteprima: i sottotitoli si caricano anche nell'iframe in sandbox; le scritte del pannello di video e audio sono tradotte.
- Una pagina piena scorre invece di spezzarsi; una pagina vuota prende il primo blocco; prima di esportare il builder avvisa delle pagine vuote.
- Tema, tipo di avviso, sfondo di pagina e facce delle carte visibili; niente «0» vaganti; «Immagine e testo» sta nella cornice; riepilogo aggiornato; nome del corso nell'elenco; «Indietro» spento si vede; il pulsante della domanda tiene lo stile anche su telefono.

Limiti:
- Nei corsi importati prima di oggi il nome nell'elenco resta quello dello zip.
- Su telefono il pulsante della domanda riprende colore pieno, testo e bordo, non un eventuale sfondo a sfumatura o immagine.
- La traccia dei sottotitoli in anteprima è adattata da uno script del ponte; il pacchetto esportato non cambia.
- Non provati: LMS vero, telefono vero, Safari e Firefox.

## Verifica con F4

**A. Importa ed esporta senza modifiche** (`A.zip`)
- `scormcraft/course.json` è uguale al corso importato, a parte il percorso dei file.
- 26 file identici a quelli importati; video, immagini e allegato sono byte per byte quelli del pacchetto Rise.
- Lo zip è identico byte per byte all'esportazione fatta con la sola CLI.

**B. Due modifiche, Salva, ponte riavviato, riapertura, esportazione** (`C.zip`, `diff-C.json`)
- Nel pacchetto cambia solo `scormcraft/course.json`, in tre punti:
  - `/scenes/0/slides/4/layers/1/blocks/0/children/3/content/it` (testo di una voce, F4/lezione 1/blocco 8);
  - `/scenes/0/slides/3/question/choices/0/correct` e `.../choices/1/correct` (risposta del quiz, F4/lezione 1/blocco 5).
- Video (file e impostazioni), punti, tentativi, navigazione e completamento invariati.
- Sostituzione di un video con un MP4 sintetico: cambia solo il `src` di quel blocco e il file nuovo è nel pacchetto.

**C. Interfaccia** (Chrome headless via CDP, eventi reali): importazione dalla finestra, tipi Rise (Fisarmonica, Schede, Flashcard, Flashcard a pila), 16 voci con titolo intero, quiz da tastiera, Ctrl+Z, Cmd+S, riepilogo con una riga per blocco (28), 390 px senza scorrimento orizzontale e con i pulsanti della barra visibili, console senza errori.

**D. Player del pacchetto esportato** in un LMS finto, a 1440x900 e 390x844
- Risposta vecchia: 0 punti, Avanti bloccato al primo quiz.
- Risposta nuova fino in fondo: 25, 50, 75, 100 punti, `lesson_status = passed`.
- Il testo corretto della voce si vede.
- Avanti è bloccato su tutti e 4 i video finché non sono finiti.
- Scorciatoia della prova: il video viene portato in fondo e `Date.now` della pagina è spostato avanti della sua durata.

**Le altre fixture** (solo importazione con la CLI e vista, senza interfaccia): F1-F8 importate 8/8, lingua `it`, nessun blocco "in parte" o "perso".

## Conversioni parziali e perdite in F4

| Riferimento | Cosa cambia rispetto a Rise |
|---|---|
| F4, tutta la lezione 1 | la pagina che scorre diventa 20 pagine fisse (i divisori sono i tagli); copertina generata; animazioni, sfondi e disposizione dei blocchi persi |
| F4/lezione 1/blocco 8 | 1 pulsante su 4 con titolo tagliato a 28 caratteri (intero nel contenuto della voce) |
| F4/lezione 1/blocco 14 | 3 pulsanti su 4 tagliati |
| F4/lezione 1/blocco 26 | flashcard con fronte solo immagine: i pulsanti si chiamano "Card N" |
| F4/lezione 1/blocco 38 | 4 pulsanti su 4 tagliati; il segnaposto "Back of card N" non arriva più al discente |
| F4/lezione 1/blocchi 5, 17, 23, 32 | quiz senza feedback in Rise: il player usa quello generico; 10 punti, tentativi illimitati |
| F4/lezione 1/blocco 35 | l'allegato diventa un pulsante che apre il file |

Il resto è in `IMPORTAZIONE.md`, sezione "Si perde".

## Limiti

- La lingua si sceglie all'importazione (predefinita Italiano; si cambia poi nelle proprietà del corso): i metadati Rise dichiarano `en` in tutte le 8 fixture anche quando le etichette sono in francese.
- «Annulla» torna anche a prima di un salvataggio, finché la scheda resta aperta (il «Salva» successivo rimette sul disco quella versione col recupero del ponte); dopo averla chiusa restano i «Salvataggi precedenti».
- Il feedback si modifica solo dove c'era.
- Il builder non riusa i comandi di `creaBuilder` come proponeva `DISEGNO.md` §4: i tipi del builder non rappresentano più blocchi per voce, feedback per risposta, risposta multipla, video locali e allegati. Riusa guscio, editor dei campi, cronologia e stili.
- Non provati: LMS vero, telefono vero, Safari e Firefox, F1-F3 e F5-F8 nell'interfaccia e nel player.
