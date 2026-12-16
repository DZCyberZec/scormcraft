# Collaudo indipendente - ux-builder-v2

Collaudatore: agente indipendente (non ha scritto il codice, non si fida dei rapporti dei costruttori). Nessun file di `app/` o `core/` toccato.
Prove, script e screenshot: `prove/collaudo/` (`cdp.mjs` e un solo script per scenario: `a.mjs`, `b1`..`b7`, `c.mjs`, `d.mjs`/`d1.mjs`, `e.mjs`, `f.mjs`, `g.mjs`).

## Come si e provato (e i limiti)

- Chrome headless (porta 9333, profilo proprio) guidato via CDP con eventi REALI: `Input.dispatchMouseEvent` (clic, doppio clic, trascinamento, rotella) e `Input.dispatchKeyEvent`. Il valore di un campo non e mai impostato via JS per le operazioni sotto prova.
- Fixture costruite con l'API del nucleo (`__builder.bu`) solo per preparare lo scenario (es. 12 blocchi gia presenti per provare il pannello). Le operazioni provate sono sempre state eseguite con eventi reali.
- `--disable-gpu`: rendering software, i tempi in ms sono indicativi, non misure da utente.
- Non pilotabili in headless: il selettore colore nativo (colore cambiato via valore + evento `input`) e il popup nativo dei menu `<select>` (provato il collegamento via evento `change`: funziona).
- Server: v2 su 4190, v1 (`../ux-articulate/demo`) su 4191, entrambi miei e chiusi a fine lavoro.

## Esito per scenario

Totale controlli con esito automatico: **197 PASS (A 24, B 173) e 0 FAIL** negli scenari A e B; in C, D, E, F e nel pannello non c'e un conteggio unico perche le prove sono misure (tasti, clic, coperture) e non asserzioni: i FAIL sono i difetti elencati sotto (F: 1 controllo su 3 non passa; D-1 emerso da D; D-2 e D-6 da C). Il FAIL del menu "Proporzioni" nel pannello era un limite del collaudo (popup nativo non pilotabile), non del prodotto.

