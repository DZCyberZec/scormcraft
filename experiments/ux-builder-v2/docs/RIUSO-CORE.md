# Riuso del core Rust esistente (senza un secondo motore SCORM)

**Proposta, non decisione.** Ho letto i file di `crates/core/src/schema/`, `crates/scorm/src/{model,rise}.rs`, `crates/edit`, `crates/designs`, `crates/render` e i documenti `docs/decisions/0001, 0003, 0004` di questo albero. **Nulla è stato compilato né modificato.** Le righe sono marcate **[Letto]** (visto nel codice) o **[Ipotesi]** (mia deduzione).

## Principio
Il prototipo v2 ha un suo formato (`core/stato.js`, file `.json` versione 2). **Non deve diventare un secondo formato del prodotto.** La lezione costruita nel builder deve diventare un normale `Course` (stesso schema, stesso esportatore SCORM, stesso player). Questo significa: il builder è una *vista di modifica* di dati che già esistono, non un nuovo contenitore.

## 1. Mappa dei concetti

| Concetto del prototipo v2 | Tipo reale nello schema | Esiste? | Note |
|---|---|---|---|
| **Corso** (titolo, tema, capitoli) | `Course { schema_version, id, metadata, theme, scenes, navigation, scoring, ... }` | Sì | **[Letto]** `SCHEMA_VERSION = "1.7.0"`. Il titolo sta in `metadata` come stringa per lingua |
| **Capitolo** (gruppo di lezioni) | `Scene { id, name, slides, ... }` | Sì | **[Letto]** Il prodotto lo chiama scena: stesso ruolo (nome e lista di diapositive). L'importatore Rise fa "una lezione = una scena" **[Letto]** (`rise.rs`): il significato di *capitolo* nel prototipo e quello di *scena* nell'importatore sono diversi e vanno scelti |
| **Lezione** (pagina continua con blocchi in colonna) | `Slide` di tipo `Content` con un contenitore a flusso (`Container`, layout `column`) come radice | Sì, in parte | **[Letto]** Decisione 0003: una slide a flusso è "un contenitore radice a 0,0 grande come il palco". Decisione 0004: il player la riadatta a una colonna sul telefono (`reflows`). Quindi la "lezione continua" **esiste già come caso d'uso del prodotto**. Una lezione molto lunga resta una slide molto alta: va misurato come si comporta |
| **Blocco Titolo / Paragrafo / Avviso / Elenco** | `BlockKind::Text { content: BlockLocalizedString, style }` | Sì | **[Letto]** `content` è HTML ripulito per lingua. Titolo e paragrafo: `<h1..h3>` e `<p>`. Elenco: `<ul>/<ol>`. Avviso: un `Container` con fondo e bordo (campi di `BlockBase`: `fill`, bordo) che contiene un `Text` |
| **Blocco Immagine** | `BlockKind::Image` | Sì | Il prototipo non carica file: non c'è nessuna risorsa da collegare |
| **Immagine e testo** | `Container` layout `row` con `Image` + `Text` | Sì | **[Ipotesi]** Le proporzioni (16:9, 4:3, 1:1) vanno in `flow` (larghezza/altezza) o nel `Image` |
| **Blocco Video** | `BlockKind::Video { src, provider, autoplay, captions, chapters }` | Sì | **[Letto]** Il prototipo conserva solo l'indirizzo e non lo riproduce. `VideoProvider` ha Youtube, Vimeo, SelfHosted. La regola di "attesa" del prodotto è `NavigationConfig.video_guard` (1.6.0), a livello di corso |
| **Separatore** | `BlockKind::Shape` (linea) oppure `<hr>` in un `Text` | Sì | `hr` è fra i tag ammessi da `sanitize` **[Letto]** |
| **Schede, Fisarmonica, Flashcard** | Nessun blocco dedicato. Si compongono con `Container` + `Button` + livelli (`SlideLayer`) + `Trigger` | **No come blocco** | Vedi sezione 2 |
| **Quiz a risposta singola** | `SlideKind::Quiz { question }` con `QuestionKind::MultipleChoice { choices, allow_multiple: false }` | **Sì, ma come diapositiva** | **[Letto]** Nel prodotto il quiz è un tipo di *slide*, non un blocco dentro una pagina. Vedi sezione 3 |
| **Voce / risposta con id** | `AnswerChoice { id, text, correct, feedback }` per i quiz; per le schede, il pulsante e il livello hanno ciascuno un `Id` | Sì | |
| **Punti, mescola, messaggi giusto/sbagliato** | `QuestionBase { points, feedback{correct,incorrect}, ... }`; il "mescola" non l'ho trovato nello schema | In parte | **[Letto]** `points` e `feedback` esistono. Per "mescola le risposte" non ho trovato un campo: una ricerca di `shuffle` in `crates/` e `apps/` trova solo un commento sulle domande di abbinamento ("il player mescola le risposte"). L'opzione del prototipo andrebbe o tolta o aggiunta allo schema |
| **Testo ricco come frammenti** `{t, g?, c?, link?}` | HTML in `BlockKind::Text.content` | **No** (formato diverso) | La conversione frammenti ↔ HTML ripulito è da scrivere (vedi sezione 4) |
| **Tema** (15 opzioni) | `Theme { colors, fonts, text_styles, button_styles, background_stack, ... }` | In parte | Vedi sezione 5 |
| **Modelli di lezione** (5) | `TemplateInstance { template_id, template_version, slots, config }` e `crates/designs` | In parte | **[Letto]** `crates/templates` contiene solo un segnaposto (`add()`); `crates/designs` ha ruoli Content/Item e disposizioni a flusso con cambio senza perdite, ma parla di *design*, non di modelli di lezione |
| **Cronologia** (annulla/ripristina) | `crates/edit`: `Op`, `History` con `apply(coalesce)`, `seal`, `undo`, `redo` | Sì | **[Letto]** Il prototipo ha un solo tipo di operazione per ogni funzione; nel prodotto un passo composto è `Op::Batch`. La digitazione si raggruppa nel prototipo con una pausa di 1,5 s e un limite di 4 s dal primo tasto (`durataMaxMs`): da riprodurre con `coalesce` in `crates/edit` |
| **Esporta/apri copia `.json`** | `Course::from_json` e il salvataggio del prodotto | Sì | Il file del prototipo non è un formato del prodotto: va sostituito dallo schema vero |
| **Limiti** (titolo, testo) | `limits.rs`: `MAX_NAME` 255, `MAX_BLOCK_CONTENT` 5000 caratteri per lingua, `MAX_SLIDE_BLOCKS` 5000, `MAX_GROUP_DEPTH` 8 | Sì | **[Letto]** Il prototipo **non** ha limiti (provati titoli da 5000 e paragrafi da 200000 caratteri): sono incompatibili con 255 e 5000. Il builder dovrebbe adottare i limiti del prodotto, altrimenti produce corsi non validi |
| **Lingue** | Stringhe per lingua (`LocalizedString`, `BlockLocalizedString`) | Sì nel prodotto, **no nel prototipo** | Il prototipo è monolingua. Nell'integrazione si scrive nella lingua principale del corso |

