# Seconda iterazione: un editor di lezioni che si costruisce da zero

## Cos'è
Un prototipo che gira nel browser per rispondere a una domanda: **un formatore poco tecnico, abituato a Rise 360 o a Storyline, riesce a costruire una lezione completa partendo da una pagina bianca?**

Il primo spike (`../ux-articulate/`) dimostrava che si poteva *modificare* una lezione già pronta. Questo parte da zero: nuovo corso, nuovo capitolo, nuova lezione, primi blocchi, tema, modelli, salvataggio. Tutto in questa cartella: nessun file del prodotto è stato toccato, nulla è stato pubblicato, i dati sono inventati.

Tre direzioni grafiche sono state disegnate con gli stessi contenuti e confrontate (`docs/CONFRONTO-DIREZIONI.md`). Il prototipo funzionante usa la struttura della direzione A "Carta" con la pagina vuota e la libreria della direzione C "Atelier".

**Nessun utente reale ha provato il prototipo.** I numeri di questa cartella (clic, tempi, contrasti) dicono che le operazioni si fanno. Non dicono che una persona le capisca. Questa prova non è stata fatta.

## Come avviarlo (un comando)
Serve solo Python 3, che c'è già su macOS. Nessuna installazione, nessun accesso a internet.

```
cd experiments/ux-builder-v2 && ./avvia-builder.sh
```

Avvia un piccolo server in locale e apre `http://127.0.0.1:4175/app/index.html` nel browser. Ctrl+C lo spegne.

- Porta occupata: `PORTA=4180 ./avvia-builder.sh`
- Senza aprire il browser: `SENZA_BROWSER=1 ./avvia-builder.sh`
- Serve l'intera cartella `ux-builder-v2` (non solo `app/`): la pagina legge anche `core/`. Se la apri con doppio clic sul file `index.html` non parte.
- Provato anche su una porta libera con `curl` (pagina, `core/` e `main.js` rispondono 200) e poi spento.
- Il lavoro si salva da solo nella memoria di questo browser: riaprendo la pagina riparti da dove eri. Per ripartire da zero: finestra "Salvataggio" > "Ricomincia da capo", oppure aggiungi `?senzasalvataggio` all'indirizzo. `?demo` apre un corso d'esempio già pieno e non salva.

## Percorso di prova di 5 minuti
Finestra del browser larga almeno 1366 px. Il primo accesso mostra già un corso vuoto. Il percorso è stato eseguito passo per passo con mouse e tastiera veri (Chrome headless via CDP, sul codice del commit `6e6ec4f`) per controllare che i pulsanti e i testi qui sotto esistano davvero: l'esito, passo per passo, è nella sezione "Cosa è stato verificato nel percorso" sotto.

