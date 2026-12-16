# Importazione: percorso reale, formati, cosa si conserva

Ramo `spike/builder-import-20261216` (base `28d06fb`). Percorsi relativi alla radice del repository. Ogni affermazione ha un `file:riga` o una prova eseguita (sezione "Prove"). Nessun file di prodotto modificato.

Fixture: 8 export SCORM reali di Rise, citati solo come **F1..F8** (corrispondenza con i nomi dei file in `locale/mappa-fixture.txt`, ignorata da git). Tutti i risultati con contenuti reali stanno in `locale/`.

## 1. Il percorso

Tre ingressi, stessa scelta del formato nello stesso ordine (PowerPoint, poi Storyline, poi SCORM):

| Ingresso | Dove | Funzione chiamata |
|---|---|---|
| Server (`POST /api/v1/tenants/{tenant}/import`) | `apps/server/src/lib.rs:245`, `292`, `crates/api/src/lib.rs:18`, `apps/server/src/import.rs:54-81` | JSON non zip → `Course::from_value` (`import.rs:131-136`); `scormcraft_pptx::is_pptx` → `pptx` (`import.rs:75`, `209-227`); `scormcraft_story::looks_like_story` → `storyline` (`import.rs:77`, `154-172`); altrimenti `scormcraft_scorm::import_with_language` (`import.rs:80`, `139-151`) |
| Studio | `apps/studio/src/api.rs:196` (chiama il server); modalità prova locale `apps/studio/src/try_mode.rs:747-755` | stesse tre funzioni |
| CLI / MCP (`scormcraft mcp`, strumento `course_import`) | `apps/cli/src/mcp.rs:326-357` → `apps/cli/src/folder.rs:230-254` → `convert` `folder.rs:263-280` | stesse tre funzioni; in più `target::guard` rifiuta corsi che caricherebbero indirizzi web da soli (`folder.rs:278`) |

Dopo la conversione l'importatore restituisce `Imported { course, assets, notes, kind, scorm_version }` (`crates/scorm/src/lib.rs:41-50`). I file arrivano con un segnaposto; il chiamante li salva (server: asset dell'organizzazione, `import.rs:178-205`; CLI: `media/` accanto a `course.json`, `folder.rs:235-249`) e chiama `resolve` (`crates/scorm/src/assets.rs:131`). Il corso riceve **sempre un id nuovo** (`import.rs:105`, `folder.rs:251`).

Le **note** dell'importazione (cosa è cambiato, cosa è perso) tornano al chiamante (`ImportResponse.notes`, `import.rs:108`; testo dello strumento MCP, `mcp.rs:348-353`) e **non sono salvate nel corso**.

Il comando `scormcraft` da riga di comando **non** ha sottocomandi `import`/`export` (`apps/cli/src/main.rs:9-15`): importazione ed esportazione da CLI passano dal server MCP (`course_import`, `course_export`, `course_package`, `mcp.rs:326-386`).

## 2. Formati Articulate riconosciuti oggi

### 2a. Rise 360 (export SCORM)
- **Come si riconosce:** dentro `scormcraft_scorm::import`, prima del manifest. Si cerca un file `runtime-data.js` in qualunque cartella, con `__jsonp("…","<base64>")`; il base64 deve dare un JSON con `course.lessons` array (`crates/scorm/src/rise.rs:39-59`, limite 16 MiB `rise.rs:33`). Se la conversione Rise fallisce o il corso non è valido, si torna al percorso SCORM generico (`crates/scorm/src/lib.rs:89-105`).
- **Prima ancora:** se il pacchetto contiene `scormcraft/course.json` (un export di SCORMCraft) il corso è ripreso **identico**, senza conversione (`lib.rs:73-81`, `crates/scorm/src/lossless.rs:17`).
- **Cosa legge:** solo i dati JSON del corso, non l'HTML (che Rise disegna con i suoi script, `rise.rs:1-12`). Lezioni di tipo `blocks`; le altre (es. sezioni) sono escluse, con nota solo se hanno contenuto (`rise.rs:239-245`).
- **Dove diventano oggetti SCORMCraft:**

