# Audit di accessibilita indipendente (WCAG 2.2 AA mirato al builder)

Data: 2026-12-15. Chi l'ha fatto: un esperto che non ha scritto il codice e non si e fidato dei report dei costruttori.
Cosa e stato provato: `app/` servita da `http.server` (porta 4192, `Cache-Control: no-store`) e pilotata con Chrome headless via CDP,
con tastiera e mouse REALI (`Input.dispatchKeyEvent`, `Input.dispatchMouseEvent`) e albero di accessibilita reale (`Accessibility.getFullAXTree`).
Nessun file di `app/` o `core/` e stato toccato. Script e risultati grezzi: `prove/accessibilita/` (`t*.mjs`, `risultati-*.txt`, `schermate/`).

## Esito in breve

- Nessun difetto bloccante: tutto il builder si usa da tastiera, non ci sono trappole, nessuna scorciatoia a un solo tasto sempre attiva, i trascinamenti hanno alternative, il fuoco e sempre visibile (anello 3 px, contrasto >= 6,6:1), i contrasti del testo reggono in tutti e 4 i preset e in 32 combinazioni di tema.
- 5 difetti di gravita media, 13 bassi (elencati sotto con passi e correzione minima).
- Non e conforme per intero: 1.4.11 (bordo dei campi), 2.5.3 (nome di un controllo), 4.1.2 (radio senza frecce), 2.4.3 (fuoco perso dopo 3 azioni), 1.4.10 (schermata iniziale a 320-342 px) e la modalita contrasto forzato.

## Tabella criterio / esito / evidenza

Esiti: OK = verificato e conforme; PARZ = conforme salvo i difetti indicati; NO = non conforme; n/a = non applicabile.

