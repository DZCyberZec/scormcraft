# Disegno: il builder sopra un corso importato, senza cambiare lo schema

Proposta, da approvare. Si appoggia a `IMPORTAZIONE.md` (stessi riferimenti) e al prototipo `experiments/ux-builder-v2`. La parte "vista + modifiche" è provata con `strumenti/vista.mjs` sull'importazione reale della fixture **F4**; il builder JS **non** è stato toccato.

## In 10 righe
1. La fonte resta il Course JSON prodotto dall'importatore; il builder non lo converte nel suo formato e non lo rigenera.
2. Il builder mostra una **vista derivata**: funzione pura del Course JSON, ricalcolata a ogni apertura, con soli riferimenti (id) e regole, mai una copia dei contenuti.
3. Ogni modifica è una **patch puntuale** `{ id, campo, prima, dopo }` applicata al Course JSON; `prima` diverso dal valore attuale = conflitto, la patch è rifiutata.
4. Lezione del builder = scena (lezione Rise); pagine = slide, separate da un "continua" in sola lettura; un solo capitolo implicito.
5. Modificabili: testi (se il giro HTML→builder→HTML è identico), testo e feedback delle risposte, risposta giusta, testi dentro le voci delle interazioni, testo alternativo, etichetta dell'allegato, file di video/immagini/allegati.
6. Sola lettura con avviso: struttura (aggiungere, spostare, eliminare blocchi, voci o pagine), titoli delle voci, tipo d'interazione, numero di risposte, copertina, oggetti non riconosciuti → "modifica in Studio".
7. Salvare = scrivere il Course JSON (CLI: `course.json`; server: `PUT` con `revision`, 409 se cambiato altrove); riaprire = ricalcolare la vista. Nessun file nuovo obbligatorio.
8. Uscita: l'esportatore esistente (`course_export`, `format: "scorm12"`); provato: senza modifiche lo zip è **byte-identico** a quello dell'import, con 2 modifiche cambia solo `scormcraft/course.json` in 2 righe.
9. Video sostituibile: nuovo file, si cambia solo `src` del blocco; stesso id, quindi blocco di Avanti e protezione video restano validi.
10. Il tipo Rise (fisarmonica/schede/flashcard) e gli id Rise oggi sono persi: averli richiede una modifica all'importatore (non allo schema), da decidere; il disegno funziona anche senza.

## 1. La decisione architetturale

**Domanda:** il builder lavora su una sua copia (formato v2, `core/stato.js`) o sopra il Course JSON?

**Scelta proposta: sopra il Course JSON, con vista derivata e patch per id.**

| Strada | Fedeltà import→export | Costo | Esito |
|---|---|---|---|
| A. Convertire Course → formato builder v2 e rigenerare il Course all'uscita | **Persa**: il builder non sa ricostruire livelli, trigger, variabili di blocco, `placement` del quiz, stili del tema Rise | Basso all'inizio, alto dopo | Scartata: viola il requisito |
| B. Vista derivata + patch per id (questa) | Identica senza modifiche (provato); con modifiche cambiano solo i campi toccati (provato) | Ogni tipo di modifica va scritto e limitato | **Proposta** |
| C. Ricostruire l'origine Rise a posteriori dal testo | — | — | Scartata: su F2 molti titoli sono ambigui (stesso testo in fino a 6 slide) e gli allegati non hanno testo (`locale/mappa-F*.tsv`) |
| D. Scrivere l'origine in campi esistenti (`BlockBase.name`, nomi dei livelli, `tags`) | Invariata | Basso | Sconsigliata: visibile in Studio, `name` usato per le transizioni morph (`crates/player-ui/src/transition.rs:142`) e, sui blocchi cliccabili, come nome accessibile (`crates/render/src/components.rs:596`, `784-788`) |

