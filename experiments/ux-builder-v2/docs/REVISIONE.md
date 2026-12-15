# Revisione indipendente del codice (ux-builder-v2)

Ambito: `core/*.js`, `app/` (ui, ui/blocchi, stile, main.js, index.html). `node --test prove/`: 142/142 verdi.
VERIFICATO = riprodotto con uno script Node sul nucleo o con grep. DEDOTTO = ricavato leggendo il codice, da confermare nel browser.
Ordine: dal più grave.

## 1. Un JSON importato con campi non dichiarati blocca il builder e desincronizza lo stato (ALTA, VERIFICATO)
- Dove: `core/tipi-blocco.js:99-114` (`valida` controlla solo i campi del registro, ignora le chiavi in più), `core/stato.js:40-41`, `core/selezione.js:55-56`, `core/contenuti.js:69-70`.
- Scenario: `importa()` di un paragrafo con `"voci":"xx"` → `ok:true`. Poi `modificaCampo` **lancia** (`voci.some is not a function`) dopo aver già assegnato `contenuti = nuovo`: lo stato cambia senza passo di cronologia e senza `pubblica()`. `duplicaBlocco` fallisce. Con `voci:[{id,testo:1}]` su un paragrafo l'import passa e la copia si porta dietro le voci spurie. Contraddice "nessuna operazione lancia".
- Correzione minima: in `valida` rifiutare le chiavi diverse da `id`, `tipo`, i campi del registro e `voci` (solo se il tipo ha voci); in `esegui` calcolare `riconcilia` prima di assegnare `contenuti`.

## 2. Grassetto e link finiscono sui caratteri sbagliati dopo un incolla su più righe (ALTA, DEDOTTO)
- Dove: `app/ui/barra-formattazione.js:25-41` (`offset`/`punto` contano solo testo e `<br>`), `app/ui/testo-dom.js:44-46` (`leggiTesto` conta `<div>`/`<p>` come a capo), `app/ui/campo.js:30-35`.
- Scenario: l'incolla usa `execCommand('insertText')` con dei `\n`. In Chrome i `\n` diventano `<div>`. Il nucleo riceve il valore giusto, ma `campo.aggiorna` vede valori uguali e non riscrive il DOM. Restano i `<div>`. Da lì in poi gli offset della selezione sono più corti di un carattere per riga: grassetto e link vanno sui caratteri sbagliati, senza errori.
- Correzione: dopo l'incolla rigenerare il DOM con `scriviTesto(el, leggiTesto(el))` (o inserire riga per riga con `insertLineBreak`). Calcolare gli offset con la stessa visita di `leggiTesto`, non con una seconda regola.

## 3. Formattazione applicata al campo sbagliato (ALTA, DEDOTTO)
- Dove: `app/ui/barra-formattazione.js:81-99` (`identifica` riconosce il campo dal testo uguale).
- Scenario: un avviso, o un blocco immagine e testo, con titolo uguale al testo (es. "Nota"/"Nota"). Selezioni nel **titolo** (che non è ricco) e premi Ctrl+B: `identifica` trova il campo ricco `testo` con lo stesso contenuto e formatta quello.
- Correzione: aggiungere `data-campo`/`data-ricco` in `campoBlocco`/`campoVoce` (`app/ui/blocchi/comune.js:15-23`) e leggere il campo da lì. Il commento "shortcut" nel codice indica già la soluzione.

## 4. Un solo annulla cancella tutto quello che si è scritto in un campo (MEDIA-ALTA, VERIFICATO)
- Dove: `app/main.js:25` (non passa `finestraMs`), `core/cronologia.js:3,26` (valore predefinito `Infinity`).
- Scenario: scrivi un paragrafo intero senza uscire dal campo, poi premi Ctrl+Z una volta: il paragrafo torna vuoto (lo script lo conferma). Rise e Notion raggruppano per pausa o per parola.
- Correzione: `creaBuilder({ ..., finestraMs: 1500 })`. Il codice che fonde i passi usa già `t` come istante dell'ultima modifica, quindi `finestraMs` funziona come pausa.

## 5. "Annulla" nei messaggi annulla l'ultimo passo, non l'azione annunciata (MEDIA, DEDOTTO)
- Dove: `app/main.js:49,53,59`, `app/ui/comando-slash.js:69` (due annulla alla cieca), `app/ui/navigazione.js:68`, `app/ui/galleria-modelli.js:38`, `app/ui/tastiera.js:109`, `app/ui/trascinamento.js:18`.
- Scenario: elimini un blocco, compare il messaggio (resta 7 s), scrivi in un altro paragrafo e poi clicchi "Annulla": viene annullata la digitazione (per il punto 4, tutta) e il blocco non torna.
- Correzione: salvare `cronologia.passi` (vedi 9) quando compare il messaggio. Al clic annullare solo se il valore non è cambiato, altrimenti chiudere il messaggio alla prima modifica successiva.