| Criterio | Esito | Evidenza (misura reale) |
|---|---|---|
| 1.1.1 Contenuti non testuali | OK | Icone `aria-hidden`; campo "Descrizione per chi non vede l'immagine" con avviso se manca; miniature con nome. Il video e una locandina dimostrativa senza campo trascrizione/sottotitoli (osservazione). |
| 1.3.1 Informazioni e relazioni | PARZ | Landmark: `banner`, `complementary` "Indice del corso", `main`, `complementary` "Proprieta", `navigation` "Posizione". Albero `tree`/`treeitem` con livello, `expanded`, `aria-current`. Quiz/schede/fisarmonica con ruoli corretti. In modifica l'unica intestazione ha nome vuoto e non c'e un h1 (D12). |
| 1.3.2 Sequenza significativa | OK | Ordine DOM = ordine visivo (barra, indice, foglio, proprieta). |
| 1.3.4 Orientamento | OK | Nessun blocco di orientamento; provato anche 320x256. |
| 1.4.1 Uso del colore | OK | Quiz: "Corretta"/"Non corretta" in testo + icona; errori e avvisi con testo; tema: "Troppo basso: servono almeno 4,5:1" in testo. |
| 1.4.3 Contrasto minimo | OK (nota D13) | 32 combinazioni (4 preset x pulsanti pieno/contorno x schede pillole/riquadri x fisarmonica x stati quiz sbagliato/giusto/carta girata/modifica): 0 testi sotto soglia. Interfaccia: `--inchiostro-3` 4,57:1, `--inchiostro-2` 6,21:1, terracotta su tinta 4,80:1, toast 14,1:1. Esenti: "Annulla/Ripristina" inattivi 3,12-3,74:1 e il separatore "/" `aria-hidden` 3,26:1. |
| 1.4.4 Ridimensionare il testo (200%) | OK | 683x384 CSS: nessun testo tagliato, nessuno scorrimento orizzontale in modifica, anteprima, pannello, finestre. |
| 1.4.10 Riflusso (320 px) | PARZ | 341x192 e 320x256: pagina vuota ha scorrimento orizzontale (D8); chip della libreria scorrono in orizzontale (D9). Pagina con 12 blocchi, anteprima, smartphone, tema, scorciatoie: nessun 2D. |
| 1.4.11 Contrasto non testuale | NO | Bordo dei campi `.campo-riga` e spiegazione del quiz 1,5:1 (D5). OK: anello di fuoco, bordo controlli `#878069` 3,26-3,91:1, interruttori, radio del tema (cerchio 6,0-7,6:1), icone "+" (abete su foglio). |
| 1.4.12 Spaziatura del testo | OK | Con line-height 1,5, lettere 0,12em, parole 0,16em, paragrafi 2em: 0 testi tagliati in modifica, anteprima, finestra Tema. |
| 1.4.13 Contenuto al passaggio/fuoco | n/a | Solo `title` nativi; la barra di formattazione compare con la selezione (persistente, si chiude con Esc). |
| 2.1.1 Tastiera | OK | Tutte le funzioni: blocchi, voci, indice, libreria, tema, formattazione, anteprima. 137 soste di Tab con 12 blocchi (osservazione di usabilita). |
| 2.1.2 Nessuna trappola | OK | Tab e Maiusc+Tab in tutte le finestre `<dialog>` (il fuoco passa al browser e rientra); cassetto indice (< 900 px) trattiene il fuoco e si chiude con Esc riportandolo al pulsante. |
| 2.1.4 Scorciatoie a carattere singolo | OK | 259 pressioni di tasti singoli (lettere, cifre, `/`, Canc, frecce, Invio, F2, Home/End) con il fuoco su corpo, `main`, pulsanti, link: 0 effetti. I tasti funzionano solo con il fuoco sulla cornice del blocco o sull'indice (eccezione "solo con il fuoco"). Le combinazioni usano Ctrl/Alt. |
| 2.2.1 Limiti di tempo regolabili | PARZ | Il messaggio con "Annulla" sparisce dopo 7 s anche col fuoco sopra (D15); l'azione resta via Ctrl+Z e pulsante Annulla della barra. |
| 2.2.2 Pausa, stop, nascondi | OK | Solo la barra di avanzamento del video (12 s) dopo un clic; con riduzione movimento e ferma. |
| 2.3.1 Tre lampi | OK | Nessun lampeggio. |
| 2.4.1 Salto dei blocchi | OK | "Vai al contenuto" e il primo Tab, visibile al fuoco, porta il fuoco su `main`; il Tab successivo va al titolo. |
| 2.4.2 Titolo della pagina | OK | `<title>` fisso e `lang="it"`. |
| 2.4.3 Ordine del fuoco | PARZ | Fuoco perso sul corpo dopo "Trasforma in", "Annulla"/"Chiudi" del messaggio, "Riprova" del quiz (D1-D3). Tutte le altre 22 azioni provate lo rimettono in un punto sensato. |
| 2.4.4 Scopo del link | OK | Link con testo (`un sito`); `rel="noopener noreferrer"`. |
| 2.4.6 Intestazioni ed etichette | PARZ | Nomi duplicati senza indice nelle voci (D10); intestazione vuota in modifica (D12). |
| 2.4.7 Fuoco visibile | OK | Anello 3 px solido abete + alone 2 px: contrasto anello/fondo 6,61:1 (interfaccia) e 7,16:1 (segmento attivo); su tema Notte l'anello da solo fa 2,0-2,2:1 ma l'alone chiaro garantisce >= 6,6:1. Provato su 22-137 soste per stato, interfaccia + foglio + anteprima, 4 preset. |
| 2.4.11 Fuoco non oscurato (min.) | OK | `elementFromPoint` sul centro di ogni elemento focalizzato: mai coperto (barra blocco, formattazione, messaggi, pannello). |
| 2.5.1 Gesti del puntatore | OK | Nessun gesto su percorso. |
| 2.5.2 Annullamento del puntatore | OK | Clic nativi (azione al rilascio); Esc che annulla il trascinamento e dichiarato in `app/README.md`, non provato da me. |
| 2.5.3 Etichetta nel nome | NO | "Nuova lezione" (testo visibile) ha nome "Aggiungi una lezione a «...»" (D11). Le righe capitolo ("1 Titolo 3" / "Capitolo 1: Titolo, 3 lezioni") contengono tutte le parole in ordine. |
| 2.5.7 Movimenti di trascinamento | OK | Blocchi: Alt+Su/Giu (anche dentro il campo), pulsanti su/giu; voci: pulsanti su/giu; lezioni e capitoli: Alt+Su/Giu e menu "Sposta su/giu" (le lezioni attraversano i capitoli). Trascinamento reale col mouse provato: ordine cambiato e annuncio "Blocco spostato in posizione 5 di 12". |
| 2.5.8 Dimensione dei bersagli (min. 24 px) | OK | Misura con `getBoundingClientRect` su 14 stati (~740 controlli): minimo 26 px (campi di testo, altezza), pulsanti >= 32x32 (menu riga), "+" 40x40, maniglia blocco 28x40. Eccezione: maniglia dell'indice 20x28 (ha equivalenti: menu e Alt+Su/Giu). Link nel campione del tema: in linea (esente). |
| 3.1.1 Lingua | OK | `lang="it"`. |
| 3.2.1 / 3.2.2 Al fuoco / all'input | OK | Nessun cambio di contesto al fuoco; "Trasforma in" e cambi tema solo su azione esplicita, con "Annulla". |
| 3.3.1 / 3.3.2 Errori ed etichette | OK | Link non valido: `role="alert"`, campo `aria-invalid="true"` + `aria-describedby`; errori dei comandi in regione live; contrasto del tema in testo. |
| 4.1.2 Nome, ruolo, valore | PARZ | 0 nomi vuoti su ~680 controlli in 14 stati; stati `aria-pressed/expanded/selected/checked` coerenti. Difetti: gruppi `role="radio"` senza frecce (D4), campo "/" con ruolo sbagliato (D14), tablist senza nome (D16). |
| 4.1.3 Messaggi di stato | OK (nota D7) | Regione `role="status"` presente dal caricamento: annunci per sposta, duplica, elimina, annulla/ripristina, errori, ricerca ("1 blocco", "Nessuna lezione trovata"), tema, esito del quiz. Manca per i pulsanti su/giu (D7). |
| Movimento ridotto (2.3.3 / buona pratica) | OK | `prefers-reduced-motion: reduce`: 0 transizioni, 0 animazioni CSS, 0 animazioni Web (con `no-preference`: 9 transizioni + 1 animazione). Tema "Animazioni: ridotte": carta 0 s, `--tema-durata: 0ms`. |
| Contrasto forzato (`forced-colors`) | NO | Nessuna regola dedicata: interruttori e pulsanti `aria-pressed` perdono lo stato (D6). |
| Schema colori scuro / contrasto piu (`prefers-contrast`) | n/a | L'interfaccia e solo chiara, leggibile; nessuna regola dedicata (non richiesta da AA). |