| Scenario | Esito | Prova |
|---|---|---|
| A. Lezione da zero, 12 tipi, modifica, riordino, duplica, elimina, undo/redo, svuota e reinserisci | PASS 24/24 | `a.mjs`, `a-01..a-05.png`. Console pulita. Eliminati tutti i 12 blocchi uno a uno: ricompare l'invito; reinserimento da chip e da libreria OK |
| B1. 30 blocchi: inserimento e scorrimento | PASS 4/4 | `b1.mjs`: inserimento 20-39 ms (mediana 31), scorrimento con rotella reale max 16,8 ms/frame, 0 frame sopra 50 ms; digitazione mediana 17 ms; 10 Ctrl+Z = 949 ms |
| B2. 100 lezioni, titolo 5000 caratteri, paragrafo 200000 caratteri, ultimo blocco | PASS 16/16 | `b2.mjs`: indice virtualizzato (24 righe nel DOM), ricerca e Ctrl+K OK; titolo 5003 car. senza overflow orizzontale; 200000 car. inserito in 344 ms, scorrimento max 16,8 ms, anteprima 527 ms; cancellato l'ultimo blocco: pagina vuota e "Annulla" lo ripristina |
| B3. Quiz da zero (aggiungi/duplica/rimuovi risposte, minimo 2, una corretta) e voci di schede/fisarmonica/flashcard/elenco | PASS 49/49 | `b3.mjs`. Rimuovendo la risposta corretta compare l'avviso e Ctrl+Z la ripristina; "Servono almeno 2 risposte" / "almeno 1 scheda..." |
| B4. Trasformazioni di tipo | PASS 29/29 coppie | `b4.mjs`, `b4-risultati.json`: dati conservati tranne le perdite dichiarate (vere); id invariato; Ctrl+Z ripristina il blocco identico. Video e separatore senza menu (per progetto). Difetto basso sul testo "Si perde" (D-9) |
| B5. Formattazione, comando "/", trascinamento | PASS 22/22 | `b5.mjs`: grassetto/corsivo/link (`javascript:` rifiutato), "/" con 13 voci e filtro, "/modello"; trascinamento con maniglia, indicatore "Sposta qui", fantasma, un solo passo di annulla, Esc annulla, autoscroll |
| B6. 5 modelli (pagina vuota e non vuota) | PASS 21/21 | `b6.mjs`: applicazione immediata su vuota; su non vuota chiede "Aggiungi in fondo / Sostituisci / Scegli un altro"; un Ctrl+Z annulla tutto |
| B7. Tema globale | PASS 32/32 | `b7.mjs`, `b7-risultati.json`: 16 opzioni x (foglio+anteprima) cambiano davvero gli stili calcolati. Pulsanti, schede, fisarmonica e animazioni non cambiano il foglio (dichiarato nel README) ma si vedono in anteprima e nel campione |
| C. Solo tastiera, da pagina vuota a lezione di 5 blocchi con quiz e fisarmonica | PASS con 2 difetti | `c.mjs`, `c-registro.txt`: costruzione = **54 tasti d'azione (39 sono Tab) + 225 caratteri digitati**. Punti di blocco: D-2 (Alt+Su), D-6 (seconda Esc), D-4 (nessuna scorciatoia per Tema/Anteprima) |
| D. Clic v2 contro v1 | vedi tabella | `d.mjs`/`d1.mjs`, `d-v2.json`/`d-v1.json`. Un difetto alto trovato (D-1) |
| E. 1366x768, 1440x900, 1920x1080 x zoom 100/125/150/200% | PASS con difetti bassi/medi | 48 screenshot `e-*.png` (guardati), `e-risultati.json`, montaggi `m-*.png`. Nessuno scorrimento orizzontale del documento in nessuna delle 48 combinazioni (scrollWidth = clientWidth) |
| F. Stato "salvato" | PASS (non dichiara falsi salvataggi) / FAIL (non dichiara nemmeno che non salva) | `f.mjs`: vedi sotto |
| G. Pannello proprieta | PASS | `g.mjs`/`g2.mjs`: tutti i 23 controlli dei 12 tipi cambiano i dati del blocco. Il menu "Proporzioni" risulta senza effetto solo perche il popup nativo non e pilotabile; con evento `change` i dati cambiano. Messaggio "Annulla" visibile 6-7 s (configurato 7000 ms) |

## Tabella dei clic: v2 contro v1

Conteggio con eventi reali (clic del mouse; i tasti sono indicati a parte). "non disponibile" = la v1 non ha la funzione.

| Operazione | v2 | v1 |
|---|---|---|
| 1. Inserire un paragrafo | 2 clic ("+" poi tassello), cursore gia nel blocco. Da tastiera: Invio a fine testo = 1 tasto | 2 clic ("Aggiungi contenuto", "Paragrafo") |
| 2. Quiz da zero con 3 risposte | 2 clic per la struttura (3 risposte, 1 corretta di default). 5 clic con domanda e 3 risposte scritte | non disponibile (il menu offre solo Paragrafo e Titolo) |
| 3. Aggiungere una voce a una fisarmonica | 1 clic se il blocco e selezionato; **2 clic se non lo e, il primo si perde (D-1)** | non disponibile |
| 4. Spostare un blocco di una posizione | 2 clic (seleziona + giu). Alt+Giu = 1 tasto; oppure trascinamento | 2 clic |
| 5. Duplicare | 2 clic. Ctrl+D = 1 tasto | 2 clic |
| 6. Eliminare e annullare | 3 clic. Ctrl+Z = 1 tasto | 3 clic |
| 7. Colore principale del tema | 2 clic con le tavolozze pronte ("Tema" + preset). Colore libero: 2 clic + selettore nativo del sistema (non misurabile in headless) | non disponibile (nessun tema) |
| 8. Applicare un modello | pagina vuota: 2 clic. Pagina non vuota: 4 clic + 2 tasti + 7 caratteri ("modello" dopo "/") | non disponibile |
| 9. Nuova lezione e rinomina | 1 clic + digitazione (il nome provvisorio e gia selezionato) | non disponibile |