## 6. Alt+Su dentro un campo fa perdere fuoco e cursore (MEDIA, DEDOTTO)
- Dove: `app/ui/dom.js:35-39` (`ordina`), `app/ui/tastiera.js:108`.
- Scenario: per spostare in su il blocco B, `ordina` esegue `insertBefore(B, A)` e così sposta proprio il nodo che ha il fuoco. Il fuoco va a `body` e si perde il gruppo di digitazione. Con Alt+Giù invece si sposta A e il fuoco resta. Il commento di `ordina` ("non toglie fuoco/cursore") non è vero in questo caso, e il README dice che lo spostamento funziona "anche dentro un campo".
- Correzione: in `ordina`, se il nodo contiene `document.activeElement`, spostare gli altri nodi; oppure salvare e ripristinare la selezione in `spostaBloccoAnnunciando`.

## 7. Trascinamento: un drag "fantasma" può partire senza tasto premuto (MEDIA, DEDOTTO)
- Dove: `app/ui/trascinamento.js:89-107`, `app/ui/navigazione.js:461-476`.
- Scenario: la cattura del puntatore parte solo oltre la soglia di 5-6 px e i listener stanno solo sul contenitore. Premi sulla maniglia o sulla riga vicino al bordo, esci e rilascia fuori: `drag` resta vivo. Quando il mouse torna, parte il trascinamento senza tasto premuto, e il `pointerup` successivo sposta il blocco o la lezione. Un nuovo `pointerdown` sovrascrive `drag` senza chiamare `fine()`: il fantasma resta a schermo e restano attivi rAF e il listener di Esc.
- Correzione: `setPointerCapture` già al `pointerdown`, `fine(false)` prima di creare un nuovo `drag`, ignorare i `pointermove` con `e.buttons === 0`.

## 8. Impostazioni che non cambiano nulla o quasi (MEDIA, VERIFICATO con grep)
- `video.url`: nessun renderer lo legge (`app/ui/anteprima.js:29-39`, `app/ui/blocchi/video.js`). Eppure il pannello dice "Indirizzo web del video", il registro "Sorgente del video" (`core/tipi-blocco.js:173`) e il README del nucleo parla di "title dell'iframe/video", ma un iframe non c'è.
- `immagini.proporzione` del tema non vale per Immagine e testo: la proporzione è fissa a 4/3 (`app/stile/blocchi.css:26`), mentre l'aiuto (`pannello-tema.js:31`) dice "Vale per le immagini che non hanno una forma scelta nel blocco".
- `pulsanti.raggio`/`pulsanti.stile`: l'unico `.btn-tema` di una lezione vera è "Riprova" del quiz in anteprima, nascosto finché non si risponde. Scelte del quiz, linguette e "Gira la carta" usano i token fissi `--r-m`.
- `--tema-immagine-proporzione` e `data-tema-pulsanti` vengono prodotti ma nessun CSS li legge.
- Correzione: usare `proporzioneImmagine` anche in immagine e testo; applicare `--tema-pulsante-*` a scelte e linguette; togliere variabili e attributi non usati; dire nel pannello che l'indirizzo del video non è usato nella demo, oppure mostrarlo sulla locandina.

## 9. Annulla del pannello Tema inefficace al limite della cronologia (MEDIA, VERIFICATO)
- Dove: `app/ui/pannello-tema.js:45-51`, `core/cronologia.js:29-31`.
- Scenario: con la pila piena, `passi` resta fermo dopo ogni nuovo passo (verificato: 5 → 5 con limite 5). Il pannello conta i passi come differenza e quindi non registra la modifica: risponde "Non c'è niente da annullare in questa finestra".
- Correzione: aggiungere a `info()` un contatore che cresce sempre (o l'id dell'ultimo passo).

## 10. importa(): tema condiviso con il chiamante e non normalizzato (MEDIA, VERIFICATO e DEDOTTO)
- Dove: `core/stato.js:164-167`.
- Il tema importato è lo stesso oggetto del JSON: se chi chiama lo modifica dopo, cambia lo stato senza passare dalla cronologia (VERIFICATO). Un colore `#ABC` resta `#ABC` (VERIFICATO). Un `<input type=color>` non accetta questo formato e mostra `#000000` (`pannello-tema.js:111`, DEDOTTO). Anche le chiavi extra di corso, capitoli e lezioni restano.
- Correzione: ricostruire il tema dai soli percorsi di `OPZIONI_TEMA`, con `normalizzaColore`.

