# Criticità residue

Elenco di ciò che **non funziona ancora, funziona in parte o non è stato provato**, in ordine di gravità. Fonti: `docs/COLLAUDO.md`, `docs/ACCESSIBILITA.md`, `docs/REVISIONE.md` (ognuno con la sua "ripetizione dopo le correzioni") e `docs/REVISIONE-FINALE.md`. Le gravità sono mie, per un'eventuale valutazione con persone vere: sono giudizi, non misure.

Questo elenco descrive il codice del commit `6e6ec4f` (l'ultimo): `node --test prove/` dà 182 test su 182 e le correzioni della revisione finale sono state riprovate nel browser con eventi reali (`docs/REVISIONE-FINALE.md`, sezione "Ripetizione dopo le correzioni"). Le righe 1, 2, 3, 13, 14 e 15 sono quindi **chiuse**, con i limiti scritti accanto. Quanto è stato corretto resta in elenco per non perdere la storia.

**Prima di tutto:** nessuna persona reale ha provato il prototipo. I numeri (clic, tempi, contrasti, 182 test su 182) dicono che le operazioni si fanno e che il codice regge i casi previsti. **Non dicono che un formatore le capisca.**

## Gravità alta: si perde lavoro o si inganna chi valuta

Nessun difetto aperto di questo tipo. I due che c'erano (righe 1 e 2) sono chiusi:

| # | Cosa | Dove | Stato |
|---|---|---|---|
| 1 | Un salvataggio che non si riesce a ripristinare (JSON rovinato, versione più recente, corso non valido) veniva cancellato alla prima modifica | `app/ui/salvataggio-locale.js`, `salvataggio-logica.js` | **Corretto.** Prima di scrivere si tiene una copia identica in `scormcraft-ux-v2:corso:v1-non-ripristinato`; il messaggio dice "ne ho tenuto una copia, puoi scaricarla" con il pulsante "Scarica la copia" (anche nella finestra Salvataggio). Se la copia non si può tenere (spazio pieno, memoria illeggibile) il salvataggio automatico resta fermo e il salvato non si tocca. Provato nei 3 casi (`r-rf-1.mjs`). **Resta aperto:** vedi riga 23 |
| 2 | Con due schede aperte l'ultima che scriveva cancellava il lavoro dell'altra, senza avviso | `app/ui/salvataggio-locale.js` | **Corretto.** Ascolto dell'evento `storage`: la scheda che non ha salvato per ultima smette di salvare, mostra "Salvataggio fermo" e un avviso con "Ricarica"; nella finestra Salvataggio c'è anche "Continua qui e sovrascrivi" (dice cosa si perde). Provato con due schede vere nello stesso Chrome (`r-rf-1.mjs`). Non provato con due browser diversi (la memoria è comunque separata) |

## Gravità media: l'esperienza o la comprensione ne risentono

| # | Cosa | Stato |
|---|---|---|
| 3 | Ctrl+Z cancellava tutto il testo scritto di fila | **Corretto.** Un gruppo di digitazione si chiude dopo una pausa di 1,5 s **o** dopo 4 s dal primo tasto (`durataMaxMs`). Provato con 82 caratteri in 12 s senza pause: 4 passi, un Ctrl+Z toglie solo l'ultimo pezzo (`r-rf-2.mjs`). Chi scrive di continuo perde comunque fino a 4 s di testo per ogni Ctrl+Z |
| 4 | **Il passaggio da "pagina vuota" a "modello" su una pagina già piena si raggiunge solo con "/"** (D-11 del collaudo). Chi non conosce il comando non trova i modelli dopo il primo blocco | **Non corretto.** Riprovato: da "/" → "modello" la finestra chiede "Aggiungi in fondo" o "Sostituisci" |
| 5 | **A zoom 200% la pagina vuota non mostra "Aggiungi blocco" senza scorrere** (D-7). Con 200% (finestra 683x384 o 720x450) il pulsante principale resta sotto la piega (con la pagina vuota nuova: titolo, primo paragrafo e pulsanti; non riprovato dopo la rifinitura) | **Non corretto.**  Le schermate finali a 200% (13, 14) mostrano una lezione già piena, non la pagina vuota |
| 6 | **La barra del blocco copre il "+" sopra il blocco** (D-10) | **Non corretto.** Rivisto nel percorso di prova: con un blocco scelto, il "+" tra lui e il precedente è sotto la barra (il puntatore colpisce la barra). Si raggiunge comunque il "+" sotto il blocco precedente |
| 7 | **Il campo del menu "/" ha ruolo `textbox` con attributi di `combobox`** (D14 di `ACCESSIBILITA.md`): un lettore di schermo può annunciarlo in modo incoerente | **Non corretto.** Mai provato con un lettore di schermo vero |
| 8 | **Il titolo della lezione in modifica è un campo di testo, non un titolo h1** (D12): chi naviga per titoli non lo trova | **Corretto in parte** (il blocco Titolo ha ora un nome; il titolo della lezione no). In anteprima c'è |
| 9 | **"Stile dei pulsanti" non cambia quasi nulla** nella lezione di prova: si vede su "Riprova" del quiz in anteprima (nascosto finché non si risponde) e sui pulsanti del campione nel pannello Tema | **Dichiarato, non esteso** (revisione finale, punto 5). Il pannello dice dove si vede e che non cambia nient'altro; l'opzione resta poco utile. La riga B7 di `COLLAUDO.md` ("si vedono in anteprima") esagerava: vale la nota in fondo a quel documento. Soluzione vera: applicare lo stile a un pulsante sempre visibile, o togliere l'opzione |
| 10 | **Avviso di trasformazione impreciso** (D-9): il testo dice "Potrebbe perdere: ..." senza calcolare le perdite sul blocco vero | **Corretto in parte** |
| 11 | **Dopo la seconda Esc il fuoco va sull'area del contenuto, ma Freccia giù, Invio e Canc non fanno nulla finché nessun blocco è scelto** (D-6) | **Corretto in parte** |
| 12 | **Carta e video: due segnali per lo stesso stato** (`aria-pressed` e nome che cambia) (D16): un lettore di schermo potrebbe leggere due volte | **Corretto in parte**: non toccati |
| 23 | **La copia di un salvataggio non ripristinabile è una sola e si sovrascrive.** Se a un caricamento successivo la memoria contiene di nuovo un salvataggio non ripristinabile (per esempio scritto da un'altra versione dell'app), la copia tenuta è sostituita da quella nuova; non c'è un pulsante per eliminarla; l'avviso con "Scarica la copia" resta 20 s (il pulsante si ritrova poi nella finestra Salvataggio) | **Aperto**, dichiarato (`docs/REVISIONE-FINALE.md`, punto 1) |
| 24 | **Un video con indirizzo senza `http`/`https` (per esempio un percorso relativo) ora è rifiutato** dal pannello e dall'importazione, coerente con il messaggio "usa http o https". Un salvataggio o un file `.json` che ne contiene uno **non si importa più**: finisce nella copia tenuta (riga 23) | **Dichiarato** (effetto della correzione del punto 6) |

## Gravità bassa: rifiniture e debito di codice

| # | Cosa | Stato |
|---|---|---|
| 13 | Incollare un testo che finisce con un a capo aggiungeva una riga vuota (`app/ui/testo-dom.js`) | **Corretto** (punto 4 della revisione finale). Con eventi reali: "ab" + incolla "X\n" + "#" dà `abX\n#`; con "X\n\n", CRLF e Maiusc+Invio idem. L'incolla è simulato con un `ClipboardEvent`, non con gli appunti di sistema |
| 14 | Il video accettava un indirizzo senza schema (`evil.com/x`) e non mostrava nessun link, mentre il messaggio diceva "usa http o https" (`core/tipi-blocco.js`) | **Corretto** (punto 6): ora è rifiutato nel pannello (avviso, `aria-invalid`, il valore non arriva al nucleo). Effetto collaterale: riga 24 |
| 15 | "Apri copia", "Ricomincia" e il loro "Annulla" azzerano la cronologia (`core/stato.js`): dopo l'"Annulla" del messaggio, Ctrl+Z non porta più alle modifiche precedenti | **Dichiarato, non cambiato** (punto 7): lo dicono la conferma di "Ricomincia da capo", i messaggi dopo "Ricomincia" e "Apri copia" ("I passi di annulla (Ctrl+Z) di prima non ci sono più") e la finestra Salvataggio |
| 16 | Passi di cronologia che non cambiano nulla restano nella lista (punto 13 di `REVISIONE.md`, `core/cronologia.js:26`) | Non corretto |
| 17 | Le maniglie dei blocchi sono create da un MutationObserver su `.margine:empty` (punto 15 di `REVISIONE.md`, `app/ui/trascinamento.js:31-34`) | Corretto in parte: debito di codice, non difetto visibile |
| 18 | `window.__builder` resta sempre esposto (le prove lo usano) e i moduli non hanno `smonta()` (punto 16, `app/main.js:108`). Chi apre la console può modificare lo stato | Non corretto |
| 19 | L'interfaccia non ha test in `node --test`: sono script separati (50 file in `prove/collaudo/`, 32 in `prove/accessibilita/`, compresi gli script di supporto), da lanciare a mano con Chrome (punto 18) | Corretto in parte (contratto tema-CSS e pannello-renderer ora sono test) |
| 20 | I limiti del prodotto non sono applicati: titoli di 5000 e paragrafi di 200000 caratteri sono accettati (il prodotto ha 255 e 5000). Un `data:image/...` enorme è accettato | Dichiarato; da risolvere solo nell'integrazione |
| 21 | Il salvataggio ha un limite di circa 5 MB per browser, una sola copia più, in caso di necessità, quella del salvataggio non ripristinabile (riga 23), e non conserva la cronologia di annullamento | Dichiarato |
| 22 | Non si può trascinare un blocco in un'altra lezione né duplicare un capitolo | Dichiarato |

## Rifinitura quiz e pagina vuota: limiti nuovi (aperti)

| # | Cosa | Stato |
|---|---|---|
| 26 | Il menu "Trasforma in" della barra del blocco (`app/ui/barra-blocco.js`) ha ancora codice proprio: niente Inizio/Fine né ricerca per iniziale, e il listener "clic fuori" resta se il blocco viene deselezionato a menu aperto | **Non corretto.** Debito di codice, non difetto visibile; si risolve passando a `creaMenuAzioni` |
| 27 | Il "/" scritto come primo carattere del paragrafo segnaposto della pagina vuota viene inserito nel blocco nuovo con un `setTimeout` (`app/ui/pagina.js`): se si battono altri tasti subito dopo (per esempio "/i" molto in fretta) l'ordine potrebbe invertirsi | **Non corretto, non riprodotto** con eventi reali (A11 di `r-quiz-1.mjs` passa) |
| 28 | Il messaggio di stato sta in basso a sinistra sopra i comandi dell'indice con un'altezza fissa (`--indice-piede: 96px`): se i comandi in fondo all'indice crescono (un pulsante in più, testo ingrandito) il messaggio ne copre una parte. Sotto 900 px sta in alto e può coprire il titolo della lezione se ha il fuoco (mitigato da `scroll-padding-top`, non eliminato) | **Dichiarato** |
| 29 | Le altezze delle righe dell'indice si calcolano con il canvas (margine 6%, 20 px riservati al conteggio): una lezione corrente in grassetto non è misurata in grassetto, e da "Capitolo 20" (conteggi a due cifre) i titoli a ridosso del limite vanno su due righe anche se ci starebbero in una | **Dichiarato** (nessun testo si perde: al massimo una riga in più) |
| 30 | Nel quiz ogni riga dice "Risposta corretta", anche accanto al cerchio vuoto (il nome accessibile è costante, lo stato è in `aria-checked`): a colpo d'occhio si potrebbe leggere come "è la corretta". Il cerchio pieno con la spunta e il grassetto la distinguono | **Dichiarato.** Non provato con persone né con un lettore di schermo |
| 31 | Il "..." dell'indice (`navigazione.js`) non usa `bottoneAzioni`: le sue voci non hanno lo stato "non disponibile" (rispondono "Nessun cambiamento") | **Non corretto** |
| 32 | `normalizza` esiste in `menu-azioni-logica.js` e in `navigazione-modello.js`; l'icona `altro` in `icone.js` e in `iconaLocale` di `navigazione.js` | **Non corretto** (duplicati piccoli) |
| 33 | Delle prove `prove/collaudo/` rilanciate dopo la rifinitura, `a` (A3, campo "video campo 2"), `f` e `g` (pannello proprietà, "Proporzioni") falliscono **anche sul codice precedente**: sono difetti dello script o preesistenti, non della rifinitura. Il solo `r-quiz-1.mjs` è nuovo | **Dichiarato** |
| 34 | Attivando una voce non disponibile del menu "..." (per esempio "Elimina" con 2 risposte) non parte nessun annuncio: il motivo è nel nome accessibile della voce ("Servono almeno 2 risposte"), ma chi preme Invio non sente una conferma. Il menu si chiude anche se si scorre la pagina mentre è aperto (voluto: è posizionato sul pulsante), quindi un "..." aperto con Invio durante lo scorrimento animato causato dal fuoco può richiudersi | **Dichiarato** |


## Cosa non è stato provato (e non si può dire che funzioni)

| Area | Cosa manca |
|---|---|
| Lettori di schermo | VoiceOver, NVDA, JAWS: nessuna prova. L'albero di accessibilità è stato letto con gli strumenti di Chrome, ma **nessun annuncio vocale è stato ascoltato** |
| Browser | Solo Chrome (headless, su Mac). **Safari, Firefox, Edge** non provati. `contenteditable` e selezione sono le zone più sensibili alle differenze |
| Tocco | Nessun evento touch reale. Il trascinamento con il dito non è provato; la cattura del puntatore fuori dalla finestra non è confermabile con i miei strumenti |
| Zoom reale | Provato solo con una finestra più piccola (`Emulation.setDeviceMetricsOverride`), non con Cmd +/- né con il testo ingrandito dal sistema |
| Editor di testo per tastiere asiatiche (IME) | Mai provato |
| Tastiere | La mappatura Ctrl su Windows/Linux non è verificata |
| Ricarica e salvataggio | La ricarica è stata fatta con una navigazione, non premendo Cmd+R o F5; la rilevazione di due schede con due schede dello stesso Chrome. Il ripristino da un salvataggio di una versione diversa dell'app non è provato oltre ai casi sintetici |
| Selettore colore nativo, `<select>` nativo, incolla dagli appunti di sistema | Non pilotabili: l'incolla è stato simulato con un evento |
| Prestazioni | Rendering software senza GPU: i tempi sono indicativi |
| Anteprima come corsista | Provata solo nelle parti toccate dagli scenari |
| Pacchetto SCORM, LMS, xAPI | Non esistono nel prototipo |
| Prodotto reale | Nessun codice Rust compilato o eseguito; i documenti `docs/FATTIBILITA-DIOXUS.md` e `docs/RIUSO-CORE.md` sono lettura del codice, non prove |
| **Persone vere** | **Nessuna prova di usabilità.** I punteggi del confronto (A 72, B 51, C 70) sono stime di un revisore su schermate statiche |

## Conformità all'accessibilità
Il prototipo **non è dichiarato conforme** a WCAG 2.2 AA. L'audit (`docs/ACCESSIBILITA.md`) ha trovato difetti, in buona parte corretti e ripetuti, ma la prova è stata fatta solo in Chrome e senza lettore di schermo: non basta per dire "conforme".

## Rischi dell'integrazione
Vedi `INTEGRAZIONE.md` (passi, rischi, come tornare indietro) e `docs/RIUSO-CORE.md` (modello dei dati, quiz come slide, schede senza mostrare livelli, rischio alto se si cambia lo schema).
