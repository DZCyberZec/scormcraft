# Confronto A/B: Lezione continua vs Studio a diapositive

Revisione indipendente, 15/12/2026. Griglia di `docs/SPEC.md`, voti 0-5, punteggio = somma(voto × peso / 5).

**Attenzione: sono stime su schermate statiche e su prototipi parziali (A ha poco JS, B non ne ha). Non ho fatto test con utenti. I contrasti li ho calcolati con la formula WCAG. Le misure vengono dal CSS e da `getBoundingClientRect` in Chrome headless, su copie temporanee delle pagine.**

| Criterio | Peso | A voto | A punti | B voto | B punti |
|---|---:|---:|---:|---:|---:|
| Facilità per chi arriva da Rise | 30 | 5 | 30 | 2 | 12 |
| Qualità visiva e leggibilità | 20 | 4 | 16 | 2 | 8 |
| Continuità con Storyline | 15 | 1 | 3 | 5 | 15 |
| Resa del corsista su telefono (stima) | 15 | 4 | 12 | 2 | 6 |
| Accessibilità | 10 | 4 | 8 | 2 | 4 |
| Costo di integrazione (alto = più riuso) | 10 | 2 | 4 | 4 | 8 |
| **Totale** | **100** | | **73** | | **53** |

**Verdetto: scegliere A (Lezione continua), 73 contro 53.** Vince sui due criteri più pesanti (Rise 30, leggibilità 20) e sulla resa al telefono. B vince solo su Storyline e sul costo di integrazione, e insieme valgono 25 punti. Il risultato regge anche cambiando qualche voto: con B a 3 in leggibilità e accessibilità, e con l'integrazione a 5 per B e a 1 per A, il punteggio diventa A 71, B 61.

**Rischio principale:** oggi lo Studio Dioxus è costruito a diapositive (miniature, nastro, ispettore). Per avere A serve un editor a flusso nuovo e serve conservare il tipo Rise all'importazione, che è una modifica allo schema. Il pericolo è ritrovarsi con due editor che divergono.

Prove raccolte in `prove/confronto/`:
- `alt-{a,b}-1440x900.png`
- `alt-{a,b}-1100x768.png`
- `alt-{a,b}-390x844.png`

Le schermate originali sono in `alternativa-a/` (3) e `alternativa-b/` (1).

---

## 1. Facilità per chi arriva da Rise (30): A 5, B 2

- **A.** Ricalca il modello mentale di Rise:
  - indice a capitoli con ricerca e tipo di pagina ("Lezione · pagina 4", "Testo", "Schede");
  - pagina bianca a scorrimento con colonna di lettura di 745 px misurati a 1366 (la SPEC chiede 720-780);
  - "+ Aggiungi contenuto" tra i blocchi;
  - barra contestuale sopra il blocco selezionato (B/I/link/elenco + Sposta su/giù/Duplica/Rimuovi, con icona e testo);
  - testo modificabile al clic (`contenteditable` su 10 elementi);
  - pannello destro di 300 px che appare solo con una selezione e non copre la pagina, perché è una colonna della griglia.

  La lezione si legge come la vede il corsista.
- **B.** Chi viene da Rise si trova davanti un piano 16:9 ridotto al 65,78% (`transform: scale(.65781)`), un nastro di comandi e tre colonne libere. La lezione non si legge più come lezione. Tre punti a favore: la scheda "Pagina adattabile · Come in Rise" nel pannello, l'interfaccia "Semplice" e le etichette chiare. Però in B non si scrive direttamente: ci sono 0 `contenteditable` e niente JS, mentre la SPEC chiede "stessa modifica diretta di A".

## 2. Qualità visiva e leggibilità (20): A 4, B 2

- **A.** Le dimensioni rispettano la SPEC:
  - testo della lezione 18 px con interlinea 1,55;
  - titolo 32 px, domanda 22 px;
  - etichette 13-14 px.

  Ci sono pochi bordi, linee #DCE1E9 e nessun riquadro per paragrafo. Il blu dell'editor (#1D4ED8) è ben distinto dal verde del corso (#0E7C66). Perde un punto per tre motivi:
  - servono 3 schermate per vedere 7 blocchi (pagina alta 1626 px);
  - la scheda attiva passa da peso 400 a 600 e il testo va a capo in modo diverso;
  - a 1100 px l'intestazione esce dallo schermo (vedi difetti).