**Esempio concreto (F4, la fisarmonica da 4 voci).** L'importatore l'ha resa una slide con una riga di 4 pulsanti e 4 livelli (`model.rs:350-396`). Nel builder il formatore vede "Interazione a voci, 4 voci" con il testo di ogni voce. Se cambia una frase della voce 2, il builder scrive **una** patch sul blocco di testo di quel livello: nient'altro cambia. Se volesse cambiare il **titolo** della voce 2, quel titolo sta in **21 campi** (contati sul JSON di F4: nome del livello; nella riga di base etichetta, nome e `aria-label` del pulsante; gli stessi tre campi nella riga ripetuta in ognuno dei 4 livelli; 4 nomi di trigger "Show tab: …"; il titolo ripetuto in grassetto nel corpo della voce, `rise.rs:765-766`), e la sua lunghezza decide quante righe di pulsanti servono e quindi dove comincia il contenuto di tutti i livelli (`model.rs:317-331`). Per questo nella prima versione il titolo è in sola lettura.

**Conseguenze per chi modifica:**
- Può correggere e riscrivere testi, risposte, feedback, testo alternativo, sostituire video e immagini. Il corso esportato resta lo stesso in tutto il resto.
- Non può, nel builder: aggiungere/spostare/eliminare blocchi, voci o pagine, cambiare il tipo d'interazione, aggiungere risposte, spostare un "continua". Per questo apre il corso in Studio. Dopo una modifica in Studio il builder continua a funzionare (la vista si ricalcola), ma le forme che non riconosce diventano "sola lettura".
- Se il corso è stato cambiato altrove dopo l'apertura, la patch sullo stesso campo è rifiutata (conflitto), non sovrascritta.

## 2. Formato della vista

Prodotto da `vista(corso)` in `strumenti/vista.mjs`. Non si salva: si ricalcola. Forma (esempio di F4, senza testi; completo in `locale/vista-F4.json`):

```json
{
  "formato": "scormcraft-builder-vista", "versione": 1,
  "corso": { "id": "<course.id>", "schemaVersion": "1.7.0" },
  "lezioni": [{
    "rif": { "scena": "scene-…" }, "titolo": { "id": "scene-…", "campo": "name", "modificabile": true },
    "blocchi": [
      { "tipo": "copertina", "rif": { "slide": "slide-…" }, "modificabile": false, "avviso": "…" },
      { "tipo": "separatore", "variante": "continua", "modificabile": false, "avviso": "Cambio di pagina: non si sposta." },
      { "tipo": "titolo", "rif": { "slide": "slide-…", "livello": null, "blocco": "text-…" }, "campo": "content/it",
        "modificabile": true, "limiti": { "caratteri": 5000, "righe": 1 } },
      { "tipo": "video", "rif": { … }, "modificabile": false, "file": "sostituibile", "avviso": "…" },
      { "tipo": "voci", "rif": { "slide": "slide-…" }, "modificabile": false, "avviso": "…",
        "voci": [{ "rif": { "slide": "slide-…", "livello": "layer-…" },
                   "titolo": { "id": "layer-…", "campo": "name", "modificabile": false },
                   "blocchi": [ { "tipo": "paragrafo", "rif": { …, "blocco": "text-…" }, "campo": "content/it", "modificabile": true } ] }] },
      { "tipo": "quiz", "rif": { "slide": "slide-…" }, "modificabile": true,
        "campi": { "domanda": [ { "id": "slide-…", "campo": "question/prompt/it" }, { "id": "text-…", "campo": "content/it", "html": true } ] },
        "risposte": [ { "id": "opt-…", "campi": ["text", "feedback", "correct"], "righe": 1 } ],
        "avviso": "Numero di risposte fisso: le caselle sono disposte sulla slide." }
    ]
  }]
}
```