0. **Primo accesso: scrivi subito.** Aprendo la pagina il cursore è già nel titolo ("Lezione 1" selezionato): scrivi `Sicurezza al videoterminale`, premi Invio e scrivi la prima frase nel campo "Scrivi qui il testo...": il paragrafo nasce da solo alla prima lettera, senza clic. Sotto restano due pulsanti distinti, "Aggiungi blocco" e "Usa un modello". (Non serve eseguire questo passo per i successivi: le lezioni nuove si ottengono con "Nuova lezione".)
1. **Dai un nome al corso.** Nell'indice a sinistra fai doppio clic su "Nuovo corso", scrivi `Sicurezza al videoterminale` e premi Invio. (Per buttare via tutto e ricominciare in qualunque momento: clic sui tre puntini accanto al nome del corso e "Nuovo corso vuoto". C'è il messaggio "Annulla".)
2. **Nuova lezione con un modello.** Clic su "Nuova lezione" sotto "Capitolo 1". Il titolo della pagina è già selezionato: scrivi `Benvenuto`. Poi clic su "Usa un modello" e clic su "Introduzione". La lezione si riempie di 8 blocchi d'esempio in un colpo solo (titolo, immagine, paragrafo, titolo, elenco, avviso, separatore, paragrafo). Gli altri modelli: Lezione teorica (8 blocchi), Lezione con video (7), Caso pratico (6), Verifica finale (9). In una lezione già piena la finestra chiede "Aggiungi in fondo" o "Sostituisci" (ci si arriva solo scrivendo `/` in un paragrafo vuoto e poi `modello`). Clic sul pulsante Annulla (freccia indietro, in alto): l'intera lezione torna vuota con un solo passo.
3. **Nuova lezione da zero.** Torna a "Lezione 1" nell'indice. Clic su "Aggiungi blocco": si apre la libreria "Aggiungi un blocco", con ricerca, categorie e miniature. Clic su "Titolo" e scrivi `La postazione di lavoro`.
4. **Inserire altri blocchi dalla libreria.** Passa il mouse nello spazio tra due blocchi, o sotto l'ultimo: compare un "+" ("Aggiungi un blocco qui"). Se un blocco è selezionato, il "+" subito sopra di lui è coperto dalla barra del blocco: usa quello sotto il blocco precedente. Clic sul "+" e scegli "Paragrafo", scrivi una frase. Poi, sempre con "+": "Quiz", "Fisarmonica", "Schede", "Flashcard". Ogni blocco compare subito, pronto da scrivere. Il quiz nasce con 3 risposte e una già segnata come corretta (cerchio blu con la spunta). Ogni risposta ha il comando "Risposta corretta" (sempre scritto) e **un solo pulsante "..."** (compare quando il blocco è scelto) che apre il menu Duplica, Sposta su, Sposta giù, Elimina; da tastiera: Invio sul "...", frecce, Inizio/Fine, la lettera iniziale, Esc per chiudere. Le voci si aggiungono con "Aggiungi risposta" ("Aggiungi una sezione", "Aggiungi una scheda", "Aggiungi una carta" negli altri blocchi, che hanno lo stesso menu "..."). I comandi dell'**intero** blocco (duplica, sposta, elimina, "Trasforma in") restano nella barra sopra il blocco; le impostazioni del quiz nel pannello Proprietà. Dopo un'azione con "Annulla" il messaggio resta 7 secondi **in basso a sinistra, sopra i comandi dell'indice**: non copre più il foglio né il "+" (sotto i 900 px sta in alto, sotto la barra).
5. **Inserire dal comando "/".** Clic sul "+" in fondo alla pagina ("Aggiungi un blocco in fondo"), scegli "Paragrafo". Nel paragrafo vuoto scrivi `/`: si apre un menu con 13 voci (i 12 blocchi più "Modello"). Scrivi `flash` e premi Invio: il paragrafo diventa una Flashcard.
6. **Formattare un testo.** Nel paragrafo del passo 4 fai doppio clic su una parola: compare la barra con "B", "I" e "Link" (nomi per i lettori di schermo: Grassetto, Corsivo, Collegamento). Clic su "B": la parola diventa grassetto. (Da tastiera: Ctrl o Cmd + B, I, K.)
7. **Cambiare il tema.** Clic su "Tema" in alto. Clic su una tessera di "Colori" (Oceano, Foresta, Terracotta, Notte): colori della lezione e anteprima dal vivo cambiano subito, e la tessera dice "In uso". Sotto ci sono Testo, Spaziatura, Pulsanti, "Schede, fisarmonica e animazioni" e Immagini. Chiudi con la X ("Chiudi") o con Esc. Nota: il colore cambia nel foglio e nell'anteprima, non nell'interfaccia attorno (barra, indice), e la variabile CSS `--tema-primario` è sull'elemento del foglio, non su `:root`.
8. **Trascinare un blocco.** Passa il mouse su un blocco e afferra la maniglia a sei puntini a sinistra. Trascina: compare una linea con la scritta "Sposta qui" e un'etichetta col nome del blocco. Rilascia dove vuoi. Esc durante il trascinamento annulla (messaggio "Spostamento annullato: il blocco è rimasto dov'era"). Alternativa senza mouse: Alt+Su e Alt+Giù (anche dentro un campo), oppure i pulsanti freccia della barra del blocco.
9. **Annulla.** Clic sul pulsante Annulla in alto (o Ctrl/Cmd+Z con il fuoco fuori da un campo `<input>`): il blocco torna dov'era. Clic sulla freccia accanto ("Ripristina") per rifare lo spostamento. Scrivendo di continuo, un Ctrl+Z toglie al massimo gli ultimi 4 secondi di testo.
10. **Anteprima.** Clic su "Anteprima" e poi su "Smartphone": vedi la lezione come la vede chi la segue, in una cornice da telefono (390 px). Prova schede, fisarmonica, carte ("Gira la carta") e quiz. "Modifica" torna alla pagina.
11. **Ricarica la pagina** (Cmd+R o F5). Compare il messaggio "Ho ripristinato il tuo lavoro salvato in questo browser" e la lezione, il tema e i blocchi sono ancora lì. In alto l'indicatore dice "Salvato alle HH:MM". Se il salvataggio non si può ripristinare, il messaggio dice "ne ho tenuto una copia, puoi scaricarla" e c'è il pulsante "Scarica la copia". Se apri lo stesso corso in due schede, quella che non ha salvato per ultima si ferma e avvisa ("Ricarica" oppure, nella finestra Salvataggio, "Continua qui e sovrascrivi").

