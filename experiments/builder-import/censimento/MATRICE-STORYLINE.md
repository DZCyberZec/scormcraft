# Matrice Storyline contro SCORMCraft

Stato al 2026-12-16, ramo spike/builder-import-20261216. Generata da `matrice.py` (non modificare a mano).

## Metodo
- Input: le voci di `STORYLINE.md`. Una riga per ID; `matrice.py` si ferma se ne manca una o se un'evidenza citata non esiste.
- Evidenza: lettura statica del codice e dei test. Eseguiti `cargo test` di scormcraft-story, scormcraft-player, scormcraft-export (307 test, tutti verdi) e `node --test` di ux-builder-v2 (200, tutti verdi). Studio e player non avviati; nessun file `.story` reale importato (i test usano campioni costruiti nel codice).
- L'evidenza è il punto del codice su cui poggia il giudizio, non sempre un test. Per i `no` indica il posto dove la funzione starebbe (elenco di tipi, ramo di scarto): l'assenza viene da ricerca testuale.
- CREA = un autore la crea da zero nella UI di Studio (solo JSON/MCP o schema = parziale o no). RECUPERA = l'import `crates/story` la porta. MODIFICA = si cambia in Studio. SALVA = sta nello schema del corso e si conserva. RIESPORTA = il pacchetto esportato la esegue. `n.a.` = comando dell'editor per cui la capacità non ha senso; `?` = non verificato.
- Stato = la funzione esiste in SCORMCraft; il recupero dall'import si giudica a parte, nella colonna R.
- Priorità: il riferimento principale del builder a lezione continua è Rise; Storyline è authoring avanzato. P1 = perdita di contenuto all'import o base comune a tutti i corsi; P2 = avanzato richiesto spesso; P3 = il resto. Sono proposte.
- Collocazione: A = studio avanzato (apps/studio), B = builder semplice (experiments/ux-builder-v2, che oggi non importa e non esporta SCORM), AB = entrambi.
- Prefissi evidenze: `S:` = apps/studio/src/editor/; `T:` = apps/studio/src/; `V:` = apps/server/src/; `C:` = crates/core/src/schema/; `P:` = crates/player/src/; `U:` = crates/player-ui/src/; `R:` = crates/render/src/; `I:` = crates/story/src/; `X:` = crates/export/src/; `G:` = crates/store/src/; `A:` = crates/a11y/src/; `B:` = experiments/ux-builder-v2/.

## Conteggi
- Voci: 344. RIPROPORRE: 326. ESCLUDERE (ecosistema Articulate, bisogno conservato): 18.
- Stato in SCORMCraft: si 70, parziale 179, no 91, non verificato 4.
- Priorità: P1 57, P2 119, P3 168.

| Capacità | si | parziale | no | ? | n.a. |
|---|---|---|---|---|---|
| CREA | 155 | 54 | 117 | 2 | 16 |
| RECUPERA | 52 | 73 | 126 | 3 | 90 |
| MODIFICA | 148 | 66 | 112 | 4 | 14 |
| SALVA | 207 | 30 | 63 | 4 | 40 |
| RIESPORTA | 205 | 24 | 78 | 11 | 26 |

| Sezione | voci | si | parziale | no | non verificato | P1 |
|---|---|---|---|---|---|---|
| Scene, slide, layout, master | 24 | 6 | 14 | 4 | 0 | 3 |
| Oggetti sul canvas | 26 | 4 | 15 | 7 | 0 | 1 |
| Stati | 15 | 6 | 7 | 2 | 0 | 3 |
| Layer | 13 | 7 | 4 | 2 | 0 | 2 |
| Trigger: azioni, eventi, condizioni | 33 | 8 | 16 | 9 | 0 | 8 |
| Variabili | 14 | 3 | 5 | 6 | 0 | 3 |
| Timeline | 14 | 5 | 8 | 1 | 0 | 1 |
| Animazioni, transizioni, motion path | 18 | 4 | 12 | 2 | 0 | 0 |
| Interazioni | 13 | 0 | 9 | 3 | 1 | 0 |
| Quiz | 45 | 6 | 24 | 15 | 0 | 12 |
| Media, audio, sottotitoli, TTS | 20 | 2 | 11 | 6 | 1 | 3 |
| Screen recording e simulazioni | 6 | 0 | 1 | 5 | 0 | 0 |
| Player | 25 | 7 | 15 | 3 | 0 | 7 |
| Accessibilità | 15 | 2 | 10 | 2 | 1 | 5 |
| Temi | 9 | 1 | 7 | 1 | 0 | 1 |
| Anteprima | 7 | 1 | 4 | 1 | 1 | 2 |
| Pubblicazione e tracciamento | 22 | 5 | 7 | 10 | 0 | 6 |
| Traduzione | 12 | 0 | 4 | 8 | 0 | 0 |
| Funzioni AI | 7 | 0 | 4 | 3 | 0 | 0 |
| Review | 6 | 3 | 2 | 1 | 0 | 0 |

