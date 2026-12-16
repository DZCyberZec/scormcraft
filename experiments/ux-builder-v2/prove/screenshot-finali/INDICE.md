# Schermate finali del prototipo (16 scene x 2 risoluzioni = 32 immagini)

Risoluzioni: **1440x900** e **1366x768** (nome file con suffisso `-1440x900` / `-1366x768`). Tutte le immagini sono state **rifatte dopo le correzioni della revisione finale** (codice del commit `6e6ec4f`) e **guardate una per una** dopo lo scatto; quelle rotte sono state scartate e rifatte (la scena 10 al primo tentativo aveva la destinazione fuori schermo e una barra di formattazione sovrapposta; la scena 15 al primo tentativo mostrava un ripristino riuscito perché la memoria era stata alterata nel campo sbagliato).

## Come sono state preparate (dichiarato)
- Chrome headless su Mac, pilotato con il protocollo CDP dallo script `scatta.mjs` (stessa cartella), server locale con intestazione `no-store`, profilo nuovo.
- **Eventi veri** di mouse e tastiera per: pagina vuota, "Parti da zero", inserimento di ogni blocco dalla libreria con clic, titolo, primo paragrafo e avviso scritti con testo vero, rinomina del corso e della lezione con doppio clic nell'indice, apertura della finestra dei modelli, scelta di "Terracotta" nel pannello Tema, doppio clic su una parola con barra di formattazione, trascinamento di un blocco, ricarica della pagina; per la scena 16 una seconda scheda vera dello stesso Chrome.
- **Preparazione tramite `__builder`** (la porta di servizio del prototipo, solo per costruire la scena, non per mostrare una funzione): i testi di schede, fisarmonica, flashcard e quiz, e il corso da 100 lezioni della scena 09. Se a una scena servirebbe "provarla con le mani", questo non la sostituisce: è la parte non provata dalle schermate.
- Gli indicatori "Salvato alle 23:3x" sono l'ora reale dello scatto.
- **Scena 15**: la memoria locale viene alterata da codice (la busta del salvataggio portata a `"v":2`, cioè "versione più recente") prima di ricaricare: la parte non vera è questa alterazione, il messaggio e il pulsante sono quelli dell'app. **Scena 16**: la seconda scheda modifica il corso tramite `__builder` (preparazione dichiarata) e salva; l'avviso nella prima scheda arriva dall'evento `storage` vero.
- Le schermate **a 200%** (13 e 14) usano una finestra più piccola (720x450 pixel CSS a 1440x900; 683x384 a 1366x768) con fattore di scala 2, **non** lo zoom vero del browser.
- Le immagini 07, 12 e il cassetto della 14 mostrano nell'indice una seconda lezione, "Lezione 2": è quella creata con "Nuova lezione" per aprire la finestra dei modelli, rimasta vuota.
- Sono solo immagini: non provano che una persona capisca l'interfaccia.

## Elenco

