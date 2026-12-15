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
Finestra del browser larga almeno 1366 px. Il primo accesso mostra già un corso vuoto. Ogni passo è stato rifatto con mouse e tastiera veri (Chrome headless) per controllare che i testi qui sotto esistano davvero.

1. **Dai un nome al corso.** Nell'indice a sinistra fai doppio clic su "Nuovo corso", scrivi `Sicurezza al videoterminale` e premi Invio. (Per buttare via tutto e ricominciare in qualunque momento: clic sui tre puntini accanto al nome del corso e "Nuovo corso vuoto". C'è il messaggio "Annulla".)
2. **Nuova lezione con un modello.** Clic su "Nuova lezione" sotto "Capitolo 1". Il titolo della pagina è già selezionato: scrivi `Benvenuto`. Poi clic su "Parti da un modello" e clic su "Introduzione". La lezione si riempie di 8 blocchi d'esempio in un colpo solo. (Gli altri modelli: Lezione teorica, Lezione con video, Caso pratico, Verifica finale. In una lezione già piena la finestra chiede "Aggiungi in fondo" o "Sostituisci".) Clic sul pulsante Annulla (freccia indietro, in alto): l'intera lezione torna vuota con un solo passo.
3. **Nuova lezione da zero.** Torna a "Lezione 1" nell'indice. Clic su "Parti da zero": si apre "Aggiungi un blocco", con ricerca, categorie e miniature. Clic su "Titolo" e scrivi `La postazione di lavoro`.
4. **Inserire altri blocchi dalla libreria.** Passa il mouse sotto un blocco: compare un "+" ("Aggiungi un blocco qui"). Clic sul "+" e scegli "Paragrafo", scrivi una frase. Poi, sempre con "+": "Quiz", "Fisarmonica", "Schede", "Flashcard". Ogni blocco compare subito, pronto da scrivere. Il quiz nasce con 3 risposte e una già segnata come corretta (cerchio blu, "Corretta"). Le voci si aggiungono ("Aggiungi una risposta", "Aggiungi una sezione", "Aggiungi una scheda", "Aggiungi una carta"), si duplicano, si spostano e si eliminano con i pulsanti accanto a ogni voce.
5. **Inserire dal comando "/".** Clic sul "+" in fondo alla pagina ("Aggiungi un blocco in fondo"), scegli "Paragrafo". Nel paragrafo vuoto scrivi `/`: si apre un menu con 13 voci. Scrivi `flash` e premi Invio: il paragrafo diventa una Flashcard.
6. **Formattare un testo.** Nel paragrafo del passo 4 fai doppio clic su una parola: compare la barra con "B", "I" e "Link". Clic su "B": la parola diventa grassetto. (Da tastiera: Ctrl o Cmd + B, I, K.)
7. **Cambiare il tema.** Clic su "Tema" in alto. Clic sulla tessera "Terracotta": colori della lezione e anteprima dal vivo cambiano subito. Sotto ci sono carattere, spaziature, pulsanti, schede, fisarmonica, animazioni e immagini. Chiudi con la X o con Esc.
8. **Trascinare un blocco.** Passa il mouse su un blocco e afferra la maniglia a sei puntini a sinistra. Trascina: compare una linea con la scritta "Sposta qui" e un'etichetta col nome del blocco. Rilascia dove vuoi. Esc durante il trascinamento annulla. Alternativa senza mouse: Alt+Su e Alt+Giù, oppure i pulsanti freccia della barra del blocco.
9. **Annulla.** Clic sul pulsante Annulla in alto (o Ctrl/Cmd+Z): il blocco torna dov'era. Clic sulla freccia accanto per Ripristinare.
10. **Anteprima.** Clic su "Anteprima" e poi su "Smartphone": vedi la lezione come la vede chi la segue, in una cornice da telefono. Prova schede, fisarmonica, carte e quiz. "Modifica" torna alla pagina.
11. **Ricarica la pagina** (Cmd+R o F5). Compare il messaggio "Ho ripristinato il tuo lavoro salvato in questo browser" e la lezione, il tema e i blocchi sono ancora lì. In alto l'indicatore dice "Salvato alle HH:MM".

## Cosa è reale e cosa è simulato

