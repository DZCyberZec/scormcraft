# Integrazione nel progetto originale (Rust/Dioxus): piano tecnico

Stato: **proposta, da approvare**. Nulla di questo è stato fatto: lo spike non ha toccato core, player, importatore, export o Studio.

Base: i 5 passi di `docs/SPEC.md` (sezione Integrazione) e la mappa di `docs/MAPPA-CODICE.md`, verificata solo staticamente sullo SHA di partenza `7fb80cd` (i simboli esistono, il loro significato è dedotto dai nomi: nessun test eseguito). Tutti i percorsi sono relativi alla radice del repository.

Ogni stima di effort è **un'ipotesi**: un solo sviluppatore che conosce già Studio e il player, giorni di lavoro netti, inclusi i test automatici e escluse revisione, QA manuale e prove su LMS. Va rifatta dopo aver letto il codice da vicino.

## Principi
1. Ogni passo si può consegnare da solo, in un ramo e in una richiesta di unione propria.
2. Ogni passo sta dietro un'opzione, spenta di default. Con l'opzione spenta il comportamento è identico a oggi.
3. Confini: **Studio** (`apps/studio`) è l'editor; **player** (`crates/player`, `crates/player-ui`, `crates/render`) è ciò che vede il corsista; **core** (`crates/core`) e **scorm** (`crates/scorm`) sono schema, importazione ed esportazione. Quando un passo è solo Studio, non deve modificare gli altri. Dove tocca schema o esportazione c'è un avviso esplicito.
4. L'ordine consigliato è 1, 2, 3, poi 4, poi 5. I passi 1, 2 e 3 sono indipendenti fra loro. Il 5 dipende dal 4.
5. Prima del passo 5 ci deve essere una decisione dichiarata (vedi rischio principale).

## Passo 1: tema e gerarchia visiva
- **Cosa**: colori, spaziatura, tipografia e gerarchia dell'interfaccia (sfondo #F3F5F8, superfici bianche, azione #1D4ED8, colore di marca del corso distinto da quello dell'editor, testo 13-16 px, bersagli grandi, focus a 3 px). Nessuna nuova funzione.
- **File reali**:
  - `apps/studio/src/studio.css` (stili)
  - `apps/studio/src/editor/interface.rs` (`simple()`, `tab_visible(id, simple)`: interfaccia Semplice/Avanzata)
  - `apps/studio/src/editor/ribbon/commands.rs` (`enum Cmd`, `TabId`)
  - `apps/studio/src/editor/inspector/block.rs` (`ArrangeSection` prima di `KindPanel`; `LayoutSection` e `SizingSection` solo in Avanzata)
  - `crates/render/src/icons.rs` e l'`Icon` di Studio (la mappa lo cita come `studio/icons.rs:129`: percorso completo da verificare) per le icone SVG. Attenzione: `icons.rs` del render è stato aggiunto dopo lo SHA 7fb80cd (commit 4bd952c).
- **Dipendenze**: nessuna. È il passo di partenza.
- **Rischio**: basso. Regressioni di aspetto e di contrasto, non di dati.
- **Test**: confronto visivo con l'interfaccia attuale a 1366x768 e 1440x900; contrasto testo >=4,5:1 e controlli >=3:1 (le formule del collaudo sono in `docs/COLLAUDO.md`); tastiera e focus visibile; prefers-reduced-motion; con l'opzione spenta, schermate identiche a prima.
- **Come disattivarlo**: opzione di Studio (ipotesi: preferenza "Interfaccia a lezione", assente = spenta) che applica una classe sul contenitore radice; tutti i nuovi stili sono sotto quella classe. Con l'opzione spenta i vecchi stili restano gli unici in vigore.
- **Confine**: solo Studio. Nessuna modifica a player, core o scorm.
- **Effort (ipotesi)**: 3-5 giorni.

## Passo 2: navigazione e proprietà contestuali
- **Cosa**: indice a capitoli con ricerca (la demo: capitoli e pagine, 80 pagine senza rallentamenti); elenco dei blocchi della pagina nell'ordine di lettura; pannello delle proprietà che compare solo con una selezione e si richiude; barra del blocco con Sposta su/giù, Duplica, Rimuovi; interruttore Desktop/Smartphone sempre visibile; avvisi immediati (quiz senza risposta corretta); impostazione "Attesa prima di proseguire" in Semplice.
- **File reali**:
  - `apps/studio/src/editor/thumbnails.rs` (`Thumbnails`, `Thumb`): oggi una diapositiva per volta, senza capitoli né ricerca
  - `apps/studio/src/editor/statusbar.rs` (`StatusBar`, toggle Desktop/Phone, zoom)
  - `apps/studio/src/editor/inspector/block.rs`, `apps/studio/src/editor/inspector/slide.rs` (`QuestionPanel`, `VIDEO_GUARDS`, `CourseSettings`, `VideoGuardSetting`)
  - `apps/studio/src/editor/ribbon/commands.rs` e `ribbon/office.rs` (`Cmd::Preview`, `Cmd::Present`, `Cmd::Export`, widget impostazioni)
  - `apps/studio/src/editor/phone_view.rs` (`PhoneCanvas`)
  - `apps/studio/src/studio.css`