## P1 da fare, in ordine
1. S-QUI-21 Feedback: nessuno, per domanda, per scelta (parziale): ALTO RISCHIO: l'import tiene solo il testo della voce AI del layer di feedback; testo e grafica dei layer di feedback si perdono
2. S-PLY-10 Navigazione ristretta (parziale): l'import non scrive la navigazione: il corso diventa Linear senza salti (predefinito di course.rs), anche se in Storyline era libero
3. S-PUB-12 Completamento per slide viste (% o numero; tutte, menu, con esclusioni) (parziale): l'import non scrive regole: vale il predefinito "tutte le slide"
4. S-PUB-13 Completamento per quiz (parziale): regola sul punteggio non importata: vale "tutte le slide"
5. S-PUB-15 Stato riportato: Passed/Incomplete, Passed/Failed, Completed/Incomplete, Completed/Failed (parziale): stato calcolato dal player, non scelto dall'autore
6. S-TRG-30 Else (due azioni alternative) (no): si fa con due trigger; l'import non legge un ramo else: possibile perdita senza nota, da provare
7. S-QUI-25 Branching: successiva, precedente, scena, slide, result slide (parziale): ramificazione con trigger sugli esiti; non recuperata dall'import
8. S-QUI-34 Result slide: graded, survey, vuota, combinata (parziale): Studio non crea la slide risultati (solo import, JSON/MCP)
9. S-QUI-1 Graded: vero/falso (parziale): import: solo come scelta multipla se l'oggetto è multiChoiceIntr; nessun campione vero/falso provato
10. S-QUI-3 Graded: risposta multipla (parziale): servono 2-50 scelte e una corretta, altrimenti resta slide normale
11. S-QUI-4 Graded: completamento (fill in the blank) (parziale): non importato
12. S-QUI-6 Graded: abbinamento drag e a tendina (parziale): un solo stile di abbinamento; non importato
13. S-QUI-28 Mescolamento risposte (parziale): mescola solo gli abbinamenti, sempre; scelte multiple mai
14. S-TRG-1 Modello azione + quando + condizioni, con wizard e modifica inline (parziale): modifica dal pannello, non inline; l'import scarta con nota ciò che non mappa
15. S-TRG-4 Azione: cambia stato / posa di un oggetto (parziale): recuperato solo "imposta stato" verso stati esistenti
16. S-TRG-6 Azione: imposta/calcola variabile (parziale): niente divisione, assegnazione da altra variabile saltata
17. S-TRG-8 Azione: invia interazione / mostra risultato o feedback (parziale): mostra risultato come azione propria no
18. S-TRG-26 Condizione su variabile (anche built-in) (parziale): variabili interne Storyline (tranne punteggio) fanno saltare il trigger
19. S-VAR-8 Built-in quiz: Question.Correct, percentuali, punti, Passed, Combined* (parziale): solo i 5 valori di punteggio; niente Question.Correct, Passed, Combined; più quiz fusi in uno
20. S-MED-4 Video da siti (YouTube, Vimeo) (parziale): YouTube/Vimeo nel player; inserimento da indirizzo in Studio non trovato
21. S-MED-13 Editor sottotitoli con segnaposto da rilevamento del parlato (parziale): tempi da pause/copione, non da riconoscimento vocale; captions dei video non importate
22. S-MED-15 Import SRT, SBV, SUB, VTT (automatico con stesso nome file) (parziale): SRT e VTT; SBV e SUB no; nessun abbinamento automatico per nome
23. S-ACC-2 Testo alternativo per oggetto (parziale): l'import legge l'alt solo delle immagini
24. S-ACC-4 Ordine di focus personalizzato (parziale): campo nello schema; UI e uso nel player non trovati
25. S-ACC-12 Marker, hotspot e tendine da tastiera (parziale): blocchi con clic raggiungibili da tastiera; marker e tendine non verificati
26. S-ACC-14 Limite noto: drag and drop non usabile da tastiera (parziale): domanda: prendi e posa senza trascinare; drag libero con trigger senza alternativa verificata
27. S-STR-1 Scene con numerazione e riordino (parziale): le scene non si riordinano (manca un'operazione di spostamento scena)
28. S-STR-21 Feedback master (parziale): aspetto del pannello domanda, non layer di feedback; non recuperato
29. S-TEM-1 Temi design (stili testo, colori, font, master, feedback master) (parziale): colori e font; master e feedback master non come tema
30. S-PLY-1 Tab Menu multilivello (parziale): due livelli (scena, slide); struttura menu personalizzata non importata
31. S-PLY-24 Player responsive e limiti di orientamento (parziale): responsive si; limite di orientamento solo nello schema
32. S-PRV-5 Anteprima desktop, tablet, telefono nei due orientamenti (parziale): desktop e telefono verticale; tablet e orizzontale no

P1 già coperti, da non rompere (25): S-STR-24, S-OBJ-3, S-STA-1, S-STA-4, S-STA-5, S-LAY-1, S-LAY-9, S-TRG-2, S-TRG-3, S-VAR-1, S-VAR-5, S-TML-1, S-QUI-2, S-QUI-26, S-QUI-27, S-QUI-35, S-PLY-3, S-PLY-15, S-PLY-17, S-PLY-23, S-ACC-1, S-PRV-1, S-PUB-1, S-PUB-2, S-PUB-16.

## Matrice
Colonne C R M S E = CREA, RECUPERA, MODIFICA, SALVA, RIESPORTA.

### Scene, slide, layout, master

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-STR-1 | Scene con numerazione e riordino | RIPROPORRE | parziale (S:thumbnails.rs:45, S:story/ops.rs:57, I:build.rs:160). le scene non si riordinano (manca un'operazione di spostamento scena) | si | si | parziale | si | si | AB: avanzato scene; semplice capitoli/lezioni | P1 | - |
| S-STR-2 | Story View | RIPROPORRE | si (S:story/mod.rs:1) | si | n.a. | si | n.a. | n.a. | A: vista mappa | P3 | S-STR-1 |
| S-STR-3 | Nuova slide con stesso layout (un clic, Ctrl+M) | RIPROPORRE | parziale (S:actions.rs:59, S:actions.rs:510). non esiste il comando "stesso layout"; si duplica | parziale | n.a. | parziale | si | si | A: galleria nuova slide; B: '+' tra blocchi | P3 | - |
| S-STR-4 | Slide View / Form View | RIPROPORRE | no (S:inspector/slide.rs:504). le impostazioni domanda stanno nel pannello, non è una seconda vista | no | n.a. | no | n.a. | n.a. | A: modulo domanda accanto al canvas; B: la domanda è già un modulo | P3 | S-QUI-2 |
| S-STR-5 | Dimensione slide predefinita | RIPROPORRE | parziale (S:ribbon/design.rs:15, I:build.rs:218). dimensione per corso, non un predefinito per i nuovi progetti | si | n.a. | si | si | si | A: Slide Size | P3 | - |
| S-STR-6 | Avanzamento slide automatico o su azione | RIPROPORRE | si (S:slide_props.rs:216, I:slide.rs:180) | si | si | si | si | si | A: proprietà slide | P2 | - |
| S-STR-7 | Alla rivisita: decisione automatica | RIPROPORRE | si (S:slide_props.rs:253, I:slide.rs:184) | si | si | si | si | si | A: proprietà slide | P3 | - |
| S-STR-8 | Alla rivisita: riprendi stato salvato | RIPROPORRE | si (S:slide_props.rs:255, I:slide.rs:183) | si | si | si | si | si | A: proprietà slide | P3 | - |
| S-STR-9 | Alla rivisita: ripristina stato iniziale | RIPROPORRE | si (S:slide_props.rs:254, I:slide.rs:182) | si | si | si | si | si | A: proprietà slide | P3 | - |
| S-STR-10 | Assegnazione slide domanda a una result slide | RIPROPORRE | no (P:engine.rs:1747). un solo punteggio per corso | no | no | no | no | no | A: proprietà slide | P3 | S-QUI-34, S-QUI-33 |
| S-STR-11 | Pulsanti Prev/Next/Submit per slide | RIPROPORRE | parziale (S:slide_props.rs:263, I:slide.rs:272). il pulsante Submit per slide non viene recuperato | si | parziale | si | si | si | A: proprietà slide | P2 | - |
| S-STR-12 | Gesti swipe avanti/indietro | RIPROPORRE | parziale (U:app.rs:565, C:slides.rs:167). interruttore a livello corso nello schema, non per slide; nessuna UI trovata | no | no | no | parziale | parziale | A: proprietà slide | P3 | S-PLY-24 |
| S-STR-13 | Funzioni player personalizzate per slide | RIPROPORRE | parziale (S:slide_props.rs:263, I:slide.rs:272). deroga solo per i pulsanti di navigazione | si | parziale | si | si | si | A: proprietà slide | P3 | S-PLY-20 |
| S-STR-14 | Slide master multipli | RIPROPORRE | parziale (S:masters.rs:14, C:blocks.rs:1466, I:build.rs:299). più master si; all'import diventano oggetti bloccati copiati su ogni slide | si | parziale | si | si | si | A: master | P2 | S-TEM-3 |
| S-STR-15 | Master: rinomina, duplica, preserva, elimina, mostra slide che lo usano | RIPROPORRE | parziale (S:masters.rs:37, S:slide_props.rs:344). mancano rinomina, duplica, preserva, elenco d'uso (non trovati) | parziale | no | parziale | si | si | A: master | P3 | S-STR-14 |
| S-STR-16 | Layout sotto il master | RIPROPORRE | no (C:blocks.rs:1466). un solo livello, nessun layout ereditato | no | no | no | no | no | A: master | P3 | S-STR-14 |
| S-STR-17 | Segnaposto contenuto, testo, immagine, personaggio, video, web object, titolo | RIPROPORRE | parziale (C:blocks.rs:1437, I:slide.rs:47). segnaposto nello schema ma senza UI; l'import li usa solo per impaginare | no | parziale | no | parziale | ? | A: master; B: modelli di lezione | P3 | S-STR-14 |
| S-STR-18 | Nascondi grafica di sfondo e sfondo per singolo layout | RIPROPORRE | parziale (S:ribbon/design.rs:71, I:slide.rs:108). sfondo per slide si; grafica master per layout solo all'import | parziale | parziale | parziale | si | si | A: master | P3 | S-STR-14 |
| S-STR-19 | Cambio layout di una o più slide esistenti | RIPROPORRE | parziale (S:designs.rs:1, B:core/modelli.js:81). cambio impaginazione di una slide, non di più slide insieme | si | n.a. | si | si | si | A: Designs; B: modelli | P2 | S-STR-16 |
| S-STR-20 | Trigger sul master (eseguiti prima di quelli di slide e layer) | RIPROPORRE | parziale (I:slide.rs:151). i trigger di layout sono copiati su ogni slide; i master SCORMCraft non hanno trigger | no | parziale | no | si | si | A: master | P3 | S-STR-14, S-TRG-1 |
| S-STR-21 | Feedback master | RIPROPORRE | parziale (S:player_questions.rs:1, C:course.rs:364). aspetto del pannello domanda, non layer di feedback; non recuperato | parziale | no | parziale | si | si | A e B: aspetto feedback nel tema | P1 | S-QUI-21 |
| S-STR-22 | Template di slide pronti | ESCLUDERE: catalogo di modelli del fornitore. Bisogno: Libreria di modelli riusabili. Equivalente: modelli propri di lezione e di slide, pacchetti tema | parziale (S:actions.rs:499, B:core/modelli.js:81) | si | no | si | si | si | AB: modelli | P2 | - |
| S-STR-23 | Team Slides | ESCLUDERE: servizio cloud di squadra Articulate. Bisogno: Riuso di slide in team. Equivalente: libreria di slide condivisa del proprio tenant (da fare) | no (S:components.rs:1). i componenti si riusano solo dentro il corso | no | no | no | no | no | A: libreria condivisa di slide | P3 | S-STR-22 |
| S-STR-24 | Import di Storyline, PowerPoint, Studio | RIPROPORRE | si (V:import.rs:77, I:lib.rs:56). Storyline, PowerPoint e SCORM si; unica esclusione i file Articulate Studio | n.a. | parziale | n.a. | si | ? | AB: import dalla libreria | P1 | - |

### Oggetti sul canvas

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-OBJ-1 | Forme con testo interno | RIPROPORRE | si (S:ribbon/insert.rs:91, I:shapes.rs:699) | si | si | si | si | si | A | P2 | - |
| S-OBJ-2 | Fumetti/didascalie | RIPROPORRE | parziale (I:preset.rs:142). recupero come disegno; nel menu forme non risulta un fumetto | parziale | si | parziale | si | si | A: forme | P3 | S-OBJ-1 |
| S-OBJ-3 | Pulsanti con stati predefiniti | RIPROPORRE | si (S:ribbon/insert.rs:107, I:shapes.rs:852, I:import_tests.rs:125) | si | si | si | si | si | AB: pulsante; semplice con stili da tema | P1 | S-STA-1 |
| S-OBJ-4 | Button set | RIPROPORRE | no (P:interact.rs:68). selected si alterna sul singolo blocco, senza esclusione | no | no | no | parziale | parziale | A: proprietà gruppo | P2 | S-STA-4 |
| S-OBJ-5 | Hotspot | RIPROPORRE | si (S:ribbon/insert.rs:109, I:shapes.rs:1204, I:import_tests.rs:716). hotspot ovali/liberi diventano rettangoli | si | si | si | si | si | A | P2 | - |
| S-OBJ-6 | Immagini (editor incluso, SVG) | RIPROPORRE | parziale (I:shapes.rs:1102, S:ribbon/insert.rs:82, C:blocks.rs:743). nessun editor immagine in Studio; ritaglio recuperato ma non modificabile | si | parziale | parziale | si | si | AB: immagine | P2 | S-MED-7 |
| S-OBJ-7 | Segnaposto immagine di qualsiasi forma | RIPROPORRE | parziale (S:inspector/block.rs:210). si cambia il file mantenendo il blocco; segnaposto a forma libera no | parziale | parziale | parziale | si | si | A | P3 | S-OBJ-6 |
| S-OBJ-8 | Personaggi fotografici e illustrati con pose/espressioni | ESCLUDERE: personaggi proprietari in licenza Articulate. Bisogno: Persone illustrate con espressioni. Equivalente: immagini proprie o a licenza aperta, con varianti come stati | parziale (C:blocks.rs:286, I:shapes.rs:116). recuperati come immagine; Studio non crea personaggi | no | parziale | parziale | si | si | A: libreria personaggi | P3 | S-ANI-1 |
| S-OBJ-9 | Contenuti stock (Content Library) | ESCLUDERE: Content Library in abbonamento. Bisogno: Libreria media cercabile. Equivalente: libreria media del tenant; eventuale fonte a licenza aperta | parziale (T:assets.rs:181). libreria dei propri file, nessun catalogo stock | parziale | n.a. | parziale | si | si | AB: libreria media | P3 | S-MED-7 |
| S-OBJ-10 | Campo inserimento testo con limite caratteri | RIPROPORRE | no (I:shapes.rs:138). nessun blocco campo di testo | no | no | no | no | no | A; B: blocco risposta aperta | P2 | S-VAR-2 |
| S-OBJ-11 | Campo numerico (decimali e negativi) | RIPROPORRE | parziale (C:blocks.rs:1053). solo slider e dial raccolgono numeri | no | no | no | no | no | A | P2 | S-OBJ-10 |
| S-OBJ-12 | Tabelle | RIPROPORRE | no (R:html.rs:16). la sanificazione HTML non ammette table; tabelle Storyline saltate con nota | no | no | no | no | no | AB: blocco tabella | P2 | - |
| S-OBJ-13 | Equazioni LaTeX | RIPROPORRE | no (R:html.rs:16) | no | no | no | no | no | AB: blocco formula | P3 | S-OBJ-12 |
| S-OBJ-14 | Web object | RIPROPORRE | parziale (S:ribbon/insert.rs:72, R:components/content.rs:344, I:shapes.rs:138). codice incorporato in sandbox; il web object Storyline non viene recuperato | si | no | si | si | si | A: Embed; B: blocco incorpora | P2 | - |
| S-OBJ-15 | Immagini 360 con hotspot e marker | RIPROPORRE | no (I:shapes.rs:138) | no | no | no | no | no | A: blocco panorama | P3 | S-OBJ-5 |
| S-OBJ-16 | Scrolling panel | RIPROPORRE | parziale (C:blocks.rs:1084, C:slides.rs:556, S:slide_props.rs:319). scorre la slide intera; il pannello esiste nello schema ma non si inserisce ne si importa | no | no | parziale | si | si | A; B: pagina già a scorrimento | P2 | - |
| S-OBJ-17 | Zoom region | RIPROPORRE | no (C:blocks.rs:958) | no | no | no | no | no | A: timeline | P3 | S-TML-1 |
| S-OBJ-18 | Posizione e misure precise, snap, allineamento, x/y | RIPROPORRE | si (S:canvas/geom.rs:1, S:inspector/block.rs:118) | si | si | si | si | si | A | P2 | - |
| S-OBJ-19 | Angoli arrotondati numerici e unione forme | RIPROPORRE | parziale (C:styling.rs:15, S:inspector/block.rs:171). raggio numerico si; unione forme no | parziale | parziale | parziale | si | si | A | P3 | S-OBJ-1 |
| S-OBJ-20 | Format Painter | RIPROPORRE | parziale (S:styles.rs:1). stili salvati al posto del pennello | parziale | n.a. | parziale | si | si | A | P3 | S-OBJ-22 |
| S-OBJ-21 | Paste Special | RIPROPORRE | no (S:actions.rs:256). si incolla solo il blocco | no | n.a. | no | si | si | A | P3 | S-ANI-14, S-TRG-32 |
| S-OBJ-22 | Stili di testo | RIPROPORRE | parziale (S:styles.rs:1, C:course.rs:143, I:build.rs:407). stili testo Storyline non recuperati come stili | si | no | si | si | si | AB: stili dal tema | P2 | S-TEM-1 |
| S-OBJ-23 | Autofit testo | RIPROPORRE | parziale (C:styling.rs:548, I:shapes.rs:932). nessun controllo in Studio | no | parziale | no | si | si | A | P3 | - |
| S-OBJ-24 | Sostituzione e rilevamento font mancanti | RIPROPORRE | parziale (S:ribbon/design.rs:96, I:fonts.rs:18). rilevamento mancanti solo all'import, con font aperto sostitutivo | si | n.a. | parziale | si | si | AB | P2 | S-TEM-4 |
| S-OBJ-25 | Hyperlink con stati | RIPROPORRE | parziale (I:shapes.rs:403). solo link https; nessuno stato hover/visitato | no | parziale | parziale | si | si | A | P3 | - |
| S-OBJ-26 | Elenchi, spaziature, legature, RTL, double-byte | RIPROPORRE | parziale (I:text.rs:522, R:html.rs:62). elenchi e spaziature si; RTL non trovato | parziale | parziale | parziale | ? | ? | AB | P2 | S-TRD-7 |

### Stati

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-STA-1 | Normal | RIPROPORRE | si (S:inspector/states.rs:1, I:shapes.rs:1008) | si | si | si | si | si | AB | P1 | - |
| S-STA-2 | Hover | RIPROPORRE | parziale (S:inspector/states.rs:1, R:states.rs:139, I:shapes.rs:1008). recuperate solo le differenze di riempimento, bordo, testo, immagine piena | si | parziale | si | si | si | A; B: dal tema | P2 | S-STA-1 |
| S-STA-3 | Down | RIPROPORRE | parziale (S:inspector/states.rs:1, C:blocks.rs:25). down non è uno stato integrato: esiste solo come stato con nome | parziale | parziale | parziale | parziale | parziale | A | P3 | S-STA-1 |
| S-STA-4 | Selected | RIPROPORRE | si (P:interact.rs:71, I:shapes.rs:1008) | si | si | si | si | si | AB | P1 | S-STA-1 |
| S-STA-5 | Visited | RIPROPORRE | si (P:interact.rs:77, I:shapes.rs:1008) | si | si | si | si | si | AB | P1 | S-STA-1 |
| S-STA-6 | Disabled | RIPROPORRE | si (R:components.rs:559, C:blocks.rs:25) | si | si | si | si | si | A | P2 | S-STA-1 |
| S-STA-7 | Hidden | RIPROPORRE | si (R:motion.rs:21) | si | si | si | si | si | A | P2 | S-STA-1 |
| S-STA-8 | Drag Over | RIPROPORRE | no (C:blocks.rs:25). si può creare uno stato con quel nome ma nulla lo attiva | parziale | parziale | parziale | parziale | no | A | P3 | S-INT-1 |
| S-STA-9 | Drop Correct / Drop Incorrect | RIPROPORRE | parziale (C:blocks.rs:26). stati presenti; attivazione automatica al rilascio non trovata | parziale | parziale | parziale | si | parziale | A | P2 | S-INT-1, S-STA-1 |
| S-STA-10 | Ritardo stati di drop fino all'invio | RIPROPORRE | no (P:engine.rs:1709) | no | no | no | no | no | A | P3 | S-STA-9 |
| S-STA-11 | Espressioni personaggio (12) | ESCLUDERE: legate ai personaggi Articulate. Bisogno: Varianti di un personaggio. Equivalente: stati con immagine per qualunque figura | parziale (C:blocks.rs:286). recupero solo come stati/immagini, non verificato | no | parziale | no | si | si | A: varianti personaggio | P3 | S-OBJ-8 |
| S-STA-12 | Stato iniziale | RIPROPORRE | si (S:inspector/states.rs:92, I:shapes.rs:337) | si | si | si | si | si | A | P2 | S-STA-1 |
| S-STA-13 | Stati personalizzati: crea, duplica, rinomina, riordina, elimina, reset | RIPROPORRE | parziale (S:inspector/states_model.rs:1). duplica e riordino non trovati | si | n.a. | parziale | si | si | A | P2 | S-STA-1 |
| S-STA-14 | Immagini come stati, anche in blocco | RIPROPORRE | parziale (I:shapes.rs:1077). immagine come stato solo da import | no | parziale | no | parziale | parziale | A | P3 | S-STA-13 |
| S-STA-15 | Editor stati con attenuazione dello sfondo | RIPROPORRE | parziale (S:inspector/states.rs:218). anteprima dello stato, senza editor dedicato | si | n.a. | si | n.a. | n.a. | A | P3 | S-STA-13 |

### Layer

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-LAY-1 | Layer con timeline, animazioni e transizioni proprie | RIPROPORRE | si (S:layers.rs:1, C:slides.rs:294, I:import_tests.rs:259) | si | si | si | si | si | A; B: generati da schede/fisarmonica | P1 | - |
| S-LAY-2 | Duplica, copia tra slide, rinomina, riordina, elimina | RIPROPORRE | parziale (S:layers.rs:179, S:layers.rs:344). copia tra slide non trovata | si | n.a. | parziale | si | si | A | P2 | S-LAY-1 |
| S-LAY-3 | Modifica/duplica di più layer insieme | RIPROPORRE | no (S:layers.rs:423) | no | n.a. | no | n.a. | n.a. | A | P3 | S-LAY-2 |
| S-LAY-4 | Visibilità e attenuazione in editor | RIPROPORRE | si (S:layers.rs:303) | si | n.a. | si | n.a. | n.a. | A | P2 | S-LAY-1 |
| S-LAY-5 | Nascondi altri layer | RIPROPORRE | si (S:layers.rs:470, I:slide.rs:244) | si | si | si | si | si | A | P2 | S-LAY-1 |
| S-LAY-6 | Nascondi oggetti del layer base (tutti o singoli) | RIPROPORRE | parziale (S:layers.rs:465, I:slide.rs:239). tutti si, singoli no; non recuperato | si | no | si | si | si | A | P2 | S-LAY-1 |
| S-LAY-7 | Nascondi il layer a fine timeline | RIPROPORRE | si (S:layers.rs:438, I:slide.rs:245) | si | si | si | si | si | A | P2 | S-LAY-1 |
| S-LAY-8 | Allow seeking: sì, no, automatico | RIPROPORRE | no (C:slides.rs:294) | no | no | no | no | no | A | P3 | S-PLY-13 |
| S-LAY-9 | Formato Layer o Dialog | RIPROPORRE | si (R:components.rs:415, S:layers.rs:454, I:slide.rs:231) | si | si | si | si | si | AB | P1 | S-LAY-1 |
| S-LAY-10 | Etichetta e descrizione del dialog per screen reader | RIPROPORRE | parziale (R:components.rs:417). etichetta = nome del layer; nessuna descrizione | parziale | parziale | parziale | si | si | A | P2 | S-LAY-9 |
| S-LAY-11 | Impedisci clic sugli altri layer | RIPROPORRE | si (S:layers.rs:460, I:slide.rs:238) | si | si | si | si | si | A | P2 | S-LAY-1 |
| S-LAY-12 | Metti in pausa la timeline base | RIPROPORRE | si (S:layers.rs:475, I:slide.rs:246) | si | si | si | si | si | A | P2 | S-TML-1 |
| S-LAY-13 | Alla rivisita: automatico, ripristina, riprendi | RIPROPORRE | parziale (S:layers.rs:445, I:slide.rs:247). manca "automatico" | si | parziale | si | si | si | A | P3 | S-LAY-1 |

### Trigger: azioni, eventi, condizioni

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-TRG-1 | Modello azione + quando + condizioni, con wizard e modifica inline | RIPROPORRE | parziale (S:triggers/editor.rs:1, I:trigger.rs:25, I:import_tests.rs:274). modifica dal pannello, non inline; l'import scarta con nota ciò che non mappa | si | parziale | si | si | si | A; B: nascosto dietro le interazioni | P1 | S-VAR-1 |
| S-TRG-2 | Azione: mostra layer | RIPROPORRE | si (S:triggers/kinds.rs:80, I:trigger.rs:206) | si | si | si | si | si | A | P1 | S-LAY-1 |
| S-TRG-3 | Azione: vai a slide o scena | RIPROPORRE | si (S:triggers/kinds.rs:74, S:triggers/kinds.rs:75, I:trigger.rs:181) | si | si | si | si | si | AB | P1 | S-STR-1 |
| S-TRG-4 | Azione: cambia stato / posa di un oggetto | RIPROPORRE | parziale (S:triggers/kinds.rs:94, I:trigger.rs:248). recuperato solo "imposta stato" verso stati esistenti | si | parziale | si | si | si | A | P1 | S-STA-13 |
| S-TRG-5 | Azione: alterna stato nascosto o disabilitato | RIPROPORRE | parziale (S:triggers/kinds.rs:82, I:trigger.rs:251). toggle solo per layer e variabili booleane | parziale | no | parziale | si | si | A | P3 | S-TRG-4 |
| S-TRG-6 | Azione: imposta/calcola variabile | RIPROPORRE | parziale (S:triggers/kinds.rs:89, I:trigger.rs:315). niente divisione, assegnazione da altra variabile saltata | si | parziale | si | si | si | A | P1 | S-VAR-3 |
| S-TRG-7 | Azione: apri lightbox | RIPROPORRE | si (S:triggers/kinds.rs:97, I:trigger.rs:197) | si | si | si | si | si | A | P2 | - |
| S-TRG-8 | Azione: invia interazione / mostra risultato o feedback | RIPROPORRE | parziale (S:triggers/kinds.rs:90, S:triggers/kinds.rs:92, I:trigger.rs:231). mostra risultato come azione propria no | si | parziale | si | si | si | A; B: automatico nel quiz | P1 | S-QUI-2 |
| S-TRG-9 | Azione: salta a tempo o cue point | RIPROPORRE | no (S:triggers/kinds.rs:88, I:trigger.rs:240) | no | no | no | no | no | A | P3 | S-TML-8 |
| S-TRG-10 | Azione: imposta focus | RIPROPORRE | no (I:trigger.rs:240). nessuna azione focus | no | no | no | no | no | A | P2 | S-ACC-4 |
| S-TRG-11 | Azione: stampa slide | RIPROPORRE | no (I:trigger.rs:240) | no | no | no | no | no | A | P3 | - |
| S-TRG-12 | Azione: email e stampa risultati | RIPROPORRE | no (I:trigger.rs:240) | no | no | no | no | no | A | P3 | S-QUI-44 |
| S-TRG-13 | Azione: completa corso | RIPROPORRE | parziale (S:inspector/completion.rs:28). si ottiene con variabile + regola di completamento | parziale | no | parziale | si | si | A | P2 | S-PUB-14 |
| S-TRG-14 | Azione: statement xAPI personalizzato | ESCLUDERE: formulazione legata a Storyline; il bisogno è tracciare eventi scelti. Bisogno: Tracciare eventi scelti dall'autore. Equivalente: azione che invia uno statement xAPI definito dall'autore | no (P:xapi.rs:1). solo statement standard | no | no | no | no | no | A: xAPI avanzato | P3 | S-PUB-3 |
| S-TRG-15 | Azione: esegui JavaScript | RIPROPORRE | no (I:trigger.rs:240). scelta di sicurezza da decidere prima; Embed in sandbox non parla col corso | no | no | no | no | no | A | P3 | - |
| S-TRG-16 | Azione: mostra risposte corrette, rivedi solo errate, azzera risultati | RIPROPORRE | parziale (S:inspector/slide.rs:114, P:engine.rs:1702, S:triggers/kinds.rs:98). solo ripasso della slide e riavvio corso | parziale | parziale | parziale | parziale | parziale | A e B | P2 | S-QUI-41 |
| S-TRG-17 | Evento: clic (anche destro, hover, clic esterno) | RIPROPORRE | parziale (S:triggers/kinds.rs:259, I:trigger.rs:88). clic e hover si; destro e clic esterno no | si | parziale | si | si | si | A | P2 | - |
| S-TRG-18 | Evento: tasto premuto | RIPROPORRE | parziale (S:triggers/kinds.rs:272, U:app.rs:523, I:trigger.rs:158). non recuperato dall'import | si | no | si | si | si | A | P2 | S-ACC-8 |
| S-TRG-19 | Evento: timeline inizia, finisce o raggiunge un punto | RIPROPORRE | parziale (S:triggers/kinds.rs:263, I:trigger.rs:116). i trigger su cue point vengono saltati | si | parziale | si | si | si | A | P2 | S-TML-1 |
| S-TRG-20 | Evento: variabile cambia | RIPROPORRE | si (S:triggers/kinds.rs:264, I:trigger.rs:137) | si | si | si | si | si | A | P2 | S-VAR-1 |
| S-TRG-21 | Evento: animazione completata | RIPROPORRE | parziale (S:triggers/kinds.rs:266, I:trigger.rs:134). solo fine motion path | si | parziale | si | si | si | A | P3 | S-ANI-7 |
| S-TRG-22 | Evento: oggetto entra o esce dalla slide | RIPROPORRE | no (I:trigger.rs:97). entrata approssimata a inizio slide; uscita assente | no | parziale | no | parziale | parziale | A | P3 | S-TML-1 |
| S-TRG-23 | Evento: oggetti si intersecano (trascinamento o animazione) | RIPROPORRE | parziale (S:triggers/kinds.rs:271, R:components.rs:732). solo rilascio di un oggetto su un altro | si | no | si | si | si | A | P3 | S-INT-1 |
| S-TRG-24 | Evento: pulsanti player Prev, Next, Submit | RIPROPORRE | parziale (S:triggers/kinds.rs:269, I:trigger.rs:93). Next e Prev si, Submit no | si | parziale | si | si | si | A | P2 | S-STR-11 |
| S-TRG-25 | Evento: dial o slider mosso | RIPROPORRE | si (S:triggers/kinds.rs:264, I:trigger.rs:136). tramite cambio della variabile legata | si | si | si | si | si | A | P3 | S-INT-3 |
| S-TRG-26 | Condizione su variabile (anche built-in) | RIPROPORRE | parziale (S:triggers/condition_fields.rs:1, I:trigger.rs:364, I:import_tests.rs:410). variabili interne Storyline (tranne punteggio) fanno saltare il trigger | si | parziale | si | si | si | A | P1 | S-VAR-8 |
| S-TRG-27 | Condizione sullo stato di un oggetto | RIPROPORRE | si (C:interactions.rs:900, I:trigger.rs:383). misto stato + OR saltato | si | si | si | si | si | A | P2 | S-STA-5 |
| S-TRG-28 | Condizione sulla finestra (es. slide in lightbox) | RIPROPORRE | no (I:trigger.rs:364) | no | no | no | no | no | A | P3 | S-INT-12 |
| S-TRG-29 | Condizioni multiple AND/OR, riordino e duplica | RIPROPORRE | parziale (C:interactions.rs:867, S:triggers/model.rs:36). AND/OR si; riordino/duplica della singola condizione non verificato | si | parziale | si | si | si | A | P2 | S-TRG-26 |
| S-TRG-30 | Else (due azioni alternative) | RIPROPORRE | no (C:interactions.rs:916, I:trigger.rs:25). si fa con due trigger; l'import non legge un ramo else: possibile perdita senza nota, da provare | no | ? | no | no | no | A | P1 | S-TRG-26 |
| S-TRG-31 | Attiva/disattiva singolo trigger | RIPROPORRE | si (S:triggers/pane.rs:267, I:trigger.rs:54) | si | si | si | si | si | A | P2 | - |
| S-TRG-32 | Copia, incolla, incolla condizioni, sposta, elimina in blocco | RIPROPORRE | parziale (S:triggers/model.rs:112, S:triggers/all.rs:1). duplica e elimina; copia tra slide non trovata | parziale | n.a. | parziale | si | si | A | P3 | S-TRG-1 |
| S-TRG-33 | Pannello trigger per categorie, raggruppamento, riordino, non assegnati | RIPROPORRE | si (S:triggers/pane.rs:1, S:triggers/all.rs:1) | si | n.a. | si | n.a. | n.a. | A | P2 | - |

### Variabili

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-VAR-1 | Vero/falso | RIPROPORRE | si (S:variables.rs:1, I:build.rs:275, I:story.rs:253) | si | si | si | si | si | A | P1 | - |
| S-VAR-2 | Testo (fino a 32.767 caratteri) | RIPROPORRE | parziale (I:build.rs:274, C:interactions.rs:322). limite 5000 caratteri contro 32767: troncato | si | si | parziale | si | parziale | A | P2 | - |
| S-VAR-3 | Numero, fisso o casuale in intervallo | RIPROPORRE | parziale (I:build.rs:273, S:variables.rs:1). numero fisso si, casuale no | si | parziale | si | si | si | A | P2 | - |
| S-VAR-4 | Creazione automatica da slider, dial, campi input, result slide | RIPROPORRE | parziale (S:inspector/block.rs:474). la variabile si sceglie, non si crea da sola | si | no | si | si | si | A | P3 | S-INT-3 |
| S-VAR-5 | Riferimento a variabile nel testo | RIPROPORRE | si (R:html.rs:84, P:engine.rs:1769, I:shapes.rs:736). solo variabili autore e punteggio | si | si | si | si | si | A | P1 | S-VAR-1 |
| S-VAR-6 | Conteggio utilizzi e report dei riferimenti | RIPROPORRE | si (S:variables.rs:282) | si | n.a. | si | n.a. | n.a. | A | P3 | S-VAR-1 |
| S-VAR-7 | Built-in accessibilità: AccessibleText, DisplayCaptions, ZoomToFit | RIPROPORRE | no (U:prefs.rs:1). preferenze del discente non esposte come variabili | no | no | no | no | no | A | P3 | S-ACC-6 |
| S-VAR-8 | Built-in quiz: Question.Correct, percentuali, punti, Passed, Combined* | RIPROPORRE | parziale (C:interactions.rs:358, I:build.rs:187, I:import_tests.rs:1271). solo i 5 valori di punteggio; niente Question.Correct, Passed, Combined; più quiz fusi in uno | si | parziale | si | si | si | A | P1 | S-QUI-35 |
| S-VAR-9 | Built-in menu: numero, titolo, riferimento slide, viste, totali, progresso, sezioni | RIPROPORRE | no (C:interactions.rs:358) | no | no | no | no | no | A | P3 | S-PLY-1 |
| S-VAR-10 | Built-in progetto e scena: numero, titolo, viste, totali, progresso | RIPROPORRE | no (C:interactions.rs:358) | no | no | no | no | no | A | P3 | - |
| S-VAR-11 | Built-in identificativi: Project.ActivityId, Slide.Id | ESCLUDERE: identificativi interni di Storyline. Bisogno: Identificativi stabili per tracciamento. Equivalente: id stabili di corso, slide e blocco già nel formato | parziale (C:course.rs:752). id stabili di corso e slide, non leggibili come variabili | no | no | no | si | si | A | P3 | S-PUB-16 |
| S-VAR-12 | Built-in tempo trascorso: progetto, scena, slide (ms) | RIPROPORRE | no (C:interactions.rs:358) | no | no | no | no | no | A | P3 | - |
| S-VAR-13 | Built-in volume audio di sottofondo | RIPROPORRE | no (C:interactions.rs:358) | no | no | no | no | no | A | P3 | S-MED-5 |
| S-VAR-14 | Built-in lingua corso e direzione RTL | RIPROPORRE | no (C:interactions.rs:358) | no | no | no | no | no | A | P3 | S-TRD-7 |

### Timeline

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-TML-1 | Inizio e durata per oggetto, trascinabili | RIPROPORRE | si (S:timeline.rs:1, I:shapes.rs:226) | si | si | si | si | si | A | P1 | - |
| S-TML-2 | Pannello ridimensionabile e sganciabile | RIPROPORRE | si (S:popout.rs:1, S:splitter.rs:1) | si | n.a. | si | n.a. | n.a. | A | P3 | - |
| S-TML-3 | Nascondi e blocca oggetti | RIPROPORRE | parziale (S:timeline.rs:344, S:timeline.rs:349). stato nascosto/bloccato di Storyline non letto dall'import | si | no | si | si | si | A | P3 | - |
| S-TML-4 | Includi/escludi da screen reader e tastiera | RIPROPORRE | parziale (S:accessibility.rs:202). si fa dal pannello accessibilita, non dalla timeline | parziale | no | parziale | si | si | A | P2 | S-ACC-5 |
| S-TML-5 | Rinomina, gruppi espandibili, ordine di sovrapposizione, multiselezione | RIPROPORRE | parziale (S:objects.rs:1, S:group.rs:1, I:shapes.rs:331) | si | si | parziale | si | si | A | P2 | - |
| S-TML-6 | Mostra fino alla fine / mostra sempre / finestra tempi esatti | RIPROPORRE | si (S:timing.rs:198, C:blocks.rs:423, I:shapes.rs:233) | si | si | si | si | si | A | P2 | S-TML-1 |
| S-TML-7 | Allinea a playhead e a cue point | RIPROPORRE | parziale (S:timing.rs:174). allineamento a cue point non trovato | si | n.a. | si | si | si | A | P3 | S-TML-8 |
| S-TML-8 | Cue point (anche al volo con tasto C) | RIPROPORRE | parziale (S:cues.rs:1, I:trigger.rs:128). cue point non importati; tasto C non verificato | si | no | si | si | si | A | P2 | S-TML-1 |
| S-TML-9 | Scrubbing e visualizzazione sul canvas | RIPROPORRE | si (S:canvas.rs:1, S:playback.rs:1) | si | n.a. | si | n.a. | n.a. | A | P2 | - |
| S-TML-10 | Durata animazioni modificabile in timeline | RIPROPORRE | parziale (S:effects.rs:1, I:shapes.rs:243). durata nel pannello animazioni; trascinamento in timeline non verificato | si | parziale | si | si | si | A | P3 | S-ANI-1 |
| S-TML-11 | Reset durata (contenuto, default o audio) | RIPROPORRE | parziale (S:slide_props.rs:240). solo lunghezza automatica dal contenuto | parziale | n.a. | parziale | si | si | A | P3 | - |
| S-TML-12 | Zoom e anteprima non interattiva | RIPROPORRE | si (S:timeline.rs:206, S:preview.rs:1) | si | n.a. | si | n.a. | n.a. | A | P3 | - |
| S-TML-13 | Sincronia automatica con la narrazione (AI) | RIPROPORRE | parziale (S:voiceover/model.rs:1). allinea i sottotitoli alla voce, non oggetti e animazioni | parziale | parziale | parziale | parziale | parziale | A | P3 | S-MED-13 |
| S-TML-14 | Timeline diversa per lingua | RIPROPORRE | no (C:slides.rs:572). una sola timeline per slide | no | no | no | no | no | A | P3 | S-TRD-1 |

### Animazioni, transizioni, motion path

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-ANI-1 | Entrata (una per oggetto; es. Fade, Fly In, Float In, Wipe, Bounce) | RIPROPORRE | parziale (S:effects.rs:59, I:shapes.rs:270, I:import_tests.rs:660). effetti senza corrispondente scartati con nota | si | parziale | si | si | si | A; B: solo preset del tema | P2 | S-TML-1 |
| S-ANI-2 | Uscita (una per oggetto) | RIPROPORRE | parziale (S:effects.rs:81, I:shapes.rs:270). effetti senza corrispondente scartati con nota | si | parziale | si | si | si | A | P2 | S-ANI-1 |
| S-ANI-3 | Enfasi (più d'una) | RIPROPORRE | parziale (S:effects.rs:36, I:shapes.rs:298). recuperate solo grow e shake | si | parziale | si | si | si | A | P3 | S-ANI-1 |
| S-ANI-4 | Opzioni effetto: direzione, forma, giri, raggi, intensità, combinazione con Fly | RIPROPORRE | parziale (S:effects.rs:59, I:shapes.rs:270). solo direzione, come effetti separati | parziale | parziale | parziale | parziale | parziale | A | P3 | S-ANI-1 |
| S-ANI-5 | Testo tutto insieme o per paragrafo | RIPROPORRE | si (S:animation_pane.rs:218). l'import non lo legge | si | no | si | si | si | A | P3 | S-ANI-1 |
| S-ANI-6 | Durata | RIPROPORRE | si (S:animation_pane.rs:206, I:shapes.rs:254) | si | si | si | si | si | A | P2 | S-ANI-1 |
| S-ANI-7 | Motion path (10 predefiniti, più di uno per oggetto) | RIPROPORRE | si (S:canvas/motion_overlay.rs:1, I:path.rs:103, I:import_tests.rs:537). 5 forme (linea, arco, cerchio, loop, libera) contro 10; massimo 20 per oggetto | si | si | si | si | si | A | P3 | S-TML-1 |
| S-ANI-8 | Nome del percorso | RIPROPORRE | no (C:blocks.rs:78). il percorso non ha nome | no | no | no | no | no | A | P3 | S-ANI-7 |
| S-ANI-9 | Punti iniziale/finale precisi con snap | RIPROPORRE | parziale (S:animation_pane.rs:349, I:path.rs:156). coordinate numeriche; snap non verificato | si | parziale | si | si | si | A | P3 | S-ANI-7 |
| S-ANI-10 | Blocca percorso | RIPROPORRE | parziale (C:blocks.rs:78, I:path.rs:107). relative nello schema; controllo in Studio non trovato | no | parziale | no | si | si | A | P3 | S-ANI-7 |
| S-ANI-11 | Easing (direzione e velocità) e inversione | RIPROPORRE | parziale (S:animation_pane.rs:388, S:animation_pane.rs:355, I:path.rs:143) | si | parziale | si | si | si | A | P3 | S-ANI-7 |
| S-ANI-12 | Punto di partenza relativo | RIPROPORRE | parziale (I:path.rs:107) | no | parziale | no | si | si | A | P3 | S-ANI-7 |
| S-ANI-13 | Orienta la forma al percorso | RIPROPORRE | si (S:animation_pane.rs:360, I:path.rs:163) | si | si | si | si | si | A | P3 | S-ANI-7 |
| S-ANI-14 | Animation Painter (anche multiplo) | RIPROPORRE | no (S:effects.rs:1) | no | n.a. | no | si | si | A | P3 | S-ANI-1 |
| S-ANI-15 | Transizioni slide e layer (17) | RIPROPORRE | parziale (S:ribbon/transitions.rs:30, I:slide.rs:255). 16 tipi; l'import ne riconosce 8, gli altri si perdono senza nota; transizioni dei layer no | si | parziale | si | si | si | A | P2 | - |
| S-ANI-16 | Direzione, durata, applica a tutti, anche su master | RIPROPORRE | parziale (S:ribbon/transitions.rs:107, I:slide.rs:268). niente sui master; direzione non recuperata | si | parziale | si | si | si | A | P3 | S-ANI-15 |
| S-ANI-17 | Transizione Morph | RIPROPORRE | parziale (S:ribbon/transitions.rs:30, U:transition.rs:4) | si | no | si | si | si | A | P3 | S-ANI-15 |
| S-ANI-18 | Animazione d'entrata JavaScript generata da descrizione | RIPROPORRE | parziale (S:effects.rs:76, C:interactions.rs:462). animazione personalizzata a proprietà, senza generazione da testo | parziale | no | parziale | si | si | A | P3 | S-ANI-1 |

### Interazioni

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-INT-1 | Drag and drop libero | RIPROPORRE | parziale (S:actions.rs:441, S:triggers/kinds.rs:271, I:question.rs:3). domanda drag and drop e trigger di rilascio si; drag libero di Storyline non importato | parziale | no | parziale | si | si | A; B: blocco abbinamento | P2 | S-TRG-23 |
| S-INT-2 | Snap ai target e ritorno all'origine se fuori (da thread utenti) | RIPROPORRE | parziale (U:board.rs:4). nella domanda i pezzi si agganciano alle zone; nel drag libero non verificato | parziale | no | parziale | si | si | A | P3 | S-INT-1 |
| S-INT-3 | Slider: variabile, inizio, fine, iniziale, passo (-9999..9999) | RIPROPORRE | parziale (S:ribbon/insert.rs:111, I:shapes.rs:1215, I:import_tests.rs:738). il valore iniziale non è recuperato (diventa il minimo); limiti -9999..9999 non verificati | si | parziale | si | si | si | A; B: blocco cursore | P2 | S-VAR-3 |
| S-INT-4 | Slider: aggiorna durante il trascinamento o al rilascio | RIPROPORRE | parziale (R:components/content.rs:501). sempre durante il trascinamento | no | no | no | si | si | A | P3 | S-INT-3 |
| S-INT-5 | Slider: verticale, ridimensionabile, stile da tema | RIPROPORRE | parziale (S:inspector/block.rs:474). ridimensionabile; verticale e stile da tema non trovati | parziale | parziale | parziale | si | si | A | P3 | S-INT-3 |
| S-INT-6 | Slider: thumb con immagine propria | RIPROPORRE | no (C:blocks.rs:1032) | no | no | no | no | no | A | P3 | S-INT-3 |
| S-INT-7 | Dial: controllo ad arco, passo da 0,01, variabile propria | RIPROPORRE | parziale (S:ribbon/insert.rs:70, C:blocks.rs:1053). i dial Storyline sono saltati dall'import | si | no | si | si | si | A | P3 | S-VAR-3 |
| S-INT-8 | Marker: titolo, testo, un media per etichetta, icona | RIPROPORRE | parziale (S:inspector/block.rs:463, I:shapes.rs:1238, I:import_tests.rs:983). niente media dentro l'etichetta | si | parziale | si | si | si | A; B: blocco immagine con punti | P2 | - |
| S-INT-9 | Marker: etichetta al clic o già al passaggio | RIPROPORRE | non verificato (C:blocks.rs:1071). apertura al passaggio non verificata | ? | ? | ? | ? | ? | A | P3 | S-INT-8 |
| S-INT-10 | Marker solo audio | RIPROPORRE | no (C:blocks.rs:1071) | no | no | no | no | no | A | P3 | S-INT-8 |
| S-INT-11 | Marker: animazione pulsante, default riusabile | RIPROPORRE | no (C:blocks.rs:1071). animazione pulsante non trovata | no | no | no | no | no | A | P3 | S-INT-8 |
| S-INT-12 | Lightbox di una slide, con o senza Prev/Next | RIPROPORRE | parziale (P:engine.rs:137, I:trigger.rs:197). solo chiusura, niente Prev/Next | si | parziale | si | si | si | A | P2 | S-TRG-7 |
| S-INT-13 | Scroll e pinch-to-zoom touch | RIPROPORRE | parziale (U:app.rs:1158, C:slides.rs:556). swipe e scorrimento si; pinch dipende dal browser, non verificato | n.a. | n.a. | n.a. | n.a. | parziale | AB | P2 | S-PLY-24 |

### Quiz

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-QUI-1 | Graded: vero/falso | RIPROPORRE | parziale (S:actions.rs:435, P:grade.rs:53, I:question.rs:26). import: solo come scelta multipla se l'oggetto è multiChoiceIntr; nessun campione vero/falso provato | si | ? | si | si | si | AB | P1 | - |
| S-QUI-2 | Graded: scelta singola | RIPROPORRE | si (S:actions.rs:431, I:question.rs:28, I:import_tests.rs:315, B:core/tipi-blocco.js:265) | si | si | si | si | si | AB: B ha il blocco quiz | P1 | - |
| S-QUI-3 | Graded: risposta multipla | RIPROPORRE | parziale (S:inspector/slide.rs:176, I:question.rs:75). servono 2-50 scelte e una corretta, altrimenti resta slide normale | si | parziale | si | si | si | AB | P1 | S-QUI-2 |
| S-QUI-4 | Graded: completamento (fill in the blank) | RIPROPORRE | parziale (S:actions.rs:440, U:quiz.rs:171, I:slide.rs:101). non importato | si | no | si | si | si | AB | P1 | - |
| S-QUI-5 | Graded: word bank | RIPROPORRE | no (C:interactions.rs:196) | no | no | no | no | no | A | P3 | S-QUI-4 |
| S-QUI-6 | Graded: abbinamento drag e a tendina | RIPROPORRE | parziale (S:actions.rs:436, U:quiz.rs:283, I:slide.rs:101). un solo stile di abbinamento; non importato | si | no | si | si | si | AB | P1 | - |
| S-QUI-7 | Graded: sequenza drag e a tendina | RIPROPORRE | parziale (C:interactions.rs:1211, P:grade.rs:202). solo freeform nello schema, senza UI | no | no | no | parziale | parziale | AB | P2 | S-QUI-6 |
| S-QUI-8 | Graded: numerica | RIPROPORRE | parziale (C:interactions.rs:209). risposta come testo, senza tolleranza o intervalli | parziale | no | parziale | parziale | si | AB | P2 | S-QUI-4 |
| S-QUI-9 | Graded: hotspot | RIPROPORRE | parziale (P:grade.rs:196). freeform nello schema e nel punteggio; Studio non lo crea | no | no | no | parziale | parziale | A | P2 | S-OBJ-5 |
| S-QUI-10 | Survey: Likert (ora accessibile da tastiera) | RIPROPORRE | no (C:interactions.rs:196). nessuna domanda senza punteggio | no | no | no | no | no | AB: blocco sondaggio | P2 | S-PUB-3 |
| S-QUI-11 | Survey: pick one, pick many, which word | RIPROPORRE | no (C:interactions.rs:196) | no | no | no | no | no | AB | P2 | S-QUI-10 |
| S-QUI-12 | Survey: risposta breve e saggio | RIPROPORRE | no (C:interactions.rs:196) | no | no | no | no | no | AB | P2 | S-OBJ-10 |
| S-QUI-13 | Survey: ranking drag e a tendina | RIPROPORRE | no (C:interactions.rs:196) | no | no | no | no | no | AB | P3 | S-QUI-10 |
| S-QUI-14 | Survey: how many | RIPROPORRE | no (C:interactions.rs:196) | no | no | no | no | no | AB | P3 | S-QUI-10 |
| S-QUI-15 | Freeform: drag and drop | RIPROPORRE | parziale (C:interactions.rs:1200, P:grade.rs:168). grading presente, UI di creazione e interazione nel player non verificate | no | no | no | parziale | parziale | A | P2 | S-INT-1 |
| S-QUI-16 | Freeform: pick one e pick many | RIPROPORRE | parziale (C:interactions.rs:1201, P:grade.rs:168). grading presente, UI di creazione e interazione nel player non verificate | no | no | no | parziale | parziale | A | P2 | S-QUI-15 |
| S-QUI-17 | Freeform: text entry (un solo campo valutato per slide) | RIPROPORRE | parziale (C:interactions.rs:1203). manca il blocco di input | no | no | no | parziale | parziale | A | P3 | S-OBJ-10 |
| S-QUI-18 | Freeform: hotspot | RIPROPORRE | parziale (C:interactions.rs:1210) | no | no | no | parziale | parziale | A | P3 | S-OBJ-5 |
| S-QUI-19 | Freeform: shortcut key | RIPROPORRE | no (S:triggers/kinds.rs:272). simulabile con trigger tasto, senza punteggio | no | no | no | no | no | A | P3 | S-TRG-18 |
| S-QUI-20 | Conversione di slide esistente in freeform | RIPROPORRE | no (C:slides.rs:616) | no | no | no | no | no | A | P3 | S-QUI-15 |
| S-QUI-21 | Feedback: nessuno, per domanda, per scelta | RIPROPORRE | parziale (S:inspector/question_settings.rs:120, I:question.rs:62). ALTO RISCHIO: l'import tiene solo il testo della voce AI del layer di feedback; testo e grafica dei layer di feedback si perdono | si | no | si | si | si | AB | P1 | - |
| S-QUI-22 | Feedback "riprova" | RIPROPORRE | no (U:quiz.rs:347, C:interactions.rs:95). solo "corretto/sbagliato"; riprova senza messaggio proprio | no | no | no | no | no | AB | P2 | S-QUI-26 |
| S-QUI-23 | Feedback di revisione | RIPROPORRE | no (C:interactions.rs:95) | no | no | no | no | no | AB | P2 | S-QUI-41 |
| S-QUI-24 | Feedback con link, audio, testo di default modificabile | RIPROPORRE | parziale (S:inspector/question_settings.rs:115). testo semplice; niente audio o link nel feedback | parziale | no | parziale | si | si | A | P3 | S-QUI-21 |
| S-QUI-25 | Branching: successiva, precedente, scena, slide, result slide | RIPROPORRE | parziale (S:inspector/slide.rs:114, P:engine.rs:1702, S:triggers/kinds.rs:275). ramificazione con trigger sugli esiti; non recuperata dall'import | parziale | no | parziale | si | si | AB | P1 | S-TRG-3 |
| S-QUI-26 | Tentativi per domanda | RIPROPORRE | si (S:inspector/slide.rs:604, I:question.rs:58) | si | si | si | si | si | AB | P1 | - |
| S-QUI-27 | Punteggio per domanda e negativo | RIPROPORRE | si (S:inspector/question_settings.rs:108, I:question.rs:57, I:question.rs:216) | si | si | si | si | si | AB | P1 | - |
| S-QUI-28 | Mescolamento risposte | RIPROPORRE | parziale (U:quiz.rs:305, B:core/tipi-blocco.js:265). mescola solo gli abbinamenti, sempre; scelte multiple mai | no | no | no | parziale | parziale | AB: B ha il campo mescola | P1 | S-QUI-2 |
| S-QUI-29 | Question bank: raggruppa e riusa | RIPROPORRE | parziale (S:pools.rs:1, I:build.rs:296). banche non importate | si | no | si | si | si | A | P2 | - |
| S-QUI-30 | Estrazione casuale da banca (tutte o N) | RIPROPORRE | si (P:engine.rs:1873, S:pools.rs:204) | si | no | si | si | si | A | P2 | S-QUI-29 |
| S-QUI-31 | Import domande da Excel o testo | RIPROPORRE | si (S:question_file/read.rs:1). CSV (non xlsx) | si | n.a. | si | si | si | AB | P2 | - |
| S-QUI-32 | Più quiz nello stesso corso (tracciato il primo completato) | RIPROPORRE | no (I:build.rs:195). un punteggio per corso | no | no | no | no | no | A | P3 | S-QUI-33 |
| S-QUI-33 | Tipo quiz: finale, pre-check, knowledge check, custom, combinato | RIPROPORRE | parziale (S:inspector/slide.rs:591). graded e knowledge check; pre-check, custom, combinato no | parziale | no | parziale | si | si | A | P2 | S-PUB-13 |
| S-QUI-34 | Result slide: graded, survey, vuota, combinata | RIPROPORRE | parziale (C:slides.rs:703, I:slide.rs:92, I:import_tests.rs:337). Studio non crea la slide risultati (solo import, JSON/MCP) | no | parziale | parziale | si | si | AB | P1 | S-QUI-35 |
| S-QUI-35 | Soglia di superamento | RIPROPORRE | si (S:inspector/slide.rs:630, I:build.rs:224). soglia unica del primo quiz | si | si | si | si | si | AB | P1 | - |
| S-QUI-36 | Combinato: superare ogni quiz o sommare i punti | RIPROPORRE | no (C:course.rs:49) | no | no | no | no | no | A | P3 | S-QUI-32 |
| S-QUI-37 | Valuta solo domande viste | RIPROPORRE | parziale (P:engine.rs:1746). il player conta il percorso; non è un'opzione | n.a. | n.a. | n.a. | si | si | A | P2 | - |
| S-QUI-38 | Arrotondamento punteggio | RIPROPORRE | parziale (P:engine.rs:1785). percentuale mostrata arrotondata; non è un'opzione | no | no | no | si | si | A | P3 | - |
| S-QUI-39 | Timer quiz (avvio e visualizzazione) | RIPROPORRE | no (C:course.rs:49) | no | no | no | no | no | AB | P2 | - |
| S-QUI-40 | Segnaposto: % soglia, % utente, punti soglia, punti utente | RIPROPORRE | parziale (P:engine.rs:1786, R:html.rs:84). %...ScorePercent% e punti | si | parziale | si | si | si | A | P2 | S-VAR-5 |
| S-QUI-41 | Revisione quiz (non per combinati) | RIPROPORRE | no (P:engine.rs:292). si rivede solo la slide di ripasso di una risposta errata | no | no | no | no | no | AB | P2 | S-QUI-23 |
| S-QUI-42 | Rivedi e riprova solo le errate | RIPROPORRE | parziale (P:engine.rs:1702) | parziale | parziale | parziale | parziale | parziale | A | P3 | S-QUI-41 |
| S-QUI-43 | Retry illimitato (non per combinati) | RIPROPORRE | parziale (C:slides.rs:703, I:slide.rs:96). nello schema con limite (max 3 predefinito); UI non trovata; l'import lo spegne | no | parziale | parziale | si | si | AB | P2 | S-QUI-34 |
| S-QUI-44 | Stampa risultati con nome | RIPROPORRE | no (U:app.rs:1374) | no | no | no | no | no | A | P3 | S-QUI-34 |
| S-QUI-45 | Invio testo domande freeform all'LMS (spento di default) | ESCLUDERE: comportamento specifico del freeform Storyline. Bisogno: Testo delle domande nei report. Equivalente: testo della domanda sempre nei report | parziale (P:xapi.rs:18). i cmi.interactions SCORM non risultano; xAPI parziale | si | si | si | parziale | ? | A | P3 | S-PUB-3 |

### Media, audio, sottotitoli, TTS

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-MED-1 | Editor audio e video integrato | RIPROPORRE | no (S:voiceover/mod.rs:1). solo forma d'onda e sottotitoli, niente taglio | no | no | no | no | no | A | P3 | - |
| S-MED-2 | Video: taglio, ritaglio, volume, luminosità/contrasto, logo | RIPROPORRE | no (C:blocks.rs:976) | no | no | no | no | no | A | P3 | S-MED-1 |
| S-MED-3 | Registrazione audio/webcam | RIPROPORRE | no (S:voiceover/source.rs:1). si carica un file o si genera con voce sintetica | no | no | no | no | no | AB | P2 | - |
| S-MED-4 | Video da siti (YouTube, Vimeo) | RIPROPORRE | parziale (R:components/content.rs:413, I:shapes.rs:1170, B:core/tipi-blocco.js:194). YouTube/Vimeo nel player; inserimento da indirizzo in Studio non trovato | parziale | si | parziale | si | si | AB: B usa l'indirizzo | P1 | - |
| S-MED-5 | Audio di sottofondo | RIPROPORRE | no (C:slides.rs:145) | no | no | no | no | no | A | P3 | - |
| S-MED-6 | Ottimizzazione e normalizzazione volume | RIPROPORRE | no (C:slides.rs:386) | no | no | no | no | no | A | P3 | - |
| S-MED-7 | Media library con uso, sostituzione, export | RIPROPORRE | parziale (T:assets.rs:181, S:inspector/asset_picker.rs:1). carica, scegli, elimina; uso e sostituzione globale non trovati | si | n.a. | parziale | si | si | AB | P2 | - |
| S-MED-8 | Export audio MP3/WAV | RIPROPORRE | non verificato (S:voiceover/source.rs:1). export della sola traccia non verificato | n.a. | n.a. | ? | ? | ? | A | P3 | S-MED-7 |
| S-MED-9 | Video WebM | RIPROPORRE | si (G:assets.rs:55). recupero verificato solo dal tipo di file | si | si | si | si | si | A | P3 | - |
| S-MED-10 | Text-to-speech con voci neurali e standard | ESCLUDERE: voci di un servizio incluso nell'abbonamento. Bisogno: Voce sintetica multilingue. Equivalente: voce sintetica locale (Kokoro) | parziale (S:voiceover/source.rs:1, I:shapes.rs:1318). voce locale Kokoro; script e voce originali conservati come dati | si | si | si | si | si | AB | P2 | - |
| S-MED-11 | SSML | ESCLUDERE: dipende dalle voci del fornitore. Bisogno: Controllo della pronuncia. Equivalente: velocità e pronuncia sul motore scelto | parziale (S:voiceover/source.rs:1). solo velocità; SSML no | parziale | no | parziale | parziale | si | A | P3 | S-MED-10 |
| S-MED-12 | Voci AI e libreria con filtri | ESCLUDERE: libreria voci del fornitore. Bisogno: Voce sintetica multilingue. Equivalente: scelta tra le voci del motore locale | parziale (S:voiceover/source.rs:1). elenco voci del motore; filtri non verificati | si | n.a. | si | si | si | AB | P3 | S-MED-10 |
| S-MED-13 | Editor sottotitoli con segnaposto da rilevamento del parlato | RIPROPORRE | parziale (S:voiceover/model.rs:1, I:shapes.rs:1310, I:import_tests.rs:105). tempi da pause/copione, non da riconoscimento vocale; captions dei video non importate | si | si | si | si | si | AB | P1 | - |
| S-MED-14 | Sottotitoli: inserisci, dividi, sposta, scorciatoie, grassetto/corsivo | RIPROPORRE | parziale (S:voiceover/subtitles.rs:1, I:vtt.rs:56). grassetto/corsivo no | si | n.a. | si | si | si | A | P2 | S-MED-13 |
| S-MED-15 | Import SRT, SBV, SUB, VTT (automatico con stesso nome file) | RIPROPORRE | parziale (S:voiceover/subtitles.rs:70, I:vtt.rs:11). SRT e VTT; SBV e SUB no; nessun abbinamento automatico per nome | si | parziale | si | si | si | AB | P1 | S-MED-13 |
| S-MED-16 | Export VTT, singolo o di tutto il progetto | RIPROPORRE | parziale (S:voiceover/subtitles.rs:74). una slide alla volta | si | n.a. | si | si | si | A | P3 | S-MED-13 |
| S-MED-17 | Generazione automatica sottotitoli (AI) | RIPROPORRE | parziale (S:voiceover/source.rs:3). automatici solo con voce sintetica; nessuna trascrizione | parziale | no | parziale | si | si | AB | P2 | S-MED-10 |
| S-MED-18 | Trascrizione video dai sottotitoli | RIPROPORRE | parziale (U:panels.rs:386). trascrizione dai sottotitoli di slide, non dal file video | n.a. | n.a. | n.a. | si | si | AB | P2 | S-MED-13 |
| S-MED-19 | Aspetto sottotitoli dal player (font, colore, ombra, posizione) | RIPROPORRE | si (S:player_page.rs:389, C:slides.rs:44) | si | n.a. | si | si | si | AB | P2 | - |
| S-MED-20 | Trigger per accendere/spegnere sottotitoli | RIPROPORRE | no (S:triggers/kinds.rs:63) | no | no | no | no | no | A | P3 | S-TRG-1 |

### Screen recording e simulazioni

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-SCR-1 | Registrazione schermo come video unico (cursore opzionale) | RIPROPORRE | parziale (C:interactions.rs:1108, S:ribbon/insert.rs:83). nessuna registrazione; si carica un video fatto altrove | parziale | parziale | parziale | si | si | A: carica video | P3 | - |
| S-SCR-2 | Modalità View a passi | RIPROPORRE | no (C:interactions.rs:1077). solo schema; player e Studio non lo usano | no | no | no | parziale | no | A | P3 | S-SCR-1 |
| S-SCR-3 | Modalità Try a passi | RIPROPORRE | no (C:interactions.rs:1077) | no | no | no | parziale | no | A | P3 | S-SCR-1 |
| S-SCR-4 | Modalità Test a passi | RIPROPORRE | no (C:interactions.rs:1087) | no | no | no | parziale | no | A | P3 | S-SCR-1 |
| S-SCR-5 | Riuso della registrazione in altre modalità o progetti | RIPROPORRE | no (C:interactions.rs:1108) | no | no | no | no | no | A | P3 | S-SCR-1 |
| S-SCR-6 | Action fine-tuning e trim | RIPROPORRE | no (C:interactions.rs:1108) | no | no | no | no | no | A | P3 | S-SCR-1 |

### Player

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-PLY-1 | Tab Menu multilivello | RIPROPORRE | parziale (U:panels.rs:225, I:slide.rs:186, B:core/stato.js:19). due livelli (scena, slide); struttura menu personalizzata non importata | si | parziale | si | si | si | AB: B ha indice capitoli/lezioni | P1 | - |
| S-PLY-2 | Tab Glossario con import/export CSV | RIPROPORRE | parziale (S:player_content.rs:39, I:build.rs:513, I:import_tests.rs:348). import/export CSV no | si | parziale | si | si | si | AB | P2 | - |
| S-PLY-3 | Tab Note o trascrizione | RIPROPORRE | si (S:notes.rs:1, U:panels.rs:155, I:slide.rs:177) | si | si | si | si | si | AB | P1 | - |
| S-PLY-4 | Tab Risorse (file e link) | RIPROPORRE | parziale (S:player_content.rs:218, I:build.rs:509). i file allegati di Storyline non sono importati | si | parziale | si | si | si | AB | P2 | - |
| S-PLY-5 | Tab personalizzate (lightbox, uscita, ecc.) | RIPROPORRE | no (C:player_layout.rs:107) | no | no | no | no | no | A | P3 | S-TRG-7 |
| S-PLY-6 | Posizione tab (sidebar/topbar), rinomina, ordine, nascondi | RIPROPORRE | parziale (S:player_page.rs:476). posizione e ordine si; rinomina non verificata; layout Storyline non importato | si | no | si | si | si | A | P3 | - |
| S-PLY-7 | Sidebar sinistra/destra, inizialmente chiusa | RIPROPORRE | si (S:player_page.rs:535, S:player_page.rs:25). layout non importato | si | no | si | si | si | A | P3 | S-PLY-6 |
| S-PLY-8 | Titolo, logo con alt text, foto di copertina | RIPROPORRE | parziale (U:chrome.rs:128, C:slides.rs:153, S:player_page.rs:39). logo senza testo alternativo; copertina senza UI trovata | parziale | parziale | parziale | si | si | AB | P2 | - |
| S-PLY-9 | Ricerca nel menu | RIPROPORRE | no (U:panels.rs:225). B ha la ricerca solo in modifica | no | no | no | no | no | AB | P3 | S-PLY-1 |
| S-PLY-10 | Navigazione ristretta | RIPROPORRE | parziale (S:inspector/slide.rs:433, P:engine.rs:156). l'import non scrive la navigazione: il corso diventa Linear senza salti (predefinito di course.rs), anche se in Storyline era libero | si | no | si | si | si | AB | P1 | - |
| S-PLY-11 | Navigazione bloccata | RIPROPORRE | parziale (S:inspector/slide.rs:435). il significato di Locked differisce: verificare | parziale | no | parziale | si | si | AB | P2 | S-PLY-10 |
| S-PLY-12 | Blocco solo menu o anche pulsanti, derogabile con trigger | RIPROPORRE | parziale (S:triggers/kinds.rs:78, I:trigger.rs:294). blocco menu separato non trovato | si | parziale | si | si | si | A | P2 | S-PLY-10 |
| S-PLY-13 | Seekbar libera o sola lettura | RIPROPORRE | parziale (U:chrome.rs:444, I:build.rs:491, S:player_page.rs:59). mostra/nascondi; sola lettura non verificata | parziale | parziale | parziale | parziale | parziale | A | P2 | - |
| S-PLY-14 | Seekbar condizionale | RIPROPORRE | parziale (P:guard.rs:1, S:inspector/slide.rs:441). video guard: non si salta avanti prima di aver visto | parziale | n.a. | parziale | si | si | A | P2 | S-PLY-13 |
| S-PLY-15 | Play/pausa e volume | RIPROPORRE | si (S:player_page.rs:54, I:build.rs:490) | si | si | si | si | si | AB | P1 | - |
| S-PLY-16 | Velocità 0,25x-2x | RIPROPORRE | parziale (U:chrome.rs:24, I:build.rs:492). 0,75-2x | si | parziale | si | si | si | AB | P2 | - |
| S-PLY-17 | Pulsante sottotitoli | RIPROPORRE | si (S:player_page.rs:58, I:build.rs:489) | si | si | si | si | si | AB | P1 | S-MED-13 |
| S-PLY-18 | Schermo intero | RIPROPORRE | no (S:player_page.rs:501). solo il pieno schermo del video nativo | no | no | no | no | no | AB | P3 | - |
| S-PLY-19 | Menu accessibilità (zoom, testo accessibile, scorciatoie, sottofondo) | RIPROPORRE | parziale (U:prefs.rs:15, U:captions.rs:1). preferenze sottotitoli, velocità e volume; zoom, testo accessibile, scorciatoie no | n.a. | n.a. | n.a. | si | si | AB | P2 | S-ACC-7 |
| S-PLY-20 | Player spento o senza cromature | RIPROPORRE | parziale (S:player_page.rs:33). preset minimo; player spento non verificato | si | no | si | si | si | A | P3 | - |
| S-PLY-21 | Colori, sfondo, dimensionamento | RIPROPORRE | si (S:player_page.rs:149, C:player_layout.rs:345). colori del player Storyline non importati | si | no | si | si | si | AB | P2 | S-TEM-1 |
| S-PLY-22 | Salvataggio di un player riusabile | RIPROPORRE | parziale (C:course.rs:204, S:player_page.rs:1). il player sta nel tema, riusabile come pacchetto; salvataggio dalla UI non trovato | parziale | no | parziale | si | si | A | P3 | S-PLY-6 |
| S-PLY-23 | Ripresa alla riapertura | RIPROPORRE | si (P:lms.rs:64, U:app.rs:683). SCORM 1.2 ha 4096 caratteri: stato ridotto a stadi | n.a. | n.a. | n.a. | si | si | AB | P1 | - |
| S-PLY-24 | Player responsive e limiti di orientamento | RIPROPORRE | parziale (S:player_page.rs:252, C:slides.rs:166, U:app.rs:565). responsive si; limite di orientamento solo nello schema | si | n.a. | si | si | si | AB | P1 | - |
| S-PLY-25 | Numeri slide nel player | RIPROPORRE | si (S:player_page.rs:43) | si | no | si | si | si | AB | P3 | - |

### Accessibilità

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-ACC-1 | Controllo accessibilità con ordinamento e miniature scene | RIPROPORRE | si (A:lib.rs:1, S:accessibility.rs:113). senza miniature delle scene | si | n.a. | si | n.a. | n.a. | AB | P1 | - |
| S-ACC-2 | Testo alternativo per oggetto | RIPROPORRE | parziale (S:inspector/block.rs:353, I:shapes.rs:1112, R:components.rs:590). l'import legge l'alt solo delle immagini | si | parziale | si | si | si | AB | P1 | - |
| S-ACC-3 | Alt text suggerito e in blocco (AI) | RIPROPORRE | parziale (T:desktop/assistants.rs:1). nessuna funzione interna; possibile con assistente via MCP, non provato | parziale | n.a. | parziale | si | si | AB: via assistente esterno | P3 | S-ACC-2 |
| S-ACC-4 | Ordine di focus personalizzato | RIPROPORRE | parziale (C:a11y.rs:71). campo nello schema; UI e uso nel player non trovati | no | no | no | parziale | ? | AB | P1 | - |
| S-ACC-5 | Oggetto escluso dall'accessibilità | RIPROPORRE | si (S:accessibility.rs:202, R:components.rs:606). non recuperato dall'import | si | no | si | si | si | AB | P2 | - |
| S-ACC-6 | Testo accessibile (preferenza del discente) | RIPROPORRE | no (U:prefs.rs:1) | no | no | no | no | no | AB | P3 | - |
| S-ACC-7 | Zoom player e pinch | RIPROPORRE | parziale (U:app.rs:859). zoom del browser; nessun controllo nel player, non verificato | n.a. | n.a. | n.a. | n.a. | parziale | AB | P3 | - |
| S-ACC-8 | Scorciatoie con modificatori, disattivabili | RIPROPORRE | parziale (U:app.rs:523). frecce/Invio/Esc; non disattivabili | n.a. | n.a. | n.a. | si | si | AB | P2 | S-TRG-18 |
| S-ACC-9 | Salto della navigazione | RIPROPORRE | non verificato (U:app.rs:851). salto della navigazione non verificato | n.a. | n.a. | ? | ? | ? | AB | P2 | - |
| S-ACC-10 | Formattazione semantica (titoli, link, elenchi) | RIPROPORRE | parziale (R:html.rs:16, I:text.rs:522). elenchi e link si; titoli semantici non garantiti | parziale | si | parziale | si | si | AB | P2 | - |
| S-ACC-11 | Layer di feedback accessibili di default | RIPROPORRE | parziale (U:quiz.rs:33). feedback del player, non layer; contrasto non misurato qui | n.a. | n.a. | n.a. | si | si | AB | P2 | S-QUI-21 |
| S-ACC-12 | Marker, hotspot e tendine da tastiera | RIPROPORRE | parziale (R:components.rs:594, U:board.rs:4). blocchi con clic raggiungibili da tastiera; marker e tendine non verificati | n.a. | n.a. | n.a. | si | si | AB | P1 | - |
| S-ACC-13 | Audio description (traccia o pausa video) | RIPROPORRE | no (C:blocks.rs:976) | no | no | no | no | no | AB | P2 | S-MED-2 |
| S-ACC-14 | Limite noto: drag and drop non usabile da tastiera | RIPROPORRE | parziale (U:board.rs:4). domanda: prendi e posa senza trascinare; drag libero con trigger senza alternativa verificata | n.a. | n.a. | n.a. | si | si | AB: alternativa già nella domanda | P1 | S-INT-1 |
| S-ACC-15 | Limite noto: GIF non fermabili, posizioni slider senza etichette, lingua delle parti non dichiarabile (il piano non è allineato alla localizzazione multilingua) | RIPROPORRE | parziale (C:a11y.rs:25). movimento ridotto nello schema; GIF non fermabili, etichette slider e lingua delle parti no | parziale | no | parziale | parziale | si | AB | P2 | - |

### Temi

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-TEM-1 | Temi design (stili testo, colori, font, master, feedback master) | RIPROPORRE | parziale (C:course.rs:204, I:build.rs:407, I:import_tests.rs:828, B:core/tema.js:20). colori e font; master e feedback master non come tema | parziale | parziale | parziale | si | si | AB: B ha i preset tema | P1 | - |
| S-TEM-2 | Più temi nello stesso corso, applicazione a slide scelte | RIPROPORRE | parziale (I:build.rs:78). un tema per corso; altri master a colori fissi | parziale | parziale | parziale | si | si | A | P3 | S-TEM-1 |
| S-TEM-3 | Temi colore creabili e modificabili | RIPROPORRE | parziale (C:course.rs:204, S:ribbon/design.rs:75) | si | parziale | si | si | si | AB | P2 | S-TEM-1 |
| S-TEM-4 | Temi font (titoli e corpo) | RIPROPORRE | si (C:course.rs:315, I:build.rs:443) | si | si | si | si | si | AB | P2 | S-TEM-1 |
| S-TEM-5 | Stili sfondo | RIPROPORRE | parziale (C:styling.rs:479, S:ribbon/design.rs:48). sfondo per slide e tema; libreria di stili sfondo no | si | no | si | si | si | A | P3 | - |
| S-TEM-6 | Salva e importa tema | RIPROPORRE | parziale (S:themes.rs:1, T:library.rs:173). si importa un pacchetto tema; salvarlo dal corso non trovato | parziale | n.a. | parziale | si | si | AB | P3 | S-TEM-1 |
| S-TEM-7 | Selettore colore con palette persistenti | RIPROPORRE | parziale (C:course.rs:222, S:ribbon/design.rs:75) | si | n.a. | si | si | si | AB | P3 | S-TEM-3 |
| S-TEM-8 | Palette generata da immagine o prompt (AI) | RIPROPORRE | no (S:ribbon/design.rs:75) | no | n.a. | no | n.a. | n.a. | AB | P3 | S-TEM-3 |
| S-TEM-9 | Impostazioni di brand (font, colori, loghi) | ESCLUDERE: Brand Kit legato all'account Articulate. Bisogno: Kit di marca condiviso. Equivalente: pacchetti tema dell'organizzazione | parziale (S:themes.rs:1, V:themes.rs:1). pacchetti tema dell'organizzazione con font e immagini | parziale | n.a. | si | si | si | AB | P2 | S-TEM-1 |

### Anteprima

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-PRV-1 | Anteprima corso intero | RIPROPORRE | si (S:preview.rs:1, B:app/ui/anteprima.js:146) | si | n.a. | si | n.a. | n.a. | AB | P1 | - |
| S-PRV-2 | Anteprima slide, scena o selezione | RIPROPORRE | parziale (S:ribbon/commands.rs:386). da slide corrente; scena o selezione isolata no | si | n.a. | si | n.a. | n.a. | A | P2 | S-PRV-1 |
| S-PRV-3 | Cambio slide e replay dentro l'anteprima | RIPROPORRE | parziale (S:preview.rs:1). menu e replay del player; non verificato | si | n.a. | si | n.a. | n.a. | A | P3 | S-PRV-1 |
| S-PRV-4 | Edit slide dall'anteprima | RIPROPORRE | non verificato (S:preview.rs:1). ritorno all'editor sulla slide vista non verificato | ? | n.a. | ? | n.a. | n.a. | A | P3 | S-PRV-1 |
| S-PRV-5 | Anteprima desktop, tablet, telefono nei due orientamenti | RIPROPORRE | parziale (S:phone_view.rs:1, B:app/ui/anteprima.js:146). desktop e telefono verticale; tablet e orizzontale no | si | n.a. | si | n.a. | n.a. | AB | P1 | S-PLY-24 |
| S-PRV-6 | Console JavaScript in anteprima | RIPROPORRE | no (S:preview.rs:1). si usa la console del browser | no | n.a. | no | n.a. | n.a. | A | P3 | S-TRG-15 |
| S-PRV-7 | Limiti: web object, video da siti, stampa/email, fullscreen non provabili | RIPROPORRE | parziale (S:preview.rs:1). stesso player dell'export (bene); comportamenti LMS non provabili | n.a. | n.a. | n.a. | n.a. | ? | AB | P2 | - |

### Pubblicazione e tracciamento

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-PUB-1 | SCORM 1.2 | RIPROPORRE | si (X:manifest.rs:79, S:backstage.rs:200) | si | n.a. | si | si | si | AB | P1 | - |
| S-PUB-2 | SCORM 2004 | RIPROPORRE | si (X:manifest.rs:105, S:backstage.rs:201) | si | n.a. | si | si | si | AB | P1 | S-PUB-1 |
| S-PUB-3 | xAPI (Activity ID, launch URL, lingua) | RIPROPORRE | parziale (S:backstage.rs:202, P:xapi.rs:1). lingua e launch URL non configurabili da UI (non verificato) | si | n.a. | si | si | si | AB | P2 | - |
| S-PUB-4 | cmi5 | RIPROPORRE | no (X:manifest.rs:16). cmi5 rifiutato | no | n.a. | no | n.a. | no | A | P3 | S-PUB-3 |
| S-PUB-5 | AICC | RIPROPORRE | no (X:manifest.rs:16) | no | n.a. | no | n.a. | no | - | P3 | - |
| S-PUB-6 | Web (HTML5) senza tracciamento | RIPROPORRE | si (S:backstage.rs:203) | si | n.a. | si | si | si | AB | P2 | - |
| S-PUB-7 | Video MP4 | RIPROPORRE | no (X:manifest.rs:16) | no | n.a. | no | n.a. | no | A | P3 | - |
| S-PUB-8 | Microsoft Word | RIPROPORRE | no (X:manifest.rs:16). crates/docx è un segnaposto | no | n.a. | no | n.a. | no | AB | P3 | - |
| S-PUB-9 | Review 360 | ESCLUDERE: Review 360 è un servizio del fornitore. Bisogno: Link di anteprima condivisibile. Equivalente: link di revisione propri (già presenti) | si (S:review.rs:1, V:review.rs:1, S:review_file.rs:1). link di revisione (server) o file (app Mac) | si | n.a. | si | si | si | AB | P2 | - |
| S-PUB-10 | Reach 360 | ESCLUDERE: Reach 360 è l'LMS del fornitore. Bisogno: Distribuzione senza LMS proprio. Equivalente: export web o SCORM su LMS a scelta | no (X:manifest.rs:16). si usa web o LMS proprio | no | n.a. | no | n.a. | no | - | P3 | S-PUB-6 |
| S-PUB-11 | LRS esterno oltre all'LMS (credenziali al lancio o manuali) | RIPROPORRE | no (P:xapi.rs:6). xAPI o SCORM, non entrambi | no | n.a. | no | n.a. | no | A | P3 | S-PUB-3 |
| S-PUB-12 | Completamento per slide viste (% o numero; tutte, menu, con esclusioni) | RIPROPORRE | parziale (S:inspector/completion.rs:26, C:interactions.rs:980). l'import non scrive regole: vale il predefinito "tutte le slide" | si | no | si | si | si | AB | P1 | - |
| S-PUB-13 | Completamento per quiz | RIPROPORRE | parziale (S:inspector/completion.rs:27). regola sul punteggio non importata: vale "tutte le slide" | si | no | si | si | si | AB | P1 | S-QUI-35 |
| S-PUB-14 | Completamento per trigger (quanti se ne vuole) | RIPROPORRE | parziale (S:inspector/completion.rs:28). completamento su variabile impostata da trigger; regole combinabili tutte/almeno una | parziale | no | parziale | si | si | A | P2 | S-VAR-1 |
| S-PUB-15 | Stato riportato: Passed/Incomplete, Passed/Failed, Completed/Incomplete, Completed/Failed | RIPROPORRE | parziale (P:lms.rs:142). stato calcolato dal player, non scelto dall'autore | no | no | no | si | si | AB | P1 | S-PUB-1 |
| S-PUB-16 | Identificatore stabile alla ripubblicazione | RIPROPORRE | si (X:manifest.rs:72, C:course.rs:752) | si | n.a. | si | si | si | AB | P1 | - |
| S-PUB-17 | Metadati (titolo, descrizione, autore, durata, versione, parole chiave, miniatura) | RIPROPORRE | parziale (C:course.rs:527, I:build.rs:321, S:inspector/slide.rs:491). nel manifest va solo il titolo; UI per titolo e lingua | parziale | parziale | parziale | si | parziale | AB | P2 | - |
| S-PUB-18 | Qualità video adattiva o statica | RIPROPORRE | no (C:blocks.rs:976) | no | no | no | no | no | A | P3 | S-MED-7 |
| S-PUB-19 | Compressione audio e JPG, reset ai default | RIPROPORRE | no (G:assets.rs:68). nessuna ricompressione | no | n.a. | no | n.a. | no | AB | P3 | S-MED-7 |
| S-PUB-20 | Pubblica tutto, una scena o una slide | RIPROPORRE | no (X:lib.rs:82). solo corso intero | no | n.a. | no | n.a. | no | A | P3 | - |
| S-PUB-21 | Zip, FTP, email, apri cartella, visualizza | RIPROPORRE | parziale (S:backstage.rs:242). scarica zip; FTP ed email no | si | n.a. | si | si | n.a. | AB | P3 | - |
| S-PUB-22 | Aggiornamento di pacchetti nell'LMS senza ricaricare (Connected Packages) | ESCLUDERE: Connected Packages è un servizio del fornitore. Bisogno: Aggiornare corsi già distribuiti. Equivalente: pacchetto ripubblicato con identificatore stabile | no (X:lib.rs:82). si ricarica il pacchetto | no | n.a. | no | n.a. | no | - | P3 | S-PUB-16 |

### Traduzione

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-TRD-1 | Traduzione AI in oltre 80 lingue, un file solo | ESCLUDERE: Articulate Localization è un servizio a pagamento integrato. Bisogno: Traduzione integrata. Equivalente: XLIFF e/o servizio di traduzione scelto dall'autore | no (C:course.rs:542, S:find_replace.rs:1). una lingua per corso in Studio | no | parziale | no | parziale | ? | A: servizio di traduzione scelto dall'autore | P3 | S-TRD-10 |
| S-TRD-2 | Ritraduzione solo dei segmenti cambiati | RIPROPORRE | no (C:course.rs:542) | no | n.a. | no | n.a. | n.a. | A | P3 | S-TRD-1 |
| S-TRD-3 | Glossario di traduzione | RIPROPORRE | no (S:player_content.rs:39). il glossario del player non è un glossario di traduzione | no | n.a. | no | n.a. | n.a. | A | P3 | S-TRD-1 |
| S-TRD-4 | Formalità (tu/lei) | RIPROPORRE | no (C:course.rs:542) | no | n.a. | no | n.a. | n.a. | A | P3 | S-TRD-1 |
| S-TRD-5 | Traduzione di TTS, sottotitoli e asset localizzati | RIPROPORRE | parziale (C:slides.rs:387). media per lingua solo nello schema | no | no | no | parziale | ? | A | P3 | S-TRD-1 |
| S-TRD-6 | Etichette player predefinite o personalizzate per lingua | RIPROPORRE | parziale (U:i18n.rs:1). etichette tradotte secondo lingua del corso; personalizzazione no | n.a. | n.a. | n.a. | n.a. | parziale | AB | P2 | - |
| S-TRD-7 | Lingue RTL miste a LTR | RIPROPORRE | no (C:course.rs:542) | no | no | no | no | no | AB | P3 | - |
| S-TRD-8 | Tempi per lingua | RIPROPORRE | no (C:slides.rs:572) | no | no | no | no | no | A | P3 | S-TML-14 |
| S-TRD-9 | Correzioni di layout in blocco (overflow, spaziature) | RIPROPORRE | parziale (S:color_fixes.rs:1). correzioni solo di colore, non di overflow | parziale | n.a. | parziale | si | si | A | P3 | - |
| S-TRD-10 | Export/import XLIFF 1.2 e 2.0 | RIPROPORRE | no (S:find_replace.rs:1) | no | n.a. | no | n.a. | no | AB | P3 | S-TRD-1 |
| S-TRD-11 | Export/import Word | RIPROPORRE | no (S:find_replace.rs:1) | no | n.a. | no | n.a. | no | AB | P3 | S-TRD-1 |
| S-TRD-12 | Validazione delle traduzioni da parte di revisori | RIPROPORRE | parziale (V:review.rs:1). revisione nel contesto, senza flusso di traduzione | n.a. | n.a. | n.a. | n.a. | n.a. | A | P3 | S-PUB-9 |

### Funzioni AI

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-AI-1 | Chat AI nell'editor | ESCLUDERE: AI Assistant in abbonamento. Bisogno: Assistente conversazionale. Equivalente: assistente esterno collegato via MCP | parziale (T:desktop/assistants.rs:1). nessuna chat interna | parziale | n.a. | parziale | si | si | AB: assistente esterno via MCP | P3 | - |
| S-AI-2 | Generazione quiz dal contenuto del corso | RIPROPORRE | parziale (S:question_file/mod.rs:1). domande da CSV o da assistente via MCP | parziale | n.a. | parziale | si | si | AB | P3 | S-AI-1 |
| S-AI-3 | Generazione immagini e modifica via prompt | RIPROPORRE | no (T:assets.rs:181). si caricano immagini fatte altrove | no | n.a. | no | n.a. | n.a. | AB | P3 | S-MED-7 |
| S-AI-4 | Voce e effetti sonori generati | RIPROPORRE | parziale (S:voiceover/source.rs:1). voce si; effetti sonori no | si | n.a. | si | si | si | AB | P3 | S-MED-10 |
| S-AI-5 | Avatar video da script (Labs) | ESCLUDERE: funzione Labs del fornitore. Bisogno: Presentatore sintetico. Equivalente: video di presentatore caricato o generato con strumenti a scelta | no (S:ribbon/insert.rs:83) | no | no | no | no | no | AB: video caricato | P3 | S-MED-4 |
| S-AI-6 | Animazione JavaScript da descrizione | RIPROPORRE | no (S:effects.rs:76) | no | no | no | no | no | A | P3 | S-ANI-18 |
| S-AI-7 | Sottotitoli, alt text, temi colore, sincronia: vedi MED, ACC, TEM, TML | RIPROPORRE | parziale (S:voiceover/model.rs:1). solo sottotitoli da voce sintetica | parziale | parziale | parziale | parziale | parziale | AB | P3 | S-MED-13, S-ACC-2 |

### Review

| ID | Funzione | Categoria | Stato ed evidenza | C | R | M | S | E | Collocazione | P | Dipendenze |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S-REV-1 | Nuovo elemento o nuova versione sullo stesso link | RIPROPORRE | parziale (V:review.rs:7). il link mostra la revisione di quando è nato; si ricondivide | si | n.a. | si | si | si | AB | P2 | S-PUB-9 |
| S-REV-2 | Commenti ancorati alla slide | RIPROPORRE | si (S:review.rs:429, G:reviews.rs:32) | si | n.a. | si | si | si | AB | P2 | S-PUB-9 |
| S-REV-3 | Commenti visibili dentro l'editor | RIPROPORRE | si (S:review.rs:420) | si | n.a. | si | n.a. | n.a. | AB | P2 | S-REV-2 |
| S-REV-4 | Risoluzione e riapertura commenti (solo versione corrente) | RIPROPORRE | si (S:review.rs:463, S:review.rs:225) | si | n.a. | si | si | si | AB | P2 | S-REV-2 |
| S-REV-5 | Password, accesso a invitati, disattivazione commenti | RIPROPORRE | parziale (V:review.rs:5, G:reviews.rs:40). link con token, scadenza e revoca; password e commenti spenti no | parziale | n.a. | parziale | si | si | AB | P3 | S-PUB-9 |
| S-REV-6 | Caricamento del file sorgente | RIPROPORRE | no (V:review.rs:1). il corso sorgente resta sul server, nessun caricamento separato | no | n.a. | no | n.a. | n.a. | A | P3 | S-PUB-9 |

## Esclusioni (in breve)
Si esclude il prodotto o servizio Articulate, non il bisogno.

- S-STR-22: catalogo di modelli del fornitore -> modelli propri di lezione e di slide, pacchetti tema.
- S-STR-23: servizio cloud di squadra Articulate -> libreria di slide condivisa del proprio tenant (da fare).
- S-OBJ-8: personaggi proprietari in licenza Articulate -> immagini proprie o a licenza aperta, con varianti come stati.
- S-OBJ-9: Content Library in abbonamento -> libreria media del tenant; eventuale fonte a licenza aperta.
- S-STA-11: legate ai personaggi Articulate -> stati con immagine per qualunque figura.
- S-TRG-14: formulazione legata a Storyline; il bisogno è tracciare eventi scelti -> azione che invia uno statement xAPI definito dall'autore.
- S-VAR-11: identificativi interni di Storyline -> id stabili di corso, slide e blocco già nel formato.
- S-QUI-45: comportamento specifico del freeform Storyline -> testo della domanda sempre nei report.
- S-MED-10: voci di un servizio incluso nell'abbonamento -> voce sintetica locale (Kokoro).
- S-MED-11: dipende dalle voci del fornitore -> velocità e pronuncia sul motore scelto.
- S-MED-12: libreria voci del fornitore -> scelta tra le voci del motore locale.
- S-TEM-9: Brand Kit legato all'account Articulate -> pacchetti tema dell'organizzazione.
- S-PUB-9: Review 360 è un servizio del fornitore -> link di revisione propri (già presenti).
- S-PUB-10: Reach 360 è l'LMS del fornitore -> export web o SCORM su LMS a scelta.
- S-PUB-22: Connected Packages è un servizio del fornitore -> pacchetto ripubblicato con identificatore stabile.
- S-TRD-1: Articulate Localization è un servizio a pagamento integrato -> XLIFF e/o servizio di traduzione scelto dall'autore.
- S-AI-1: AI Assistant in abbonamento -> assistente esterno collegato via MCP.
- S-AI-5: funzione Labs del fornitore -> video di presentatore caricato o generato con strumenti a scelta.

## Estensioni originali proposte
Non sono voci di Storyline. Sono proposte, non decisioni.
1. Rapporto di import per slide: cosa è stato recuperato, approssimato o perso, con salto alla slide (le note di `crates/story` oggi sono un elenco di testi e conteggi, per lo più senza indicare la slide).
2. Conservare accanto al corso l'XML originale di ciò che si scarta, per recuperarlo quando l'importatore migliora.
3. Controllo "parità prima di pubblicare": domande senza feedback, completamento predefinito dopo un import, drag senza alternativa da tastiera.
4. Trasformazione guidata di layer e trigger ricorrenti (schede, fisarmonica, flashcard) nei blocchi del builder semplice.
5. Traduzione per file XLIFF indipendente dal fornitore, con ritraduzione dei soli segmenti cambiati.
