# Integrazione nel prodotto (Rust/Dioxus): piano per passi, seconda iterazione

Stato: **proposta, da approvare**. Nulla di questo è stato fatto: lo spike non ha toccato core, player, importatore, esportazione né Studio.

**Importante: i passi 1, 2 e 3 del piano vecchio (`../ux-articulate/INTEGRAZIONE.md`: tema e gerarchia, navigazione e proprietà, anteprima in parità) NON sono stati autorizzati dall'utente.** Questo piano non li dà per approvati: li riprende solo come possibili passi, ognuno da approvare da solo.

Basi lette: `docs/FATTIBILITA-DIOXUS.md`, `docs/RIUSO-CORE.md`, `../ux-articulate/docs/MAPPA-CODICE.md` (verificata solo staticamente a `7fb80cd`), il codice di questo albero (partenza `ee9b47c`). Nessun Rust è stato compilato. I percorsi sono relativi alla radice del repository.

**Ogni stima in giorni è un'ipotesi**: uno sviluppatore che conosce già Studio e player, giorni netti, inclusi test automatici, esclusi revisione, QA manuale e prove su LMS. Da rifare dopo aver letto il codice da vicino.

## Cosa cambia rispetto al piano vecchio

| | Piano vecchio (v1) | Questo piano (v2) |
|---|---|---|
| Punto di partenza | Si modifica una lezione già importata da Rise | Si **costruisce** da zero: nuovo corso, capitolo, lezione, blocchi |
| Passo "libreria e inserimento" | Assente | Nuovo: finestra dei blocchi, comando "/", "+" fra i blocchi |
| Testo ricco nella pagina | Assente (finto) | Nuovo e rischioso: prova isolata prima di tutto |
| Modelli di lezione | Assente | Nuovo (`crates/templates` è solo un segnaposto) |
| Tema | Solo aspetto dell'interfaccia | Anche tema del **corso** (15 opzioni), con limiti dello schema |
| Interazioni (schede, fisarmonica, flashcard) | "Conservare la tipologia Rise" con un campo di schema (passo 4, rischio alto) | **Prima senza cambiare lo schema**: generare la combinazione pulsanti + livelli + trigger già usata dall'importatore, senza mostrarla all'utente |
| Quiz | Solo pannello domanda | Il quiz del prototipo è un blocco, quello del prodotto una slide: va deciso (vedi `RIUSO-CORE.md`) |
| Editor a flusso come secondo editor (vecchio passo 5, rischio principale "due editor") | Passo finale | **Si ritorna al principio**: il builder è una vista di modifica di dati già validi; non un secondo editor con regole proprie |
| Stima totale | 40-60 giorni (ipotesi) | circa 50-80 giorni (ipotesi), con **fermate** dopo i passi A, C e E |
| Prove con utenti | Mai fatte | Mai fatte: restano una **condizione per proseguire oltre il passo C** |

## Principi
1. Ogni passo si consegna da solo, in un ramo e in una richiesta di unione propria.
2. Ogni passo è dietro un'opzione **spenta di default**. Con l'opzione spenta il comportamento è identico a oggi.
3. Confini: **Studio** (`apps/studio`), **player** (`crates/player`, `crates/player-ui`, `crates/render`), **core/scorm** (`crates/core`, `crates/scorm`). Un passo solo-Studio non tocca gli altri. Dove tocca schema o esportazione c'è un avviso.
4. **Nessun secondo motore:** niente secondo esportatore SCORM, secondo player, secondo formato di file o secondo sistema di cronologia (si usa `crates/edit`).
5. Il prototipo resta nello spike: si trasferiscono **decisioni e criteri di prova**, non il codice (vedi "Cosa NON trasferire").

## I passi

### Passo 0: prove con l'app reale (nessun codice)
Vedi la sezione "Prove da fare con l'app reale prima dell'integrazione". Serve per decidere i passi C, D, E.
- **Effort (ipotesi):** 3-5 giorni.