### Cosa è stato verificato nel percorso
Verificato **con eventi reali** di mouse e tastiera (CDP `Input.dispatchMouseEvent` / `dispatchKeyEvent`), Chrome headless su Mac, 1440x900, profilo nuovo, 25 + 9 controlli tutti superati:
- **Passi 1-11 eseguiti nell'ordine del testo**: doppio clic sul nome del corso e Invio; menu del corso "Nuovo corso vuoto" con "Annulla" del messaggio; "Nuova lezione" con titolo già selezionato; "Parti da un modello" > "Introduzione" (8 blocchi) e Annulla dal pulsante in un solo passo; "Parti da zero" > "Titolo"; il "+" tra i blocchi (compare al passaggio del mouse); Paragrafo, Quiz (3 risposte, 1 corretta), Fisarmonica, Schede, Flashcard dalla libreria; "/" con 13 voci e "flash" + Invio; doppio clic su una parola, barra B/I/Link, grassetto (anche Ctrl+B); tema con quattro preset provati, tutti applicati (variabile `--tema-primario` sul foglio e sul campione cambiata, `preset` salvato nel corso); trascinamento di un blocco con indicatore "Sposta qui" e Esc che annulla; Ctrl+Z, pulsanti Annulla e Ripristina; Anteprima > Smartphone (cornice di 390 px), seconda scheda, fisarmonica, "Gira la carta" e risposta del quiz; ricarica con messaggio di ripristino e indicatore "Salvato alle HH:MM".
- Anche verificati: duplica, sposta e elimina una risposta del quiz; "Aggiungi una risposta"; Alt+Su e Alt+Giù; modello su lezione già piena (via "/" > "Modello"): "Aggiungi in fondo", "Sostituisci", "Scegli un altro modello", Annulla; chiusura del Tema con la X e con Esc.
- **Non verificato con eventi reali**: la ricarica è una navigazione (non Cmd+R/F5 premuti); gli altri tre modelli (Lezione con video, Caso pratico, Verifica finale), le altre scorciatoie con Cmd (solo Ctrl), i pulsanti "Aggiungi una scheda/sezione/carta" cliccati, il rilascio del trascinamento fuori dalla finestra, il tocco, e tutto ciò che richiede Safari, Firefox, lettori di schermo, IME o gli appunti di sistema (l'incolla è simulato).
- **Chiarimento sul tema**: in una prova precedente "Foresta" sembrava non applicarsi. Non è un difetto dell'interfaccia: la variabile `--tema-primario` non è su `:root` né su `body` (lì resta il valore di riserva di Oceano, `#1d4ed8`), ma sull'elemento del foglio e su quello del campione nel pannello. Letta lì, "Foresta" dà `#166534` e il salvataggio ricorda `foresta`; provato con un clic vero a 1440x900, 1366x768 e 1024x600.

## Rifinitura del quiz e della pagina vuota (dopo il commit `4bd952c`)
Dove guardare, con `./avvia-builder.sh`:
- **Pagina vuota** (primo accesso): titolo già selezionato e sotto "Scrivi qui il testo..."; "Aggiungi blocco" e "Usa un modello" sono due pulsanti distinti. Le vecchie "porte" e i "tipi rapidi" non ci sono più.
- **Quiz e altre voci** (schede, fisarmonica, flashcard, elenco): un solo "..." per riga. Il codice è in `app/ui/menu-azioni.js` (+ `menu-azioni-logica.js`, senza DOM) ed è lo stesso menu dell'indice.
- **Messaggio "Annulla"**: in basso a sinistra sull'indice (non sul foglio).
- **Indice**: i titoli lunghi di capitoli e lezioni vanno su due righe (la colonna resta virtualizzata).
- **Prima e dopo, con le schermate e i conteggi dei clic**: `prove/prima-dopo/INDICE.md`. Esito dei test: `docs/COLLAUDO.md`, sezione "Rifinitura quiz e pagina vuota".

## Cosa è reale e cosa è simulato

| Cosa | Esito | Spiegazione |
|---|---|---|
| Creare corso, capitoli, lezioni; rinominare, duplicare, riordinare (anche trascinando) | **Reale** | Si salva nei dati e si annulla |
| 12 tipi di blocco: inserire, scrivere nella pagina, duplicare, spostare, eliminare, trasformare in un altro tipo conservando i dati | **Reale** | Lo dicono i test del nucleo e le prove nel browser |
| Schede, fisarmonica, flashcard, quiz a risposta singola: voci da aggiungere, duplicare, spostare, eliminare | **Reale** | Funzionano anche in anteprima |
| Testo ricco: grassetto, corsivo, collegamenti (solo http, https, mailto) | **Reale** | Si salva con il testo |
| Cronologia: Annulla e Ripristina (anche Ctrl/Cmd+Z), fino a 200 passi | **Reale** | Un modello applicato o un blocco trasformato è un solo passo. Scrivendo, un passo si chiude dopo una pausa di 1,5 s o dopo 4 s dal primo tasto. "Apri copia" e "Ricomincia" azzerano i passi di annulla (i messaggi lo dicono) |
| 5 modelli di lezione | **Reale** | Testi d'esempio da riscrivere |
| Tema globale: 15 impostazioni | **Reale, con un'eccezione** | Cambiano gli stili del foglio e dell'anteprima. "Stile dei pulsanti" (pieno o solo contorno) si vede solo su "Riprova" del quiz in anteprima e sui pulsanti del campione nel pannello Tema: il pannello lo dichiara e non cambia nient'altro |
| Salvataggio **in questo browser** (`localStorage`) | **Reale** | Automatico dopo mezzo secondo, con indicatore "Salvato alle ..." e avviso prima di chiudere se non è salvato. Una sola copia, per browser. Un salvataggio che non si ripristina viene tenuto da parte e si può scaricare ("Scarica la copia"). Con due schede aperte quella che non ha salvato per ultima si ferma e avvisa |
| Esporta una copia (file `.json`) e apri una copia | **Reale** | Il file si può rimettere dentro il prototipo. Non è un formato del prodotto |
| Salvataggio su un server | **Assente** | Nessun account, nessuna rete: la finestra "Salvataggio" lo dice |
| Pacchetto SCORM | **Assente** | Nessun file SCORM viene prodotto e nessun LMS è stato provato |
| Video | **Simulato** | Una locandina con tasto play. Se scrivi un indirizzo http/https compare l'host e il link "Apri il video" (si apre in un'altra scheda); un indirizzo senza `http`/`https` è rifiutato. Il video non si riproduce dentro la lezione |
| Immagini | **Simulato** | Illustrazioni generate dal codice. Non si carica nessun file: si può scrivere un indirizzo, che non viene verificato |
| Utenti, permessi, collaborazione | **Assente** | Un solo utente, un solo browser |
| Quiz: punteggio, "mescola", messaggi giusto/sbagliato | **Reale solo in anteprima** | Il pannello proprietà lo dice; nessun punteggio va a un LMS |
| Lettura da parte del corsista | **Solo anteprima** | Nessun player vero, nessun conteggio di completamento |