| Rise | SCORMCraft | Dove |
|---|---|---|
| Lezione | Scena | `rise.rs:232-279`, `crates/scorm/src/build.rs:134-142` |
| Divisore `continue` | Fine slide (taglia); altri divisori ignorati | `rise.rs:796-797` |
| Testo `heading`/`subheading`/`heading paragraph` | Il titolo (≤ 80 caratteri) diventa nome e titolo della slide; il resto blocchi di testo | `rise.rs:753-770`, `830`; impaginazione `crates/scorm/src/html.rs:513` |
| Paragrafo, citazione, didascalia | Blocchi `text` (HTML ripulito); testo troppo lungo diviso, link e formattazione persi in quel caso | `rise.rs:662-674`, `774-776` |
| Elenco | `text` con `<ul>/<ol>`, diviso in gruppi | `rise.rs:801-826` |
| Immagine, video, audio | Blocchi `image`, `video` (self-hosted), `audio`; l'immagine di repertorio Rise (`sourcedFrom: DEFAULT`) è saltata | `rise.rs:710-732` |
| Allegato | File del corso + pulsante "Download" (`openUrl` sul file); solo PDF, immagini, video, audio | `rise.rs:736-750` |
| `interactive/accordion`, `tabs`, `flashcard`, `stack`, `process`, `timeline`, `gallery/carousel` con 2-8 voci | **Una slide**: riga di pulsanti (`role=tablist`/`tab`), un livello per voce che nasconde la base, un trigger `click → showLayer` per pulsante | `rise.rs:876-948`, `crates/scorm/src/model.rs:350-396` |
| `interactive/labeledgraphic` (1-16 punti) | Una slide: immagine, un pulsante numerato per punto, un livello per punto con pulsante Chiudi | `rise.rs:962-998`, `model.rs:430-466` |
| `knowledgeCheck` `MULTIPLE_CHOICE`/`MULTIPLE_RESPONSE` (2-50 risposte) | Slide `quiz` con domanda a scelta multipla, **disposta sulla slide** (`placement`); se troppo lunga, nel pannello della domanda | `rise.rs:1002-1029`, `model.rs:225-253` |
| Altri `knowledgeCheck`, interazioni fuori forma, blocchi ignoti | Testo semplice (titoli in grassetto) o esclusi, con nota per tipo | `rise.rs:1030-1035`, `833-837`, `258-277` |
| Navigazione `restricted` | Lineare senza salti; per ogni slide con video/audio/quiz: variabile + trigger che bloccano Avanti fino a fine media o risposta giusta; `videoGuard: always`; tentativi illimitati | `rise.rs:341-414` |
| `completionPercentage` | Regola di completamento (`allSlides` o `percentViewed`) | `rise.rs:417-433` |
| Soglia di superamento | **Nessuna** nei dati Rise: resta l'80% predefinito | `rise.rs:434-439` |
| Colore, caratteri, copertina, logo | Tema, font, slide di copertina | `rise.rs:458-616` |
| Titoli ripetuti ("Guarda il video"…) | Rinominati "Video N: …", "Domanda N: …" | `rise.rs:300-338` |

### 2b. Storyline (`.story`)
- **Come si riconosce:** zip che contiene `story/story.xml` (`crates/story/src/archive.rs:28`, `106-108`); provato **prima** di SCORM (`import.rs:77`, `folder.rs:271`).
- **Cosa legge:** `story/story.xml` (scene, variabili, libreria media), `story/slides/slide*.xml` (oggetti con posizione, tempi, stati, trigger), `story/media/` (`crates/story/src/lib.rs:1-13`); entrata `build::build` (`crates/story/src/build.rs:29`).
- **Dove diventano oggetti:** domande a scelta multipla → `Question` disposta dove era disegnata, titolo e Invia restano sulla slide (`crates/story/src/question.rs:1-7`, `28`); trigger `<trig>` → `Trigger`, quelli non esprimibili scartati e contati nelle note (`crates/story/src/trigger.rs:1-6`, `25`).
- Non provato su file reali in questo spike: nessuna fixture `.story`.