## 2. Schede, fisarmonica, flashcard: già risolte per Rise, con un limite
**[Letto]** L'importatore Rise (`crates/scorm/src/rise.rs`, `tabs()`) trasforma un blocco interattivo con **2-8 voci** in **una slide** costruita da `crates/scorm/src/model.rs`:
- una riga di pulsanti (`tab_row`: contenitore `Row` che va a capo, ruolo di accessibilità `tablist`);
- **un livello per voce**: visibile solo il primo, gli altri nascosti; ogni livello nasconde gli altri e l'oggetto di base (`hideOtherLayers`, `hideBaseObjects`);
- in **ogni livello** ripete il titolo e tutta la riga di pulsanti, con il pulsante di quel livello evidenziato (`role=tab`, `selected`);
- un `Trigger` per pulsante: evento `Click` sul pulsante, azione `ShowLayer`.
Le etichette dei pulsanti sono tagliate a 28 caratteri (`TAB_LABEL_MAX`). Flashcard: il fronte sta sul pulsante, il retro nel livello. Fisarmonica: stesso schema (un pulsante e un livello per voce). Esiste anche `labeled_graphic_slide` per l'immagine con punti.

**Come lo userebbe il builder.** L'utente vede "Schede", "Fisarmonica", "Flashcard" con voci da aggiungere, e **non vede mai livelli né trigger**: all'inserimento, e a ogni modifica di una voce, il builder rigenera la combinazione contenitore + pulsanti + livelli + trigger con le funzioni già usate dall'importatore (o funzioni gemelle). Le voci restano la fonte; i livelli sono un'uscita **[Ipotesi]**.