Lettura: sulle operazioni che esistono in entrambe, v2 e uguale a v1 (nessun peggioramento nei clic); v2 aggiunge 6 funzioni che v1 non ha. Questo dimostra il numero di clic, non che un utente reale riesca a farle.

## Difetti, per gravita

### ALTO

**D-1. Il primo clic su "Aggiungi una scheda / sezione / carta" va perso se il blocco non e selezionato** (verificato con eventi reali, `e12.mjs`, `e12-risultati.json`)
- Passi: pagina con un blocco schede (o fisarmonica, flashcard) non selezionato; clic sul pulsante "Aggiungi una scheda" in fondo al blocco.
- Atteso: la voce viene aggiunta al primo clic (come con quiz ed elenco in quella prova).
- Ottenuto: il clic seleziona il blocco, non aggiunge nulla; serve un secondo clic.
- Causa: con la selezione (focusin) `.riga-azioni` passa da `display:none` a `display:flex` (`app/stile/blocchi.css` righe 75-76) e il pulsante scende di 27-87 px prima del rilascio del mouse (misurato: schede +81, fisarmonica +27, flashcard +82, quiz +87, elenco +78). Il rilascio avviene fuori dal pulsante, quindi il clic non parte.
- Correzione minima: riservare lo spazio sempre (`.riga-azioni { display:flex; visibility:hidden }` e `visible` sul blocco selezionato), oppure selezionare al `click` e non a `mousedown`/`focusin`.

### MEDIO

**D-2. Alt+Su sposta il blocco ma il fuoco va su `<body>`** (conferma il punto 6 di `REVISIONE.md`; riprodotto con tasti reali da cornice e da campo: `e7.mjs`, `e8.mjs`)
- Passi: seleziona un blocco, premi Alt+Su. Poi digita un carattere, o Canc, o una freccia.
- Atteso: il fuoco resta sul blocco o sul campo (come con Alt+Giu).
- Ottenuto: il blocco sale, il fuoco e perso; i tasti successivi non fanno nulla. Chi usa solo la tastiera deve ripartire con Tab da capo pagina.
- Correzione minima: in `spostaBloccoAnnunciando` (`app/ui/trascinamento.js`) risalvare l'elemento attivo prima dello spostamento e rimetterci il fuoco dopo (come fa `barra-blocco.js` con `dopo()`).

**D-3. Chiudere o ricaricare la scheda cancella il corso: nessun avviso e nessuna dichiarazione** (`f.mjs`)
- Passi: crea blocchi, rinomina il corso, ricarica la pagina.
- Ottenuto: lezione vuota e corso "Nuovo corso"; nessun `localStorage`/`sessionStorage`/cookie, nessuna richiesta di rete, `onbeforeunload` assente. Il testo visibile dell'interfaccia non dice da nessuna parte che le modifiche non vengono mantenute.
- Atteso: dato che il comportamento non e dichiarato nell'interfaccia, va trattato come difetto e non come scelta: la demo non dichiara di salvare (bene), ma non dichiara nemmeno di non salvare.
- Correzione minima: una riga fissa in barra o nella finestra "Scorciatoie" ("Demo: le modifiche restano solo in questa scheda") e un `beforeunload` quando c'e storia non vuota. Gia noto in `REVISIONE.md` punto 17 (la' classificato basso per uno spike).

