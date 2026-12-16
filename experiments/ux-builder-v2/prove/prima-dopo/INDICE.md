# Prima e dopo: rifinitura del quiz e della pagina vuota

"Prima" = commit `4bd952c` (le schermate sono quelle di `prove/screenshot-finali/`, scene 01 e 03). "Dopo" = albero di lavoro attuale. Chrome headless via CDP, eventi reali, finestre 1366x768 e 1440x900. I "dopo" si rifanno con `prove/prima-dopo/scatta.mjs`, i conteggi con `prove/prima-dopo/misura-clic.mjs` (versione `prima` su una copia del commit servita a parte, versione `dopo` sul codice attuale).

## Schermate

| Stato | Prima | Dopo |
|---|---|---|
| Pagina vuota, primo accesso | `pagina-vuota-prima-1366x768.png`, `pagina-vuota-prima-1440x900.png` | `pagina-vuota-dopo-1366x768.png`, `pagina-vuota-dopo-1440x900.png` |
| Quiz con 3 risposte, una corretta (il "prima" è la scena 03: stesso quiz dentro una lezione già piena) | `quiz-prima-1366x768.png`, `quiz-prima-1440x900.png` | `quiz-dopo-menu-aperto-1366x768.png`, `quiz-dopo-menu-aperto-1440x900.png` (menu "..." aperto sulla seconda risposta) |
| Quiz, fuoco da tastiera sul "..." | (non esisteva) | `quiz-dopo-fuoco-tastiera-1366x768.png`, `quiz-dopo-fuoco-tastiera-1440x900.png` |
| Indice con titoli lunghi (2 righe) | (una riga con "...") | `indice-titoli-lunghi-dopo-1366x768.png` |

Didascalie:
- **Pagina vuota, prima:** un riquadro tratteggiato con due "porte" illustrate (modello / da zero) e cinque tipi rapidi sotto, che con 768 px di altezza escono dallo schermo. Per scrivere un titolo bisognava prima cliccare "Parti da zero".
- **Pagina vuota, dopo:** il fuoco è già nel titolo ("Lezione 1" selezionato: si scrive sopra); sotto, "Scrivi qui il testo..." (la prima lettera crea il paragrafo) e due pulsanti distinti: "Aggiungi blocco" (pieno) e "Usa un modello" (contorno). Tutto sta nello schermo.
- **Quiz, prima:** ogni risposta ha quattro pulsanti uguali (su, giù, duplica, elimina) e un'etichetta "Corretta" solo sulla scelta.
- **Quiz, dopo:** ogni risposta ha il comando "Risposta corretta" (scritto, con cerchio e spunta) e un solo "...". Il menu ha Duplica, Sposta su, Sposta giù, Elimina; una voce non disponibile resta visibile con il motivo ("La copia non è la risposta corretta"). I comandi dell'intero quiz restano nella barra sopra il blocco, "Aggiungi risposta" in fondo, le impostazioni nel pannello.

## Cosa è cambiato

1. **Quiz:** un solo "..." per risposta, con menu ARIA (frecce, Inizio/Fine, lettera iniziale, Esc con ritorno del fuoco); componente unico `app/ui/menu-azioni.js` usato anche da schede, fisarmonica, flashcard, elenco e dall'indice. Annunci aria-live per sposta/duplica/elimina.
2. **Pagina vuota:** titolo e primo paragrafo si scrivono subito; niente porte né tipi rapidi; "Aggiungi blocco" e "Usa un modello" restano visibili.
3. **Indice:** titoli lunghi su 2 righe (40 px o 56 px per riga), virtualizzazione intatta.
4. **Messaggio "Annulla":** non copre più il foglio né il "+": sta in basso a sinistra sopra i comandi dell'indice (sotto 900 px in alto); chiude con X o Esc, 7 secondi, pausa al passaggio del mouse.

## Clic (eventi reali, `misura-clic.mjs`)

| Operazione | Prima | Dopo |
|---|---|---|
| Scrivere titolo e primo paragrafo (pagina vuota, da tastiera dove si può) | 1 clic (sul titolo) + Ctrl+A + Invio | **0 clic**, solo Invio tra i due campi |
| Primo paragrafo solo con il mouse | 2 clic (porta "Parti da zero", poi "Paragrafo") | **1 clic** (sul campo) |
| Segnare una risposta come corretta | 1 | 1 |
| Aggiungere una risposta | 1 | 1 |
| Duplicare una risposta | 1 | **2** ("..." e "Duplica") |
| Spostare una risposta | 1 | **2** |
| Eliminare una risposta | 1 | **2** |

Duplica, sposta ed elimina costano un clic in più: è il prezzo del togliere tre pulsanti su quattro da ogni riga (da quattro a uno per risposta). Da tastiera il "..." si apre con Invio, Spazio o Freccia giù e le voci si raggiungono con le frecce o la lettera iniziale.

## Indice con titoli lunghi: tempi (Chrome headless, rendering software)

Misurati dalla prova dell'indice (`prove/collaudo/r-ind-1.mjs`): 500 lezioni con titoli corti, disegno 2,4 ms, importazione 8 ms, 18 nodi per 601 righe; 500 lezioni con un titolo su tre su due righe, disegno 1,4-2,1 ms, importazione 5-8 ms, 17 nodi. Non sono confrontabili punto per punto con i numeri precedenti (altra macchina e carico). Non misurati: 100 lezioni, cassetto sotto 900 px, forced-colors, tocco.

## Cosa non è provato
Nessuna persona reale, nessun lettore di schermo, solo Chrome. Il conteggio dei clic dice quanto costa un'operazione, non se è chiara.
