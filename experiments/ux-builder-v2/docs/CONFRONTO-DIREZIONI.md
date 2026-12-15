# Confronto delle tre direzioni grafiche (fase 3)

**Natura della stima.** Giudizio di un revisore su schermate statiche (`direzioni/*/screenshot*/`, 1440x900 e 1366x768), STILE.md, CSS e nucleo (`core/`). Nessun utente reale, nessuna interazione eseguita, zoom 125-200% non provato. I punteggi sono un ordinamento ragionato, non una misura.

**Limite del confronto.** RICHIESTA chiede "gli stessi contenuti", ma le tre direzioni usano corsi diversi (A "Sicurezza sul lavoro / Rischi in ufficio", B "Sicurezza al videoterminale / Postura", C "Dispositivi di protezione individuale"). Inoltre la schermata 01 di B non mostra un corso nuovo: il titolo della lezione è già scritto. Il primo accesso di B è quindi meno verificabile.

## Tabella (1-5; peso fra parentesi; carico cognitivo e creazione da zero pesano 3)

| Criterio (peso) | A Carta | B Studio | C Atelier | Evidenza principale |
|---|---|---|---|---|
| 1 Da zero (3) | 4 | 3 | 5 | A-01: titolo già a fuoco, bottone grande, 5 tipi rapidi, 5 modelli, indice con "+ Lezione" e "Nuovo capitolo" visibili. B-01: corso e lezioni nascosti dietro icone senza etichetta. C-01: due porte (modello / da zero), "Nuova lezione" e "Nuovo capitolo" con etichetta, segnaposto "Il nuovo blocco apparirà qui" (C-02). Primo blocco: 1 clic (scelta rapida) o 2 (bottone e miniatura) in tutte e tre; B anche 0 clic scrivendo direttamente. |
| 2 Libreria (2) | 4 | 4 | 5 | A-02: finestra sotto il cursore, 12 miniature, categorie, descrizione in basso, aiuti da tastiera, ma copre la pagina. B-02: pannello con anteprima grande e segnaposto nella pagina. C-02: libreria sempre visibile, ricerca con "/", "+" al passaggio, inserimento con 1 clic per ogni blocco successivo. |
| 3 Carico cognitivo (3) | 4 | 2 | 2 | A: tre colonne calme, un solo accento, pannello proprietà richiudibile; difetto: in A-04 due barre flottanti sovrapposte. B: fino a 5 livelli (STILE B, punti deboli), cornice scura, filo di collegamento; il pannello del quiz mescola risposta e quiz (B-03). C: circa 38 elementi interattivi nella pagina vuota, 12 miniature + 6 filtri + proprietà mentre si modifica il quiz, 7 tinte (C-05), una lista "Per cominciare" fissa, tre ingressi ai modelli nella stessa schermata (C-01). |
| 4 Modifica e interazioni (2) | 3 | 3 | 4 | C: su/giù/duplica/elimina sempre visibili su ogni voce, badge "Corretta", testo della voce in un campo chiaro. A: comandi di riga solo al passaggio del mouse (`carta.css:252,275` opacity 0), barra di formattazione che copre duplica/elimina della voce 1 (A-04). B: comandi doppi tra pagina e pannello (ridondanza dichiarata). In tutte e tre manca "duplica risposta" nel quiz (A-03, B-03, C-03), anche se il nucleo ha `duplicaVoce`. |
| 5 Familiarità Rise/Storyline (2) | 5 | 2 | 4 | A ricalca Rise: pagina chiara al centro, indice a sinistra, "+" tra i blocchi. C ricorda la libreria laterale di Rise e Canva. B: tema scuro "da designer", rischio dichiarato nello STILE. |
| 6 Scalabilità (2) | 3 | 2 | 2 | 1366 (A-03): la pagina resta a circa 780 px con le proprietà aperte. B a 1366: libreria e lezioni coprono la pagina (B-02, B-05), `studio.css:62-64` mette `overflow:hidden` su tutto (a zoom 200% il contenuto viene tagliato), il percorso in alto può urtare il selettore Desktop/Smartphone al centro con titoli lunghi. C a 1366: pagina di circa 650 px con libreria e proprietà, miniature tagliate in basso (C-02 1366), righe lezione alte con 3 icone ciascuna (pesante con 100 lezioni) e indice nascosto mentre la libreria è aperta. Nessuna delle tre è progettata per 720 px CSS (1440 al 200%). |
| 7 Accessibilità (2) | 4 | 3 | 4 | I contrasti dichiarati sono stati ricalcolati a campione con la formula WCAG e corrispondono tutti (A 10 coppie, B 9, C 12; es. A inchiostro-3/fondo 4.57, B testo-3/panel-2 4.59, C verifica/tinta 4.79). A: comandi visibili solo con hover o con le classi `.hover/.focus` (`carta.css:103-131`), il "+" tra i blocchi resta invisibile anche con il fuoco da tastiera; bersagli 24-28 px. B: scorciatoia a un tasto "Libreria · L" (WCAG 2.1.4), interruttori alti 20 px, gestione del fuoco tra pannelli flottanti non modali. C: anello di fuoco dedicato da 3 px (#2E48C8, 7.30), bersagli di 40-60 px. |
| 8 Fattibilità Dioxus (2) | 4 | 2 | 4 | A e C: griglia fissa e barra del blocco posizionata dentro il blocco, quindi niente calcoli di ancoraggio. A deve posizionare la libreria al cursore e la barra di formattazione sulla selezione (servono misure DOM tramite interop JS). B: pannello proprietà ancorato al blocco con filo di collegamento, riposizionato a ogni scorrimento e ridimensionamento, gestione delle collisioni, pila di livelli ed Esc: è la parte più costosa e fragile. C: 12 illustrazioni e 5 palette di categoria da mantenere per ogni nuovo tipo. |
| 9 Originalità e coerenza (1) | 2 | 4 | 3 | A: sobria ma "un altro Notion", crema segnalato come cliché. B: la più riconoscibile (segni di taglio, lime), ma segue una moda e non si adatta al pubblico. C: amichevole in stile Canva, rischio di sembrare generica. |
| **Totale (max 95)** | **72** | **51** | **70** | |

## Raccomandazione: combinazione dichiarata, struttura A + guida e libreria di C

A e C sono quasi pari; B è scartata, perché carico cognitivo, familiarità e costo d'implementazione vanno tutti contro la priorità della richiesta.

**Da A (base):** ossatura a tre colonne con indice sempre visibile e pannello proprietà richiudibile a binario di 48 px; pagina chiara con modifica diretta; barra del blocco dentro il blocco (tipo, su, giù, duplica, elimina); "+" tra i blocchi; menu "/" che è la libreria stessa, aperta solo quando serve; palette, tipografia e un solo accento di A.

**Da C:**
1. Pagina vuota a due porte (C-01), ma senza la lista "Per cominciare" e con un solo ingresso ai modelli: la porta, non anche i chip e "Sfoglia".
2. Stile delle miniature illustrate e campo di ricerca della libreria (C-02), ricolorate con l'accento di A: niente 5 colori di categoria, al massimo un punto colorato accanto al nome.
3. Segnaposto d'inserimento nella pagina "Il nuovo blocco apparirà qui" (C-02, uguale a B-02).
4. Comandi delle voci sempre visibili quando il blocco è selezionato (C-03, C-04), al posto dei comandi di A che compaiono solo al passaggio del mouse.
5. Galleria modelli con anteprima e "Dove lo metto? In questa lezione / In una nuova" (C-06).
6. Pannello Tema a tessere (C-07), limitato alle opzioni di `OPZIONI_TEMA`.

**Da B:** nulla di strutturale. Al più l'anteprima Desktop/Smartphone come semplice cambio di larghezza, ma solo se viene chiesta: non è nei requisiti.

## Cinque rischi principali e mitigazioni

1. **Proprietà inventate.** Tutte e tre mostrano impostazioni che il nucleo non ha: quiz con mescola, riprova, punteggio, tentativi e messaggi giusto/sbagliato (A-03, B-03, C-03); fisarmonica con "apri la prima", "più voci aperte", "numera", icona (A-04, C-04), mentre in `tipi-blocco.js:155-162` la fisarmonica ha `campi: {}`; dimensione e proporzione dell'immagine (A-05, C-05). Così si viola il requisito 7 ("tutte le impostazioni con effetto reale"). *Mitigazione:* generare il pannello solo da `TIPI[tipo].campi` e `OPZIONI_TEMA`. Ogni impostazione in più va prima nel nucleo, con un test, oppure si toglie. L'aspetto della fisarmonica è globale (`interazioni.fisarmonica`), non del singolo blocco.
2. **"Trasforma in" verso tipi incompatibili.** In A-03 il quiz offre Elenco, Fisarmonica e Flashcard, ma `tipiCompatibili('quiz')` restituisce `[]`. A-05 e C-05 offrono immagine-testo verso Paragrafo e Schede, ma il nucleo ammette solo `['immagine']`. A-04 e C-04 offrono fisarmonica verso Elenco, ma il nucleo ammette solo `['schede','flashcard']`. *Mitigazione:* costruire il menu da `tabellaCompatibilita()`, mostrare le `perdite` e nascondere la sezione se è vuota.
3. **Tastiera e scopribilità.** I comandi di A sono invisibili senza hover, e il "+" a fuoco resta trasparente; manca "duplica risposta" (requisito 4). *Mitigazione:* aggiungere `:focus-within` e `:focus-visible` che portano l'opacità a 1, mostrare i comandi di voce quando il blocco è selezionato e aggiungere "Duplica" alle risposte (la copia non è mai la corretta: il nucleo lo gestisce già).
4. **Collisione degli strati flottanti** (A-04: barra del blocco più barra di formattazione sopra i comandi della voce). *Mitigazione:* un solo strato flottante alla volta; con una selezione di testo attiva la barra del blocco si nasconde. Barra di formattazione ridotta a grassetto, corsivo e collegamento: niente evidenziatore né colore del testo, che aggiungerebbero modello e stile non richiesti.
5. **1366 px, zoom 200%, 100 lezioni.** Nessuna direzione ha un layout per meno di 1000 px CSS. *Mitigazione:* sotto i 1200 px le proprietà diventano un cassetto sovrapposto; sotto i 1000 px anche l'indice diventa un cassetto e la libreria un pannello a tutta altezza. Indice con capitoli richiudibili e lezione attiva sempre in vista. Il font serif cambia metriche su Windows (Iowan solo su macOS): va verificato in collaudo con titoli da 5000 caratteri.

## Cosa serve al nucleo per la barra di formattazione

Oggi i campi sono stringhe semplici (`core/README.md`, Limiti noti) e la descrizione del paragrafo promette già "grassetto, corsivo e collegamenti" (`tipi-blocco.js:85`). Serve:
- Un tipo di campo `testoRicco` nel registro, solo per paragrafo, testo di immagine-testo, avviso, voci di fisarmonica e schede, spiegazione del quiz. I titoli restano testo semplice.
- Un valore strutturato, non HTML: una lista di frammenti `{ testo, grassetto?, corsivo?, link? }` con normalizzazione (fusione dei frammenti adiacenti uguali, rimozione dei vuoti) e validazione dei link (solo `https:`, `http:`, `mailto:`).
- Comandi annullabili: `applicaFormato(id, campo, inizio, fine, marca)` e `impostaLink(id, campo, inizio, fine, url|null)`, con le stesse regole di gruppo della cronologia.
- Adeguamento di `tuttoIlTesto`, `testoPrincipale` e `cercaTipi` (estraggono il testo semplice) e di `trasformaBlocco` (passando a titolo o elenco la formattazione va in `perdite`).
- `esporta` e `importa` in versione 2, con migrazione automatica delle stringhe della versione 1.
- Un render che costruisce nodi (`textContent`, `<a rel="noopener">`) e non usa mai `innerHTML`.