## 11. Il pannello svuota qualunque indirizzo che comincia con "data:" (MEDIA-BASSA, VERIFICATO leggendo)
- Dove: `app/ui/pannello-proprieta.js:128`.
- Scenario: scrivendo "data:" o incollando un data-URI vero (che il nucleo accetta, e che per il video è anche "riconosciuto"), il campo si svuota appena arriva al ":". Il carattere successivo sostituisce tutto il valore.
- Correzione: nascondere solo l'immagine segnaposto generata dal codice, non ogni `data:`.

## 12. Indirizzi di immagini e video non validati (MEDIA-BASSA, VERIFICATO)
- Dove: `core/tipi-blocco.js:19,173,180`.
- `src` e `url` accettano `javascript:` e qualsiasi altro schema. Oggi non fa danni (in `<img>` non viene eseguito e `url` non è usato), ma è un problema latente per il player, per un iframe o per l'esportazione SCORM. Inoltre un JSON importato può far caricare immagini da host esterni appena si apre la lezione.
- Correzione: un controllo come `linkValido` (`https:` e `data:image/` per le immagini, `http(s)` per i video), richiamato in `valoreValido`.

## 13. Passi di cronologia che non cambiano nulla (BASSA, VERIFICATO)
- Dove: `core/cronologia.js:26-27`.
- Scenario: un gruppo di digitazione che torna al valore di partenza (per esempio "/" scritto e poi cancellato, come nel comando "/") resta come passo. Ctrl+Z annuncia "Annullato: Modifica del blocco" e non cambia nulla.
- Correzione: alla fusione, se il campo del gruppo è tornato uguale a quello del passo precedente, togliere il passo.

## 14. navigazione.js è un piccolo monolite e il trascinamento è duplicato (BASSA-MEDIA, architettura)
- `app/ui/navigazione.js` (520 righe) mette insieme modello dell'albero, virtualizzazione, rinomina, menu, ricerca, trascinamento e cassetto con trappola del fuoco. Il trascinamento (`:385-476`) ripete quasi riga per riga `trascinamento.js` (soglia, fantasma, scorrimento ai bordi, Esc, `lostpointercapture`): infatti il bug 7 c'è due volte.
- Correzione: un solo modulo di trascinamento con callback; menu e cassetto in moduli separati.

## 15. Moduli dell'interfaccia legati da selettori DOM non documentati (BASSA, architettura)
- `trascinamento.js:31-34` aggiunge le maniglie in `.margine:empty` della pagina con un MutationObserver su tutto il sottoalbero, che scatta a ogni tasto.
- `pannello-proprieta.js:152` e `tastiera.js:82` cercano `.blocco[data-blocco-id]` in tutto il documento.
- `navigazione.js:480-504` osserva la classe di `.app` e clicca `.btn-indice` di intestazione.
- `main.js:38` chiude il cassetto su `.lezione-voce`.
- `anteprima.js:8` importa `TONI` dal modulo dei componenti di modifica.
- Correzione: la maniglia la crea `pagina.js` in `creaUnita`; aggiungere `ctx.bloccoEl(id)` e `ctx.indice.apri()/chiudi()`; spostare `TONI` in un modulo neutro.

## 16. window.__builder sempre esposto e moduli senza smontaggio (BASSA)
- `app/main.js:90` espone il builder completo anche fuori dai test.
- `montaPannello` (keydown e dblclick su `document`), `montaNavigazione` (ResizeObserver, MutationObserver, pointerdown su `document`) e `barra-formattazione` (selectionchange, scroll, resize) non restituiscono uno `smonta()`. In un'integrazione che monta e smonta (Dioxus), i listener si duplicano e si accumulano.
- Correzione: `if (params.has('debug'))`; ogni `monta…` restituisce `smonta()`.

## 17. Nessun salvataggio né avviso prima di perdere il lavoro (BASSA per uno spike)
- Ricaricare o chiudere la scheda cancella il corso senza avviso. `esporta`/`importa` esistono solo nel nucleo.
- Il modello Introduzione (`core/modelli.js:20`) fa scrivere al formatore "Il tuo avanzamento viene salvato automaticamente": è una promessa sul player che nessuno ha verificato.
- Correzione: `beforeunload` quando ci sono passi in cronologia, oppure `localStorage` di `esporta()`.

