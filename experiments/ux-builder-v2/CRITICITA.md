# Criticità residue

Elenco di ciò che **non funziona ancora, funziona in parte o non è stato provato**, in ordine di gravità. Fonti: `docs/COLLAUDO.md`, `docs/ACCESSIBILITA.md`, `docs/REVISIONE.md` (ognuno con la sua "ripetizione dopo le correzioni") e `docs/REVISIONE-FINALE.md`. Le gravità sono mie, per un'eventuale valutazione con persone vere: sono giudizi, non misure.

**Attenzione al momento della lettura.** Questo elenco descrive il codice del commit `afc1e25`, quello che la revisione finale ha letto. Mentre scrivevo, nell'albero di lavoro (non ancora in un commit) altri agenti stavano correggendo i punti 1, 2, 3, 13 e 14 di questa tabella (`app/ui/salvataggio-locale.js`, `core/cronologia.js`, `app/ui/testo-dom.js`, `core/tipi-blocco.js`): `node --test prove/` dà ora 174 test su 174 (robustezza 18, prima 15). **Io non ho riprovato quelle correzioni nel browser e non le ho riviste**: finché non sono verificate, valgono come "non corretto". `git diff` mostra lo stato reale.

**Prima di tutto:** nessuna persona reale ha provato il prototipo. I numeri (clic, tempi, contrasti, 171 test su 171) dicono che le operazioni si fanno e che il codice regge i casi previsti. **Non dicono che un formatore le capisca.**

## Gravità alta: si perde lavoro o si inganna chi valuta

| # | Cosa | Dove | Stato |
|---|---|---|---|
| 1 | **Un salvataggio che non si riesce a ripristinare viene cancellato alla prima modifica.** Se in `localStorage` c'è una copia che `importa()` rifiuta (JSON rovinato, versione più recente, o un corso reso non valido dalla validazione più severa), compare "Non ho potuto ripristinare…" per 7 secondi; alla prima modifica il salvataggio automatico parte comunque e sovrascrive la copia | `app/ui/salvataggio-locale.js:59-75` | **Non corretto.** Riprodotto 3 casi su 3 (`docs/REVISIONE-FINALE.md`, punto 1). Correzione proposta: tenere il testo grezzo in una chiave `:scartato` prima di scrivere, o non salvare finché l'utente non sceglie "Apri copia" o "Ricomincia". Circa 15 righe |
| 2 | **Con due schede aperte, l'ultima che scrive cancella il lavoro dell'altra, senza avviso.** Nessun ascolto dell'evento `storage` | `app/ui/salvataggio-locale.js:69-75` | **Non corretto.** Riprodotto (punto 2 della revisione finale). Finché non si corregge: **usare una sola scheda** ed esportare una copia |

## Gravità media: l'esperienza o la comprensione ne risentono

| # | Cosa | Stato |
|---|---|---|
| 3 | **Ctrl+Z cancella tutto il testo scritto di fila.** Il gruppo di annullamento si allunga finché fra due tasti passano meno di 1,5 s: 80 caratteri scritti senza pause tornano vuoti con un solo Ctrl+Z (`core/cronologia.js:28`, `app/main.js:27`) | **Non corretto.** La revisione finale cambia l'esito del punto 4 di `REVISIONE.md` da "corretto" a **"in parte"** (la pausa di 1,8 s funziona, la digitazione continua no). Correzione proposta: limite di 4 s sul gruppo |
| 4 | **Il passaggio da "pagina vuota" a "modello" su una pagina già piena si raggiunge solo con "/"** (D-11 del collaudo). Chi non conosce il comando non trova i modelli dopo il primo blocco | **Non corretto** |
| 5 | **A zoom 200% la pagina vuota non mostra "Parti da zero" senza scorrere** (D-7). Con 200% (finestra 683x384 o 720x450) la porta principale resta sotto la piega | **Non corretto.**  Le schermate finali a 200% (13, 14) mostrano una lezione già piena, non la pagina vuota |
| 6 | **La barra del blocco copre il "+" sopra il blocco** (D-10) | **Non corretto.** Si raggiunge comunque il "+" sotto il blocco precedente |
| 7 | **Il campo del menu "/" ha ruolo `textbox` con attributi di `combobox`** (D14 di `ACCESSIBILITA.md`): un lettore di schermo può annunciarlo in modo incoerente | **Non corretto.** Mai provato con un lettore di schermo vero |
| 8 | **Il titolo della lezione in modifica è un campo di testo, non un titolo h1** (D12): chi naviga per titoli non lo trova | **Corretto in parte** (il blocco Titolo ha ora un nome; il titolo della lezione no). In anteprima c'è |
| 9 | **"Stile dei pulsanti" non cambia quasi nulla** nella lezione di prova: si vede su "Riprova" del quiz in anteprima (nascosto finché non si risponde). Il pannello lo dice onestamente; la riga B7 di `COLLAUDO.md` ("si vedono in anteprima") esagera | **Non corretto** (revisione finale, punto 5). Soluzione: applicare lo stile a un pulsante sempre visibile, o togliere l'opzione dalla demo |
| 10 | **Avviso di trasformazione impreciso** (D-9): il testo dice "Potrebbe perdere: ..." senza calcolare le perdite sul blocco vero | **Corretto in parte** |
| 11 | **Dopo la seconda Esc il fuoco va sull'area del contenuto, ma Freccia giù, Invio e Canc non fanno nulla finché nessun blocco è scelto** (D-6) | **Corretto in parte** |
| 12 | **Carta e video: due segnali per lo stesso stato** (`aria-pressed` e nome che cambia) (D16): un lettore di schermo potrebbe leggere due volte | **Corretto in parte**: non toccati |