**D-4. Nessuna scorciatoia per "Tema" e "Anteprima": da tastiera servono 35-64 Shift+Tab dal corpo della lezione** (`c.mjs`)
- Ottenuto: con il fuoco nel contenuto, raggiungere "Tema" costa 35 Shift+Tab (41 e 64 in altre prove); Invio apre la finestra, Esc restituisce il fuoco a "Tema" (questo funziona).
- Correzione minima: un tasto per "Tema" e uno per alternare Modifica/Anteprima, o un salto "barra superiore" (es. F6).

**D-5. Finestra "Tema del corso": la barra fissa (Annulla / Ripristina / Ripristina predefiniti) occupa troppo spazio** (`e-1366x768-z200-4-tema.png`, `b7-tema-*.png`)
- A 683x384 la barra, su due righe (~135 px), insieme all'anteprima e al titolo lascia vedere una sola riga di contenuto del pannello colori e copre le opzioni durante lo scorrimento.
- Correzione minima: barra su una riga (pulsanti piu piccoli o solo icone con `title`), oppure non fissa sotto i 500 px di altezza; l'anteprima in alto non deve restare fissa a viewport bassi.

### BASSO

**D-6. Dopo la seconda Esc (nessun blocco selezionato) il fuoco resta sulla cornice ma Freccia giu / Invio / Canc non fanno nulla, senza messaggio** (`e9.mjs`). Solo Tab esce. `tastiera.js` ritorna presto con `!selezionato()`. Correzione: la seconda Esc porta il fuoco su `#contenuto`, oppure la cornice mantiene la selezione.

**D-7. A 200% (viewport 683x384 e 720x450) la pagina vuota mostra solo il titolo e l'inizio delle carte: il pulsante principale "Parti da zero" e sotto il bordo.** Raggiungibile scorrendo (verificato con rotella reale e clic: la libreria si apre), quindi non e bloccante. A 1366x768 zoom 150% e 1440x900 zoom 150/200% e uguale. Correzione: a viewport bassi, ridurre le illustrazioni delle due carte o mettere i due pulsanti sopra.

**D-8. A 1366x768 zoom 150% (911 px CSS) il selettore Modifica/Anteprima e stretto: "Modifica" e tagliato ("Modific") e "Anteprima" tocca il bordo**; le briciole si accorciano ("Nuovo c... / Capit... / Lezio..."). Non si perde nessun comando. Correzione: sotto ~950 px mostrare solo l'icona nel selettore (come gia avviene sotto 900 px) o ridurre il padding.

