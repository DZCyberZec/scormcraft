# Elenchi: cosa riprendere da Articulate, cosa no, cosa aggiungere

Data del censimento: **2026-12-16**.

## Fonti
- [MATRICE-RISE.md](MATRICE-RISE.md) e [MATRICE-STORYLINE.md](MATRICE-STORYLINE.md): per ogni voce stato del prodotto, evidenza nel codice, dipendenze.
- [RISE.md](RISE.md) (410 voci, 96 pagine ufficiali) e [STORYLINE.md](STORYLINE.md) (344 voci): solo documentazione ufficiale Articulate, nessun accesso ad account o corsi.

## Aree non verificate
- Lo stato in SCORMCraft viene dalla lettura del codice e, per Storyline, dai test: Studio e player non sono stati avviati, nessun LMS, nessun file `.story` reale importato, nessun nuovo corso Rise importato.
- Numeri, limiti e valori predefiniti delle pagine Articulate sono stati letti come riassunto automatico: ricontrollarli prima di farne requisiti. `community.articulate.com` non era leggibile (errore 403).
- Rise, non verificati: blocchi citazione, audio, embed, banner, divisore e spaziatore nelle opzioni fini; quando una lezione senza Continua né quiz risulta completata; calcolo del punteggio parziale e fra più quiz; nuovi tentativi nelle verifiche; contenuto xAPI/cmi5; visibilità condizionata dei blocchi; guide, video interattivo, scenario, training deck, Reach e Review 360 (solo in sintesi); dettagli dell'AI.
- Storyline, non verificati o parziali: elenco completo di azioni, eventi e operatori; dettagli del drag and drop; banche domande; catalogo di animazioni e percorsi; sintesi vocale, editor audio e registrazione schermo; glossario, ripresa ed etichette; limiti dei dati SCORM; flussi di Review 360; novità da luglio a dicembre 2026. Le voci con fonte "[estratto]" vengono solo da un risultato di ricerca.

## Come leggere
- Gli ID che iniziano con **R-** vengono da Rise (lezioni a blocchi), con **S-** da Storyline (slide e scene). Quando fanno la stessa cosa sono sulla stessa riga. I dettagli si cercano per ID nelle matrici.
- Stato fra parentesi: **c'è già** (tutte le voci della riga), **manca** (nessuna), **in parte** (il resto, compresi equivalenti più poveri). Non dice se l'importazione la recupera.
- Le ondate sono una proposta di ordine: prima ciò che evita di perdere contenuto, poi le fondamenta, poi l'utilità per il formatore. Dentro un'ondata le prime righe vengono prima.
- Una riga "c'è già" non va rifatta: va protetta e portata nel nuovo builder.

## 1. Funzionalità da riproporre (682 voci)

### Ondata 1 - Non perdere niente nei corsi importati (77 voci)

Qui un corso importato può arrivare più povero dell'originale, spesso senza avvisare. Sono quasi tutte correzioni dell'importazione (`crates/scorm/src/rise.rs`, `crates/story`) e del filtro del testo: non serve aspettare il nuovo builder.


**1a. Perdite silenziose (prima di tutto)**

- Sezioni e scene: capitoli del corso (in parte): R-STR-6, S-STR-1. Rise: la sezione oggi è scartata senza nota. Storyline: le scene non si possono riordinare.
- Testo alternativo delle immagini e degli oggetti (in parte): R-IMG-13, S-ACC-2. Rise: l'alt arriva vuoto. Storyline: si legge solo quello delle immagini.
- Tabelle (righe, colonne, celle) (manca): R-TXT-19, R-TXT-20, R-TXT-21, R-TXT-22, R-TXT-23, R-TXT-24, S-OBJ-12. Le tabelle importate perdono la griglia.
- Collegamenti nel testo (in parte): R-TXT-15, S-OBJ-25. I link http vengono tolti dal player.
- Navigazione libera o vincolata come nell'originale (in parte): R-NAV-7, S-PLY-10, S-PLY-11, S-PLY-12. Storyline: la navigazione non viene scritta, il corso diventa lineare.
- Regole di completamento e stato inviato all'LMS (in parte): R-TRK-1, R-TRK-2, S-PUB-12, S-PUB-13, S-PUB-15. Le regole non sono importate: vale sempre 'tutte le slide' o il punteggio dell'intero corso.
- Feedback delle domande (unico, giusto/errato, per scelta) (in parte): R-KC-6, R-QZ-11, R-QZ-12, R-QZ-13, S-QUI-21. Storyline: testo e grafica dei livelli di feedback si perdono. Alto rischio.
- Azioni alternative (se/altrimenti) (manca): S-TRG-30. Possibile perdita senza avviso: da provare.
- Elenco con caselle (manca): R-TXT-28. Si perde senza nota.