## Gravità bassa: rifiniture e debito di codice

| # | Cosa | Stato |
|---|---|---|
| 13 | Incollare un testo che finisce con un a capo aggiunge una riga vuota (`app/ui/testo-dom.js:45-50`) | Non corretto (revisione finale, punto 4) |
| 14 | Il video accetta un indirizzo senza schema (`evil.com/x`) e non mostra nessun link; il messaggio dice "usa http o https". Non è un problema di sicurezza: l'URL assoluto serve per `infoVideo` (`core/tipi-blocco.js:35`) | Non corretto (punto 6) |
| 15 | "Apri copia", "Ricomincia" e il loro "Annulla" cancellano la cronologia: dopo l'"Annulla" del messaggio, Ctrl+Z non porta più alle modifiche precedenti; l'interfaccia non lo dice (`core/stato.js:176`) | Non corretto (punto 7) |
| 16 | Passi di cronologia che non cambiano nulla restano nella lista (punto 13 di `REVISIONE.md`, `core/cronologia.js:26`) | Non corretto |
| 17 | Le maniglie dei blocchi sono create da un MutationObserver su `.margine:empty` (punto 15 di `REVISIONE.md`, `app/ui/trascinamento.js:31-34`) | Corretto in parte: debito di codice, non difetto visibile |
| 18 | `window.__builder` resta sempre esposto (le prove lo usano) e i moduli non hanno `smonta()` (punto 16, `app/main.js:108`). Chi apre la console può modificare lo stato | Non corretto |
| 19 | L'interfaccia non ha test in `node --test`: sono script separati (47 in `prove/collaudo/`, 32 in `prove/accessibilita/`), da lanciare a mano con Chrome (punto 18) | Corretto in parte (contratto tema-CSS e pannello-renderer ora sono test) |
| 20 | I limiti del prodotto non sono applicati: titoli di 5000 e paragrafi di 200000 caratteri sono accettati (il prodotto ha 255 e 5000). Un `data:image/...` enorme è accettato | Dichiarato; da risolvere solo nell'integrazione |
| 21 | Il salvataggio ha un limite di circa 5 MB per browser, una sola copia, e non conserva la cronologia di annullamento | Dichiarato |
| 22 | Non si può trascinare un blocco in un'altra lezione né duplicare un capitolo | Dichiarato |

## Cosa non è stato provato (e non si può dire che funzioni)

| Area | Cosa manca |
|---|---|
| Lettori di schermo | VoiceOver, NVDA, JAWS: nessuna prova. L'albero di accessibilità è stato letto con gli strumenti di Chrome, ma **nessun annuncio vocale è stato ascoltato** |
| Browser | Solo Chrome (headless, su Mac). **Safari, Firefox, Edge** non provati. `contenteditable` e selezione sono le zone più sensibili alle differenze |
| Tocco | Nessun evento touch reale. Il trascinamento con il dito non è provato; la cattura del puntatore fuori dalla finestra non è confermabile con i miei strumenti |
| Zoom reale | Provato solo con una finestra più piccola (`Emulation.setDeviceMetricsOverride`), non con Cmd +/- né con il testo ingrandito dal sistema |
| Editor di testo per tastiere asiatiche (IME) | Mai provato |
| Tastiere | La mappatura Ctrl su Windows/Linux non è verificata |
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
