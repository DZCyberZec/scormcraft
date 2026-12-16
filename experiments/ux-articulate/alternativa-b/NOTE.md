# Alternativa B · Studio a diapositive · note

Schermata statica a 1366x768, solo HTML+CSS, nessuna dipendenza, nessun JavaScript. Immagine: `schermata-1366x768.png`.

## Scelte
- Struttura: intestazione 56 px, nastro 48 px (Annulla/Ripristina, Inserisci, Disposizione solo etichetta "indicativa", Anteprima Desktop/Smartphone), miniature 208 px, diapositiva al centro, proprietà 300 px, barra di stato.
- Contenuto allineato ad `alternativa-a/NOTE.md` e `index.html` (stessi testi: 12 titoli di pagina, paragrafo, schede, fisarmonica "Cosa portare con sé" / "Dove parcheggiare" aperta / "Orari e pause", quiz a 3 risposte con punti 1, video "Come si ritira il badge alla reception", stessa `illustrazione.svg`). Non allineato a `demo/dati.js`, che ha testi diversi: da decidere a monte. Capitoli non mostrati nelle miniature (solo i 12 titoli).
- La diapositiva è un piano 1280x720 (testo 20 px) ridotto al 65,78% (`transform: scale`) per entrare in 842 px. Tre colonne: titolo, immagine, video / paragrafo, schede / fisarmonica, quiz. Il video è selezionato, perciò il pannello mostra "Attesa prima di proseguire" (ambito Intero corso, tre opzioni, nota sul timer in pausa, nessuna nuova regola di completamento). Disattivata è preselezionata.
- Pagina adattabile e diapositiva libera: badge "Diapositiva libera" sopra la diapositiva, glifo diverso nelle miniature (con legenda), pagina 4 libera e le altre adattabili, sezione "Tipo di pagina" con due schede a confronto. La scheda "Pagina adattabile" è tratteggiata e non è un comando: il cambio di tipo è dichiarato non disponibile, perché riorganizza gli elementi. Nessuna conversione simulata.
- "Ordine di lettura" sotto la diapositiva: in una diapositiva libera la posizione non basta a dire l'ordine per chi usa lo screen reader.
- Palette e spaziatura da SPEC. Verde #0E7C66 per il corso, blu #1D4ED8 per l'editor. Focus: anello blu 3 px (4 px dentro la diapositiva, per compensare la riduzione).
- Avanzata: pulsante visibile con la dicitura "illustrativa". In Semplice il pannello non mostra posizione, dimensione, tempi, livelli.

## Punti deboli (onesti)
- Leggibilità: a 1366 il testo della lezione (20 px sul piano) si vede a circa 13 px, le etichette delle schede a circa 12,5 px. Titolo "Il primo giorno" circa 30 px. È il costo vero di B con tre pannelli: una diapositiva 16:9 intera non va oltre 842 px di larghezza.
- Con tutto il contenuto della pagina 4 sulla stessa diapositiva, la composizione è fitta. In Storyline la pagina sarebbe divisa in più diapositive o userebbe un pannello a scorrimento: questa scelta cambierebbe la struttura rispetto ad A.
- Intestazione fisarmonica 56 px sul piano = circa 37 px a schermo: l'indicazione "≥56 px" vale per il player, non per questa vista ridotta.
- Layout fisso a 1366: sotto 1100 px i pannelli richiudibili non sono realizzati. Lo zoom "66%" in barra è solo un'etichetta.
- Statica: ruoli ARIA di schede, fisarmonica e radio presenti, ma niente frecce o Invio/Spazio. Tab, Maiusc+Tab e focus visibile funzionano sui controlli nativi. Annulla/Ripristina sono solo icona (con nome accessibile e tooltip) per far stare il nastro.
- Contrasti: nessuna misura strumentale. Colori scelti dalla palette SPEC (testo #172033 e secondario #526078 su bianco, bianco su #1D4ED8, #0E7C66 su bianco), stimati sopra 4,5:1; bordi dei controlli #8A97AD stimati sopra 3:1. Da verificare nel collaudo.
- Una sola schermata basta: con i testi di A la diapositiva sta intera in 1366x768 (A ne richiede tre). Nella diapositiva è aperto solo il testo della scheda selezionata e della voce di fisarmonica aperta.
- Il blu del video selezionato e il verde del corso sono distinti, ma nella diapositiva il verde delle schede e quello del badge "Corretta" possono sembrare colore dell'editor a chi non conosce il corso.