## 18. Copertura dei test
I 142 test coprono solo il nucleo e `libreria-ricerca.js`. Per l'interfaccia non ci sono test automatici: gli script CDP in `prove/collaudo` e `prove/accessibilita` non fanno parte di `node --test`. Il test "ogni opzione ha effetto reale" controlla solo l'uscita di `temaToCssVars`, non che il CSS la usi: per questo non ha visto il punto 8.

Cinque test senza DOM che darebbero più valore:
1. **Contratto tema-CSS**: ogni `--tema-*` e `data-tema-*` prodotto compare in `app/stile/*.css`, e viceversa. Avrebbe trovato il punto 8.
2. **Contratto pannello-renderer**: per ogni campo di `campiPannello(tipo)`, il sorgente di `anteprima.js` (RENDER[tipo]) o del componente di modifica legge `b.<campo>`, salvo eccezioni dichiarate. Avrebbe trovato `video.url`.
3. **Fuzz di importa**: JSON alterati (chiavi in più, tipi sbagliati, `__proto__`/`constructor`), poi tutti i comandi: mai un'eccezione, ed esportare dopo l'importazione dà sempre lo stesso risultato. Avrebbe trovato il punto 1.
4. **ordina() con contenitore finto** (array che registra `insertBefore`/`remove`): in ogni permutazione di un solo passo il nodo attivo non viene mai spostato. Avrebbe trovato il punto 6.
5. **Proprietà della cronologia**: dopo una sequenza casuale di comandi, annullare tutto riporta allo stato iniziale; con un limite N il contatore cresce comunque; nessun passo uguale al precedente; `finestraMs` divide la digitazione. Avrebbe trovato i punti 4, 9 e 13.

Non controllati: CSS di layout (`interfaccia.css`, `navigazione.css`, `pannelli.css`) oltre ai token del tema, le cartelle `direzioni/` e gli script CDP. I punti DEDOTTI 2, 3, 6 e 7 vanno confermati nel browser, Safari e Firefox compresi.

---

## Ripetizione dopo le correzioni

Dopo il testo originale (non modificato). `node --test prove/`: **171/171 verdi** (erano 142; 15 test nuovi in `prove/robustezza.test.mjs`, 14 in `prove/salvataggio.test.mjs`). Il browser vero (Chrome headless via CDP, eventi reali di tastiera e mouse, screenshot guardati) e usato per i punti DEDOTTI: script `prove/collaudo/r-fix-1..6.mjs` (47 controlli, tutti PASS), `r-nav-a/b.mjs` (50) e `r-salva-1..3.mjs` (48), piu gli script del collaudo e dell'accessibilita rieseguiti. Il test per mutazione (rinominare `var(--tema-immagine-proporzione)` nel CSS) fa fallire 2 test del contratto tema-CSS.