**1b. Domande e punteggi che oggi non arrivano o arrivano semplificati**

- Vero/falso, scelta singola e multipla (in parte): R-QZ-1, R-QZ-2, R-QZ-3, R-KC-1, R-KC-2, S-QUI-1, S-QUI-2, S-QUI-3.
- Completamento testo e banca di parole (in parte): R-QZ-4, R-QZ-5, R-KC-3, S-QUI-4, S-QUI-5.
- Abbinamento (trascinamento e tendina) (in parte): R-QZ-6, R-QZ-7, R-KC-4, S-QUI-6.
- Mescolamento delle risposte e ordine delle domande (in parte): R-QS-6, R-QS-7, S-QUI-28.
- Diramazioni dopo la risposta e tra lezioni (in parte): R-NAV-14, S-QUI-25.
- Slide dei risultati e soglia di superamento (in parte): R-QS-1, S-QUI-34, S-QUI-35.
- Punti, penalità e tentativi per domanda (in parte): R-QS-2, R-QZ-16, S-QUI-26, S-QUI-27.
- Variabili del quiz e condizioni sui trigger (in parte): S-VAR-8, S-TRG-26. Trigger saltati quando usano variabili interne di Storyline.

**1c. Comportamenti e media importati solo in parte**

- Modello dei trigger (azione, quando, condizione) e azioni su stati, variabili, risultati (in parte): S-TRG-1, S-TRG-4, S-TRG-6, S-TRG-8.
- Sottotitoli: file VTT/SRT, editor, tempi (in parte): R-MED-14, R-MED-15, R-MED-16, R-MED-17, S-MED-13, S-MED-14, S-MED-15, S-MED-16. Rise: i sottotitoli non vengono riportati.
- Video da siti (YouTube, Vimeo) (in parte): S-MED-4.
- Menu del player a più livelli (in parte): S-PLY-1, S-PLY-6.
- Temi e master di Storyline (stili testo, colori, font) (in parte): S-TEM-1.

### Ondata 2 - Il builder a lezione: creare, modificare, riesportare (51 voci)

Le fondamenta. Dipendenze: collegare il builder al formato del corso (salva, riesporta), lezione continua che scorre, blocchi a voci modificabili. Senza queste, le ondate successive non hanno dove stare.


**2a. Fondamenta**