- **B.** L'interfaccia intorno alla diapositiva è curata, ma il contenuto a schermo è piccolo. Dimensioni effettive (valore sul piano × 0,658):

  | Elemento | Sul piano | A schermo |
  |---|---:|---:|
  | Testo | 20 px | 13,2 px |
  | Titoli delle schede | 19 px | 12,5 px |
  | "Corretta" | 16 px | 10,5 px |
  | "Punti" | 18 px | 11,8 px |
  | Chip "Video" | 17 px | 11,2 px |
  | Titolo | 46 px | 30,3 px |

  La terza scheda ("A chi rivolgersi per ricevere il badge temporaneo") è larga 107 px e va su 4 righe. La composizione a tre colonne è fitta. A 1440×900 la diapositiva resta larga 842 px e non usa lo spazio in più.

## 3. Continuità con Storyline (15): A 1, B 5

- **A.** Non ci sono diapositive, miniature né nastro. Restano solo l'interruttore "Avanzata · illustrativa" e lo stesso pannello delle proprietà.
- **B.** È ciò che chi usa Storyline si aspetta:
  - miniature numerate con titolo (1-12, pagina 4 evidenziata);
  - diapositiva al centro;
  - nastro con Inserisci (Testo, Immagine, Schede, Fisarmonica, Quiz, Video), Disposizione e Anteprima Desktop/Smartphone;
  - proprietà contestuali;
  - barra di stato con lo zoom.

  Due cose in più, molto buone: la differenza fra "Diapositiva libera" e "Pagina adattabile" (glifo nelle miniature, legenda, cambio di tipo dichiarato "non disponibile", senza conversione simulata) e la barra "Ordine di lettura".

## 4. Resa del corsista su telefono (15, stima): A 4, B 2

Nessuna delle due mostra il player a 390 px. Le schermate a 390 mostrano soltanto l'editor tagliato. Le valuto quindi in base a come si comporterebbe il contenuto progettato.

- **A.** È un flusso verticale, quindi su telefono viene riprodotto quasi uguale:
  - testo a 18 px, intestazioni della fisarmonica a 56 px, risposte del quiz alte 48 px (misurate);
  - schede che diventano un elenco verticale (lo dice il pannello: "Sul telefono le schede diventano un elenco verticale").

  Quello che l'autore vede è quasi quello che vede il corsista. Perde un punto perché manca la vista telefono, e la vista ristretta dell'editor va in scorrimento orizzontale (contenuto largo 1207 px su una finestra di 500 px).
- **B.** Una diapositiva libera di 1280×720 ridotta a 390 px è scalata a 0,30, quindi il testo da 20 px diventerebbe di circa 6 px. In alternativa va riorganizzata (`reflows()` in `flow.rs`, solo per i casi compatibili), e allora la disposizione a tre colonne che l'autore vede non dice nulla di come apparirà al telefono. L'"Ordine di lettura" aiuterebbe a disporre i blocchi in un'unica colonna, ed è per questo che do 2 e non 1.

## 5. Accessibilità (10): A 4, B 2

Contrasti calcolati con la formula WCAG (luminanza relativa):

