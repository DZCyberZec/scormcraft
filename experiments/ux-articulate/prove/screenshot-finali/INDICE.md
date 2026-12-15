# Schermate finali

Scattate il 2026-12-15 su `demo/` servita in locale (porta libera, intestazione `Cache-Control: no-store`) con Chrome headless e `--window-size` uguale alla misura nel nome. Per 360 e 390 px il player è caricato in una finestra interna della larghezza esatta (Chrome headless non scende sotto circa 500 px di finestra), con il pulsante di formato "390" o "360" premuto. Ogni immagine è stata guardata e quelle rotte sono state rifatte e scartate. Nelle immagini del player la fascia in alto ("Prova isolata del player": Desktop, 768, 390...) non fa parte del player: sono gli strumenti di prova di `player-solo.html`.

## Editor (desktop)
| File | Cosa mostra |
|---|---|
| `editor-1366x768-apertura-pagina4.png` | Schermata di apertura a 1366x768: pagina 4 "Il primo giorno", indice a capitoli a sinistra, ordine di lettura dei 9 blocchi, titolo e immagine. Piede: "Demo con dati di esempio: le modifiche restano solo in memoria..." |
| `editor-1440x900-apertura-pagina4.png` | Lo stesso a 1440x900: la colonna di lettura resta stretta e si vede l'inizio del paragrafo |
| `editor-1366x768-anteprima-smartphone.png` | Anteprima Smartphone dopo aver rinominato la terza scheda in "Badge temporaneo": il player in cornice 390x844 (mostrato al 69%), schede in lista verticale con titoli interi |
| `editor-1366x768-esporta-scorm.png` | Finestra "Esporta SCORM": "Demo con dati di esempio", SCORM 1.2 scelto, SCORM 2004 "non disponibile in questa demo", "Pacchetto: Nessuno: è una simulazione", pulsante "Chiudi simulazione" |
| `editor-1366-quiz-senza-risposta-corretta.jpg` | Quiz con nessuna risposta corretta: avviso "Seleziona almeno una risposta corretta" nella pagina e nel pannello, barra del blocco. Dal collaudo, a 1366x725, prima di alcune correzioni minori (B4, B6) |
| `editor-1366-attesa-tutti-i-dispositivi.jpg` | Video selezionato, "Tutti i dispositivi" scelto: spiegazione del timer in pausa, "Esempio con durata nota, 5 minuti", pillola sotto il video. Dal collaudo, a 1366x725 |

## Player del corsista (smartphone)
| File | Cosa mostra |
|---|---|
| `player-390x844-schede.png` | 390x844: la terza scheda selezionata (lista verticale, linea attiva a sinistra, titolo intero su 2 righe), "Segna come completata", inizio della fisarmonica |
| `player-360x800-schede.png` | Lo stesso a 360x800 |
| `player-390-pagina-intera-fisarmonica.png` | 390 px, finestra alta 3500 px per vedere tutta la pagina: schede, fisarmonica con la 2ª voce aperta, tre flashcard, immagine con punti e relativo elenco |
| `player-360-pagina-intera-fisarmonica.png` | Lo stesso a 360 px, fino al quiz, al video simulato (5:00) e ai pulsanti Precedente/Avanti |
| `player-390-pagina-intera-quiz-sbagliato.png` | 390 px, pagina intera con fisarmonica chiusa: risposta sbagliata nel quiz con messaggio "Sbagliato. Puoi riprovare quante volte vuoi." |

## Altre immagini già nel ramo
Le prove precedenti restano dove sono: `prove/screenshot/` (editor e player, prima del collaudo), `prove/collaudo/` (19 immagini del collaudo), `prove/confronto/` (A e B a confronto) e le schermate delle alternative. Attenzione: `prove/screenshot/editor-05-smartphone.png` e `prove/collaudo/04-passo5-smartphone-schede-spezzate.jpg` mostrano il difetto A1 (schede spezzate nell'anteprima) poi corretto: non rappresentano lo stato finale.