| N. | File (senza suffisso risoluzione) | Cosa mostra |
|---|---|---|
| 01 | `01-pagina-vuota` | Primo accesso: lezione vuota con le due porte "Parti da un modello" e "Parti da zero" e i cinque suggerimenti (Titolo, Paragrafo, Immagine, Schede, Quiz). Indice a sinistra con "Nuovo corso" |
| 02 | `02-libreria-blocchi` | Finestra "Aggiungi un blocco": campo di ricerca, categorie (Tutti 12, Testo 4, Immagini e video 3, Interazioni 3, Verifica 1, Struttura 1) e i 12 tipi con miniatura |
| 03 | `03-modifica-quiz` | Quiz selezionato nella pagina, con pannello Proprietà: mescola le risposte, messaggi giusto/sbagliato, punti (10). Risposta corretta segnata |
| 04 | `04-modifica-fisarmonica` | Fisarmonica selezionata, con pannello Proprietà: apri la prima voce, numera le voci, consenti più voci aperte |
| 05 | `05-pagina-con-barra-blocco` | Lezione costruita da zero con la libreria (titolo, paragrafo, immagine, video, avviso, schede, fisarmonica, flashcard, quiz; in questa schermata si vedono i primi blocchi). Il paragrafo è selezionato e la sua barra mostra il nome del tipo, "Trasforma in", su, giù, duplica, elimina; a sinistra la maniglia a sei puntini |
| 06 | `06-barra-formattazione` | Doppio clic su una parola: barra flottante con B, I, Link |
| 07 | `07-galleria-modelli` | "Parti da un modello": Introduzione, Lezione teorica, Lezione con video, Caso pratico, Verifica finale. A 1366x768 la finestra è ritagliata in basso e scorre al suo interno |
| 08 | `08-pannello-tema` | Finestra "Tema del corso" con "Terracotta" applicata con un clic vero: colori pronti (Oceano, Foresta, Terracotta, Notte), quattro colori, "Leggibilità dei colori", "Ripristina predefiniti" e la prova dal vivo con i pulsanti "Continua" e "Riprova". Il testo che dichiara dove si vede "Stile dei pulsanti" è nella sezione "Pulsanti", sotto la piega: non è nella schermata. Il tema resta nelle schermate seguenti |
| 09 | `09-indice-100-lezioni` | Corso di prova da 100 lezioni: indice a capitoli scorso a circa metà (lezioni 42-56 circa), solo le righe visibili sono nel DOM |
| 10 | `10-trascinamento-indicatore` | Trascinamento di un blocco in corso: etichetta fantasma "Immagine", linea e scritta "Sposta qui" fra titolo e paragrafo |
| 11 | `11-anteprima-smartphone` | "Anteprima" > "Smartphone": la lezione nella cornice da telefono, con la scritta "Così vede la lezione chi la segue". Il video è una locandina con tasto play |
| 12 | `12-salvataggio-ripristinato` | Dopo la ricarica della pagina: messaggio "Ho ripristinato il tuo lavoro salvato in questo browser", lezione e tema Terracotta ancora presenti |
| 13 | `13-zoom-200-pagina` | Lezione a 200% (con il tema Terracotta): intestazione con sole icone, pagina a tutta larghezza, pannello Proprietà ridotto a una linguetta |
| 14 | `14-zoom-200-cassetto-indice` | Lezione a 200% con l'indice aperto a cassetto dal pulsante in alto a sinistra |
| 15 | `15-salvataggio-quarantena` | Dopo una ricarica con un salvataggio che non si ripristina: corso vuoto e messaggio "Non sono riuscito a ripristinare il lavoro salvato (è stato salvato da una versione più recente dell'editor): ne ho tenuto una copia, puoi scaricarla" con il pulsante "Scarica la copia". Il lavoro vecchio non è stato cancellato |
| 16 | `16-due-schede-avviso` | Il corso è stato salvato da un'altra scheda: l'indicatore dice "Salvataggio fermo" e l'avviso "Questo corso è stato modificato in un'altra scheda. Qui non salvo più, per non cancellare il suo lavoro…" con "Ricarica" |

## Cosa le schermate NON mostrano
Pagina vuota a 200% (il caso del difetto D-7 di `docs/COLLAUDO.md`), la finestra "Salvataggio" (con "Continua qui e sovrascrivi", si vede in `prove/collaudo/r-rf-2-finestra-conflitto.png`), menu "/", il testo di "Stile dei pulsanti", tastiera, tocco, Safari, Firefox.

## Come rifarle
Dalla cartella `experiments/ux-builder-v2`, con un server `no-store` (la cache del browser può servire file vecchi) e Chrome installato. Con il server sulla porta 4195 (predefinita):
`CDP_PORT=9371 CDP_PROFILO="$TMPDIR/profilo-sf" node prove/screenshot-finali/scatta.mjs 1440x900 1366x768`
Con un'altra porta (per esempio 4197): `BASE_URL=http://127.0.0.1:4197/app/index.html` davanti allo stesso comando. Lo script svuota la memoria dell'origine all'inizio e prima delle scene 15 e 16.
Le direzioni grafiche statiche hanno le loro schermate in `direzioni/*/screenshot*/`.