- **Dipendenze**: passo 1 consigliato (usa lo stesso tema); non obbligatorio.
- **Rischio**: medio. Cambia come si trovano le cose; chi usa già Studio perde le abitudini se l'opzione è accesa per tutti. L'indice a capitoli è un componente nuovo, non un ritocco di `thumbnails.rs`.
- **Test**: navigazione con 80 pagine; selezione, modifica, annulla e ripristina su ogni tipo di blocco; focus restituito dopo Esc e dopo la chiusura dei pannelli; a 1100 px e a 683x384 (equivalente di zoom 200% a 1366x768) nessun elemento coperto o fuori schermo (nella demo, M4 del collaudo); impostazione "Attesa" con i tre valori già presenti (disattivata, solo smartphone e tablet, tutti i dispositivi), senza cambiare la regola di completamento.
- **Come disattivarlo**: opzione propria (ipotesi: "Navigazione a capitoli"); spenta, restano miniature e ispettore di oggi. Le impostazioni dell'attesa non cambiano formato, quindi non c'è nulla da migrare.
- **Confine**: solo Studio. L'impostazione dell'attesa usa il campo `VideoGuard` già in `crates/core/src/schema/course.rs` (schema 1.6.0, icone dei pulsanti 1.7.0): non va modificato.
- **Effort (ipotesi)**: 8-12 giorni.

## Passo 3: anteprima in parità con il player
- **Cosa**: l'anteprima dello Studio (Desktop e Smartphone) deve mostrare esattamente ciò che vede il corsista, con le modifiche in corso. Nella demo funziona così: editor e anteprima leggono la stessa sorgente dati, e lo Smartphone monta il player vero in una cornice 390x844. Nel prodotto significa usare il rendering del player, non una vista parallela. In più, le quattro interazioni del corsista della demo come riferimento di comportamento: schede (verticali se i titoli non stanno su 2 righe), fisarmonica (intestazione >=56 px), flashcard, immagine con 3 punti numerati ancorati all'immagine.
- **File reali**:
  - `apps/studio/src/editor/phone_view.rs` (`PhoneCanvas`) e `apps/studio/src/editor/statusbar.rs`
  - `apps/studio/src/editor/ribbon/office.rs` (`Cmd::Preview`, `Cmd::Present`)
  - `crates/player-ui/src/app.rs` (`Viewport`, `PhonePage`)
  - `crates/render/src/flow.rs` (`is_reflow_root`, `reflows(slide)`), `crates/render/src/components.rs` (`Reflow`, `layer_boxes`, `BlockView`)
  - `crates/player-ui/src/player.css` (selettori non verificati)
  - `crates/core/src/schema/a11y.rs` (`BlockA11y.selected`, che produce `aria-selected`)
- **Dipendenze**: nessuna dal passo 1 o 2. Conviene dopo il 2 perché usa l'interruttore Desktop/Smartphone.
- **Rischio**: medio-alto. È il punto dove emergono le differenze fra editor e player. Due decisioni aperte che la demo non risolve:
  - **Titoli delle schede**: la demo li mostra interi, anche su 2 righe. L'importatore taglia le etichette a 28 caratteri (`TAB_LABEL_MAX = 28` in `crates/scorm/src/model.rs`). Cambiare questo valore cambia l'esportazione: va deciso a parte.
  - **Fisarmonica e flashcard**: la demo non ha livelli, pulsanti ripetuti in ogni livello né marcatori. Il prodotto (model.rs: `tabs_slide`, `tab_row`, `marker_prefix`, `labeled_graphic_slide`) li usa: la demo non dice come si comportano.