- Esportare in SCORM 1.2 e 2004 (in parte): R-PUB-1, R-PUB-2, R-PUB-6, S-PUB-1, S-PUB-2.
- Identificativo stabile quando si ripubblica (c'è già): S-PUB-16.
- Libreria blocchi e inserimento rapido (in parte): R-BLK-1, R-TXT-17.
- Lezione a blocchi (in parte): R-LEZ-1.
- Annulla e ripeti (c'è già): R-BLK-18.
- Anteprima corso, lezione, scena (in parte): R-PRE-1, S-PRV-1, S-PRV-2, S-PRV-3, S-PRV-4.
- Indice: aggiungere, riordinare, rinominare, duplicare lezioni (c'è già): R-STR-7, R-STR-8, R-STR-9, R-STR-10, R-STR-11.

**2b. Contenuti di base**

- Paragrafi, titoli e sottotitoli (in parte): R-TXT-1, R-TXT-2, R-TXT-3, R-TXT-4, R-TXT-5, R-TXT-18, R-ACC-8, S-ACC-10.
- Video caricato (c'è già): R-MED-1, S-MED-9.
- Immagini: caricare, sostituire, allineare (in parte): R-IMG-1, R-IMG-8, S-OBJ-6.
- Audio caricato e volume (c'è già): R-MED-20, R-MED-25.
- Blocco Continua (fermare la lettura finché non si completa) (in parte): R-DIV-1, R-DIV-2, R-DIV-3, R-DIV-6, R-DIV-7. Dipende dalla lezione continua e da un campo nuovo nel formato.
- Domanda pescata da blocco, verifica nel contenuto, lezione quiz (in parte): R-LEZ-2, R-KC-7, S-QUI-33.
- Interazioni quiz inviate all'LMS (in parte): R-TRK-9.
- Ripresa da dove si era rimasti (bookmark e dati compressi) (c'è già): R-TRK-6, R-TRK-8, S-PLY-23, R-QS-17.
- Play/pausa, volume e sottotitoli nel player (c'è già): S-PLY-15, S-PLY-17.
- Trascrizione o note della slide (c'è già): S-PLY-3.

### Ondata 3 - Interazioni, navigazione, accessibilità (116 voci)

Quello che rende il corso coinvolgente e usabile. Dipende dal blocco a voci modificabile (ondata 2) e, per le impostazioni, da un pannello Impostazioni corso.


**3a. Blocchi interattivi**

- Fisarmonica e schede (in parte): R-INT-1, R-INT-2, R-INT-3, R-INT-4, R-IMG-18.
- Immagine con punti (marcatori) (in parte): R-INT-5, R-INT-6, R-INT-7, R-INT-8, R-INT-9, S-INT-8, S-INT-9, S-INT-10, S-INT-11, S-OBJ-5.
- Flashcard (in parte): R-INT-30, R-INT-31, R-INT-32, R-INT-33, R-INT-34.
- Processo a passi e linea del tempo (in parte): R-INT-10, R-INT-11, R-INT-12, R-INT-13, R-INT-14, R-INT-15.
- Smistamento in categorie (in parte): R-INT-25, R-INT-27, R-INT-28, R-INT-29.
- Pulsanti e loro destinazioni (in parte): R-INT-35, R-INT-36, R-INT-37, R-INT-38, R-INT-39, R-INT-40, R-INT-41, S-OBJ-3, S-OBJ-4.
- Scenario a dialogo ramificato (in parte): R-INT-16, R-INT-17, R-INT-18, R-INT-19, R-INT-20, R-INT-21, R-INT-22, R-INT-23, R-INT-24, R-ACC-11.

**3b. Accessibilità**

- Controllo accessibilità e verifiche a carico dell'autore (in parte): R-ACC-1, R-ACC-14, S-ACC-1.
- Tastiera, ordine del focus e scorciatoie (in parte): R-ACC-3, R-ACC-4, R-CUS-9, R-TXT-14, S-ACC-4, S-ACC-8, S-ACC-9, S-TML-4.
- Screen reader e finestre di dialogo (in parte): R-ACC-2, R-ACC-7, R-THM-13, S-ACC-5, S-ACC-11, S-LAY-10.
- Alternative da tastiera per marker, hotspot, tendine e drag and drop (in parte): S-ACC-12, S-ACC-14. Limite noto: il trascinamento senza alternativa esclude chi non usa il mouse.
- Lingua del corso e dei singoli passaggi (in parte): R-ACC-5, R-ACC-6.
- Immagini decorative, zoom, GIF, slider senza etichette (in parte): R-IMG-14, R-ACC-10, S-ACC-7, S-ACC-15.
- Meno movimento, audiodescrizione, testo accessibile (in parte): R-ACC-9, R-MED-19, S-ACC-6, S-ACC-13, S-PLY-19, S-VAR-7.
- Testo alternativo suggerito in blocco (in parte): S-ACC-3.
- Limiti di tabelle e PDF (didascalie, tag) (manca): R-ACC-12, R-ACC-13.

**3c. Navigazione, menu e completamento**

- Menu laterale, sezioni aperte o chiuse, posizione (in parte): R-NAV-1, R-NAV-4, R-NAV-5, R-NAV-6, S-PLY-7, S-PLY-20.
- Avanti/indietro, gesti, avanzamento automatico, etichette lezione (in parte): R-NAV-10, R-NAV-11, R-NAV-12, S-STR-6, S-STR-11, S-STR-12, S-STR-13.
- Segna come completata, Inizia/Riprendi, uscita dal corso (in parte): R-NAV-9, R-NAV-13, R-NAV-15, S-TRG-13.
- Alla rivisita della slide: riprendi o ripristina (c'è già): S-STR-7, S-STR-8, S-STR-9.
- Controllo dell'avanzamento video e audio (in parte): R-MED-7, R-MED-8, R-MED-11, R-MED-18, R-MED-24, S-PLY-13, S-PLY-14, S-PLY-16.
- Stati inviati all'LMS, soglie, azzeramento progressi, debug LMS (in parte): R-TRK-4, R-TRK-5, R-TRK-7, R-TRK-12, S-PUB-14.

### Ondata 4 - Qualità del lavoro del formatore (202 voci)

Cose usate spesso, che fanno risparmiare tempo o migliorano l'aspetto. Nessuna blocca le altre.


**4a. Impaginazione e stile**

- Blocchi: spostare, duplicare, eliminare, copiare, cambiare variante, gestire in blocco (in parte): R-BLK-2, R-BLK-3, R-BLK-4, R-BLK-5, R-BLK-6, R-BLK-7, R-BLK-8.
- Spaziatura, sfondi, colori, larghezza, animazione di entrata (in parte): R-BLK-10, R-BLK-11, R-BLK-12, R-BLK-13, R-BLK-14, R-BLK-15, R-BLK-19.
- Modelli di blocco (in parte): R-BLK-16.
- Formattazione del testo (stile, colore, interlinea, allineamento) (in parte): R-TXT-7, R-TXT-8, R-TXT-9, R-TXT-10, R-TXT-11, R-TXT-12, R-TXT-13, R-TXT-26, R-TXT-27, R-QZ-14, S-OBJ-22, S-OBJ-23, S-OBJ-26.
- Note, citazioni, caroselli, colonne, codice, formule (in parte): R-TXT-6, R-TXT-16, R-TXT-30, R-TXT-32, R-TXT-33, R-TXT-34, S-OBJ-13.
- Immagini: banner, testo sopra, zoom, ritaglio, qualità (in parte): R-IMG-2, R-IMG-3, R-IMG-4, R-IMG-5, R-IMG-6, R-IMG-7, R-IMG-9, R-IMG-10, S-OBJ-7.
- Gallerie (in parte): R-IMG-15, R-IMG-16, R-IMG-17.
- Grafici (barre, linee, torta) e loro accessibilità (manca): R-IMG-19, R-IMG-20, R-IMG-21, R-IMG-22, R-IMG-23.
- Divisori e spaziatori (in parte): R-DIV-4, R-DIV-5, R-DIV-8, R-DIV-9, R-DIV-10.
- Temi, brand, logo, copertina, font, contrasto (in parte): R-THM-1, R-THM-2, R-THM-3, R-THM-4, R-THM-5, R-THM-6, R-THM-7, R-THM-8, R-THM-9, R-THM-10, S-TEM-2, S-TEM-3, S-TEM-4, S-TEM-5, S-TEM-6, S-TEM-7, S-TEM-8, S-PLY-8, S-PLY-21, S-PLY-22.
- Etichette dell'interfaccia e lingua (in parte): R-THM-11, R-THM-12, R-THM-14, R-THM-15, S-TRD-6.

**4b. Corso e materiali**

- Titolo, descrizione, autore, metadati e copertina (in parte): R-STR-1, R-STR-2, R-STR-3, R-STR-4, R-STR-5, R-LEZ-4, S-PUB-17.
- Duplica, copia, icone, cartelle, cestino (in parte): R-STR-12, R-STR-13, R-STR-16, R-STR-18, R-STR-19.
- Allegati, scaricabili e risorse (in parte): R-MED-34, R-MED-35, S-PLY-4.
- Glossario e ricerca nel corso (in parte): S-PLY-2, S-PLY-9, R-NAV-8.
- Miniatura del video e trascrizione audio (in parte): R-MED-6, R-MED-26.
- Contenuto web incorporato (in parte): R-MED-31, R-MED-32, R-MED-33, S-OBJ-14.

**4c. Quiz avanzato**

- Media e audio nelle domande, gestione domande (in parte): R-QZ-8, R-QZ-9, R-QZ-10, R-QZ-15, R-KC-8.
- Banca domande ed estrazione casuale (in parte): R-KC-5, R-QS-19, R-QS-20, R-QS-22, R-QS-23, R-QS-24, R-QS-25, R-QS-26, S-QUI-29, S-QUI-30, S-QUI-31.
- Impostazioni del quiz: superamento obbligatorio, salto, risposte mostrate, colori (in parte): R-QS-3, R-QS-4, R-QS-5, R-QS-8, R-QS-9, R-QS-10, R-QS-14, R-QS-15, R-QS-16, R-QS-18, S-QUI-37, S-QUI-38.
- Timer (manca): R-QS-11, R-QS-12, R-QS-13, S-QUI-39.
- Feedback riprova, revisione, rifare le errate, stampa (in parte): S-QUI-22, S-QUI-23, S-QUI-24, S-QUI-40, S-QUI-41, S-QUI-42, S-QUI-43, S-QUI-44, S-TRG-12, S-TRG-16.
- Più quiz nello stesso corso e punteggio combinato (manca): S-QUI-32, S-QUI-36, S-STR-10.

**4d. Pubblicazione, revisione e collaborazione**

- Altri formati: xAPI, cmi5, AICC, web, PDF, video, Word, incorporato (in parte): R-PUB-3, R-PUB-4, R-PUB-5, R-PUB-13, R-PUB-14, R-PUB-15, S-PUB-3, S-PUB-4, S-PUB-5, S-PUB-6, S-PUB-7, S-PUB-8.
- Opzioni di pubblicazione: LMS, copertina, uscita, qualità, parti singole (in parte): R-PUB-9, R-PUB-10, R-PUB-11, R-PUB-20, S-PUB-11, S-PUB-18, S-PUB-19, S-PUB-20, S-PUB-21.
- Anteprima per dispositivo, link, istantanee (in parte): R-PRE-2, R-PRE-3, R-PRE-4, R-PRE-5, R-PRE-6, S-PRV-5, S-PRV-6, S-PRV-7, S-PLY-18, S-PLY-24.
- Commenti di revisione (in parte): R-COL-5, R-COL-6, R-COL-7, R-COL-8, R-COL-9, R-COL-10, R-COL-11, R-COL-12, S-REV-1, S-REV-2, S-REV-3, S-REV-4, S-REV-5, S-REV-6.
- Lavoro in più persone: co-autori, ruoli, blocco (in parte): R-COL-1, R-COL-2, R-COL-3, R-COL-4.
- Dati all'LMS: sondaggi e lingua scelta (manca): R-TRK-10, R-TRK-11.

### Ondata 5 - Authoring avanzato (stile Storyline) (160 voci)

Per chi costruisce simulazioni e scene interattive. Dipende da un editor a canvas (lo studio avanzato); molte voci esistono già in parte.


**5a. Slide, layout, master**

- Slide, layout, master e segnaposto (in parte): S-STR-2, S-STR-3, S-STR-4, S-STR-5, S-STR-14, S-STR-15, S-STR-16, S-STR-17, S-STR-18, S-STR-19, S-STR-20, S-STR-21.

**5b. Oggetti**

- Forme, fumetti, campi di testo e numero, pannelli scorrevoli, immagini 360, zoom (in parte): S-OBJ-1, S-OBJ-2, S-OBJ-10, S-OBJ-11, S-OBJ-15, S-OBJ-16, S-OBJ-17.
- Strumenti di disegno: posizione precisa, unione forme, pennello, font (in parte): S-OBJ-18, S-OBJ-19, S-OBJ-20, S-OBJ-21, S-OBJ-24.

**5c. Stati e livelli**

- Stati degli oggetti (in parte): S-STA-1, S-STA-2, S-STA-3, S-STA-4, S-STA-5, S-STA-6, S-STA-7, S-STA-8, S-STA-9, S-STA-10, S-STA-12, S-STA-13, S-STA-14, S-STA-15.
- Livelli (layer) (in parte): S-LAY-1, S-LAY-2, S-LAY-3, S-LAY-4, S-LAY-5, S-LAY-6, S-LAY-7, S-LAY-8, S-LAY-9, S-LAY-11, S-LAY-12, S-LAY-13.

**5d. Trigger e variabili**

- Azioni e eventi (in parte): S-TRG-2, S-TRG-3, S-TRG-5, S-TRG-7, S-TRG-9, S-TRG-10, S-TRG-11, S-TRG-15, S-TRG-17, S-TRG-18, S-TRG-19, S-TRG-20, S-TRG-21, S-TRG-22, S-TRG-23, S-TRG-24, S-TRG-25.
- Condizioni e gestione del pannello trigger (in parte): S-TRG-27, S-TRG-28, S-TRG-29, S-TRG-31, S-TRG-32, S-TRG-33.
- Variabili, proprie e di sistema (in parte): S-VAR-1, S-VAR-2, S-VAR-3, S-VAR-4, S-VAR-5, S-VAR-6, S-VAR-9, S-VAR-10, S-VAR-12, S-VAR-13, S-VAR-14.

**5e. Timeline, animazioni, transizioni**

- Timeline (in parte): S-TML-1, S-TML-2, S-TML-3, S-TML-5, S-TML-6, S-TML-7, S-TML-8, S-TML-9, S-TML-10, S-TML-11, S-TML-12, S-TML-13, S-TML-14.
- Animazioni, transizioni, percorsi (in parte): R-LEZ-6, R-LEZ-7, S-ANI-1, S-ANI-2, S-ANI-3, S-ANI-4, S-ANI-5, S-ANI-6, S-ANI-7, S-ANI-8, S-ANI-9, S-ANI-10, S-ANI-11, S-ANI-12, S-ANI-13, S-ANI-14, S-ANI-15, S-ANI-16, S-ANI-17, S-ANI-18.
- Trigger al clic e layout dei blocchi custom (in parte): R-CUS-7, R-CUS-8.

**5f. Interazioni e domande a canvas**

- Drag and drop libero, slider, dial, lightbox, scroll (in parte): S-INT-1, S-INT-2, S-INT-3, S-INT-4, S-INT-5, S-INT-6, S-INT-7, S-INT-12, S-INT-13.
- Domande grafiche: sequenza, numerica, hotspot, freeform, tasti (in parte): S-QUI-7, S-QUI-8, S-QUI-9, S-QUI-15, S-QUI-16, S-QUI-17, S-QUI-18, S-QUI-19, S-QUI-20.
- Sondaggi: scala, scelta, risposta libera, classifica, obbligatorio, anonimo (manca): R-INT-42, R-INT-43, R-INT-44, R-INT-45, R-INT-46, R-INT-47, S-QUI-10, S-QUI-11, S-QUI-12, S-QUI-13, S-QUI-14.

**5g. Codice e formati alternativi**

- Blocchi scritti a mano o da progetto ZIP, editor custom, codice JavaScript (in parte): R-CUS-1, R-CUS-2, R-CUS-3, R-CUS-4, R-CUS-6, S-AI-6.
- Microlearning, video interattivo, capitoli, note del relatore, guida con annotazioni (in parte): R-LEZ-5, R-LEZ-11, R-LEZ-12, R-LEZ-13, R-LEZ-14, R-LEZ-17.

### Ondata 6 - Extra: voce, AI, traduzione, registrazioni (76 voci)

Di nicchia o costose da fare. Utili, ma non servono per avere corsi fedeli e creabili.


**6a. Audio e video**

- Registrazione audio e webcam, audio nei blocchi, sottofondo, editor, compressione, media library (in parte): R-MED-2, R-MED-3, R-MED-4, R-MED-5, R-MED-21, R-MED-22, R-MED-23, S-MED-1, S-MED-2, S-MED-3, S-MED-5, S-MED-6, S-MED-7, S-MED-8.
- Sottotitoli automatici, trascrizioni, aspetto e comandi (in parte): R-MED-13, S-MED-17, S-MED-18, S-MED-19, S-MED-20.
- Picture-in-picture e velocità dell'audio sintetico (in parte): R-MED-9, R-MED-29.
- Numeri slide nel player, schede personalizzate (in parte): S-PLY-5, S-PLY-25.

**6b. Registrazione schermo e simulazioni**

- Registrazione schermo e modalità guarda, prova, verifica (in parte): S-SCR-1, S-SCR-2, S-SCR-3, S-SCR-4, S-SCR-5, S-SCR-6.

**6c. Intelligenza artificiale**

- Bozza di corso da richiesta e indice (in parte): R-AI-1, R-AI-2, R-AI-3, R-AI-4, R-AI-5, R-AI-6.
- Generare e modificare lezioni, blocchi, testi, quiz, immagini (in parte): R-AI-7, R-AI-8, R-AI-9, R-AI-13, R-AI-14, R-AI-15, R-AI-16, R-AI-17, R-AI-19, S-AI-2, S-AI-3, S-AI-4.
- Partire da documenti e fonti, aggiornamenti massivi (in parte): R-AI-10, R-AI-11, R-AI-12, R-AI-18, R-AI-20, R-AI-21.
- Controllo dell'amministratore sull'AI (da verificare): R-AI-25.
- Sottotitoli, alt text, colori e sincronia assistiti (in parte): S-AI-7.

**6d. Traduzione**

- Traduzione, glossario, registro, destra-sinistra, aggiornamenti (in parte): R-TRA-1, R-TRA-2, R-TRA-3, R-TRA-4, R-TRA-6, R-TRA-7, S-TRD-2, S-TRD-3, S-TRD-4, S-TRD-7, S-TRD-9, S-TRD-12.
- Narrazione, sottotitoli, tempi e pacchetti multilingua (in parte): R-TRA-5, R-TRA-8, S-TRD-5, S-TRD-8.
- Scambio con traduttori: XLIFF e Word (manca): R-TRA-9, R-TRA-10, R-TRA-11, S-TRD-10, S-TRD-11.

## 2. Funzioni dell'ecosistema Articulate escluse (72 voci)

Si esclude il prodotto o servizio Articulate, non il bisogno che soddisfa. Un trattino vuol dire che non c'è un bisogno autonomo da conservare.

| ID | Funzione | Perché è esclusa | Bisogno conservato |
|---|---|---|---|
| R-STR-14 | Modelli di corso | catalogo di modelli dentro Articulate | modelli di partenza riusabili |
| R-STR-15 | Modelli di lezione | catalogo di modelli dentro Articulate | modelli di lezione |
| R-STR-17 | Invio di una copia | invio di copie fra account Articulate | esportare e importare il sorgente del corso |
| R-LEZ-3 | Riassunto generato come lezione | funzione dell'assistente AI di Articulate | lezione di riepilogo |
| R-LEZ-8 | Microlearning senza quiz | limite di un formato Articulate | - |
| R-LEZ-9 | Guida (procedura) | formato proprietario di Rise | guida operativa passo-passo |
| R-LEZ-10 | Blocco Step della guida | parte del formato guida di Rise | procedura a passi |
| R-LEZ-15 | Scenario come formato | formato proprietario di Rise | simulazione a dialogo |
| R-LEZ-16 | Training deck | formato proprietario di Rise | slide per l'aula |
| R-LEZ-18 | Sessioni live | servizio online Articulate | interazione in aula |
| R-BLK-9 | Conversione istantanea con AI | servizio AI Articulate | cambiare tipo di blocco senza rifarlo |
| R-BLK-17 | Modelli di blocco condivisi | condivisione dentro l'account Articulate | libreria di blocchi condivisa |
| R-TXT-25 | Limiti della tabella | è un limite di Rise, non una funzione | - |
| R-TXT-29 | Affermazione A-D | variante grafica di Rise | frase in evidenza |
| R-TXT-31 | Citazione A-D | variante grafica di Rise | citazione con autore |
| R-IMG-11 | Limite dimensione immagine | è un limite di Rise | - |
| R-IMG-12 | Libreria stock | libreria di immagini in abbonamento | libreria di immagini libere |
| R-MED-10 | Niente download del video | è una scelta di Rise, non una funzione | - |
| R-MED-12 | Avatar video AI | servizio avatar AI Articulate | video con voce senza riprese |
| R-MED-27 | Narrazione con voce sintetica | voci incluse nell'abbonamento | voce sintetica |
| R-MED-28 | Regolazione della voce | dipende dalle voci Articulate | voce sintetica regolabile |
| R-MED-30 | Effetti sonori AI | servizio AI Articulate | - |
| R-INT-26 | Limiti dello smistamento | è un limite di Rise | - |
| R-CUS-5 | Limiti del blocco codice | è un limite di Rise | - |
| R-CUS-10 | Modelli custom predefiniti | catalogo Articulate | modelli pronti |
| R-CUS-11 | Blocco Storyline | richiede Storyline | interazione autonoma fatta con uno strumento esterno |
| R-CUS-12 | Larghezza e stile Storyline | richiede Storyline | - |
| R-CUS-13 | Completamento e tracciamento Storyline | richiede Storyline | completamento da un'attività incorporata |
| R-CUS-14 | Ripresa Storyline | richiede Storyline | - |
| R-KC-9 | Analisi dei knowledge check | statistiche nei servizi Articulate | statistiche per domanda |
| R-QS-21 | Condivisione della banca | condivisione dentro l'account Articulate | banca domande condivisa fra autori |
| R-NAV-2 | Menu compatto | variante grafica di Rise | menu a scelta |
| R-NAV-3 | Menu a sovrapposizione | variante grafica di Rise | menu a scelta |
| R-PUB-7 | Pacchetto connesso | servizio Connected Packages | aggiornare un corso già caricato |
| R-PUB-8 | Opzioni del pacchetto connesso | opzioni di quel servizio | - |
| R-PUB-12 | Raccolta dati d'uso | raccolta dati per Articulate | - |
| R-PUB-16 | Pubblicazione su Review 360 | servizio Review 360 | condividere per la revisione |
| R-PUB-17 | Quick Share: link | servizio Quick Share | distribuire senza LMS |
| R-PUB-18 | Quick Share: accesso | servizio Quick Share | accesso protetto e registro dei lettori |
| R-PUB-19 | Reach 360 | piattaforma Reach 360 | piattaforma di erogazione |
| R-PUB-21 | Certificato, scadenze, durata stimata, coriandoli | legato a Reach 360 | attestato e scadenze |
| R-PUB-22 | Thinkific | integrazione con un fornitore specifico | - |
| R-PUB-23 | Licenza per LMS e web | condizioni di licenza Articulate | - |
| R-TRK-3 | Completamento da blocco Storyline | richiede Storyline | completamento da un'attività |
| R-TRK-13 | File driverOptions.js | file specifico dei pacchetti Articulate | configurazione avanzata del pacchetto |
| R-TRK-14 | Analytics di distribuzione | analisi nei servizi Articulate | statistiche d'uso |
| R-TRK-15 | Analytics dei quiz | analisi nei servizi Articulate | statistiche dei quiz |
| R-TRK-16 | Registro per corsista ed export CSV | registro nei servizi Articulate | report per persona con esportazione |
| R-TRK-17 | Tasso di coinvolgimento | metrica dei servizi Articulate | - |
| R-AI-22 | AI Tutor per il corsista | tutor AI Articulate | assistente per il corsista |
| R-AI-23 | Impostazioni AI Tutor | impostazioni di quel tutor | - |
| R-AI-24 | Report AI Tutor | report di quel tutor | capire dove i corsisti si confondono |
| R-AI-26 | Import da Google Drive e OneDrive | integrazione dell'account Articulate | importare fonti dal cloud |
| R-AI-27 | Connettore MCP | connettore del servizio Articulate | - |
| S-STR-22 | Template di slide pronti | catalogo di modelli del fornitore | modelli propri di lezione e di slide, pacchetti tema |
| S-STR-23 | Team Slides | servizio cloud di squadra Articulate | libreria di slide condivisa della propria organizzazione (da fare) |
| S-OBJ-8 | Personaggi fotografici e illustrati con pose/espressioni | personaggi in licenza Articulate | immagini proprie o a licenza aperta, con varianti come stati |
| S-OBJ-9 | Contenuti stock (Content Library) | Content Library in abbonamento | libreria media propria, eventualmente una fonte a licenza aperta |
| S-STA-11 | Espressioni personaggio (12) | legate ai personaggi Articulate | stati con immagine per qualunque figura |
| S-TRG-14 | Azione: statement xAPI personalizzato | formulazione legata a Storyline | inviare un evento xAPI definito dall'autore |
| S-VAR-11 | Built-in identificativi: Project.ActivityId, Slide.Id | identificativi interni di Storyline | identificativi stabili di corso, slide e blocco |
| S-QUI-45 | Invio testo domande freeform all'LMS (spento di default) | comportamento del freeform di Storyline | testo della domanda sempre nei report |
| S-MED-10 | Text-to-speech con voci neurali e standard | voci incluse nell'abbonamento | voce sintetica locale (Kokoro) |
| S-MED-11 | SSML | dipende dalle voci del fornitore | velocità e pronuncia sul motore scelto |
| S-MED-12 | Voci AI e libreria con filtri | libreria di voci del fornitore | scelta fra le voci del motore locale |
| S-TEM-9 | Impostazioni di brand (font, colori, loghi) | Brand Kit legato all'account Articulate | pacchetti tema dell'organizzazione |
| S-PUB-9 | Review 360 | Review 360 è un servizio del fornitore | link di revisione propri (già presenti) |
| S-PUB-10 | Reach 360 | Reach 360 è l'LMS del fornitore | esportare per web o SCORM su un LMS a scelta |
| S-PUB-22 | Aggiornamento di pacchetti nell'LMS senza ricaricare (Connected Packages) | Connected Packages è un servizio del fornitore | pacchetto ripubblicato con identificatore stabile |
| S-TRD-1 | Traduzione AI in oltre 80 lingue, un file solo | servizio di traduzione a pagamento integrato | XLIFF o il servizio di traduzione scelto dall'autore |
| S-AI-1 | Chat AI nell'editor | assistente in abbonamento | assistente esterno collegato via MCP |
| S-AI-5 | Avatar video da script (Labs) | funzione sperimentale del fornitore | video di presentatore caricato o generato con strumenti a scelta |

## 3. Estensioni originali proposte per SCORMCraft

Non sono copie di Articulate: nascono dal codice o dai bisogni emersi nel censimento. Sono proposte, non decisioni.

1. **Rapporto di fedeltà dell'importazione**: per ogni slide cosa è stato recuperato, semplificato o perso, con salto alla slide e correzione guidata. Oggi alcune perdite non vengono segnalate. Va insieme all'ondata 1.
2. **Conservare l'originale di ciò che si scarta**: salvare accanto al corso l'XML non importato, per recuperarlo quando l'importatore migliora.
3. **"Ricostruisci come blocco"**: riconoscere pulsanti e livelli già generati dall'importazione (schede, fisarmonica, flashcard) e riaprirli come blocchi del builder.
4. **Controllo "il corso si può completare?"**: mostrare accanto alle impostazioni il calcolo che il player sa già fare.
5. **Controllo parità prima di pubblicare**: domande senza feedback, completamento rimasto al predefinito dopo un'importazione, drag and drop senza alternativa da tastiera.
6. **Controllo accessibilità continuo**: nel foglio di lavoro, con correzione in un clic.
7. **Glossario e Risorse come blocchi**: esistono già nel player; Rise non ha il glossario.
8. **Punti, penalità e ripasso dopo l'errore**: mostrare nel pannello domanda ciò che il formato già prevede.
9. **Diramazioni semplificate**: "se sbaglia, mostra questo blocco", sopra i trigger esistenti.
10. **Voce locale senza servizi esterni**: Kokoro applicata a tutta la lezione dal testo dei blocchi.
11. **Revisione senza account e senza cloud**: pacchetto zip di revisione con commenti reimportabili.
12. **Prova di riapertura**: dopo l'esportazione, reimportare il pacchetto e confrontarlo in automatico.
13. **Traduzione per file XLIFF**: indipendente dal fornitore, ritraducendo solo i segmenti cambiati.
14. **Attestato di completamento**: generato dal player, per chi non ha un LMS che lo faccia.