### Passo A: prova isolata del testo ricco (fermata: stop/go)
- **Cosa:** in un ramo di prova, un campo "Paragrafo" in Dioxus con `contenteditable` e `web-sys`: grassetto, corsivo, link, Ctrl+B/I/K, incolla pulito, ritorno del cursore dopo un nuovo disegno, composizione IME (cinese/giapponese), browser e app per Mac.
- **File reali:** `apps/studio/src/editor/canvas/inline_text.rs` (punto di partenza: salva solo all'uscita), `apps/studio/Cargo.toml` (funzioni `web-sys` mancanti: `CompositionEvent`, `ClipboardEvent`, `HtmlDocument`), `apps/studio/src/editor/a11y/{browser,native}.rs` (due versioni del codice DOM), `crates/render/src/html.rs` (`sanitize`).
- **Dipendenze:** nessuna.
- **Rischio:** alto sul risultato, nullo sui dati (non si unisce).
- **Test:** scrivere una frase da 80 caratteri e fare Ctrl+Z; incollare da Word e dal web; IME su Safari e Chrome; cursore dopo grassetto; lettore di schermo.
- **Come disattivarlo:** non entra nel prodotto.
- **Stop/go:** se il testo ricco non regge IME e incolla, **si ferma tutto il resto del piano** (il builder senza testo ricco non è un builder). In quel caso si valuta di tenere `inline_text.rs` com'è (modifica all'uscita) e di dichiararlo.
- **Effort (ipotesi):** 3-5 giorni.

### Passo B: tema e gerarchia visiva (opzionale, da autorizzare)
- Stessa cosa del vecchio passo 1: colori, spaziatura, tipografia e gerarchia dell'interfaccia dello Studio, ripresi dalla direzione A "Carta". Nessuna nuova funzione.
- **File reali:** `apps/studio/src/studio.css`, `apps/studio/src/editor/interface.rs` (`simple()`, `tab_visible`), `apps/studio/src/editor/ribbon/commands.rs`, `inspector/block.rs`.
- **Dipendenze:** nessuna. **Rischio:** basso (aspetto e contrasto, non dati).
- **Test:** confronto visivo a 1366x768 e 1440x900; contrasti 4,5:1 e 3:1; tastiera e focus; con l'opzione spenta, schermate identiche a oggi.
- **Come disattivarlo:** classe sul contenitore radice (preferenza "Interfaccia a lezione", assente = spenta); stili solo sotto quella classe.
- **Confine:** solo Studio. **Non autorizzato dall'utente.**
- **Effort (ipotesi):** 3-5 giorni.

### Passo C: libreria dei blocchi e inserimento, solo con blocchi già nello schema
- **Cosa:** finestra "Aggiungi un blocco" (ricerca, categorie), "+" fra i blocchi, comando "/" per i soli tipi che esistono già: Titolo, Paragrafo, Avviso (contenitore con fondo + testo), Elenco, Immagine, Immagine e testo (riga), Video, Separatore. Inserisce con `doc.edit(Op::InsertBlock ...)`; un passo composto con `Op::Batch`. **Senza** schede, fisarmonica, flashcard, quiz.
- **File reali:** `apps/studio/src/editor/mod.rs` (`Doc`), `crates/edit` (`Op`, `History`), `apps/studio/src/editor/flow.rs` e `canvas/flow.rs` (modifica dei contenitori a flusso), `apps/studio/src/editor/a11y/*` (fuoco e menu), nuovo componente della finestra (nome da decidere).
- **Dipendenze:** nessuna dal passo B. Conviene dopo il passo A.
- **Rischio:** medio. Se la lezione continua è una slide a flusso molto alta, vanno misurati editor e player con 30 blocchi.
- **Test:** inserire ogni tipo, annullare, ripristinare, salvare e riaprire; caricare un corso storico e controllare che non cambi; cronologia con `Op::Batch`; tastiera e ritorno del fuoco; i limiti del prodotto (255 caratteri nei nomi, 5000 nel testo) con input lunghi (il prototipo non li ha).
- **Come disattivarlo:** opzione "Costruttore a lezione" (assente = spenta): spenta, non compare né la finestra né il "+". I corsi creati restano normali corsi.
- **Confine:** solo Studio. Nessuna modifica a schema o esportazione.
- **Stop/go:** dopo questo passo e **almeno una prova con persone vere** (nessuna è stata fatta).
- **Effort (ipotesi):** 10-15 giorni.