**Il limite vero [Ipotesi basata sul codice letto].** `tabs_slide` costruisce **una slide intera** e i suoi livelli nascondono *tutto* l'oggetto di base (`hideBaseObjects`). Nel prototipo, invece, una scheda sta **dentro** una lezione continua, in mezzo a titoli, testo e immagini. Se un livello nasconde la base, la scheda non può convivere con il resto della pagina. Tre strade, da decidere con una prova:
1. **Una slide per ogni interazione**: la "lezione" diventa una sequenza di slide (come fa Rise). Perde l'idea di pagina unica scorrevole, che era il cuore della direzione scelta.
2. **Livelli senza nascondere la base**, con il contenuto sotto o accanto alla riga di pulsanti: richiede di verificare che `hideBaseObjects: false` e il flusso di una slide lunga rendano bene sul telefono (`reflows`, decisione 0004).
3. **Nuova forma nello schema** (un blocco "interazione a voci" con le sue voci, che il player sa disegnare): la più pulita per l'utente, ma è una modifica allo schema con rischio alto (sezione 6).
Il prototipo non risponde a questa domanda: la strada 2 è la prima da provare con l'app vera.

## 3. Il quiz: blocco nel prototipo, diapositiva nel prodotto
**[Letto]** `SlideKind::Quiz { question }`: la domanda è la slide. Esiste anche `QuizPool` e il pannello delle domande del player. In più c'è una strada più vicina al blocco: `QuestionBase.placement` ("domanda disposta sulla slide, come in Storyline") **[Letto]** e `SlideBase.freeform_interaction` con `FreeformInteraction::PickOne { choices: Vec<BlockChoice> }` (una slide normale con i suoi blocchi che diventa un'interazione valutata) **[Letto]**: sono **una per slide**, non più d'una per pagina.

Conseguenza **[Ipotesi]**: un quiz dentro una lezione continua non ha un equivalente 1 a 1. Le opzioni sono: (a) il quiz chiude la lezione e diventa la slide successiva (come in Rise: `knowledge()` produce una slide quiz); (b) un quiz per slide con `freeform_interaction`; (c) un nuovo modo di avere più domande su una slide (schema). Il builder v2 dovrebbe dichiarare all'utente, senza gergo, che "il quiz sta in una pagina a sé" se si sceglie (a).

Mappa del quiz v2: domanda → `QuestionBase.prompt`; risposte → `AnswerChoice { id, text, correct, feedback }` con `allow_multiple: false`; punti → `points`; messaggi → `feedback`. Gli altri quattro tipi di domanda (vero/falso, abbinamento, completamento, trascinamento) sono nello schema ma **non** nel prototipo: nessun problema di riuso.

## 4. Testo ricco: frammenti contro HTML
Nel prototipo il testo è una lista di frammenti `{t, g?, c?, link?}` (g = grassetto, c = corsivo). Nel prodotto è HTML ripulito da `render::html::sanitize` (ammonia) **[Letto]**. Proposta: **l'HTML del prodotto è la fonte**; il prototipo (o il porting) converte da/verso frammenti solo per l'editing. Differenze da conoscere:
- Link: il prodotto accetta solo `https` e `mailto`, **non** gli indirizzi relativi e non `http` **[Letto]**; il prototipo accetta anche `http`. Il builder deve adeguarsi al prodotto.
- Tag ammessi: molti di più dei tre del prototipo (titoli, liste, citazioni, codice...). Va deciso quali esporre.
- Limite di 5000 caratteri per blocco di testo e lingua **[Letto]**.

## 5. Tema: cosa c'è, cosa manca

