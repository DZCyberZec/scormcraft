# Richiesta: seconda iterazione dello spike (builder da zero)

Priorità: esperienza del builder (il player è secondario). Il prodotto: formatori poco tecnici che arrivano da Articulate Rise 360 e Storyline. Dimostrare che si crea una lezione COMPLETA DA ZERO (non solo modificarne una pronta).
Autonomia: nessuna approvazione intermedia; si consegna il prototipo completo, poi stop per la valutazione grafica e funzionale. Nessuna integrazione autorizzata (passi 1-3 NON approvati).

## Isolamento (vincolante)
Solo in `experiments/ux-builder-v2/`. Lo spike precedente (`experiments/ux-articulate/`) è riferimento: non modificarlo.
NON toccare: core Rust, editor/player di produzione, importatore Rise, esportatore SCORM, schema dati di produzione, branch `sviluppo`. Nessun merge, push, pubblicazione, deploy. Dati sintetici. Demo autonoma, senza dipendenze, facile da eliminare. Nessun secondo motore SCORM.

## Direzione
Riferimenti funzionali: Rise 360 (costruzione lezioni), Notion (blocchi), Canva (libreria visuale e template), Framer (proprietà contestuali). Identità grafica ORIGINALE e coerente; si può riprogettare tutto. Esplorare almeno TRE direzioni grafiche davvero diverse con gli stessi contenuti, confrontarle, implementare la migliore. Niente nastro PowerPoint nella creazione di lezioni continue.

## Requisiti
1. Creazione da zero: nuovo corso, nuovo capitolo, nuova lezione, pagina vuota, primo blocco; rinomina/duplica/riordina lezioni; eliminare tutti i blocchi e reinserire.
2. Libreria visuale dei blocchi (miniature, categorie, ricerca, inserimento immediato). Devono funzionare: titolo, paragrafo, immagine, immagine e testo, video dimostrativo, avviso, elenco, schede, fisarmonica, flashcard, quiz a risposta singola, separatore. Ognuno inseribile, modificabile, duplicabile, riordinabile, eliminabile. Nessun pulsante disabilitato come "funzionalità".
3. Modifica diretta: scrittura nella pagina, barra flottante di formattazione testo, titoli senza finestre, pannello proprietà contestuale richiudibile, inserimento tra due blocchi, comando rapido "/".
4. Interazioni: creare/modificare da zero schede, fisarmoniche, flashcard, quiz; voci aggiungibili, duplicabili, riordinabili, modificabili, eliminabili. Non esporre livelli, trigger, variabili.
5. Gestione blocchi: drag and drop con indicatore di destinazione; comandi da tastiera; sposta su/giù; duplica; elimina; annulla/ripristina; trasforma in altro tipo compatibile CONSERVANDO i dati.
6. Almeno 5 modelli di lezione utilizzabili: Introduzione, Lezione teorica, Lezione con video, Caso pratico, Verifica finale.
7. Tema globale dimostrativo e centralizzato: colori, tipografia, spaziature, pulsanti, interazioni, aspetto immagini. I blocchi ereditano il tema. TUTTE le impostazioni devono avere effetto reale e verificato (richiesta esplicita: "funzioni tutto a livello di impostazioni").
8. Semplicità: ridurre carico cognitivo; niente comandi ridondanti, istruzioni permanenti inutili, proprietà tecniche secondarie; azioni principali riconoscibili.

## Architettura (niente monoliti)
Separare: stato e operazioni sui contenuti; registro tipi di blocco; componenti dei singoli blocchi; libreria blocchi; gestione selezione; cronologia/annullamento; pannello proprietà; navigazione del corso; tema e design token; rendering anteprima. Niente astrazioni inutili, niente duplicazione.

## Test obbligatori
Lezione completa da zero (titolo, testo, immagine, video, fisarmonica, schede, flashcard, quiz); modifica, riordino, duplica, elimina, annulla/ripristina. Scenari: pagina vuota; 30 blocchi; corso con 100 lezioni; titoli molto lunghi; paragrafi enormi; eliminazione ultimo blocco; quiz da zero; aggiungi/rimuovi risposte; modifica tema globale; uso completo da tastiera. Misurare i CLIC per le operazioni principali e confrontarli con lo spike precedente. Risoluzioni 1366x768, 1440x900, 1920x1080; zoom 125%, 150%, 200%. Revisione indipendente finale, correzioni, ripetizione test. NON dichiarare superata l'usabilità con utenti reali: non fatta.

## Consegna
Prototipo funzionante; 3 alternative grafiche confrontabili; screenshot (operazioni principali, pagina vuota, libreria blocchi, modifica quiz, modifica fisarmonica); confronto con la versione precedente; report test realmente eseguiti; criticità residue; analisi fattibilità integrazione in Dioxus; proposta per riusare il core esistente; piano di integrazione aggiornato. Screenshot caricati su Drive in cartella di revisione PRIVATA. STATO.md aggiornato durante tutta l'esecuzione.