Regole del formato: `rif` contiene solo id (validati unici nel corso, `crates/core/src/schema/course.rs:1034`), mai posizioni di array; i valori si leggono dal Course JSON quando si disegna; la lingua è quella del campo (oggi l'unica; per corsi multilingua va usata `metadata.language`).

Su F4 la vista dà: 1 copertina, 19 separatori, 11 titoli e 5 paragrafi modificabili, 4 paragrafi in sola lettura (più paragrafi in un blocco), 4 video, 4 quiz, 1 allegato, 4 interazioni a voci con 12 paragrafi e 12 immagini modificabili, 12 titoli di voce e 4 testi in sola lettura (il difetto "Back of card N", `IMPORTAZIONE.md` §3). Testi modificabili sul totale: F4 28/36, F1 12/13, F2 27/32, F6 23/24, F8 21/21; in F2 e F8 un testo di voce troppo lungo è in un pannello a scorrimento (`scroll-panel`, `place_or_scroll`, `crates/scorm/src/html.rs:499`), oggi in sola lettura.

## 3. Mappatura blocco per blocco

Riconoscimento solo dalla struttura del Course JSON (nessuna euristica sul testo). Tipo del builder = id di `experiments/ux-builder-v2/core/tipi-blocco.js:152-290`.

| Forma nel Course JSON | Tipo nel builder | Modificabile | Sola lettura (con avviso) |
|---|---|---|---|
| Scena | Lezione | Nome (`name`, ≤ 255) | Ordine, eliminazione |
| Confine fra due slide | Separatore "continua" | — | Sempre: spostarlo rifà l'impaginazione |
| Slide con `backgroundStack` (prima slide) | Copertina | — | Tutta (generata da `rise.rs:552`) |
| `text` con y < 160 nella base (`model.rs:27`) | Titolo | `content/<lingua>` se il giro è fedele; avviso se supera le righe d'origine (95 caratteri a riga, `html.rs:31`) | Il nome della slide nel menu è un campo a parte |
| `text` con `<ul>`/`<ol>` | Elenco | Come paragrafo se fedele (oggi nessuno: un solo `<p>` ammesso) | Altrimenti |
| Altro `text` | Paragrafo | Se `<p>` unico con `strong`, `em`, `a https/mailto` e il giro `daHtml`→`aHtml` è identico | Più paragrafi, `u`, `ul`, link `http`: "modifica in Studio" |
| `image` | Immagine | `alt`; file sostituibile | Posizione, misure |
| `video` | Video | File sostituibile (§6) | Posizione, autoplay |
| `button` con `openUrl` su `media/` | Allegato (nuovo tipo, o Paragrafo con link) | Etichetta; file sostituibile | Posizione |
| Slide con livelli e un contenitore `role=tablist` | Schede/Fisarmonica/Flashcard ("Interazione a voci"; il tipo vero non è noto) | Per voce: paragrafi e immagini **dentro il livello** (esclusi titolo e riga di pulsanti ripetuti, `model.rs:388`) | Titoli (anche il titolo ripetuto in grassetto nel corpo, `rise.rs:765-766`), ordine, numero di voci, tipo, pannelli a scorrimento |
| Slide con livelli senza `tablist` (pulsanti "Point N") | Immagine con punti (nuovo tipo, mostrato come Immagine + voci) | Testo dei punti | Posizioni, numero, immagine |
| Slide `quiz` | Quiz | Domanda (**in 2 posti**: `question.prompt` e il testo sulla slide, `model.rs:233`, cambiati insieme), testo e feedback di ogni risposta, risposta giusta (`impostaRispostaCorretta`) | Numero di risposte (caselle disposte, `model.rs:236-240`); testo di risposta oltre le righe d'origine (70 caratteri, `model.rs:150`) con avviso; punti, tentativi, regole di sblocco |
| Variabili, trigger, navigazione, completamento | Non mostrati | — | Sempre (restano come li ha scritti l'importatore) |
| Qualunque altra forma | "Sconosciuto" | — | Sempre |

## 4. Collegamento al builder esistente

Il builder oggi crea il suo stato con `creaBuilder({ corso })` (`experiments/ux-builder-v2/core/stato.js:19`, chiamato in `app/main.js:29`) e lo salva come `{ versione: 2, corso, tema }` (`stato.js:17`, `160`). Proposta di una **modalità "corso importato"**, dentro lo spike:
1. **Caricamento:** legge il Course JSON (file o `GET` dal server), calcola `vista(corso)` e ne fa il contenuto del builder: una lezione per scena, blocchi con `tipo` del registro e campi letti tramite `rif` (testo convertito con `daHtml`). Ogni blocco porta `rif` e la lista dei campi modificabili.
2. **Comandi ammessi:** solo `modificaCampo` (`stato.js:115`), `modificaVoce` (`stato.js:129`), `impostaRispostaCorretta` (`stato.js:133`), `rinominaLezione` (→ nome della scena), `annulla`/`ripristina`, selezione. Tutti gli altri (`inserisciBlocco`, `sposta*`, `elimina*`, `duplica*`, `trasformaBlocco`, `aggiungiVoce`, `applicaModello`, `modificaTema`…) rifiutati con l'avviso del blocco. Il controllo sta in un solo punto (un involucro attorno ai comandi di `creaBuilder`), non sparso nell'interfaccia.
3. **Ogni comando ammesso** produce una patch (`aHtml` per il testo ricco) e la applica con `applica(corso, [patch])`; il contenuto del builder si ricalcola dalla vista. Annulla = patch inversa (`prima` ↔ `dopo`), quindi la cronologia del builder resta la sua.
4. **Anteprima fedele:** quella del builder è solo una vista di modifica; l'anteprima vera è il player (stesso export, formato `web`), perché le slide sono a posizioni fisse.
5. **Riuso, nessun secondo motore:** validazione `Course::validate` (CLI `scormcraft validate`, `apps/cli/src/main.rs:74-89`), punteggio e regole del player, esportatore Rust. Il builder non calcola punteggi né scrive SCORM.

## 5. Salvataggio e riapertura
- **Cartella (CLI/MCP):** si riscrive `course.json` con le patch applicate. La riformattazione di JS (es. `80.0` → `80`) non conta: l'esportatore rilegge il corso con serde (`crates/export/src/lib.rs:96-99`). Provato: `course.json` diverso nel testo, zip identico.
- **Server:** `PUT /api/v1/tenants/{tenant}/courses/{id}` con `{ revision, course }`; una revisione più nuova dà `409` (`apps/server/src/courses.rs:79-87`, `crates/api/src/lib.rs:216-221`). In quel caso il builder rilegge il corso e riapplica le patch: quelle con `prima` ancora valido passano, le altre sono mostrate come conflitto.
- **Riapertura:** si ricalcola la vista. Nessun file aggiuntivo serve. Facoltativo, solo se si decide la modifica all'importatore: `course.origine.json` accanto a `course.json` con le corrispondenze id Rise ↔ id SCORMCraft e il tipo d'interazione (punto preciso in `IMPORTAZIONE.md` §4); il builder lo usa solo per mostrare "Fisarmonica" invece di "Interazione a voci".
- **Prima di salvare:** validazione completa; un corso non valido non si scrive.
- **Nello spike:** ogni salvataggio mette da parte il contenuto precedente (`versioni/`, ultimi 20) e `POST /api/corsi/<id>/recupera` lo rimette, con controllo di revisione; le scelte di chi forma sui «Continua» non applicati stanno in `origine.json`, non nel corso. Forma delle richieste in `README.md`.

## 6. Uscita SCORM 1.2

Comando reale (verificato): server MCP `scormcraft mcp`, strumento `course_export` con `{ "path": <cartella>, "format": "scorm12", "output": <zip> }` e `SCORMCRAFT_PLAYER_DIR` su un player web compilato (`apps/cli/src/mcp.rs:358-379` → `apps/cli/src/folder.rs:363-372` → `scormcraft_export::export_scorm`, `crates/export/src/lib.rs:82`). Sul server: `GET /api/v1/tenants/{tenant}/courses/{id}/export?format=scorm12` (`apps/server/src/lib.rs:247`, `apps/server/src/export.rs:49-64`), letto ma **non eseguito** (servirebbero server avviato e autenticazione). Non esiste `scormcraft export` come sottocomando (`main.rs:9-15`).

**Attenzione:** con `overwrite: true` lo zip esistente non si sostituisce se supera 16 MiB: il controllo legge l'inizio del file con un limite pensato per i corsi (`apps/cli/src/folder.rs:23`, `172-178`) e dà "isn't a zip SCORMCraft made" (visto con F4, 50 MB). Il builder deve scrivere su un nome nuovo o togliere prima il vecchio file.

Il pacchetto contiene il player, `index.html`, `imsmanifest.xml` SCORM 1.2 con un solo SCO, `scormcraft/course.json` e `scormcraft/media/` (26 file per F4, 50,3 MB). Il discente vede le slide; reimportando lo zip il corso torna identico (`lossless`).

Prove su F4 (`strumenti/`, risultati in `locale/` e nello scratchpad):

| Prova | Esito |
|---|---|
| Export dell'import, due volte | Zip byte-identici |
| Patch vuota (`applica` con `[]`), salvataggio JS, export | `course.json` diverso nel testo, **zip byte-identico** all'export dell'import |
| 2 patch (un paragrafo in un livello della fisarmonica, il testo di una risposta del quiz) | `scormcraft validate`: ok (20 slide); nello zip cambia solo `scormcraft/course.json`, 2 righe |
| Export → reimport | Ripresa esatta; differisce solo l'`id` del corso (`folder.rs:251`) |

## 7. Sostituzione dei file video (e immagini, allegati)

**Sì**, con queste regole:
- Il nuovo file entra come file nuovo (CLI: in `media/` con nome unico, `folder.rs:284`; server: nuovo asset) e la patch cambia **solo** `src` del blocco. Il file originale non si sovrascrive (serve ad annullare e a confrontare).
- Lo stesso id del blocco tiene validi i trigger che sbloccano Avanti a fine video (`mediaComplete` con `objectId` = id del blocco, `rise.rs:363`, `384`). La protezione video misura la durata del file mostrato (`crates/player/src/guard.rs:1-7`), quindi vale per il nuovo file senza altri cambi.
- Estensioni ammesse come quelle dell'importatore: `mp4`, `m4v`, `webm`, `ogv`, `mov` (`crates/scorm/src/build.rs:173`); immagini e allegati come in `build.rs:172` e `rise.rs:742`.
- Niente sottotitoli né capitoli in questa versione (l'importatore non ne porta).

## 8. Rischi e cose aperte
- **Testo più lungo dell'originale:** i blocchi hanno altezza fissa calcolata dall'importatore; oltre le righe d'origine il builder avvisa e rimanda all'anteprima. Da misurare nel player.
- **Il tipo d'interazione e gli id Rise** si avranno solo con la modifica all'importatore (`IMPORTAZIONE.md` §4): decisione da prendere.
- **Difetto `stack`:** "Back of card N" mostrato al discente (`rise.rs:868`); il builder lo mostra in sola lettura, la correzione è nell'importatore.
- **Riconoscimento legato alle forme di oggi** (`model.rs`): se l'importatore cambia forma, `vista.mjs` va aggiornato; ciò che non riconosce resta in sola lettura, quindi il rischio è perdere modificabilità, non dati.
- **Lingua:** le fixture importate da CLI risultano `en` (nessuna lingua passata); server e Studio la passano (`import.rs:56-57`). La vista usa la chiave presente nel campo.
- **Sovrascrittura di un export grande** rifiutata dalla CLI (`folder.rs:172-178`, §6).
- **Non provato:** export dal server, prova su LMS, il builder JS collegato davvero, corsi multilingua, Storyline.