- **Test**: stessa pagina, stesso contenuto in editor e in player a 360x800, 390x844, 768x1024 e desktop; schede, fisarmonica, flashcard e punti da tastiera (Tab, frecce, Invio, Spazio, Esc, focus restituito); contrasti nello stato aperto/premuto; nessuno scorrimento orizzontale con titolo di 80 caratteri, paragrafo triplicato e sequenze senza spazi; prefers-reduced-motion.
- **Come disattivarlo**: opzione "Anteprima come il corsista". Spenta, resta `PhoneCanvas` come oggi. Il player non cambia comportamento per chi non apre l'anteprima.
- **Confine**: Studio più, se serve, un punto di ingresso del player per montarlo con un dispositivo scelto (nella demo è il parametro `dispositivo` di `montaPlayer`). Le correzioni al rendering, se ci sono, toccano il player: vanno in una richiesta di unione a parte, con test del player.
- **Effort (ipotesi)**: 8-10 giorni, senza le due decisioni aperte.

## Passo 4: conservare la tipologia Rise nelle nuove importazioni
- **Cosa**: oggi l'importazione di Rise trasforma tutto in diapositive e perde l'informazione "questa pagina era una lezione a flusso". Va conservata, come informazione facoltativa, per poterla trattare diversamente (indice con "Lezione", "Schede", e in futuro editor a flusso).
- **File reali**:
  - `crates/scorm/src/rise.rs` (`tabs()`, vincolo di gruppi 2-8 con `(2..=8).contains(len)`)
  - `crates/scorm/src/model.rs` (`tabs_slide`, `tab_row`, `tab_label`, `tabs_per_row`, `is_tab_name`, `marker_prefix`, `labeled_graphic_slide`)
  - `crates/core/src/schema/` (`course.rs`, `a11y.rs`): qui si aggiunge il campo. Nota: `MAX_GROUP_DEPTH = 8` in `crates/core/src/limits.rs` non c'entra, è la profondità di annidamento.
- **Dipendenze**: nessuna dai passi 1-3. Serve prima dell'editor a flusso (passo 5).
- **Rischio**: **alto**. È una modifica allo schema: nuova versione dopo la 1.7.0 (numero da decidere). Domande da chiudere prima di scrivere codice: i file già salvati si aprono senza il campo? un file nuovo si apre in un'app vecchia? il pacchetto SCORM esportato cambia? il player lo ignora? Si procede solo con un campo **facoltativo, assente = comportamento di oggi**.
- **Test**: importazione di corsi Rise storici (quelli già usati come riferimento) con e senza l'opzione; confronto dell'esportazione prima/dopo: stesso pacchetto, salvo il campo nuovo; apertura di file vecchi nella versione nuova e di file nuovi nella versione precedente (cosa succede al campo sconosciuto); prove di compatibilità sullo schema.
- **Come disattivarlo**: l'importatore scrive il campo solo con l'opzione accesa. Spenta, l'importazione è quella di oggi. I campi già scritti restano nei file e vanno ignorati senza errori da tutto il resto.
- **Confine**: **core e scorm**. Questo passo esce dal solo Studio: va fatto con la procedura di compatibilità dello schema del progetto, in una richiesta di unione propria.
- **Effort (ipotesi)**: 5-8 giorni, di cui buona parte in prove di compatibilità.

## Passo 5: pagine a flusso solo nei casi compatibili
- **Cosa**: una pagina si modifica come lezione continua (colonna di lettura, "Aggiungi contenuto" tra i blocchi, barra del blocco) solo se è compatibile: importata da Rise (passo 4) e riorganizzabile (`reflows(slide)` vero). Tutte le altre restano diapositive e si aprono nell'editor di oggi. Il cambio di tipo non è simulato né automatico.
- **File reali**:
  - `crates/render/src/flow.rs` (`is_reflow_root`, `reflows(slide)`): oggi solo rendering
  - `apps/studio/src/editor/` nuovo componente di modifica a flusso (non esiste ancora; nome da decidere), più `inspector/block.rs`, `thumbnails.rs` e `statusbar.rs` per la scelta del tipo
  - `crates/player-ui/src/app.rs` (`PhonePage`) per l'anteprima del caso a flusso