## Le tre direzioni grafiche
Schermate statiche con gli stessi contenuti. Si aprono nel browser (anche con doppio clic):
- A "Carta": `direzioni/a-carta/01-pagina-vuota.html` (poi 02..05), stile in `direzioni/a-carta/STILE.md`
- B "Studio": `direzioni/b-studio/01-pagina-vuota.html` (poi 02..06), stile in `direzioni/b-studio/STILE.md`
- C "Atelier": `direzioni/c-atelier/01-pagina-vuota.html` (poi 02..07), stile in `direzioni/c-atelier/STILE.md`

Confronto con punteggi: `docs/CONFRONTO-DIREZIONI.md`. Sono stime di un revisore su schermate statiche, non una misura.

## I documenti
| Documento | Contenuto |
|---|---|
| `docs/RICHIESTA.md` | Cosa è stato chiesto |
| `docs/CONFRONTO-DIREZIONI.md` | Le tre direzioni, punteggi, scelta |
| `docs/CONFRONTO-V1-V2.md` | Cosa fa v2 che v1 non faceva, clic, test, difetti |
| `docs/COLLAUDO.md` | Collaudo indipendente e ripetizione dopo le correzioni |
| `docs/ACCESSIBILITA.md` | Audit di accessibilità (WCAG 2.2 AA mirato) |
| `docs/REVISIONE.md` | Revisione indipendente del codice e ripetizione |
| `docs/REVISIONE-FINALE.md` | Revisione finale e difetti rimasti |
| `docs/FATTIBILITA-DIOXUS.md` | Si può portare nello Studio Rust/Dioxus? Parte per parte |
| `docs/RIUSO-CORE.md` | Come usare lo schema Rust esistente senza un secondo motore SCORM |
| `INTEGRAZIONE.md` | Piano per passi indipendenti, reversibili, spenti di default |
| `CRITICITA.md` | Criticità residue per gravità e prove non eseguite |
| `prove/screenshot-finali/INDICE.md` | 32 schermate con didascalie |
| `core/README.md`, `app/README.md` | Nucleo (stato, tipi, cronologia, tema) e interfaccia, per chi sviluppa |
| `STATO.md` | Fasi, esiti e come riprendere |