| Cosa | Esito | Spiegazione |
|---|---|---|
| Creare corso, capitoli, lezioni; rinominare, duplicare, riordinare (anche trascinando) | **Reale** | Si salva nei dati e si annulla |
| 12 tipi di blocco: inserire, scrivere nella pagina, duplicare, spostare, eliminare, trasformare in un altro tipo conservando i dati | **Reale** | Lo dicono i test del nucleo e le prove nel browser |
| Schede, fisarmonica, flashcard, quiz a risposta singola: voci da aggiungere, duplicare, spostare, eliminare | **Reale** | Funzionano anche in anteprima |
| Testo ricco: grassetto, corsivo, collegamenti (solo http, https, mailto) | **Reale** | Si salva con il testo |
| Cronologia: Annulla e Ripristina (anche Ctrl/Cmd+Z), fino a 200 passi | **Reale** | Un modello applicato o un blocco trasformato è un solo passo |
| 5 modelli di lezione | **Reale** | Testi d'esempio da riscrivere |
| Tema globale: 15 impostazioni | **Reale, con un'eccezione** | Cambiano gli stili del foglio e dell'anteprima. "Stile dei pulsanti" (pieno o solo contorno) si vede solo su pochi pulsanti, per esempio "Riprova" del quiz in anteprima: il pannello lo dichiara |
| Salvataggio **in questo browser** (`localStorage`) | **Reale** | Automatico dopo mezzo secondo, con indicatore "Salvato alle ..." e avviso prima di chiudere se non è salvato. Una sola copia, per browser |
| Esporta una copia (file `.json`) e apri una copia | **Reale** | Il file si può rimettere dentro il prototipo. Non è un formato del prodotto |
| Salvataggio su un server | **Assente** | Nessun account, nessuna rete: la finestra "Salvataggio" lo dice |
| Pacchetto SCORM | **Assente** | Nessun file SCORM viene prodotto e nessun LMS è stato provato |
| Video | **Simulato** | Una locandina con tasto play. Se scrivi un indirizzo http/https compare l'host e il link "Apri il video" (si apre in un'altra scheda). Il video non si riproduce dentro la lezione |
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
| `prove/screenshot-finali/INDICE.md` | 28 schermate con didascalie |
| `core/README.md`, `app/README.md` | Nucleo (stato, tipi, cronologia, tema) e interfaccia, per chi sviluppa |
| `STATO.md` | Fasi, esiti e come riprendere |

## Prove eseguite (in sintesi)
- `node --test prove/`: 171 test su 171 al commit `afc1e25` (nucleo 80, testo ricco e impostazioni 52, robustezza 15, salvataggio 14, libreria 10); 174 su 174 nell'albero di lavoro con correzioni non ancora in un commit (robustezza 18). Il primo spike ne aveva 34.
- Collaudo indipendente con Chrome headless e mouse/tastiera veri: lezione da zero con i 12 tipi, 30 blocchi, 100 lezioni, titoli da 5000 caratteri, paragrafi da 200000, 29 trasformazioni, 5 modelli, 16 opzioni del tema, solo tastiera. Risoluzioni 1366x768, 1440x900, 1920x1080 con zoom 100, 125, 150, 200%.
- Audit di accessibilità con albero di accessibilità di Chrome, contrasti calcolati e tastiera vera.
- Revisione del codice e revisione finale, con correzioni e ripetizione delle prove.

## Limiti noti (i principali)
Elenco completo e in ordine di gravità: `CRITICITA.md`.
- **Nessun utente reale.** L'usabilità per una persona vera non è dimostrata.
- Provato solo in Chrome (headless) su Mac. Non provati: Safari, Firefox, Edge, lettore di schermo (VoiceOver, NVDA), schermo a tocco vero, zoom reale del browser (emulato con finestre più piccole), incolla da altre applicazioni, tastiere con editor di testo (IME) per lingue come cinese o giapponese.
- (Descrizione del commit `afc1e25`; nell'albero di lavoro ci sono correzioni in corso, non riprovate nel browser: vedi `CRITICITA.md`.) La revisione finale ha trovato difetti nel salvataggio locale (vedi `docs/REVISIONE-FINALE.md` e `CRITICITA.md`): con due schede aperte l'ultima che salva cancella il lavoro dell'altra, e un salvataggio che non si riesce a ripristinare viene sovrascritto alla prima modifica. **Usa una sola scheda ed esporta una copia (finestra "Salvataggio") prima di fidarti del lavoro.**
- Con la tastiera, scrivere a lungo senza pause e premere Ctrl+Z annulla tutto il testo scritto di fila (il raggruppamento si interrompe solo dopo 1,5 secondi di pausa).
- Il video non si riproduce, le immagini non si caricano, non esiste nessun pacchetto SCORM.
- A zoom 200% la pagina vuota non mostra "Parti da zero" senza scorrere.
- Il campo del menu "/" non rispetta fino in fondo il ruolo ARIA corretto per i lettori di schermo.