- **Dipendenze**: passo 4 (serve conoscere il tipo di pagina); passo 3 (anteprima uguale al player); passo 2 (navigazione per blocchi).
- **Rischio**: **alto, ed è il rischio principale dichiarato dal confronto** (`docs/CONFRONTO.md`): si rischia di avere **due editor che divergono**, quello a diapositive e quello a flusso, con comandi, scorciatoie e correzioni da mantenere due volte. Va deciso prima: quali funzioni sono davvero condivise (stato, annulla, selezione, pannello proprietà) e quali no. Stop/go dopo i passi 1-4 e dopo almeno una prova con utenti veri, che lo spike non ha.
- **Test**: ogni operazione dell'editor a diapositive deve funzionare uguale o essere dichiarata non disponibile nell'editor a flusso; apertura, modifica, salvataggio e riapertura di corsi misti; esportazione SCORM 1.2 con pagine a flusso e a diapositive nello stesso corso; prove su LMS (vedi sotto); accessibilità da tastiera e con lettore di schermo.
- **Come disattivarlo**: opzione "Editor a lezione continua". Spenta, tutte le pagine si aprono come diapositive. I dati restano validi nei due modi, perché il flusso è solo un modo di mostrare e modificare le stesse pagine (da verificare: dipende dalla decisione presa al passo 4).
- **Confine**: Studio più player-ui/render per l'anteprima. Core solo se la decisione al passo 4 lo richiede.
- **Effort (ipotesi)**: 15-25 giorni. È la stima meno affidabile.

**Totale (ipotesi)**: circa 40-60 giorni uno sviluppatore, fermandosi dopo il passo 3 sono 15-25 giorni.

## Cosa NON trasferire
La demo HTML non si unisce al prodotto. Restano nello spike:
- `demo/index.html`, `demo/editor.js`, `demo/editor.css`, `demo/player.js`, `demo/player.css`, `demo/player-solo.html`: sono un modello, scritto per essere guardato.
- `demo/stato.js` e `demo/dati.js`: dati inventati e un contratto di stato semplice (`selezionaBlocco`, `modificaTesto`, `modificaRisposta`, `cambiaDispositivo`, `annulla`, `ripristina`). Serve come esempio di come Studio e anteprima dovrebbero leggere la stessa fonte di verità, non come codice da importare: Studio ha già il suo stato e le sue operazioni di annullamento.
- La finestra di esportazione simulata, il pulsante "Carica 80 pagine di prova", la demo veloce da 10 secondi, il video simulato, le illustrazioni SVG, tutti i testi di "Accoglienza in azienda".
- `alternativa-a/` e `alternativa-b/` (schermate statiche) e `prove/cornice.html`.

Da trasferire sono le **decisioni**: gerarchia, misure (colonna 720-780 px, bersagli 48 px, testo 18 px, contrasti), comportamenti (focus restituito dopo Esc, avviso immediato, Annulla che riporta in vista il blocco), e i criteri di prova.

## Come tornare indietro
- Ogni passo è un ramo e una richiesta di unione. Per annullare un passo si fa il revert di quella richiesta, senza toccare gli altri.
- Prima del revert, basta spegnere l'opzione del passo: l'app torna al comportamento di oggi, senza migrare dati.
- Passi 1, 2, 3, 5: nessun dato da riportare indietro.
- Passo 4: il campo facoltativo dello schema resta nei file già scritti. Il revert deve lasciare il lettore capace di ignorarlo (prova di compatibilità obbligatoria). Per questo il passo 4 è l'unico da non unire senza aver verificato apertura e esportazione di file vecchi e nuovi.
- Se il passo 5 si ferma, i passi 1-4 restano utili da soli.

## Prove da fare con l'app reale prima dell'integrazione
Lo spike ha provato solo la demo. Con l'app vera (versione 7fb80cd o successiva) vanno fatte:
1. **Corso storico**: aprire e rieseguire l'esportazione di un corso già pubblicato; confronto prima/dopo.
2. **Importazione Rise**: corsi Rise reali con schede, fisarmonica, flashcard e immagine con punti; cosa diventa ogni blocco; titoli lunghi (taglio a 28 caratteri).
3. **Salvataggio e riapertura**: modificare, salvare, chiudere, riaprire; con e senza le opzioni accese.
4. **Parità anteprima/player**: stesso corso in anteprima e nel player esportato, a 360, 390, 768 px e desktop.
5. **Video**: video reale con "Attesa prima di proseguire" nelle tre modalità; il timer a tempo reale, in pausa, dopo cambio pagina.
6. **Punteggio**: quiz con più risposte, risposta corretta rimossa, punti nel pacchetto esportato.
7. **Ripresa e completamento SCORM 1.2** su un **LMS di test autorizzato**: avvio, uscita a metà, ripresa dal punto in cui si era, completamento, stato e punteggio registrati. Non si usa un LMS di un cliente.
8. **Accessibilità**: lettore di schermo (VoiceOver), zoom reale al 200%, Safari e Firefox, schermi a tocco.
9. **Prova con utenti**: almeno qualche formatore che usa Rise e qualcuno che usa Storyline, con il percorso di 2 minuti. È l'unico modo di confermare o ribaltare il punteggio 73 contro 53.