**D-9. Il testo "Si perde: ..." del menu "Trasforma in" e il caso peggiore, non quello reale.** Esempio: titolo -> paragrafo dice "dimensione del titolo" anche se il livello e quello di partenza; se non si perde nulla (paragrafo -> avviso) non compare alcun messaggio nuovo (resta l'ultimo "Annulla"). Il contenuto dichiarato nel messaggio dopo l'azione e invece vero in tutti i 29 casi. Correzione: "Potrebbe perdere: ..." oppure calcolare dal blocco reale.

**D-10. La barra del blocco selezionato copre il "+" sopra il blocco** (`e10.png`: `elementFromPoint` sul centro del "+" restituisce la barra). Il "+" sotto resta raggiungibile; da tastiera Ctrl+/ funziona. Correzione: sollevare la barra di 8-10 px oltre il "+" o spostare il "+" di lato.

**D-11. Modelli: su pagina non vuota si raggiungono solo con "/" in un paragrafo vuoto** (la libreria non ha la voce "Modello" e l'invito compare solo a pagina vuota). Poco scopribile. Correzione: voce "Modello" nella libreria blocchi o nel menu della lezione.

**D-12. Il modello "Introduzione" contiene "Il tuo avanzamento viene salvato automaticamente"** (`core/modelli.js:20`). Parla dell'avanzamento del corsista nel corso finito, ma in una demo che non salva niente puo far credere che l'editor salvi. Correzione: riformulare ("Il corso ricorda dove sei arrivato") o segnare il testo come esempio.

## Stato "SALVATO" (scenario F)

- Ricerca nel codice (`app/`, `core/`): nessun testo "salvato su server", "salvataggio automatico", "sincronizzato" o simili nell'interfaccia. L'unica occorrenza e il testo d'esempio del modello (D-12). `esporta()`/`importa()` esistono solo nel nucleo (`core/stato.js`), senza pulsante.
- Provato con ricaricamento reale: tutto perso, ritorno al corso vuoto (o a `?demo`). Nessuna rete, nessuno storage.
- Esito: l'interfaccia non mente, ma non dichiara il comportamento: quindi resta come difetto D-3 e non come "comportamento dichiarato".

## Cosa NON e stato provato

- Safari, Firefox, Edge: solo Chromium headless.
- Tocco reale (smartphone, tablet): nessun evento touch; i clic sono mouse. Il trascinamento con dito non e provato.
- Screen reader (VoiceOver, NVDA, JAWS): non provati. Nessuna misura di annunci vocali, ordine di lettura, etichette reali lette.
- Utenti reali: **l'usabilita per una persona vera NON e dimostrata.** Questo collaudo misura clic, tasti, tempi e coperture; non dice se una persona capisce cosa fare, dove guardare e quanto si stanca.
- Selettore colore nativo, popup nativo dei `<select>`, copia/incolla dal sistema, drag di file, stampa: non pilotabili o non provati.
- Prestazioni: rendering software senza GPU; i tempi sono indicativi.
- Zoom del browser (Cmd +/-) provato solo via `Emulation.setDeviceMetricsOverride`, non con il vero zoom del browser; testo ingrandito dal sistema non provato.
- Scorciatoie specifiche di Windows/Linux (Ctrl al posto di Cmd): provate le combinazioni mappate sul Mac; la mappatura Ctrl su altre piattaforme non e verificata.
- Anteprima nel suo comportamento di corsista (quiz, schede, fisarmonica, flashcard): provata solo nella parte toccata dagli scenari (tema, passaggio modalita), non come test a se.
- Scenario A ripetuto dopo le ultime modifiche al mio script `cdp.mjs`: rieseguiti A e B7; gli altri script B sono stati eseguiti prima della modifica a `centroF` (solo attesa dello scorrimento).

---

## Ripetizione dopo le correzioni

Testo originale sopra, non modificato. Stesso metodo del collaudo: Chrome headless via CDP con eventi reali, profilo e porta propri (9353/9343), server `python3 -m http.server` con `Cache-Control: no-store` su 4193. Gli script sono quelli di questa cartella, rieseguiti su una **copia** (i risultati originali `*.png`, `*.json`, `c-registro.txt` restano quelli del primo collaudo). Due adattamenti a `cdp.mjs`, necessari per il salvataggio locale: `vai()` svuota la memoria dell'origine prima di ogni navigazione (altrimenti l'app ripristina il lavoro della prova precedente) e accetta da solo il dialogo `beforeunload`; porta, URL e profilo si possono dare con `CDP_PORT`, `BASE_URL`, `CDP_PROFILO`. `c.mjs` e stato adattato nella sola sequenza del quiz (vedi D4 di `ACCESSIBILITA.md`: i radio sono un gruppo con una sola sosta). `node --test prove/`: 171/171.

| Scenario | Prima | Dopo |
|---|---|---|
| A | PASS 24/24 | **PASS 24/24** (`a.mjs`), console pulita |
| B1 (30 blocchi) | PASS 4/4 | **PASS 4/4** |
| B2 (100 lezioni, 5000 e 200000 caratteri) | PASS 16/16 | **PASS 16/16** (dopo la divisione di `navigazione.js`) |
| B3 (quiz, voci) | PASS 49/49 | **PASS 49/49** |
| B4 (trasformazioni) | PASS 29/29 | 29 coppie provate; il menu ora dice "Potrebbe perdere: ..." (lo script cerca "Si perde": il confronto sul testo non e piu valido, le perdite per coppia restano uguali) |
| B5 (formattazione, "/", trascinamento) | PASS 22/22 | **PASS 22/22** |
| B6 (5 modelli) | PASS 21/21 | **PASS 21/21** |
| B7 (tema, 16 opzioni x 2 passate) | PASS 32/32 | tutte le opzioni cambiano gli stili calcolati; `pulsanti.raggio`/`stile`, schede, fisarmonica, animazioni si vedono in anteprima e nel campione, non nel foglio (dichiarato); `immagini.proporzione` ora cambia anche immagine-testo |
| C (solo tastiera) | 54 azioni (39 Tab), 2 difetti | **PASS 17/17**, 50 azioni (34 Tab) + 225 caratteri, nessun punto di blocco (`stuck: []`); Shift+Tab dal contenuto al "Tema": 8 tasti (era 35) |
| E (3 risoluzioni x 4 zoom) | nessuno scorrimento orizzontale | invariato: nessuno scorrimento orizzontale del documento in 12 combinazioni su 12; guardato lo screenshot a 911 px: dopo la correzione di D-8 "Modifica" e "Anteprima" non si sovrappongono piu |
| F (stato salvato) | non dichiara | `f.mjs` ora "fallisce" nelle tre asserzioni **perche cercava il comportamento vecchio** (nessuna persistenza): l'app salva in `localStorage` e lo dichiara; vedi D-3 |
| G (pannello) | PASS, "Proporzioni" senza effetto per il popup nativo | invariato: 22 controlli su 23 cambiano i dati; "Proporzioni" e un `<select>` nativo non pilotabile |

### Difetti

| N. | Esito | Evidenza (script o prova, riesecuzione) |
|---|---|---|
| **D-1** (alto) | **corretto** | `.riga-azioni` ha `visibility:hidden` al posto di `display:none`. `e12.mjs`: dopo il **primo** clic le voci passano da 3 a 4 in schede, fisarmonica, flashcard, quiz, elenco (prima: 3 al primo clic, 4 al secondo). Provato anche in `r-fix-4.mjs`: blocco non selezionato, un clic, voce aggiunta. Il pulsante scende ancora di 66-104 px alla selezione, ma lo spazio non crea piu il clic perso. |
| D-2 | **corretto** | `e7.mjs`: dopo Alt+Su il fuoco e sulla cornice del blocco spostato (era `body`); `e8.mjs`: da dentro il campo il fuoco resta nel campo e si continua a scrivere; `c.mjs` passo 63. |
| D-3 | **corretto** | Salvataggio locale (`salvataggio-locale.js`). `f.mjs`: dopo il ricaricamento il lavoro c'e (`localStorage` ha la chiave `scormcraft-ux-v2:corso:v1`) e ora la finestra "Salvataggio" dichiara che non e un server ne un pacchetto SCORM. Indicatore vero ("Salvato alle 21:48" / "Non salvato"), `beforeunload` solo se non salvato. Prove `r-salva-1..3.mjs`. |
| D-4 | **corretto** | Ctrl+Alt+T apre il Tema, Ctrl+Alt+P alterna Modifica/Anteprima; entrambe elencate nella finestra Scorciatoie e nel `title` del pulsante. Verificato con tasti reali (`r-fix-5.mjs`: Ctrl+Alt+T apre "Tema del corso"). |
| D-5 | **corretto** | A 683x384 la barra della finestra Tema e su una riga (65 px) e non fissa (`position: static`, scorre l'intera finestra); a 341x192 113 px, non fissa. `r-fix-6.mjs`, screenshot guardati. Per correggere anche la barra su una riga e stata allargata la colonna dei controlli (460 px). |
| D-6 | **corretto in parte** | Dopo la seconda Esc il fuoco va su `#contenuto` (non resta piu sulla cornice senza effetti). Freccia giu, Invio e Canc restano senza effetto perche nessun blocco e scelto (`e9.mjs`, `c.mjs` passi 64-67), ma Tab prosegue dall'area del contenuto. |
| D-7 | **non corretto** | A 200% la pagina vuota non mostra "Parti da zero" senza scorrere (`e14.mjs`: `cliccabile` solo dopo lo scorrimento). Corretto solo lo scorrimento orizzontale sotto 345 px (D8 di `ACCESSIBILITA.md`). |
| D-8 | **corretto** | Sotto 1000 px le briciole si nascondono e l'indicatore del salvataggio resta come icona: a 911 px "Modifica" e "Anteprima" sono interi (screenshot guardato; il primo ripasso, con l'indicatore nuovo del salvataggio, li sovrapponeva). |
| D-9 | **corretto in parte** | Il testo dice "Potrebbe perdere: ..." (e il caso peggiore dichiarato come tale). Non calcola ancora le perdite sul blocco vero. |
| D-10 | **non corretto** | La barra del blocco copre ancora il "+" sopra il blocco. |
| D-11 | **non corretto** | I modelli su pagina non vuota si raggiungono ancora solo con "/". |
| D-12 | **corretto** | Il modello Introduzione dice "Il corso ricorda a che punto sei arrivato." |

### Nota dopo la revisione finale (riga B7)

La riga B7 sopra dice che `pulsanti.stile` "si vede in anteprima e nel campione": e un'esagerazione. Lo stile pieno/contorno cambia solo `.btn-tema` (sfondo, testo e bordo), cioe il pulsante «Riprova» del quiz in anteprima (nascosto finche non si risponde) e i pulsanti del campione nel pannello Tema. Non cambia il foglio di modifica ne le schede, la fisarmonica o le carte, che seguono solo `pulsanti.raggio`. Il pannello Tema ora lo scrive cosi: "Si vede su: «Riprova» del quiz in anteprima e pulsanti del campione. Non cambia nient'altro". La riga resta com'e per non riscrivere la storia del collaudo; vale questa nota (verificata in `prove/collaudo/r-rf-2.mjs`, screenshot `r-rf-5-tema-stile-pulsanti.png`).

## Rifinitura quiz e pagina vuota

Codice: albero di lavoro dopo il commit `4bd952c` (non ancora in un commit). Chrome headless su Mac via CDP con eventi reali di mouse e tastiera, finestre 1366x768 e 1440x900 (e 800 px per il caso stretto). Prima e dopo con schermate e conteggio dei clic: `prove/prima-dopo/INDICE.md`.

| Cosa | Esito | Prova |
|---|---|---|
| Quiz: per risposta il comando "Risposta corretta" e **un solo** "..." (due controlli, non cinque); menu con ruolo `menu`/`menuitem`, `aria-haspopup`, `aria-expanded`; apertura con clic, Invio, Spazio, Freccia giù; frecce, Inizio/Fine, lettera iniziale; Esc e Tab riportano il fuoco al "..."; regole del nucleo (minimo 2 risposte, la copia non è mai la corretta, estremi); annunci aria-live per sposta, duplica, elimina | **PASS** | `prove/collaudo/r-quiz-1.mjs` (82 controlli su 82 in modo completo, a 1366x768 e a 1440x900 con attese ridotte 80 su 80), `prove/menu-azioni.test.mjs` (11 test: le regole del menu coincidono con quelle del nucleo per quiz, schede, fisarmonica, flashcard, elenco in ogni posizione) |
| Stesso menu per schede, fisarmonica, flashcard | **PASS** | `r-quiz-1.mjs` sezione D |
| Pagina vuota: fuoco sul titolo con "Lezione 1" selezionato, "Scrivi qui il testo..." crea il paragrafo alla prima lettera (un solo passo di cronologia, Ctrl+Z lo toglie), "Aggiungi blocco" e "Usa un modello" distinti e visibili, "/" come primo carattere apre il menu dei blocchi, niente più porte né tipi rapidi | **PASS** | `r-quiz-1.mjs` sezione A (17 controlli) |
| Messaggio "Annulla": non sovrappone il "+", "Aggiungi risposta" né la barra del blocco; fuori dal suo riquadro i clic passano; resta aria-live; X ed Esc lo chiudono; dura 7 s e si ferma con il mouse sopra | **PASS** | `r-quiz-1.mjs` sezione C (con l'ultimo quiz scorso in fondo, caso peggiore); sezione E per 800 px |
| Indice: titoli lunghi su 2 righe, virtualizzazione intatta, 500 lezioni | **PASS** | `prove/collaudo/r-ind-1.mjs` (32 su 32), `prove/indice.test.mjs` (8 test); disegno 1,4-2,4 ms, 17-18 nodi (rendering software) |
| Tastiera: nessuna scorciatoia a un tasto solo, ordine di Tab sensato, fuoco restituito | **PASS** | `r-quiz-1.mjs` B13-B30; `t2e-scorciatoie.mjs`: 259 pressioni di tasti singoli, 0 effetti inattesi |
| Menu "...": bersaglio 40x40 px, icona su sfondo 7,45:1, bordo 3,91:1 (soglia 3:1) | **PASS** | `r-quiz-1.mjs` B7-B9; contrasto misurato dal browser, non su tema personalizzato |

### Difetti trovati durante la rifinitura e corretti
- Il segnaposto "Scrivi qui il testo..." non si vedeva alla prima apertura (l'attributo si impostava solo al primo cambio).
- "/" come primo carattere del segnaposto non apriva il menu dei blocchi (l'evento del campo esterno lo chiudeva).
- Freccia su dal pulsante "..." partiva dalla penultima voce invece che dall'ultima.
- Dalla revisione indipendente del codice: Ctrl+Z con il menu aperto lasciava il menu visibile e il fuoco su `body`; lo scorrimento o il resize lasciavano il fuoco su `body`; le voci non disponibili sembravano attive (rosso, evidenziate); Maiusc+Invio nel segnaposto metteva un a capo davanti al testo; il messaggio poteva coprire la riga dell'indice col fuoco; il "..." dell'indice non dichiarava `aria-expanded` all'inizio. Provati da `r-quiz-1.mjs` F1-F3 (80 su 80) dove riproducibili.

### Rilanciate, nessuna regressione dovuta alla rifinitura
`a` `a1` `b1` `b2` `b3` `b4` `b5` `b6` `c` `d` `r-fix-1..6` `r-nav-a` `r-nav-b` `r-ind-1` `r-rf-1` `r-rf-2` `r-salva-1..3`: 0 controlli falliti (`a1` e `b4` stampano risultati senza PASS/FAIL; alcune con selettori aggiornati alla nuova interfaccia: `.vuoto-aggiungi` al posto di `.porta.principale`, menu "..." al posto dei quattro pulsanti). **Falliscono anche sul codice precedente** (provato su una copia del commit): `a` (controllo A3, "video campo 2"), `f` (nessuna dichiarazione di salvataggio: script scritto per il prototipo v1), `g` (pannello proprietà, "Proporzioni"). `b7` è passato alla seconda esecuzione (alla prima: `__builder` non ancora definito, corsa tra caricamento e script).

### Cosa non è stato provato
Persone vere; VoiceOver, NVDA, JAWS (gli annunci aria-live sono verificati come testo nel nodo, non ascoltati); Safari e Firefox; tocco; zoom reale; IME; contrasto con temi personalizzati; modo contrasto forzato (regole aggiunte in `adattamenti.css`, non guardate); 100 lezioni e cassetto sotto 900 px per i tempi dell'indice.