## Difetti per gravita

Nessuno di gravita alta. Per ognuno: criterio, passi, atteso/ottenuto, correzione minima.

### Media

**D1 - Dopo "Trasforma in" il fuoco finisce sul corpo** (2.4.3 Ordine del fuoco, A)
- Passi: selezionare un Paragrafo, Tab fino a "Trasforma in", Invio, Giu, Invio sulla voce "Titolo".
- Atteso: il fuoco resta nel blocco (cornice o campo). Ottenuto: `document.activeElement === document.body`, chi usa la tastiera riparte dall'inizio della pagina.
- Correzione: in `app/ui/barra-blocco.js` (riga 36) dopo `trasformaBlocco` chiamare `ctx.focalizzaBlocco(blocco.id)` (o l'id restituito dal comando).

**D4 - I gruppi `role="radio"` non rispondono alle frecce** (4.1.2 Nome, ruolo, valore, A)
- Dove: "Modifica | Anteprima" (barra alta), "Computer | Smartphone", quiz in anteprima, scelta della risposta corretta nel quiz in modifica. Nel pannello proprieta e nel Tema le frecce funzionano.
- Passi: Tab sul radio "Modifica", ArrowRight. Atteso: passa ad "Anteprima" (sosta unica, tabindex a rotazione). Ottenuto: fermo; ogni radio e una sosta di Tab (`tabindex` 0,0).
- Correzione: riusare la gestione frecce gia presente in `app/ui/pannello-proprieta.js` (riga 48) per `intestazione.js`, `anteprima.js` (segmenti e `quiz`), `blocchi/quiz.js`; oppure togliere il ruolo radio e usare pulsanti con `aria-pressed`.

**D5 - Bordo dei campi di testo a 1,5:1** (1.4.11 Contrasto non testuale, AA)
- Dove: `.campo-riga` (descrizione dell'immagine, titolo e indirizzo del video) e `.b-quiz-spiegazione`; bordo `--tema-bordo` su `--tema-superficie`: 1,50-1,74:1 in tutti i preset (calcolato su 32 combinazioni). Il campo "descrizione per chi non vede l'immagine" e quello che deve essere trovato.
- Atteso: bordo o sfondo >= 3:1 sul fondo. Ottenuto: campo quasi invisibile a riposo.
- Correzione: in `app/stile/blocchi.css` (riga 36) usare per questi campi `border-color: var(--tema-testo-attenuato)` (6,0-7,6:1 in tutti i preset) oppure `var(--bordo)` dell'interfaccia.

**D6 - In modalita contrasto forzato gli stati on/off spariscono** (1.4.11, AA; 1.4.1)
- Passi: emulare `forced-colors: active`, aprire proprieta del Quiz: l'interruttore "Mescola le risposte" e identico acceso e spento (pallino `background` sostituito); il pulsante "Proprieta del blocco" `aria-pressed` e identico premuto e non premuto; `Modifica|Anteprima` si distingue solo per il grassetto. Evidenza: `schermate/forced-colors-*.png`.
- Correzione: in `app/stile/base.css`/`pannelli.css` aggiungere `@media (forced-colors: active)` con `.int-binario i { background: CanvasText }`, `.interruttore[aria-checked="true"] .int-binario { background: Highlight }`, `.btn-icona[aria-pressed="true"], .segmento.on { outline: 2px solid Highlight; }`.

**D9 - A 400% le finestre lasciano 16-54 px per il contenuto** (1.4.10 Riflusso / usabilita)
- Passi: zoom 400% su 1366x768 (341x192 CSS), aprire la libreria: intestazione + ricerca + chip occupano il viewport, `lib-contenuto` visibile 16 px; a 320x256 sono 54 px. Tema: 24 px (comandi) e 68 px (anteprima). Tecnicamente solo scorrimento verticale, ma non si vede nulla da scegliere.
- Correzione: sotto i 500 px di altezza far scorrere l'intera finestra (`dialog { overflow:auto }` con intestazione e ricerca non `sticky`) invece di un solo contenitore interno.

### Bassa

**D2 - "Annulla" e "Chiudi il messaggio" del messaggio perdono il fuoco** (2.4.3, A)
- Passi: eliminare un blocco, Tab fino al messaggio, Invio su "Annulla" o su "Chiudi". Ottenuto: fuoco sul corpo (il pulsante viene rimosso).
- Correzione: in `app/ui/avvisi.js` salvare `document.activeElement` prima di mostrare il messaggio e, dopo il clic, rimettere il fuoco li (o sul blocco scelto).

**D3 - "Riprova" del quiz in anteprima perde il fuoco** (2.4.3, A)
- Passi: rispondere male, Invio su "Riprova". Ottenuto: fuoco sul corpo (il pulsante diventa `hidden`).
- Correzione: in `app/ui/anteprima.js` nel gestore di `riprova` aggiungere `scelte[0].el.focus()`.

**D7 - Sposta su/giu da pulsante non e annunciato** (4.1.3 Messaggi di stato, AA)
- Con Alt+Su/Giu c'e "Blocco spostato in posizione 7 di 12"; con i pulsanti della barra del blocco no (cambia solo l'`aria-label`, il fuoco resta sul pulsante).
- Correzione: in `app/ui/barra-blocco.js` usare `spostaBloccoAnnunciando(ctx, id, 'su'|'giu')` di `trascinamento.js`, come fa la tastiera.

**D8 - Schermata iniziale: scorrimento orizzontale sotto ~345 px** (1.4.10, AA)
- Passi: 341x192 o 320x256, pagina vuota: i due pulsanti `.porta` (220 px minimi) sporgono di 26 px (`tavolo-scroll` 290 > 249-271).
- Correzione: in `interfaccia.css`/`blocchi.css` dare a `.porta` `min-width: 0` e `grid-template-columns: 1fr` sotto i 400 px.

**D10 - Nomi uguali senza posizione nelle voci** (2.4.6 Intestazioni ed etichette, AA)
- "Testo della voce", "Titolo della scheda", "Testo della sezione", "Fronte della carta", "Testo della risposta" compaiono 2-3 volte con lo stesso nome (i pulsanti accanto invece dicono "voce 2 di 3").
- Correzione: aggiungere ` N` o `: voce N di M` all'`aria-label` dei campi in `app/ui/blocchi/comune.js` (`elencoVoci`).

**D11 - "Nuova lezione" ha un nome diverso dal testo** (2.5.3 Etichetta nel nome, A)
- Riga dell'indice: visibile "Nuova lezione", nome "Aggiungi una lezione a «Titolo»": chi usa il comando vocale "clic Nuova lezione" non la trova.
- Correzione: `app/ui/navigazione.js` riga 151: `Nuova lezione in «Titolo»`.

**D12 - In modifica le intestazioni hanno nome vuoto e manca l'h1** (1.3.1 / 2.4.6)
- Il blocco Titolo e `<h2>` con dentro un `textbox`: nell'albero AX `heading ""`; con 12 blocchi l'unica intestazione e vuota. Il titolo della lezione e un `textbox`, non un h1. In anteprima c'e un h1 corretto ma, se la lezione ha anche un blocco Titolo livello 1, ne risultano due.
- Correzione: `aria-label` al titolo = testo del blocco, h1 per il titolo della lezione e blocchi Titolo da h2; oppure `role="none"` sull'h2 in modifica.

**D13 - Il controllo "Leggibilita dei colori" non copre i colori derivati** (1.4.3, AA)
- Con testo `#595959` su `#ffffff` (7,0:1) tutte e 4 le coppie controllate passano ("Tutti i colori sono leggibili"), ma `--tema-testo-attenuato` (didascalie, segnaposto, etichette) vale `#8b8b8b` = 3,41:1 e il bordo 1,35:1. Evidenza: `t3d-derivati.mjs`.
- Correzione: aggiungere a `contrasti()` in `core/tema.js` la coppia "Testo secondario" (attenuato/sfondo, minimo 4,5) oppure derivarlo con soglia minima.

**D14 - Campo del menu "/" con ruolo textbox e attributi da combobox** (4.1.2, A)
- Il paragrafo ha `role="textbox"` con `aria-expanded`, `aria-controls`, `aria-haspopup="listbox"`, `aria-activedescendant`. `aria-expanded` non e ammesso su textbox; l'albero AX mostra comunque listbox "Blocchi disponibili" e `option` con `aria-selected` corretti.
- Correzione: `comando-slash.js` riga 48: `campo.setAttribute('role','combobox')` mentre il menu e aperto (e ripristinare `textbox` alla chiusura).

**D15 - Il messaggio sparisce dopo 7 s anche col fuoco o il mouse sopra** (2.2.1, A)
- `avvisi.js` (durata 7000). L'azione resta disponibile via Ctrl+Z e pulsante Annulla, quindi non si perde nulla.
- Correzione: sospendere il timer su `focusin`/`pointerenter` del messaggio.

**D16 - Piccole incoerenze dei widget dell'anteprima** (4.1.2 / 1.3.1, A)
- Tablist delle schede senza nome (con piu gruppi di schede non si distinguono); carta e video usano `aria-pressed` e in piu cambiano il nome (doppio segnale); dopo il giro della carta il retro e esposto solo con il cambio di nome del pulsante focalizzato (nessun annuncio live).
- Correzione: `aria-label` al `tablist` (titolo del blocco o "Schede"); sulla carta tenere solo `aria-pressed` oppure solo il nome.

**D17 - Locandina video: testo bianco su sfumatura del tema, con colori propri puo calare** (1.4.3, AA)
- Con i 4 preset il testo bianco fa 5,1-13,0:1; con primario `#ffffff` scende a 3,35:1 (primario `#fde68a` 4,03:1). Il controllo del tema non la considera.
- Correzione: in `blocchi.css` riga 42 miscelare primario 40% e nero 60% (invece di 55% / 45%): bianco su primario `#ffffff` sale a 5,7:1.

**D18 - Un solo comando, due significati: Ctrl+K** (3.2.4 Identificazione coerente, AA, avvertenza)
- Con testo selezionato apre il link; altrimenti "Vai a una lezione". Documentato nel codice ma non nella finestra "Scorciatoie".
- Correzione: aggiungere la riga "Ctrl+K con testo selezionato: collegamento" alla finestra Scorciatoie.

## Osservazioni (non difetti)

- 137 soste di Tab con 12 blocchi: ogni voce ha 4 pulsanti (su, giu, duplica, elimina) nel giro di Tab. Rende pesante il percorso: valutare un'unica sosta per riga con frecce.
- Il cassetto indice (< 900 px) trattiene il fuoco in JavaScript ma non rende `inert` il resto: con un lettore di schermo si puo uscire col cursore virtuale.
- I pulsanti `.btn-icona.inattivo` (Annulla/Ripristina senza cronologia) hanno 3,12:1 e `aria-disabled`; restano cliccabili e dicono "Niente da annullare" (esenti come componenti inattivi).
- Il video e una locandina: il blocco non ha campo trascrizione o sottotitoli (accessibilita dei corsi prodotti, ATAG B.2); il tema consente colori con contrasto basso (avvisa ma non blocca).
- Gli annunci concatenano il testo del pulsante "Annulla" ("Blocco eliminato.Annulla"): comprensibile, non elegante.

## Cosa NON posso provare

- Lettore di schermo reale (VoiceOver, NVDA, JAWS, TalkBack): le mie conclusioni su annunci e nomi vengono dall'albero di accessibilita di Chrome e dal DOM, non dall'ascolto. Non so se una regione live con testo identico due volte di fila venga riannunciata.
- Safari, Firefox, Edge: solo Chrome headless (la versione ha scorrevoli focalizzabili da tastiera: in Safari/Firefox le aree di scorrimento delle finestre potrebbero non esserlo).
- Touch e puntatore su dispositivo reale; ingrandimento di sistema; Windows High Contrast reale (ho emulato `forced-colors: active`, che non riproduce tutte le palette di sistema).
- Selettore colore nativo e finestra dei file: non si pilotano da CDP (il cambio di colore del tema e stato simulato con eventi `input`).
- Hover (`:hover`) e stati transitori fuori dal DOM calcolato; contrasti di sfondi con immagini fotografiche (qui solo illustrazioni SVG e sfumature).
- Utenti con disabilita: nessuna prova con persone.

## Come ripetere

```
cd experiments/ux-builder-v2
python3 -m http.server 4192 --bind 127.0.0.1   # per no-store usare uno script con Cache-Control: no-store
node prove/accessibilita/t1-ax.mjs        # albero di accessibilita (vuota, 12 blocchi, libreria, proprieta, tema, scorciatoie, modelli, anteprima)
node prove/accessibilita/t2a-inventario.mjs  t2b-tab.mjs  t2c-focus.mjs  t2d-focus-perso.mjs  t2e-scorciatoie.mjs  t2f-fuoco-notte.mjs  t2g-alternative.mjs
node prove/accessibilita/t3-contrasti.mjs  t3b-matrice.mjs  t3c-preset.mjs  t3d-derivati.mjs
node prove/accessibilita/t4-live.mjs  t5-riflusso.mjs  t6-media.mjs  t7-testo-ricco.mjs  t8-anteprima.mjs  t9-varie.mjs
```

Chrome parte con un profilo nuovo e la porta 9334; non tocca le schede dell'utente. Risultati dell'ultimo giro: `prove/accessibilita/risultati-*.txt`, screenshot in `prove/accessibilita/schermate/`.

---

## Ripetizione dopo le correzioni

Testo originale sopra, non modificato. Stesso metodo (Chrome headless via CDP, eventi reali, albero di accessibilita di Chrome), script di `prove/accessibilita/` rieseguiti su una copia contro `http://127.0.0.1:4193` (profilo nuovo, server `no-store`); i file `risultati-*.txt` originali non sono stati toccati. `cdp.mjs` ora accetta `CDP_PORT`, `BASE_URL`, `CDP_PROFILO` e, prima di ogni navigazione, svuota la memoria dell'origine (il salvataggio locale ripristina il lavoro) e accetta il dialogo `beforeunload`. Dove lo script non copre il caso (forced-colors, 320 px, Ctrl+Alt+T) la prova e fatta con eventi reali e screenshot guardati. Non rifatto: lettori di schermo veri, Safari/Firefox, tocco su dispositivo.

Esito automatico: `t2d-focus-perso` **24 su 24 "ok"** (prima 3 "FUOCO PERSO"); `t2b-tab` nessun problema di fuoco in modifica e anteprima (soste di Tab 137 -> 135 e 27 -> 24, perche i gruppi radio hanno una sola sosta); `t3b-matrice` 32 combinazioni senza violazioni; `t4-live` e `t5-riflusso` senza scorrimento orizzontale a 100/200/400% e a 320x256. `t2c` e `t2e`: lo script `t2e` si ferma alla riga 36 perche cerca un paragrafo che la stessa prova ha appena eliminato (succedeva anche prima: non esiste `risultati-scorciatoie.txt` originale).

| N. | Esito | Evidenza |
|---|---|---|
| **D1** | **corretto** | `t2d`: "Trasforma in: Invio su una voce del menu" -> fuoco sulla cornice `Blocco 2 di 12: Titolo` (era `document.body`). |
| **D4** | **corretto** | `t8b-radio`: Modifica/Anteprima e Computer/Smartphone hanno `tabindex 0,-1` e ArrowRight sposta; scelte del Tema invariate. `t8c`: nel quiz in modifica ArrowDown passa da "Risposta 1: e la risposta corretta" a "Risposta 2: segna come corretta"; nel pannello Avviso "Informazione -> Suggerimento". `t8-anteprima`: radio del quiz `0,-1,-1`; in anteprima le frecce spostano solo il fuoco (non danno la risposta: Invio/Spazio), nei segmenti e nelle scelte del pannello la freccia sceglie. Il quiz in modifica e Tab: una sola sosta per gruppo, quindi `c.mjs` e stato adattato (ArrowDown + Spazio). |
| **D5** | **corretto** | Il bordo di `.campo-riga` e `.b-quiz-spiegazione` usa `--tema-testo-attenuato` (5,99-7,57:1 sul fondo, 5,43-6,79:1 su superficie, `t3c`). `t3-contrasti`, scena 12 blocchi: componenti sotto soglia 40 -> 35: spariscono i 5 campi (descrizione immagine, titolo e indirizzo video, spiegazione). Restano i 35 "campo nella pagina senza bordo a riposo" (scelta di design: il campo e il blocco stesso, il bordo compare al fuoco con anello 3 px). |
| **D6** | **corretto** | Nuovo `stile/adattamenti.css`. Con `forced-colors: active` emulato: interruttore spento = pallino nero a sinistra su fondo bianco, acceso = fondo Highlight con pallino a destra (misurato: `rgb(255,255,255)|rgb(0,0,0)|left 2px` contro `rgba(5,0,73,.8)|rgb(255,255,255)|left 22px`); "Modifica" scelto = contorno spesso 3 px + grassetto, "Informazione" scelto nel pannello lo stesso (screenshot guardati: il primo tentativo, con fondo Highlight e testo HighlightText, non si leggeva e l'ho cambiato). |
| **D9** | **corretto** | `t5-riflusso`: a 341x192 e 320x256 libreria e Tema non hanno piu contenitori interni a scorrimento (`scroller: []`) e scorre l'intera finestra (`dialogScrollY: true`; prima: `lib-contenuto` 16 px, Tema 24 e 68 px). Misurato: libreria 341x192 contenuto 1823 px raggiungibile scorrendo; Tema a 683x384 barra su una riga (65 px) non fissa. Limite: a 400% dopo l'apertura il fuoco va al primo preset e la finestra scorre fin li, quindi "Chiudi" non e nella vista iniziale (Esc e lo scorrimento la raggiungono). |
| D2 | **corretto** | `t2d`: dopo "Annulla" del messaggio il fuoco e sulla cornice del blocco; dopo "Chiudi il messaggio" idem (prima `body`). |
| D3 | **corretto** | `t8-anteprima`: "Riprova" azzera e il fuoco va a `button[radio] Alla reception`. |
| D7 | **corretto** | `t4-live`: il pulsante "Sposta giu" annuncia "Blocco spostato in posizione 7 di 12" nella regione `status`. |
| D8 | **corretto** | `t5-riflusso` a 341x192 e 320x256: "scorrimento orizzontale pagina=false; scroller orizzontali=nessuno" sulla pagina vuota (le due "porte" ora `minmax(min(220px,100%),1fr)`); `r-fix-6.mjs`: 320 px -> `scrollWidth` 249 = `clientWidth` 249. |
| D10 | **corretto** | I campi delle voci dicono la posizione ("Testo della scheda: scheda 2 di 3", "Testo della risposta: risposta 1 di 3"). `t2a`: i nomi doppi passano da 11 a 3 (restano titolo, descrizione e didascalia fra blocchi di tipo diverso, per esempio Immagine e Immagine e testo, che non sono voci). |
| D11 | **corretto** | `t9-varie` 2.5.3: spariscono le righe "nuova lezione" / "aggiungi una lezione a ..."; ora e "Nuova lezione in «Titolo»". Restano le 4 righe dei capitoli (numero e conteggio nel nome visibile), gia presenti prima. |
| D12 | **corretto in parte** | Il blocco Titolo in modifica ha nome (`heading "La giornata tipo"`, prima `heading ""`). Non fatto: il titolo della lezione resta un `textbox` e non un h1 (in anteprima c'e). |
| D13 | **corretto** | `core/tema.js`: `contrasti()` ha la coppia "Testo secondario (didascalie, etichette)" (minimo 4,5). `t3d`: con testo `#595959` su `#fff` `validaTema` ora avvisa "Testo secondario ... contrasto 3,4:1, ne servono almeno 4,5:1"; nel pannello Tema la riga risulta "Troppo basso" (verificato nel browser, `t4b-tema-avviso`: il riepilogo annuncia le coppie poco leggibili). |
| D14 | **non corretto** | `t7`: il campo del menu "/" ha ancora `role=textbox` con `aria-expanded`/`aria-controls`/`aria-haspopup`. |
| D15 | **corretto** | Il timer si ferma con mouse o fuoco sul messaggio: `r-fix-2.mjs`: con il fuoco sopra il messaggio e ancora li dopo 7,6 s (prima spariva a 7 s). |
| D16 | **corretto in parte** | `t1-ax`: `tablist "Schede"` ha un nome. Carta e video con doppio segnale (aria-pressed + nome che cambia): non toccati. |
| D17 | **corretto** | La locandina del video usa primario 40% + nero 60% (prima 55/45). Calcolato sulla formula del CSS: con primario `#ffffff` il bianco fa 5,74:1 (prima 3,35), con `#fde68a` 6,69:1 (prima 4,03), `#7dd3fc` 8,10:1. Lo script `t3c` ha ancora la formula vecchia scritta a mano e continua a stampare 3,35. |
| D18 | **corretto** | La finestra Scorciatoie ha la riga "Ctrl+K con testo selezionato: collegamento / senza selezione: Vai a una lezione" (verificato: la finestra contiene "collegamento" e "Ctrl+Alt+T"). |

Nuovo, scoperto durante la ripetizione e corretto: con l'indicatore del salvataggio la barra alta a 911 px sovrapponeva "Modifica" e "Anteprima"; sotto 1000 px l'indicatore resta icona (con nome accessibile) e le briciole si nascondono.