### 2c. SCORM generico (1.2 / 2004)
- **Come si riconosce:** tutto ciò che è zip e non è PowerPoint né Storyline, e non è Rise (`import.rs:80`, `lib.rs:106-115`).
- **Cosa legge:** `imsmanifest.xml` (organizzazione, risorse, lingua, soglia), poi ogni risorsa avviabile (`crates/scorm/src/build.rs:1-7`, `67-120`).
- **Dove diventano oggetti:** un elemento di primo livello con figli = una scena (`build.rs:3-6`); per risorsa (`build.rs:244-263`): QTI → domande (`crates/scorm/src/qti.rs`); HTML → slide di testo/media (`crates/scorm/src/html.rs:107`) o, se interattivo, pagina intera in un riquadro isolato (`crates/scorm/src/preserve.rs:1-8`, `39`); immagine/video/audio → slide media (`preserve.rs:105`); altro → file conservato e slide che lo dice (`preserve.rs:124`).
- **Storyline pubblicato in SCORM** (`story_content/`, `html5/data/js/`): non convertito; si tengono i media e una slide dice di importare il `.story` (`preserve.rs:12-15`, `64-70`, `build.rs:254`).

### 2d. Altro
PowerPoint (`ppt/presentation.xml`, `crates/pptx/src/lib.rs:82-85`) e corso SCORMCraft in JSON (`import.rs:131-136`). Nessun altro formato Articulate (es. Rise come JSON/HTML puro, Storyline `.story` pubblicato in xAPI) ha un ramo proprio.

## 3. Le fixture

Censimento fatto con `strumenti/censimento.py` (solo tipi e conteggi); importazione con il codice reale (`strumenti/mcp_chiama.py` → `scormcraft mcp` → `course_import`); collegamento blocco→slide con `strumenti/mappa_blocchi.py`. Tutte SCORM 1.2, una lezione `blocks` ciascuna, navigazione `restricted`, completamento 100%.

| | Blocchi Rise (conteggio) | Quiz | Video | Allegati | Slide prodotte | File in `media/` |
|---|---|---|---|---|---|---|
| F1 | heading 5, subheading 1, image/text aside 1, labeledgraphic 2 (2 e 3 punti), divider 6 | 2 MULTIPLE_CHOICE | 2 | 0 | 10 | 14 |
| F2 | heading 10, subheading 9, image/text overlay 1, tabs 1 (4), flashcard 1 (4), labeledgraphic 2 (2, 2), divider 18 | 7 MULTIPLE_CHOICE | 7 | 0 | 25 | 27 |
| F3 | heading paragraph 1, divider 1 | 0 | 1 | 0 | 3 | 10 |
| **F4** | heading 4, subheading 11, **accordion 1 (4), tabs 1 (4), flashcard 1 (4), stack 1 (4)**, divider 11 | **4 MULTIPLE_CHOICE** | **4** | **1** | 20 | 26 |
| F5 | heading 2, subheading 2, divider 1 | 0 | 1 | 1 | 4 | 11 |
| F6 | heading 13, heading paragraph 1, subheading 1, accordion 1 (3), divider 13 | 3 MULTIPLE_CHOICE | 9 | 0 | 16 | 18 |
| F7 | come F6 (secondo export dello stesso corso: stessi conteggi ed esiti) | 3 | 9 | 0 | 16 | 18 |
| F8 | heading 12, subheading 1, process 1 (4), tabs 1 (4), divider 12 | 5 MULTIPLE_CHOICE | 5 | 0 | 14 | 16 |

(I file in `media/` comprendono font e logo.) Tutti i blocchi e le voci Rise hanno un `id` (F4: 39/39 blocchi, 51/51 voci).