| N. | Esito | Evidenza |
|---|---|---|
| 1 | **corretto** | `importa()` rifiuta le chiavi non dichiarate (blocchi, voci, corso, capitoli, lezioni, anche `__proto__`) e e tutto-o-niente; `esegui` calcola la selezione prima di assegnare. Test `importa(): file alterati` (chiavi in piu, `voci:"xx"`, fuzz, stato invariato dopo il rifiuto, nessuna eccezione dai comandi dopo l'import). Anche in browser: file `.json` ostile in "Apri copia" rifiutato con messaggio e stato invariato (`r-salva-2.mjs`). |
| 2 | **corretto** (browser) | Una sola regola di conteggio in `testo-dom.js` (`offsetDa`/`puntoDa`, stessa visita di `leggiTesto`); dopo l'incolla il DOM e riscritto senza `<div>`. Incolla di 3 righe: nessun `<div>/<p>`, valore con 3 a capo giusti; Ctrl+B sulla terza riga mette in grassetto "terza" (anche con DOM sporco da `<div>`). |
| 3 | **corretto** (browser) | `data-campo` su ogni campo; `identifica()` lo legge. Avviso con titolo = testo ("Nota"): Ctrl+B nel titolo non tocca il testo. |
| 4 | **corretto** | `creaBuilder({ finestraMs: 1500 })` in `main.js`. Browser: scrivo "uno due tre", pausa 1,8 s, " quattro", Ctrl+Z toglie solo " quattro"; il secondo Ctrl+Z toglie il resto. Test `finestra di raggruppamento`. |
| 5 | **corretto** (browser) | `ctx.annuncia` lega "Annulla" a `passoId`; il messaggio si chiude alla prima modifica successiva. Elimino un blocco, scrivo in un altro: il messaggio sparisce, il blocco eliminato non torna e la digitazione non viene annullata. |
| 6 | **corretto** (browser) | `ordina()` non sposta mai il nodo con il fuoco. Alt+Su da cornice e da campo: il fuoco resta, il cursore resta all'offset (`e7.mjs`, `e8.mjs`, `r-nav-b.mjs`). |
| 7 | **corretto** (browser, in parte) | Un solo motore `trascinamento-puntatore.js`: cattura al `pointerdown`, chiusura del drag precedente, `buttons===0` chiude. Provato con eventi reali (`r-nav-a.mjs` 28 controlli, `r-nav-b.mjs` 22). **Non** provata la cattura vera fuori finestra: CDP non la conferma; il motore ascolta anche il documento. |
| 8 | **corretto** | `video.url` e usato: host sulla locandina e link «Apri il video» (`rel="noopener noreferrer"`, solo http/https) in foglio e anteprima (screenshot guardato); le proporzioni del tema valgono per immagine-testo (1:1 e 16:9 misurati); il raggio dei pulsanti vale per risposte del quiz, schede e fisarmonica a riquadri e carte (0 px / 40 px misurati); stile pieno/contorno si vede dove ci sono pulsanti del tema e il pannello Tema lo dichiara con un campione; `data-tema-pulsanti` rimosso, `--tema-immagine-proporzione` letta dal CSS. |
| 9 | **corretto** | `info().passoId` stabile. Test `limite cronologia e annulla del tema` (limite 5: il contatore cresce, il tema annulla). In browser il pannello Tema conta i passi per id. |
| 10 | **corretto** | `importa()` copia (`structuredClone`) e normalizza il tema (`normalizzaTema`: colori `#ABC` -> `#aabbcc`, preset valido). Test `tema importato copiato`. |
| 11 | **corretto** (browser) | Si nasconde solo il segnaposto (`eSegnaposto`). Digitando "data:image/png" il campo resta com'e; `;base64,AAAA` -> il nucleo accetta il data-URI. |
| 12 | **corretto** (browser) | `indirizzoAmmesso()` in `tipi-blocco.js`, usato da `valoreValido`, `modificaCampo`, `importa`. `javascript:` nel campo video: non arriva al nucleo, avviso accanto al campo («Indirizzo non ammesso: usa http o https»), screenshot guardato. Limite: un `data:image/...` enorme resta ammesso. |
| 13 | **non corretto** | Passi di cronologia che non cambiano nulla: resta (bassa). |
| 14 | **corretto** | `navigazione.js` 520 -> 342 righe + `navigazione-modello.js`, `-menu.js`, `-cassetto.js`, `-trascinamento.js`; un solo `trascinamento-puntatore.js` per blocchi e indice. Collaudo: `b2.mjs` 16/16, `b5.mjs` 22/22. |
| 15 | **corretto in parte** | Fatti: `ctx.bloccoEl(id)`, `ctx.indice.apri()/chiudi()/aperto()`, `TONI` in `toni.js`. **Non fatto**: le maniglie dei blocchi create da un MutationObserver in `trascinamento.js` (`.margine:empty`). |
| 16 | **non corretto** | `window.__builder` resta sempre esposto (gli script di prova lo usano) e i moduli non hanno `smonta()`. |
| 17 | **corretto** | Salvataggio locale reale (`salvataggio-locale.js`): `localStorage` con debounce 500 ms, ripristino, indicatore vero, `beforeunload` solo se non salvato, dichiarazione che non e un server ne un pacchetto SCORM, esporta/apri copia, "Ricomincia da capo" annullabile. 30 + 11 + 7 controlli nel browser (`r-salva-1..3.mjs`), 14 test della logica pura. Frase del modello Introduzione cambiata ("Il corso ricorda a che punto sei arrivato."). |
| 18 | **corretto in parte** | Dei 5 test proposti sono scritti: contratto tema-CSS e contratto pannello-renderer (analisi del testo dei file: ogni variabile CSS e attributo `data-*` prodotto e letto da una regola, ogni campo del pannello e letto dal renderer, nessuna `--tema-*` inventata nel CSS), fuzz di `importa` (chiavi in piu, tipi sbagliati, `__proto__`: mai eccezioni, stato invariato) e le proprieta della cronologia (finestra, contatore a pila piena, limite con tema; non la sequenza casuale "annulla tutto"). Non scritto: `ordina()` con contenitore finto (coperto nel browser: `e7.mjs`, `e8.mjs`). Aggiunti anche: tema importato copiato e normalizzato. L'interfaccia continua a non avere test in `node --test`: gli script CDP restano a parte. |