| Coppia | Rapporto | Esito |
|---|---:|---|
| Testo #172033 su bianco | 16,27:1 | OK |
| Testo #172033 su #F3F5F8 | 14,90:1 | OK |
| Secondario #526078 su bianco | 6,36:1 | OK |
| Secondario #526078 su #F3F5F8 | 5,82:1 | OK |
| Secondario #526078 su #EEF1F6 (B: stato, modo, ordine) | 5,62:1 | OK |
| Bianco su azione #1D4ED8 (e #1D4ED8 su bianco) | 6,70:1 | OK |
| #1D4ED8 su #E8EEFC (A) / su #EAF0FE (B) | 5,77 / 5,87:1 | OK |
| Marca #0E7C66 su bianco (linea scheda, testo scheda attiva in B) | 5,13:1 | OK |
| A "Corretta" #0A5E4D su #E3F3EE | 6,73:1 | OK |
| B "Corretta" #0B5F58 su bianco | 7,52:1 | OK, ma a 10,5 px effettivi |
| A stato #6B4200 su #FFF1CC | 7,78:1 | OK |
| A Rimuovi #B42318 su bianco | 6,57:1 | OK |
| B badge #1A3FB0 su #EAF0FE | 7,72:1 | OK |
| **A bordo controlli #7A869B** su bianco / #F3F5F8 | 3,68 / 3,37:1 | OK (≥3) |
| **B bordo controlli #8A97AD** su bianco / #F3F5F8 | **2,95 / 2,70:1** | **Non raggiunge 3:1**, nonostante il commento nel CSS dica "≥ 3:1". Riguarda i cerchi dei radio dell'ispettore (`.opz__punto`), le miniature, le schede del tipo di pagina e i bordi di `.btn` |
| A Ripristina disabilitato (#526078 al 60%) | 2,64:1 | Esente, perché disabilitato |

- **A.** Ha:
  - i punti di riferimento `header`/`nav`/`main`/`aside`;
  - `tablist` con frecce e tabindex che si sposta sulla scheda attiva (provato leggendo il JS);
  - `aria-expanded` che si aggiorna nella fisarmonica;
  - `aria-pressed`, `role="toolbar"`, focus con contorno di 3 px e `prefers-reduced-motion`;
  - radio con nome "Segna come corretta: …".

  Mancano un link per saltare al contenuto e la restituzione del focus dopo Esc (`seleziona(null)` non chiama `focus()`).
- **B.** Ha i punti di riferimento più `footer`, un link per saltare al contenuto, `radiogroup` e un focus di 3/4 px. Però dichiara ruoli che non funzionano: `aria-selected`/`aria-expanded` sono scritti nell'HTML e senza JS non cambiano mai, quindi schede e fisarmonica non rispondono a frecce, Invio o Spazio. In più ha i bordi dei controlli sotto 3:1 e testo effettivo di 10,5-13 px. Con il layout fisso, uno zoom al 200% porterebbe allo stesso cedimento che si vede a 1100 px.

## 6. Costo di integrazione (10): A 2, B 4

Base: `docs/MAPPA-CODICE.md`.

- **B.** Ricalca l'architettura che c'è già:

  | Parte di B | Codice esistente |
  |---|---|
  | Miniature | `thumbnails.rs` (`Thumbnails`, `Thumb`) |
  | Nastro | `ribbon/commands.rs` (`Cmd`, `TabId`) |
  | Ispettore | `inspector/block.rs`, `inspector/slide.rs` (`VideoGuardSetting` già con off/mobile/always) |
  | Barra di stato con Desktop/Telefono e zoom | `statusbar.rs` |
  | Semplice/Avanzata | `interface.rs` (`simple()`) |

  Serve soprattutto lavoro di tema e di gerarchia (passo 1 dell'integrazione), più due sezioni nuove: tipo di pagina e ordine di lettura.
- **A.** Il pannello proprietà e l'impostazione dell'attesa si possono riusare (`inspector/*`, `VideoGuardSetting`). Il resto è nuovo:
  - un indice a capitoli con ricerca, mentre `thumbnails.rs` gestisce una diapositiva per volta;
  - una colonna a flusso modificabile, che oggi esiste solo come rendering in `flow.rs` (`reflows()`);
  - la barra contestuale mobile e il pulsante di inserimento tra i blocchi;
  - la conservazione del tipo Rise all'importazione (passo 4: schema e compatibilità prima di aggiungere metadati).

  A parità di punteggio vincerebbe B, ma la parità non c'è.

---

## Difetti concreti

### A
- **A 1100 px l'intestazione esce dallo schermo.** Il documento è largo 1266 px su una finestra di 1100: "Esporta SCORM" è tagliato e il pannello destro esce per 166 px (`alt-a-1100x768.png`). La media query interviene solo da 1099 px in giù.
- Sotto 1100 px l'indice sparisce senza un modo per riaprirlo. I "pannelli richiudibili" chiesti dalla SPEC non ci sono.
- **Comandi sotto i 48 px** (sono per l'autore con il mouse, quindi la regola dei 48 px del corsista non vale in senso stretto):
  - Semplice/Avanzata: 30 px;
  - `.ib` (Annulla/Ripristina) e pulsanti della barra contestuale: 32×32;
  - "+ Aggiungi contenuto": 32 px;
  - `.bt`: 36 px;
  - il radio "Segna come corretta" è 20×20 e solo il cerchio è cliccabile, perché il testo accanto è modificabile.
- Il pulsante di inserimento sopra il blocco selezionato è nascosto (`visibility: hidden`) perché lì sta la barra: non si può inserire subito sopra.
- La scheda attiva passa da peso 400 a 600 e il titolo può andare a capo in modo diverso.
- L'avviso "Serve almeno una risposta corretta" è fisso, non reagisce alla rimozione.
- Annulla, Sposta, Duplica, Anteprima ed Esporta non funzionano e non sono dichiarati "non disponibile in questa demo". Nell'interfaccia manca la dicitura "Demo con dati di esempio / stato in memoria", che B ha nella barra di stato.
- Testo piccolo: 13 px per percorso, tipo di blocco, `.k` e piede del pannello. È dentro la soglia della SPEC (13-14 px), non è un problema bloccante.

### B
- **Testo piccolo dentro la diapositiva:** 13,2 px il corpo, 12,5 px le schede, 10,5 px "Corretta", 11,2 px il chip "Video" (vedi la tabella al criterio 2). L'etichetta "illustrativa" (`.modo__nota`) è a 12 px, sotto il minimo di 13 px della SPEC.
- **Comandi sotto i 48 px:**
  - nella diapositiva: intestazioni della fisarmonica 37 px (56 sul piano) e risposte 29 px;
  - nell'ispettore: radio dell'attesa alti 30 px;
  - nel nastro: strumenti da 32 px, Annulla/Ripristina solo con icona.
- **Sovrapposizioni a 1100 px** (`alt-b-1100x768.png`):
  - la diapositiva fissa di 842 px copre la colonna delle miniature;
  - i radio dell'ispettore e il disegno "Diapositiva libera" finiscono sopra la diapositiva;
  - il documento è largo 1282 px.
- Il pannello delle proprietà ha `overflow: hidden`: una sezione in più verrebbe tagliata senza poter scorrere.
- **Bordi dei controlli a 2,95:1** (sotto 3:1).
- Non c'è JS né `contenteditable`: non si modifica nulla direttamente, schede e fisarmonica sono finte e i loro stati ARIA non cambiano.
- Il verde del corso compare sia nella scheda attiva sia in "Corretta" e si può scambiare per un colore dell'editor (lo dicono già le note di B).

---

## 5 miglioramenti da portare in A

1. **Intestazione e pannelli tra 1100 e 1365 px.** Si possono comprimere Semplice/Avanzata e le etichette secondarie in icone con nome accessibile. Serve un pulsante "Indice" per mostrare e nascondere la colonna di sinistra (pannelli richiudibili come chiede la SPEC). L'obiettivo è zero scorrimento orizzontale a 1100 px e al 200% di zoom.
2. **Navigatore dei blocchi per la pagina lunga.** L'idea viene da "Ordine di lettura" di B: una fila di chip numerati (Titolo, Immagine, Paragrafo, Schede, Fisarmonica, Quiz, Video) in alto nella colonna. Un clic porta al blocco e lo seleziona. Così si risolve il "non si vede tutto in un colpo".
3. **Anteprima smartphone vera**, con l'interruttore Desktop/Smartphone sempre visibile, come nel nastro di B. Usa il player a 390 px e al ritorno conserva il blocco e la posizione, come chiede la SPEC.
4. **Quiz:**
   - avviso che reagisce quando non c'è una risposta corretta;
   - "Segna come corretta" su un'area di almeno 24×24, o meglio come interruttore a etichetta nella riga di 48 px, distinto dal radio del corsista;
   - la scheda attiva non deve far muovere il testo (larghezza del grassetto riservata).
5. **Rifiniture di tastiera e onestà della demo:**
   - Esc restituisce il focus al blocco;
   - link per saltare al contenuto;
   - inserimento possibile anche sopra il blocco selezionato (barra spostata o inserimento dentro la barra);
   - i comandi non funzionanti dichiarati "non disponibile in questa demo";
   - la dicitura "Demo con dati di esempio · stato in memoria" nell'interfaccia;
   - collegamento a `demo/stato.js`.

## Cosa prendere da B
- La sezione **"Tipo di pagina"** (Diapositiva libera vs Pagina adattabile), con il cambio dichiarato non disponibile e senza conversione simulata. In A serve per le pagine nate in Storyline, da aprire come diapositiva dentro la stessa colonna.
- **"Ordine di lettura"**, sia come navigatore dei blocchi (miglioramento 2) sia per le diapositive libere.
- Il **link per saltare al contenuto**, la **barra di stato** con la dicitura sulla demo e lo **zoom**, l'interruttore **Desktop/Smartphone** in vista.
- Il **chip con il tipo** sull'elemento selezionato ("Video") e il **sottotitolo dell'ispettore** ("Selezionato nella diapositiva 4"), che rendono chiaro cosa si sta modificando.
- L'etichetta "illustrativa" in una pillola con il bordo, più riconoscibile del testo semplice di A, ma a 13 px e con un bordo di almeno 3:1.

## Limiti di questa revisione
- Ho valutato schermate statiche e il codice dei prototipi: nessun test con utenti, nessun lettore di schermo, nessuno zoom reale al 200%.
- Il comportamento da tastiera di A l'ho dedotto leggendo il JS, non provandolo.
- La resa su telefono è una stima, perché nessuna delle due alternative mostra il player.
- Una parte dei difetti di B (niente JS né modifica diretta) dipende da quanto è stato realizzato il prototipo, non dall'idea. Anche correggendoli, la leggibilità del piano ridotto e la resa al telefono restano limiti strutturali.