### Passo D: schede, fisarmonica e flashcard generate (senza toccare lo schema)
- **Cosa:** l'utente vede un blocco con le sue voci; il builder genera sotto la combinazione già usata per Rise (contenitore con pulsanti `tablist`/`tab`, un livello per voce, un `Trigger` `Click` → `ShowLayer`), senza mostrarla. Le voci si aggiungono, spostano, eliminano.
- **File reali:** `crates/scorm/src/model.rs` (`tabs_slide`, `tab_row`, `tab_label`, `TAB_LABEL_MAX = 28`, `labeled_graphic_slide`) da riusare o da rendere pubblici (modifica a un file di `scorm`: va dichiarata), `crates/core/src/schema/` solo in lettura, nuovo componente in `apps/studio/src/editor/`.
- **Dipendenze:** passo C.
- **Rischio:** **medio-alto**, per un limite vero dell'esistente: `tabs_slide` costruisce **una slide intera** e nasconde la base (`hideBaseObjects`), quindi una scheda non convive con altri blocchi della lezione (vedi `RIUSO-CORE.md`, sezione 2). Tre strade (una slide per interazione; livelli senza nascondere la base; nuovo blocco nello schema). Si sceglie dopo il passo 0.
- **Test:** esportare un corso con 2-8 voci e riaprirlo; stesse voci in anteprima e nel player; tastiera (`Tab`, frecce, Invio); telefono (`reflows`); 9 voci (oltre il limite 2-8 dell'importatore); etichette oltre 28 caratteri.
- **Come disattivarlo:** il blocco compare solo con l'opzione del passo C **e** una seconda opzione "Interazioni a voci". Spente, non si possono inserire; quelle già inserite restano slide normali (pulsanti e livelli standard).
- **Confine:** Studio, con riuso di `scorm`. Se la strada scelta richiede un campo o un tipo nuovo, **si passa al passo E**.
- **Effort (ipotesi):** 10-18 giorni.

### Passo E: quiz in pagina e campi di schema nuovi (solo se i passi C-D lo richiedono)
- **Cosa:** decidere come il quiz del prototipo (blocco) vive nel prodotto (slide). Le opzioni sono in `RIUSO-CORE.md`, sezione 3: il quiz chiude la lezione come slide successiva; un quiz per slide con `freeform_interaction`; oppure un campo/tipo nuovo.
- **File reali:** `crates/core/src/schema/{interactions,slides,course}.rs`, `docs/decisions/0001-course-format-stability.md`, `crates/scorm/src/rise.rs` e `model.rs`.
- **Rischio: ALTO.** Una modifica allo schema ha queste conseguenze (regole del progetto): campi nuovi solo facoltativi; un valore nuovo di `enum` fa **rifiutare il file alle versioni vecchie**; il passo di aggiornamento della versione oggi è solo proposto; i campi sconosciuti vengono scartati alla riscrittura. Prima di scrivere codice: i file già salvati si aprono? un file nuovo si apre in un'app vecchia? l'esportazione SCORM cambia? il player ignora il campo?
- **Test:** corsi esistenti prima/dopo; file nuovo in app precedente; confronto dei pacchetti SCORM esportati (identici, salvo il campo nuovo); prove di compatibilità dello schema.
- **Come disattivarlo:** il builder scrive il campo solo con l'opzione accesa. I campi già scritti restano nei file e devono essere ignorati senza errori da tutto il resto.
- **Confine:** **core e scorm**: richiesta di unione propria, con la procedura di compatibilità del progetto.
- **Effort (ipotesi):** 8-15 giorni, in gran parte prove di compatibilità.

### Passo F: testo ricco dentro la pagina (se il passo A è andato bene)
- **Cosa:** barra di formattazione sulla selezione, Ctrl/Cmd+B/I/K, incolla pulito, scrittura diretta nei blocchi di testo; salvataggio via `sanitize`.
- **File reali:** `apps/studio/src/editor/canvas/inline_text.rs`, `crates/render/src/html.rs`, `apps/studio/Cargo.toml`.
- **Dipendenze:** passi A e C. **Rischio:** alto (IME, Safari, Mac).
- **Test:** quelli del passo A, più un corso con 100 paragrafi formattati; annulla a fine digitazione e a ogni pausa (il prototipo ha dovuto aggiungere un limite di 4 secondi per gruppo: con la sola pausa di 1,5 s un Ctrl+Z annullava tutto il testo scritto di fila); incolla con a capo finale; confronto HTML salvato.
- **Come disattivarlo:** con l'opzione spenta, resta la modifica all'uscita dal campo (come oggi).
- **Effort (ipotesi):** 8-12 giorni (oltre la prova del passo A).

### Passo G: indice a capitoli e trascinamento
- **Cosa:** indice virtualizzato con capitoli (scene) e lezioni (slide), rinomina, duplica, riordina con trascinamento e tastiera; trascinamento dei blocchi con linea "Sposta qui".
- **File reali:** `apps/studio/src/editor/thumbnails.rs`, `canvas/drag.rs` (Reorder), `statusbar.rs`, `crates/edit` (`InsertScene`, `MoveSlide`, `MoveBlock`).
- **Dipendenze:** passo C. **Rischio:** medio-alto (accessibilità dell'albero, 100-500 lezioni).
- **Test:** 100 e 500 lezioni (il prototipo ha misurato 24 righe nel DOM); tastiera e lettore di schermo; trascinamento col tocco; annulla di ogni spostamento.
- **Come disattivarlo:** opzione "Navigazione a capitoli"; spenta, restano le miniature di oggi.
- **Effort (ipotesi):** 10-15 giorni.

### Passo H: modelli di lezione e tema del corso
- **Cosa:** i 5 modelli come contenuto da inserire (via `Op::Batch`), e il tema del corso (le opzioni che lo schema già ha; le altre solo dopo una decisione di schema).
- **File reali:** `crates/templates/src/` (oggi solo `add()`), `crates/designs`, `crates/theme-packs` (`restyle_slide`), `apps/studio/src/editor/themes.rs`.
- **Dipendenze:** passo C. **Rischio:** medio (cambiare tema riscrive gli stili dei blocchi).
- **Test:** applicare un modello e annullare con un solo passo; cambio tema su un corso da 100 lezioni.
- **Come disattivarlo:** parte dell'opzione del passo C.
- **Effort (ipotesi):** 6-10 giorni.

**Totale (ipotesi):** passi 0, A, C, D, F, G, H circa 50-80 giorni con un solo sviluppatore. Il passo B è opzionale (3-5). Il passo E si aggiunge solo se serve (8-15). **Fermate consigliate:** dopo A (testo ricco), dopo C (con persone vere), dopo D (strada per le interazioni).

## Cosa NON trasferire
La cartella `experiments/ux-builder-v2` non si unisce al prodotto. Restano nello spike: `app/` e `core/` (JavaScript di prova), `direzioni/`, `prove/`, i dati demo e il formato `.json` di v2. Si trasferiscono le **decisioni** (gerarchia, misure, comportamenti: ritorno del fuoco, un passo di annulla per i modelli, avvisi immediati) e i **criteri di prova** (i 182 test e gli scenari di `docs/COLLAUDO.md`).

## Prove da fare con l'app reale prima dell'integrazione
Lo spike ha provato solo il prototipo in Chrome. Con l'app vera (almeno `ee9b47c`):
1. **Corso storico:** aprire e rieseguire l'esportazione di un corso già pubblicato; confronto prima/dopo.
2. **Lezione lunga a flusso:** costruire a mano in Studio una slide a flusso con 30 blocchi e 3 livelli: come si vede in editor, in anteprima e nel player su telefono (`reflows`). Decide la strada del passo D.
3. **Interazioni Rise:** corsi Rise reali con schede, fisarmonica, flashcard, immagine con punti: cosa diventa ogni blocco; etichette da 28 caratteri e gruppi 2-8.
4. **Quiz:** una domanda a risposta singola nel pannello domanda; punteggio nel pacchetto esportato.
5. **Salvataggio e riapertura** con più schede aperte (`SaveState::Conflict`), per capire se nel prodotto esistono i difetti che il prototipo ha avuto (un salvataggio non ripristinabile cancellato alla prima modifica; l'ultima scheda che scrive cancella il lavoro dell'altra). Nel prototipo sono stati corretti nel commit `6e6ec4f` con una copia tenuta da parte e l'ascolto dell'evento `storage`: sono soluzioni da confrontare con `SaveState`, non da copiare.
6. **Testo ricco:** `inline_text.rs` con IME, incolla, Safari, app per Mac.
7. **Limiti del prodotto:** titolo da 300 caratteri, testo da 6000: come reagisce l'interfaccia a `MAX_NAME`/`MAX_BLOCK_CONTENT`.
8. **Ripresa e completamento SCORM 1.2** su un LMS di test autorizzato (mai quello di un cliente).
9. **Accessibilità:** VoiceOver e NVDA, zoom reale al 200%, Safari, Firefox, schermo a tocco.
10. **Prova con persone vere:** formatori che usano Rise e Storyline, sul percorso di 5 minuti del `README.md`. È l'unico modo di sapere se la direzione è giusta: il prototipo non l'ha dimostrato.

## Come tornare indietro
- Ogni passo è un ramo e una richiesta di unione: per annullarlo si fa il revert di quella richiesta, senza toccare gli altri.
- Prima del revert basta **spegnere l'opzione** del passo: l'app torna al comportamento di oggi, senza migrare dati.
- Passi A, B, C, F, G, H: nessun dato da riportare indietro (i corsi creati restano corsi normali dello schema 1.7.0).
- Passo D: le interazioni generate restano slide normali con pulsanti e livelli: si aprono e si modificano con l'editor di oggi.
- Passo E: **il campo o il tipo nuovo resta nei file già scritti**. Il revert deve lasciare il lettore capace di ignorarlo (prova di compatibilità obbligatoria). Per questo il passo E è l'unico da non unire senza aver verificato apertura ed esportazione di file vecchi e nuovi.
- Se un passo si ferma, i precedenti restano utili da soli.