## Prove eseguite (in sintesi)
- `node --test prove/`: **182 test su 182** (nucleo 80, testo ricco e impostazioni 52, robustezza 18, salvataggio 22, libreria 10), al commit `6e6ec4f`. Il primo spike ne aveva 34.
- Collaudo indipendente con Chrome headless e mouse/tastiera veri: lezione da zero con i 12 tipi, 30 blocchi, 100 lezioni, titoli da 5000 caratteri, paragrafi da 200000, 29 trasformazioni, 5 modelli, 16 opzioni del tema, solo tastiera. Risoluzioni 1366x768, 1440x900, 1920x1080 con zoom 100, 125, 150, 200%.
- Audit di accessibilità con albero di accessibilità di Chrome, contrasti calcolati e tastiera vera.
- Revisione del codice e revisione finale, con correzioni e ripetizione delle prove.

## Limiti noti (i principali)
Elenco completo e in ordine di gravità: `CRITICITA.md`.
- **Nessun utente reale.** L'usabilità per una persona vera non è dimostrata.
- Provato solo in Chrome (headless) su Mac. Non provati: Safari, Firefox, Edge, lettore di schermo (VoiceOver, NVDA), schermo a tocco vero, zoom reale del browser (emulato con finestre più piccole), incolla da altre applicazioni, tastiere con editor di testo (IME) per lingue come cinese o giapponese.
- **Salvataggio, dopo le correzioni della revisione finale** (commit `6e6ec4f`, riprovate con eventi reali): un salvataggio che non si ripristina non si perde più (copia tenuta da parte, "Scarica la copia") e con due schede aperte l'ultima non cancella più in silenzio il lavoro dell'altra. Restano: la copia tenuta è una sola e si sovrascrive se ne arriva una seconda, non c'è un pulsante per eliminarla; un video con indirizzo senza `http`/`https` salvato prima non si importa più; "Apri copia" e "Ricomincia" azzerano i passi di annulla. **Esporta comunque una copia (finestra "Salvataggio") prima di fidarti del lavoro**: è un salvataggio nel browser, non su un server.
- Con la tastiera, scrivere a lungo senza pause e premere Ctrl+Z toglie solo gli ultimi 4 secondi di testo (limite di un gruppo di digitazione), non tutto.
- "Stile dei pulsanti" del tema si vede solo su "Riprova" del quiz in anteprima e sui pulsanti del campione: il pannello lo dichiara.
- La barra del blocco copre il "+" sopra il blocco scelto (D-10); i modelli su una pagina già piena si raggiungono solo con "/" e poi "modello" (D-11).
- Il video non si riproduce, le immagini non si caricano, non esiste nessun pacchetto SCORM.
- A zoom 200% la pagina vuota non mostra "Aggiungi blocco" senza scorrere.
- Il campo del menu "/" non rispetta fino in fondo il ruolo ARIA corretto per i lettori di schermo.