### Cosa diventa ciascun blocco (esito osservato)
| Blocco Rise | Esito | Visto in |
|---|---|---|
| heading / subheading | Titolo della slide (blocco `text` in alto + nome nel menu); prima di un'interazione o di un quiz diventa il titolo di quella slide | tutte |
| heading paragraph, paragrafi | Blocchi `text`; HTML usato: solo `p`, `strong`, `em`, più `u` (F1, 1), `ul/li` (F2, 1), `a` (F6/F7, 1) | tutte |
| video | Blocco `video` self-hosted, senza sottotitoli né capitoli; Avanti bloccato fino a fine video | tutte |
| knowledgeCheck | Slide `quiz` a scelta singola, risposte giuste corrette, feedback per risposta conservato (F2 16/16, F6 12/12, F8 20/20), 10 punti, tentativi illimitati; 1 domanda di F2 troppo lunga → nel pannello | F1, F2, F4, F6, F7, F8 |
| accordion, tabs | Slide con pulsanti e livelli: voci 4/4 (F6: 3/3), ordine conservato, nome del livello = titolo completo | F2, F4, F6, F7, F8 |
| flashcard, stack | Come sopra, "una scheda per carta"; fronte solo immagine → pulsante "Card N" | F2, F4 |
| process | Pulsanti "Step N" più introduzione/conclusioni | F8 |
| labeledgraphic | Immagine con pulsanti numerati e livelli | F1, F2 |
| image/text aside, overlay | Nessuna nota: immagine e testo impilati (aside) o **separati su due slide** (overlay, F2) | F1, F2 |
| attachment | Pulsante "Download" con `openUrl` sul file | F4, F5 |

**Degrada a testo:** nessun blocco in queste 8 fixture (tutte le interazioni avevano 2-8 voci e testo che entrava).

**Si perde** (in tutte, salvo dove indicato):
1. **Il tipo Rise delle interazioni:** accordion, tabs, flashcard, stack, process producono la stessa struttura (`model.rs:350-396`); il tipo è solo nelle note, che non vengono salvate.
2. **Tutti gli id Rise** (lezione, blocco, voce, risposta): mai letti (`rise.rs` non legge `id`); gli id SCORMCraft sono casuali (`model.rs:34`) e cambiano a ogni importazione (provato: F3 importato due volte, stessa struttura, id diversi).
3. **Lo scorrimento della lezione:** pagina continua → slide fisse tagliate ai divisori; animazioni e sfondi dei blocchi (`rise.rs:285-289`); disposizione immagine/testo.
4. **Etichette dei pulsanti** oltre 28 caratteri: tagliate con "…" (`model.rs:157`, `308-315`); il titolo intero resta nel nome del livello (`model.rs:390`) e nell'`aria-label` del pulsante (`model.rs:339`). F4: 1 su 4 (accordion), 3 su 4 (tabs), 4 su 4 (stack, fronti fino a 191 caratteri).
5. **Soglia e opzione di tracciamento Rise** (80% predefinito, `rise.rs:434-439`).
6. **Titolo prima di una domanda troppo lunga** (F2): finisce solo nel nome della slide (`rise.rs:1014-1016`), poi rinominato "Question N: …" (`rise.rs:300-337`).
7. **Difetto trovato:** nelle carte `stack` di F4 il retro non compilato contiene il testo predefinito di Rise "Back of card N" (stringa senza tag). `card()` lo filtra solo quando legge il retro con `text()` (`rise.rs:864`, `1039-1043`), ma se `description` non è vuota la usa così com'è (`rise.rs:868`): il testo predefinito arriva al discente in 4 livelli.

## 4. Dove l'importatore sa ancora le cose, e cosa resta nel Course JSON