| Opzione del prototipo | Equivalente | Esito |
|---|---|---|
| Colore principale, sfondo, testo, accento | `ThemeColors { primary, background, text, accent, ... }` | Esiste |
| Colori di successo, errore, avviso, superficie | `ThemeColors { success, error, warning, surface, text_light }` | Esiste (nel prototipo sono derivati dagli altri) |
| Carattere dei titoli e del testo | `ThemeFonts { heading, body }` | Esiste |
| Raggio degli angoli e riempimento dei pulsanti | `button_styles` e `TextStyle`/`Border.radius` | Esiste in parte **[Ipotesi]** |
| Scala del testo, spaziature | `text_styles` (dimensioni singole) | In parte: non c'è una "scala" unica |
| Aspetto di schede e fisarmonica (marchi, bordo, ombra) | Nessuno a livello di tema | **Manca**: il builder lo scrive nei pulsanti generati, oppure serve un campo di tema |
| Animazioni | Per blocco (`enter_animation`), non di tema | **Manca** a livello di tema |
| Immagini: raggio, ombra, proporzione | Per blocco | **Manca** a livello di tema |
Un tema applicato **copia** i valori nei blocchi (`TextStyle.preset`, "rimesso quando un tema è applicato") **[Letto]**, e `theme-packs::restyle_slide` applica un tema a una slide **[Letto]**. Quindi cambiare tema in un corso già scritto significa riscrivere gli stili dei blocchi: funziona, ma il prototipo (che cambia solo variabili) non ha mai provato un corso grande.

## 6. Cambi allo schema che servirebbero
Regole del progetto **[Letto]** (`docs/decisions/0001`): i nomi in rete non cambiano mai; i valori di default sono parte del formato; i campi nuovi sono **facoltativi o con valore di default**; un valore nuovo di un `enum` è permesso ma le versioni precedenti **rifiutano** i file che lo usano; versione maggiore per ciò che una versione vecchia leggerebbe male; per un salto maggiore serve prima il passo di aggiornamento, che oggi è **solo proposto**. I campi sconosciuti vengono scartati al caricamento.

Cambi possibili, dal più sicuro:
1. **Nessuno** (preferito). Il builder scrive solo ciò che lo schema 1.7.0 già permette: testo, immagini, video, contenitori, pulsanti, livelli, trigger, quiz come slide. Rischio basso per i file; costo: i vincoli della sezione 2 e 3, e nessuna etichetta "questa è una scheda" per riaprire il corso nel builder (il builder dovrebbe riconoscere la forma, come fa `is_tab_name`).
2. **Un campo facoltativo** (per esempio un'etichetta di tipo sul contenitore: "scheda", "fisarmonica", "flashcard"). Versione minore (1.8.0, numero da decidere). Vecchio file in app nuova: si apre. **File nuovo in app vecchia: il campo viene scartato e alla successiva scrittura sparisce** (rischio medio: si perde l'etichetta, non il contenuto). Rischio **alto** per l'esportazione se qualcosa la legge.
3. **Nuovo tipo di blocco o di slide** (interazione a voci, quiz in pagina). Versione minore con valore nuovo di un `enum`: **le versioni vecchie rifiutano il file** (rischio alto). Va fatto dopo il passo di aggiornamento della decisione 0001.
4. Campi di tema (scala, aspetto di schede, animazioni, immagini): facoltativi con default = comportamento di oggi. Rischio medio-basso.

**Compatibilità vecchio/nuovo file ed esportazione (rischio ALTO se si sceglie 2-3).** Prima di scrivere codice servono prove: aprire i corsi esistenti nella versione nuova; aprire un file nuovo nella versione precedente; esportare SCORM prima e dopo e confrontare i pacchetti; verificare che il player ignori il campo nuovo.

## 7. Cosa riusare, cosa non toccare
- **Riusare:** `crates/edit` (stato e cronologia), `crates/render::html::sanitize`, `crates/render` e `player-ui` per l'anteprima (una sola resa), `crates/scorm/src/model.rs` (`tabs_slide`, `tab_row`, `labeled_graphic_slide`) come generatori delle interazioni, `crates/designs` (ruoli e disposizioni a flusso), `crates/theme-packs` (applicare un tema), `Course::validate` per le regole e i limiti.
- **Non creare:** un secondo esportatore SCORM, un secondo player, un secondo formato di file, un secondo sistema di cronologia.
- **Non toccare** in questa fase `crates/core/src/schema/`: questo documento non propone modifiche immediate.

## 8. Cosa non so
- Come si comporta il player con una slide a flusso molto lunga, piena di livelli (sezione 2, strada 2).
- Se il player mescola le risposte di una scelta multipla (nel codice letto compare solo per l'abbinamento).
- Se un corso scritto dal builder passa `Course::validate` e riesce ad aprirsi in Studio: **non è stato provato**, nessun codice è stato eseguito.
- Come il numero di blocchi e livelli generati incida su peso del pacchetto e tempi di caricamento.