| Informazione | Ultimo punto in cui è nota | Nel Course JSON (schema 1.7.0) |
|---|---|---|
| Tipo originale (`interactive/accordion`…) | `Lesson::tabs`, `ty`/`variant` (`rise.rs:877`); passato solo al testo della nota (`rise.rs:924`, `935-946`). `model::tabs_slide` riceve solo etichette e blocchi (`model.rs:256-259`, `350`) | **Perso.** Resta solo la forma generica (`role=tablist`), uguale per tutti i tipi |
| Ordine delle voci | `tabs()` (`rise.rs:886-917`) | **Conservato:** ordine dei livelli e dei pulsanti |
| Titolo completo della voce | `entries` (`rise.rs:886-903`) | **Conservato:** `SlideLayer.name` (≤ 255, `model.rs:390`), `a11y.ariaLabel` di ogni pulsante (`model.rs:339`), nome trigger "Show tab: …" (`model.rs:365`); il testo visibile è tagliato a 28 |
| Id Rise di blocco, voce, risposta | Disponibili in `b["id"]` a `Lesson::block` (`rise.rs:791`), `it["id"]` in `tabs()` (`rise.rs:887`) e `knowledge()` (`rise.rs:1002`) | **Persi:** mai letti |
| Note dell'importazione (tipi per lezione) | `Imported.notes` (`lib.rs:46`) | **Perse** dopo la risposta |

**Dove conservarlo senza cambiare schema.** Tre posti esistenti potrebbero portare un'etichetta d'origine, tutti con un costo:
- `BlockBase.name` (`crates/core/src/schema/blocks.rs:568-569`) del contenitore `tablist` (`model.rs:291-304`): non è cliccabile, quindi il nome non diventa il nome accessibile (`crates/render/src/components.rs:596`, `784-788`), ma è visibile agli autori in Studio e serve ad abbinare blocchi nelle transizioni morph (`crates/player-ui/src/transition.rs:142`).
- `SlideLayer.name`: già usato per il titolo intero della voce; mescolarci un id lo rovina.
- `CourseMetadata.tags` (`crates/core/src/schema/course.rs:544`): solo a livello di corso.
- **Da escludere:** `SlideBase.notes` è mostrato al discente nel pannello Note (`crates/player-ui/src/panels.rs:28`, `370`); nomi di slide e scene compaiono nel menu (`panels.rs:214-217`).

**Raccomandazione:** non scrivere l'origine nel corso. Il punto preciso per conservarla è l'importatore, **senza toccare lo schema**: un elenco di corrispondenze (id Rise, tipo, id della slide/livello/blocco prodotti) raccolto in `Lesson::block` (`rise.rs:791`), `tabs()` (`rise.rs:921-934`, dove sono noti insieme tipo, voci e `slide["id"]`), `labeled()` (`rise.rs:985-991`) e `knowledge()` (`rise.rs:1017-1026`), aggiunto a `Built` (`crates/scorm/src/build.rs:35-39`) e a `Imported` (`lib.rs:41-50`), e scritto dal chiamante come file a parte (CLI: accanto a `course.json` in `folder.rs:252`). È una modifica a `crates/scorm` (API, non formato): va approvata. Il DISEGNO funziona anche senza.

## 5. Prove eseguite
- Compilazione: `cargo build -p scormcraft-cli --bin scormcraft` (ok, `CARGO_TARGET_DIR` dello scratchpad).
- Importazione reale delle 8 fixture con `course_import`: 8/8 riuscite, 1-1,5 s ciascuna; testo completo in `locale/import/F*.txt`.
- Censimento e mappa blocco→slide: `locale/censimento.jsonl`, `locale/mappa-F*.tsv`. **Limite della mappa:** è ricostruita cercando il testo; su F2 molti titoli ripetuti risultano "AMBIGUO" (fino a 6 slide con lo stesso testo) e gli allegati non hanno testo da cercare: prova che l'origine non si ricava in modo affidabile dopo l'importazione.
- Esportazione SCORM 1.2 dell'import di F4 con `course_export` (player web `release` già compilato): due esecuzioni **byte-identiche**; reimportazione dell'export = ripresa esatta (`ImportKind::Lossless`): unica differenza l'`id` del corso (`folder.rs:251`). Fra cartella ed export cambiano solo i percorsi dei file (`media/` → `scormcraft/media/`).
- Strumenti in `strumenti/` (sola lettura sui dati; Python sempre con `-I`, nessuno script eseguito da dentro le fixture). Test: `node --test strumenti/vista.test.mjs` (2/2).
