# Censimento Articulate Storyline 360: authoring avanzato

Data di riferimento: 2026-12-16. Solo documentazione ufficiale Articulate, nessun accesso ad account. Testi riformulati.

## Fonti
- Guide di supporto: https://www.articulatesupport.com (pagine aperte; raggiunto tramite redirect da access.articulate.com)
- https://www.articulate.com (All Features, Compare, What's New aprile e ottobre 2026, blog Q2 2026, Accessibility Maturity Plan)
- https://cdn.articulate.com (Version History, copia letta ferma a build 3.106 dell'8 dicembre 2025; Conformance Report del 24 settembre 2026, build 3.126)
- https://community.articulate.com: il fetch risponde 403, quindi usati solo gli estratti della ricerca web

## Come leggere
- Livello: dove agisce l'opzione (progetto, scena, slide, layout, master, layer, oggetto, domanda, quiz, player, editor, azione, evento, condizione).
- Tipo: "generale", oppure "ecosistema: bisogno da conservare".
- Fonte con "[estratto]": pagina non aperta, solo risultato di ricerca. Da riverificare prima di decidere su quella riga.
- Le righe con fonte Compare (CMP) provano l'esistenza della voce nella tabella, non in quale versione né i dettagli: la tabella elenca anche Storyline 3 e 2.

## Aree non verificate o parziali
- Elenco completo di azioni, eventi e operatori dei trigger: le guide danno solo esempi. Non confermati come voci: doppio clic, fine media, trascinato sopra, rilasciato, perdita di focus, play/pausa/stop media, muovi, esci/riavvia corso, operatori di confronto e di calcolo.
- Opzioni di dettaglio del drag and drop (snap, ritorno, un elemento per target): solo thread utenti o nulla.
- Question bank: creazione ed estrazione non verificate su guida aperta.
- Catalogo completo di transizioni, animazioni e forme dei motion path.
- TTS, editor audio (silenzi, rumore), opzioni di cattura dello screen recording.
- Glossario, ripresa (resume), etichette testo del player: solo cenni.
- Limiti di suspend data SCORM.
- Review 360: approvazioni e flussi di firma.
- Novità Storyline da luglio a dicembre 2026: nessuna nota di rilascio dettagliata trovata, a parte la pagina What's New di ottobre (non distingue il prodotto, salvo traduzione e AI) e il piano accessibilità.


## Scene, slide, layout, master

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-STR-1 | Scene con numerazione e riordino | Organizzare il corso in sezioni e cambiarne l'ordine | progetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-STR-2 | Story View | Vista d'insieme per riordinare slide e struttura | progetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-STR-3 | Nuova slide con stesso layout (un clic, Ctrl+M) | Aggiungere slide in serie | slide | https://www.articulate.com/360/storyline/all/ | generale |
| S-STR-4 | Slide View / Form View | Modificare la stessa domanda come canvas o come modulo | slide | https://www.articulate.com/360/storyline/all/ | generale |
| S-STR-5 | Dimensione slide predefinita | Scegliere le dimensioni dei nuovi progetti | progetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-STR-6 | Avanzamento slide automatico o su azione | Decidere quando si passa alla successiva | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-7 | Alla rivisita: decisione automatica | Azzera le slide senza interazione, riprende quelle interattive | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-8 | Alla rivisita: riprendi stato salvato | Ritrovare oggetti e media come lasciati | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-9 | Alla rivisita: ripristina stato iniziale | Ripartire sempre da capo | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-10 | Assegnazione slide domanda a una result slide | Scegliere dove confluisce il punteggio | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-11 | Pulsanti Prev/Next/Submit per slide | Mostrare o nascondere la navigazione standard | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-12 | Gesti swipe avanti/indietro | Attivarli o no sui touch, per slide | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-13 | Funzioni player personalizzate per slide | Derogare alle impostazioni del corso su slide scelte | slide | https://www.articulatesupport.com/article/Storyline-360-Adjusting-Slide-Properties | generale |
| S-STR-14 | Slide master multipli | Condividere sfondi, oggetti e stili tra slide | master | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-STR-15 | Master: rinomina, duplica, preserva, elimina, mostra slide che lo usano | Gestire i master senza rompere slide in uso | master | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-STR-16 | Layout sotto il master | Varianti che ereditano dal master | layout | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-STR-17 | Segnaposto contenuto, testo, immagine, personaggio, video, web object, titolo | Layout compilabili da chi non disegna | layout | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-STR-18 | Nascondi grafica di sfondo e sfondo per singolo layout | Eccezioni locali all'eredità | layout | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-STR-19 | Cambio layout di una o più slide esistenti | Restyling senza rifare i contenuti | slide | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-STR-20 | Trigger sul master (eseguiti prima di quelli di slide e layer) | Comportamenti ripetuti definiti una volta | master | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-STR-21 | Feedback master | Aspetto unico dei layer di feedback quiz | master | https://community.articulate.com/series/articulate-storyline-360/articles/articulate-storyline-360-user-guide-how-to-use-design-themes [estratto] | generale |
| S-STR-22 | Template di slide pronti | Partire da slide già progettate | slide | https://www.articulate.com/360/storyline/all/ | ecosistema: Libreria di modelli riusabili |
| S-STR-23 | Team Slides | Condividere slide tra colleghi | progetto | https://www.articulate.com/360/storyline/all/ | ecosistema: Riuso di slide in team |
| S-STR-24 | Import di Storyline, PowerPoint, Studio | Riusare materiale esistente | progetto | https://www.articulate.com/360/storyline/all/ | generale |

## Oggetti sul canvas

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-OBJ-1 | Forme con testo interno | Disegnare e scrivere senza casella separata | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-2 | Fumetti/didascalie | Testo ancorato a un punto | oggetto | https://www.articulate.com/360/storyline/compare/ | generale |
| S-OBJ-3 | Pulsanti con stati predefiniti | Controlli cliccabili pronti | oggetto | https://community.articulate.com/blog/articles/everything-you-need-to-know-about-states-in-storyline-360/1107905 [estratto] | generale |
| S-OBJ-4 | Button set | Selezione esclusiva: scegliere uno deseleziona gli altri | oggetto | https://community.articulate.com/blog/articles/everything-you-need-to-know-about-states-in-storyline-360/1107905 [estratto] | generale |
| S-OBJ-5 | Hotspot | Area cliccabile invisibile | oggetto | https://www.articulate.com/360/storyline/compare/ | generale |
| S-OBJ-6 | Immagini (editor incluso, SVG) | Grafica modificabile e nitida allo zoom | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-7 | Segnaposto immagine di qualsiasi forma | Ritaglio automatico e trigger conservati alla sostituzione | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-8 | Personaggi fotografici e illustrati con pose/espressioni | Scenari con avatar | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | ecosistema: Persone illustrate con espressioni |
| S-OBJ-9 | Contenuti stock (Content Library) | Foto, icone, video, template senza uscire dall'editor | progetto | https://www.articulate.com/360/storyline/all/ | ecosistema: Libreria media cercabile |
| S-OBJ-10 | Campo inserimento testo con limite caratteri | Raccogliere testo, salvato in variabile | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Data-Entry-Fields | generale |
| S-OBJ-11 | Campo numerico (decimali e negativi) | Raccogliere numeri per calcoli | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Data-Entry-Fields | generale |
| S-OBJ-12 | Tabelle | Strutturare contenuti, anche con riferimenti a variabili | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-OBJ-13 | Equazioni LaTeX | Formule matematiche | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-OBJ-14 | Web object | Incorporare una pagina o app web | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Web-Objects [estratto] | generale |
| S-OBJ-15 | Immagini 360 con hotspot e marker | Esplorare un ambiente e interagire | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Hotspots-to-360-Images [estratto] | generale |
| S-OBJ-16 | Scrolling panel | Area scorrevole per contenuti lunghi | oggetto | https://www.articulate.com/360/storyline/compare/ | generale |
| S-OBJ-17 | Zoom region | Ingrandire zone, combinabili in panoramiche | slide | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-18 | Posizione e misure precise, snap, allineamento, x/y | Impaginazione al pixel | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-19 | Angoli arrotondati numerici e unione forme | Grafica su misura | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-OBJ-20 | Format Painter | Copiare la formattazione | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-21 | Paste Special | Scegliere se incollare tempi, animazioni, trigger | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-22 | Stili di testo | Controllare titoli e paragrafi in modo centrale | progetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-23 | Autofit testo | Adattare il riquadro o fissarlo con scrollbar | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-OBJ-24 | Sostituzione e rilevamento font mancanti | Cambiare font in tutto il progetto | progetto | https://www.articulate.com/360/storyline/compare/ | generale |
| S-OBJ-25 | Hyperlink con stati | Aspetto normale, hover, attivo, visitato | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-OBJ-26 | Elenchi, spaziature, legature, RTL, double-byte | Tipografia multilingue | oggetto | https://www.articulate.com/360/storyline/compare/ | generale |

## Stati

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-STA-1 | Normal | Aspetto base | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-2 | Hover | Reazione al passaggio del puntatore | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-3 | Down | Conferma durante il clic | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-4 | Selected | Indica la scelta fatta | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-5 | Visited | Segna ciò che è già stato cliccato e lo ricorda | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-6 | Disabled | Visibile ma non interattivo | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-7 | Hidden | Oggetto invisibile (stato non editabile) | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-8 | Drag Over | Feedback mentre si trascina sopra un target | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-9 | Drop Correct / Drop Incorrect | Esito del rilascio | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-10 | Ritardo stati di drop fino all'invio | Non svelare la soluzione prima del submit | slide | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | generale |
| S-STA-11 | Espressioni personaggio (12) | Cambiare umore via trigger | oggetto | https://www.articulatesupport.com/article/Articulate-Storyline-360-Definition-of-Built-In-States | ecosistema: Varianti di un personaggio |
| S-STA-12 | Stato iniziale | Scegliere come parte l'oggetto | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-and-Editing-States | generale |
| S-STA-13 | Stati personalizzati: crea, duplica, rinomina, riordina, elimina, reset | Qualsiasi variante visiva | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-and-Editing-States | generale |
| S-STA-14 | Immagini come stati, anche in blocco | Stati creati dai file, con nome del file | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-and-Editing-States | generale |
| S-STA-15 | Editor stati con attenuazione dello sfondo | Modificare uno stato senza distrazioni | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-and-Editing-States | generale |

## Layer

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-LAY-1 | Layer con timeline, animazioni e transizioni proprie | Contenuti a strati nella stessa slide | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-2 | Duplica, copia tra slide, rinomina, riordina, elimina | Gestione dei layer | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-3 | Modifica/duplica di più layer insieme | Operazioni in blocco | layer | https://www.articulate.com/360/storyline/all/ | generale |
| S-LAY-4 | Visibilità e attenuazione in editor | Lavorare su un layer alla volta | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-5 | Nascondi altri layer | Mostrarne uno solo oltre alla base | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-6 | Nascondi oggetti del layer base (tutti o singoli) | Sgombrare lo sfondo | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-7 | Nascondi il layer a fine timeline | Messaggi temporanei | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-8 | Allow seeking: sì, no, automatico | Legare o no il layer alla seekbar | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-9 | Formato Layer o Dialog | Dialog modale: focus bloccato e resto attenuato | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-10 | Etichetta e descrizione del dialog per screen reader | Annunciare il dialogo | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-11 | Impedisci clic sugli altri layer | Bloccare l'interazione sottostante | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-12 | Metti in pausa la timeline base | Fermare animazioni e audio sotto il layer | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |
| S-LAY-13 | Alla rivisita: automatico, ripristina, riprendi | Stato del layer al ritorno | layer | https://www.articulatesupport.com/article/Storyline-360-Working-with-Layers | generale |

## Trigger: azioni, eventi, condizioni

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-TRG-1 | Modello azione + quando + condizioni, con wizard e modifica inline | Creare logica senza codice | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-2 | Azione: mostra layer | Rivelare contenuti | azione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-3 | Azione: vai a slide o scena | Navigare e ramificare | azione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-4 | Azione: cambia stato / posa di un oggetto | Modificare l'aspetto | azione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-5 | Azione: alterna stato nascosto o disabilitato | Toggle senza due trigger | azione | https://www.articulatesupport.com/article/storyline-360-new-trigger-workflow | generale |
| S-TRG-6 | Azione: imposta/calcola variabile | Contatori, punteggi, flag | azione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Data-Entry-Fields | generale |
| S-TRG-7 | Azione: apri lightbox | Slide in finestra sovrapposta | azione | https://www.articulatesupport.com/article/How-to-Create-Lightboxes-in-Articulate-Storyline-360 | generale |
| S-TRG-8 | Azione: invia interazione / mostra risultato o feedback | Valutare risposte | azione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-9 | Azione: salta a tempo o cue point | Spostarsi nella timeline | azione | https://www.articulatesupport.com/article/storyline-360-new-trigger-workflow | generale |
| S-TRG-10 | Azione: imposta focus | Guidare tastiera e screen reader | azione | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-TRG-11 | Azione: stampa slide | Output cartaceo di una slide | azione | https://www.articulatesupport.com/article/storyline-360-new-trigger-workflow | generale |
| S-TRG-12 | Azione: email e stampa risultati | Comunicare esiti (non in anteprima) | azione | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |
| S-TRG-13 | Azione: completa corso | Segnare il completamento verso LMS | azione | https://www.articulatesupport.com/article/Storyline-360-More-Quizzing-and-Tracking-Options | generale |
| S-TRG-14 | Azione: statement xAPI personalizzato | Tracciare eventi su misura | azione | https://www.articulatesupport.com/article/storyline-360-new-trigger-workflow | ecosistema: Tracciare eventi scelti dall'autore |
| S-TRG-15 | Azione: esegui JavaScript | Estendere oltre i comandi disponibili | azione | https://www.articulatesupport.com/article/Articulate-Storyline-360-JavaScript-Best-Practices-and-Examples | generale |
| S-TRG-16 | Azione: mostra risposte corrette, rivedi solo errate, azzera risultati | Gestire revisione e retry | azione | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-TRG-17 | Evento: clic (anche destro, hover, clic esterno) | Reagire al puntatore | evento | https://www.articulate.com/about/accessibility/storyline-360-accessibility-maturity-plan/ | generale |
| S-TRG-18 | Evento: tasto premuto | Scorciatoie e simulazioni | evento | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-19 | Evento: timeline inizia, finisce o raggiunge un punto | Sincronizzare con il tempo | evento | https://www.articulatesupport.com/article/storyline-360-new-trigger-workflow | generale |
| S-TRG-20 | Evento: variabile cambia | Logica reattiva | evento | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-21 | Evento: animazione completata | Concatenare | evento | https://www.articulate.com/360/storyline/compare/ | generale |
| S-TRG-22 | Evento: oggetto entra o esce dalla slide | Reagire al movimento | evento | https://www.articulate.com/360/storyline/compare/ | generale |
| S-TRG-23 | Evento: oggetti si intersecano (trascinamento o animazione) | Collisioni e giochi | evento | https://www.articulatesupport.com/article/How-to-Trigger-Actions-When-Objects-Intersect-in-Articulate-Storyline-360 [estratto] | generale |
| S-TRG-24 | Evento: pulsanti player Prev, Next, Submit | Ridefinire la navigazione standard | evento | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-25 | Evento: dial o slider mosso | Reagire al controllo | evento | https://www.articulatesupport.com/article/Storyline-360-Working-with-Sliders | generale |
| S-TRG-26 | Condizione su variabile (anche built-in) | Eseguire solo se vero | condizione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-27 | Condizione sullo stato di un oggetto | Es. tutti i pulsanti visitati | condizione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-28 | Condizione sulla finestra (es. slide in lightbox) | Comportamento diverso per contesto | condizione | https://www.articulatesupport.com/article/How-to-Create-Lightboxes-in-Articulate-Storyline-360 | generale |
| S-TRG-29 | Condizioni multiple AND/OR, riordino e duplica | Logica composta | condizione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-30 | Else (due azioni alternative) | Se/altrimenti in un solo trigger | condizione | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-31 | Attiva/disattiva singolo trigger | Debug senza cancellare | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |
| S-TRG-32 | Copia, incolla, incolla condizioni, sposta, elimina in blocco | Manutenzione rapida | editor | https://www.articulatesupport.com/article/storyline-360-new-trigger-workflow | generale |
| S-TRG-33 | Pannello trigger per categorie, raggruppamento, riordino, non assegnati | Leggere l'ordine di esecuzione e trovare trigger incompleti | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-Triggers | generale |

## Variabili

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-VAR-1 | Vero/falso | Flag e blocchi | progetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Variables | generale |
| S-VAR-2 | Testo (fino a 32.767 caratteri) | Conservare stringhe | progetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Variables | generale |
| S-VAR-3 | Numero, fisso o casuale in intervallo | Calcoli e casualità | progetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Variables | generale |
| S-VAR-4 | Creazione automatica da slider, dial, campi input, result slide | Dati pronti senza configurazione | progetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Variables | generale |
| S-VAR-5 | Riferimento a variabile nel testo | Mostrare valori a video | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Sliders | generale |
| S-VAR-6 | Conteggio utilizzi e report dei riferimenti | Sapere dove è usata | progetto | https://community.articulate.com/kb/user-guides/storyline-360-working-with-variables/1139379 [estratto] | generale |
| S-VAR-7 | Built-in accessibilità: AccessibleText, DisplayCaptions, ZoomToFit | Leggere e cambiare preferenze via corso | player | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | generale |
| S-VAR-8 | Built-in quiz: Question.Correct, percentuali, punti, Passed, Combined* | Usare esiti nella logica | progetto | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | generale |
| S-VAR-9 | Built-in menu: numero, titolo, riferimento slide, viste, totali, progresso, sezioni | Indicatori secondo l'ordine del menu | progetto | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | generale |
| S-VAR-10 | Built-in progetto e scena: numero, titolo, viste, totali, progresso | Indicatori secondo l'ordine del progetto | progetto | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | generale |
| S-VAR-11 | Built-in identificativi: Project.ActivityId, Slide.Id | Riferimenti stabili per xAPI | progetto | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | ecosistema: Identificativi stabili per tracciamento |
| S-VAR-12 | Built-in tempo trascorso: progetto, scena, slide (ms) | Timer e analisi | progetto | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | generale |
| S-VAR-13 | Built-in volume audio di sottofondo | Controllare la playlist | player | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | generale |
| S-VAR-14 | Built-in lingua corso e direzione RTL | Adattare la logica alla lingua | progetto | https://www.articulatesupport.com/article/Storyline-360-Built-In-Variables | generale |

## Timeline

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-TML-1 | Inizio e durata per oggetto, trascinabili | Temporizzare la comparsa | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-2 | Pannello ridimensionabile e sganciabile | Lavorare su più schermi | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-3 | Nascondi e blocca oggetti | Evitare modifiche o escludere dall'output | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-4 | Includi/escludi da screen reader e tastiera | Accessibilità per oggetto dalla timeline | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-5 | Rinomina, gruppi espandibili, ordine di sovrapposizione, multiselezione | Organizzare gli oggetti | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-6 | Mostra fino alla fine / mostra sempre / finestra tempi esatti | Tempi precisi | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-7 | Allinea a playhead e a cue point | Sincronizzare in pochi clic | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-8 | Cue point (anche al volo con tasto C) | Marcatori per sincronia e salti | slide | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-9 | Scrubbing e visualizzazione sul canvas | Vedere cosa appare senza anteprima | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-10 | Durata animazioni modificabile in timeline | Regolare il ritmo | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-11 | Reset durata (contenuto, default o audio) | Riallineare la slide | slide | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-12 | Zoom e anteprima non interattiva | Rifinire | editor | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-TML-13 | Sincronia automatica con la narrazione (AI) | Allineare oggetti e animazioni all'audio | slide | https://www.articulate.com/360/whats-new/april-2026/ | generale |
| S-TML-14 | Timeline diversa per lingua | Ritmo corretto in ogni traduzione | slide | https://www.articulate.com/360/whats-new/april-2026/ | generale |

## Animazioni, transizioni, motion path

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-ANI-1 | Entrata (una per oggetto; es. Fade, Fly In, Float In, Wipe, Bounce) | Comparsa animata | oggetto | https://community.articulate.com/series/articulate-storyline-360/articles/articulate-storyline-360-user-guide-how-powerpoint-animations-transitions-are-imported [estratto] | generale |
| S-ANI-2 | Uscita (una per oggetto) | Scomparsa animata | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-3 | Enfasi (più d'una) | Richiamare l'attenzione | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-4 | Opzioni effetto: direzione, forma, giri, raggi, intensità, combinazione con Fly | Varianti dell'effetto | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-5 | Testo tutto insieme o per paragrafo | Rivelazione progressiva | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-6 | Durata | Velocità dell'effetto | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-7 | Motion path (10 predefiniti, più di uno per oggetto) | Muovere oggetti, avvio da timeline o trigger | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-ANI-8 | Nome del percorso | Richiamarlo nei trigger | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-9 | Punti iniziale/finale precisi con snap | Destinazioni esatte | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-ANI-10 | Blocca percorso | Muoverlo indipendentemente dall'oggetto | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-11 | Easing (direzione e velocità) e inversione | Curva del movimento | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-12 | Punto di partenza relativo | Ripartire dalla posizione corrente | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-13 | Orienta la forma al percorso | L'oggetto guarda dove va | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-14 | Animation Painter (anche multiplo) | Copiare animazioni | oggetto | https://www.articulatesupport.com/article/Storyline-360-Adding-Animations | generale |
| S-ANI-15 | Transizioni slide e layer (17) | Passaggi tra schermate; Push e Uncover non sui layer | slide | https://www.articulate.com/360/storyline/all/ | generale |
| S-ANI-16 | Direzione, durata, applica a tutti, anche su master | Coerenza delle transizioni | slide | https://www.articulatesupport.com/article/Storyline-360-Adding-Transitions-to-Slides-and-Layers | generale |
| S-ANI-17 | Transizione Morph | Interpolare oggetti tra due schermate | slide | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-ANI-18 | Animazione d'entrata JavaScript generata da descrizione | Effetti fuori catalogo | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |

## Interazioni

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-INT-1 | Drag and drop libero | Trascinare oggetti su target | slide | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-INT-2 | Snap ai target e ritorno all'origine se fuori (da thread utenti) | Controllare il comportamento del rilascio | slide | https://community.articulate.com/discussions/articulate-storyline/return-item-to-start-point-if-dropped-outside-any-drop-target [estratto] | generale |
| S-INT-3 | Slider: variabile, inizio, fine, iniziale, passo (-9999..9999) | Controllo lineare di un valore | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Sliders | generale |
| S-INT-4 | Slider: aggiorna durante il trascinamento o al rilascio | Scegliere la reattività | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Sliders | generale |
| S-INT-5 | Slider: verticale, ridimensionabile, stile da tema | Adattare al layout | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Sliders | generale |
| S-INT-6 | Slider: thumb con immagine propria | Personalizzare il cursore | oggetto | https://community.articulate.com/articles/4-pro-tips-for-working-with-sliders [estratto] | generale |
| S-INT-7 | Dial: controllo ad arco, passo da 0,01, variabile propria | Manopole e quadranti | oggetto | https://community.articulate.com/kb/user-guides/storyline-360-working-with-dials/1089516 [estratto] | generale |
| S-INT-8 | Marker: titolo, testo, un media per etichetta, icona | Approfondimento su richiesta | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Markers | generale |
| S-INT-9 | Marker: etichetta al clic o già al passaggio | Comportamento hover | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Markers | generale |
| S-INT-10 | Marker solo audio | Spiegazione vocale puntuale | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Markers | generale |
| S-INT-11 | Marker: animazione pulsante, default riusabile | Stile coerente | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Markers | generale |
| S-INT-12 | Lightbox di una slide, con o senza Prev/Next | Contenuti di supporto senza perdere il punto | slide | https://www.articulatesupport.com/article/How-to-Create-Lightboxes-in-Articulate-Storyline-360 | generale |
| S-INT-13 | Scroll e pinch-to-zoom touch | Gesti su mobile | player | https://www.articulate.com/360/storyline/all/ | generale |

## Quiz

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-QUI-1 | Graded: vero/falso | Due alternative | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-2 | Graded: scelta singola | Una risposta corretta | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-3 | Graded: risposta multipla | Più risposte corrette | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-4 | Graded: completamento (fill in the blank) | Testo da scrivere | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-5 | Graded: word bank | Scegliere la parola | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-6 | Graded: abbinamento drag e a tendina | Associare coppie | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-7 | Graded: sequenza drag e a tendina | Ordinare | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-8 | Graded: numerica | Risposta numerica | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-9 | Graded: hotspot | Indicare un punto | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-10 | Survey: Likert (ora accessibile da tastiera) | Scala di accordo | domanda | https://www.articulate.com/360/whats-new/april-2026/ | generale |
| S-QUI-11 | Survey: pick one, pick many, which word | Scelte senza punteggio | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-12 | Survey: risposta breve e saggio | Testo aperto | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-13 | Survey: ranking drag e a tendina | Ordine di preferenza | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-14 | Survey: how many | Quantità | domanda | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-15 | Freeform: drag and drop | Domanda costruita con oggetti propri | slide | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-16 | Freeform: pick one e pick many | Oggetti come opzioni | slide | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-17 | Freeform: text entry (un solo campo valutato per slide) | Campo libero valutato | slide | https://www.articulatesupport.com/article/Storyline-360-Working-with-Data-Entry-Fields | generale |
| S-QUI-18 | Freeform: hotspot | Aree cliccabili valutate | slide | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-19 | Freeform: shortcut key | Verificare una combinazione di tasti | slide | https://www.articulatesupport.com/article/Storyline-Question-Types | generale |
| S-QUI-20 | Conversione di slide esistente in freeform | Riusare il layout | slide | https://www.articulate.com/360/storyline/compare/ | generale |
| S-QUI-21 | Feedback: nessuno, per domanda, per scelta | Granularità del riscontro (per scelta solo su alcuni tipi) | domanda | https://www.articulatesupport.com/article/Storyline-360-Choosing-Feedback-and-Branching-Options | generale |
| S-QUI-22 | Feedback "riprova" | Messaggio fra un tentativo e l'altro | domanda | https://www.articulatesupport.com/article/Storyline-360-Choosing-Feedback-and-Branching-Options | generale |
| S-QUI-23 | Feedback di revisione | Testo mostrato nella review | domanda | https://www.articulatesupport.com/article/Storyline-360-Choosing-Feedback-and-Branching-Options | generale |
| S-QUI-24 | Feedback con link, audio, testo di default modificabile | Riscontro ricco | domanda | https://www.articulatesupport.com/article/Storyline-360-Choosing-Feedback-and-Branching-Options | generale |
| S-QUI-25 | Branching: successiva, precedente, scena, slide, result slide | Percorsi in base all'esito | domanda | https://www.articulatesupport.com/article/Storyline-360-Choosing-Feedback-and-Branching-Options | generale |
| S-QUI-26 | Tentativi per domanda | Consentire più prove | domanda | https://www.articulatesupport.com/article/Storyline-360-Choosing-Feedback-and-Branching-Options | generale |
| S-QUI-27 | Punteggio per domanda e negativo | Pesare o penalizzare | domanda | https://www.articulate.com/360/storyline/all/ | generale |
| S-QUI-28 | Mescolamento risposte | Ridurre la memorizzazione della posizione | domanda | https://www.articulate.com/360/storyline/compare/ | generale |
| S-QUI-29 | Question bank: raggruppa e riusa | Archivio di domande nel progetto | progetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-QUI-30 | Estrazione casuale da banca (tutte o N) | Quiz diversi per discente | progetto | https://community.articulate.com/blog/articles/how-to-randomize-quiz-questions-in-storyline-360/1127311 [estratto] | generale |
| S-QUI-31 | Import domande da Excel o testo | Caricamento massivo | progetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-QUI-32 | Più quiz nello stesso corso (tracciato il primo completato) | Pre-test e percorsi | progetto | https://www.articulatesupport.com/article/Storyline-360-More-Quizzing-and-Tracking-Options | generale |
| S-QUI-33 | Tipo quiz: finale, pre-check, knowledge check, custom, combinato | Decidere cosa viene inviato all'LMS | quiz | https://www.articulatesupport.com/article/Storyline-360-More-Quizzing-and-Tracking-Options | generale |
| S-QUI-34 | Result slide: graded, survey, vuota, combinata | Chiusura e invio dati | slide | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-35 | Soglia di superamento | Promosso/bocciato | quiz | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-36 | Combinato: superare ogni quiz o sommare i punti | Regole multi-quiz | quiz | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-37 | Valuta solo domande viste | Non penalizzare i rami non visitati | quiz | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-38 | Arrotondamento punteggio | Punteggio intero | quiz | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-39 | Timer quiz (avvio e visualizzazione) | Limite di tempo | quiz | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-40 | Segnaposto: % soglia, % utente, punti soglia, punti utente | Mostrare l'esito | slide | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-41 | Revisione quiz (non per combinati) | Rivedere le risposte senza modificarle | slide | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-42 | Rivedi e riprova solo le errate | Recupero mirato | quiz | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-43 | Retry illimitato (non per combinati) | Rifare il quiz | slide | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-44 | Stampa risultati con nome | Attestazione per il discente | slide | https://www.articulatesupport.com/article/Storyline-360-Adding-Result-Slides | generale |
| S-QUI-45 | Invio testo domande freeform all'LMS (spento di default) | Report leggibili | quiz | https://www.articulatesupport.com/article/Storyline-360-Freeform-Question-Text-Isn-t-Reported-to-an-LMS | ecosistema: Testo delle domande nei report |

## Media, audio, sottotitoli, TTS

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-MED-1 | Editor audio e video integrato | Modificare senza software esterni | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-MED-2 | Video: taglio, ritaglio, volume, luminosità/contrasto, logo | Rifinitura video | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-MED-3 | Registrazione audio/webcam | Narrare in editor | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Markers | generale |
| S-MED-4 | Video da siti (YouTube, Vimeo) | Incorporare video esterni | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-Markers | generale |
| S-MED-5 | Audio di sottofondo | Playlist sul corso | progetto | https://www.articulate.com/360/storyline/compare/ | generale |
| S-MED-6 | Ottimizzazione e normalizzazione volume | Livelli uniformi | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-MED-7 | Media library con uso, sostituzione, export | Gestire gli asset | progetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-MED-8 | Export audio MP3/WAV | Riusare tracce | oggetto | https://www.articulatesupport.com/article/Storyline-360-Working-with-the-Timeline | generale |
| S-MED-9 | Video WebM | Formato aggiuntivo | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-MED-10 | Text-to-speech con voci neurali e standard | Narrazione da testo | oggetto | https://community.articulate.com/series/articulate-storyline-360/articles/storyline-360-converting-text-to-speech [estratto] | ecosistema: Voce sintetica multilingue |
| S-MED-11 | SSML | Velocità, pronuncia, enfasi, pause | oggetto | https://www.articulatesupport.com/article/Storyline-360-SSML-Support [estratto] | ecosistema: Controllo della pronuncia |
| S-MED-12 | Voci AI e libreria con filtri | Scegliere voce per età, genere, uso | oggetto | https://community.articulate.com/blog/product-updates/200-features-for-better-e-learning/1246624 [estratto] | ecosistema: Voce sintetica multilingue |
| S-MED-13 | Editor sottotitoli con segnaposto da rilevamento del parlato | Sottotitolare con timing automatico | oggetto | https://www.articulatesupport.com/article/Storyline-360-Creating-and-Editing-Closed-Captions-With-the-Built-in-Editor | generale |
| S-MED-14 | Sottotitoli: inserisci, dividi, sposta, scorciatoie, grassetto/corsivo | Rifinitura | oggetto | https://www.articulatesupport.com/article/Storyline-360-Creating-and-Editing-Closed-Captions-With-the-Built-in-Editor | generale |
| S-MED-15 | Import SRT, SBV, SUB, VTT (automatico con stesso nome file) | Portare sottotitoli esterni | oggetto | https://www.articulatesupport.com/article/Storyline-360-Import-Closed-Captions-for-Narration-and-Videos [estratto] | generale |
| S-MED-16 | Export VTT, singolo o di tutto il progetto | Portarli fuori, anche per traduzione | progetto | https://www.articulatesupport.com/article/Storyline-360-Creating-and-Editing-Closed-Captions-With-the-Built-in-Editor | generale |
| S-MED-17 | Generazione automatica sottotitoli (AI) | Trascrizione da rivedere | oggetto | https://www.articulatesupport.com/article/Storyline-360-Creating-and-Editing-Closed-Captions-With-the-Built-in-Editor | generale |
| S-MED-18 | Trascrizione video dai sottotitoli | Testo alternativo al video | oggetto | https://www.articulatesupport.com/article/Storyline-360-Creating-and-Editing-Closed-Captions-With-the-Built-in-Editor | generale |
| S-MED-19 | Aspetto sottotitoli dal player (font, colore, ombra, posizione) | Leggibilità coerente | player | https://www.articulatesupport.com/article/Storyline-360-Creating-and-Editing-Closed-Captions-With-the-Built-in-Editor | generale |
| S-MED-20 | Trigger per accendere/spegnere sottotitoli | Controlli personalizzati | azione | https://www.articulatesupport.com/article/Storyline-360-Creating-and-Editing-Closed-Captions-With-the-Built-in-Editor | generale |

## Screen recording e simulazioni

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-SCR-1 | Registrazione schermo come video unico (cursore opzionale) | Dimostrazione non interattiva | slide | https://www.articulatesupport.com/article/Storyline-360-Inserting-Screen-Recordings | generale |
| S-SCR-2 | Modalità View a passi | Guida con didascalie e clic evidenziati | slide | https://www.articulatesupport.com/article/Storyline-360-Inserting-Screen-Recordings | generale |
| S-SCR-3 | Modalità Try a passi | Esercizio non valutato con hotspot e suggerimenti | slide | https://www.articulatesupport.com/article/Storyline-360-Inserting-Screen-Recordings | generale |
| S-SCR-4 | Modalità Test a passi | Esame valutato con tentativi, feedback e result slide | slide | https://www.articulatesupport.com/article/Storyline-360-Inserting-Screen-Recordings | generale |
| S-SCR-5 | Riuso della registrazione in altre modalità o progetti | Una cattura, più output | progetto | https://www.articulatesupport.com/article/Storyline-360-Inserting-Screen-Recordings | generale |
| S-SCR-6 | Action fine-tuning e trim | Correggere senza registrare di nuovo | oggetto | https://www.articulate.com/360/storyline/all/ | generale |

## Player

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-PLY-1 | Tab Menu multilivello | Indice del corso | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-2 | Tab Glossario con import/export CSV | Definizioni sempre a portata | player | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-PLY-3 | Tab Note o trascrizione | Testo per slide | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-4 | Tab Risorse (file e link) | Allegati del corso | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-5 | Tab personalizzate (lightbox, uscita, ecc.) | Aiuto e azioni proprie | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-6 | Posizione tab (sidebar/topbar), rinomina, ordine, nascondi | Comporre il player | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-7 | Sidebar sinistra/destra, inizialmente chiusa | Spazio per la slide | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-8 | Titolo, logo con alt text, foto di copertina | Identità del corso | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-9 | Ricerca nel menu | Trovare contenuti | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-10 | Navigazione ristretta | Avanti solo dopo aver visto | player | https://www.articulatesupport.com/article/Storyline-360-How-to-Restrict-or-Lock-Navigation | generale |
| S-PLY-11 | Navigazione bloccata | Solo ordine previsto, senza tornare | player | https://www.articulatesupport.com/article/Storyline-360-How-to-Restrict-or-Lock-Navigation | generale |
| S-PLY-12 | Blocco solo menu o anche pulsanti, derogabile con trigger | Granularità del blocco | player | https://www.articulatesupport.com/article/Storyline-360-How-to-Restrict-or-Lock-Navigation | generale |
| S-PLY-13 | Seekbar libera o sola lettura | Controllo dello scorrimento | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-14 | Seekbar condizionale | Trascinabile solo dopo il primo completamento | player | https://www.articulatesupport.com/article/Storyline-360-How-to-Use-the-Conditional-Seekbar | generale |
| S-PLY-15 | Play/pausa e volume | Controlli media | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-16 | Velocità 0,25x-2x | Ritmo del discente | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-17 | Pulsante sottotitoli | Attivazione dove presenti | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-18 | Schermo intero | Immersione | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-19 | Menu accessibilità (zoom, testo accessibile, scorciatoie, sottofondo) | Preferenze del discente | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-20 | Player spento o senza cromature | Corso solo contenuto | player | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-21 | Colori, sfondo, dimensionamento | Personalizzazione visiva | player | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-PLY-22 | Salvataggio di un player riusabile | Stesso player su più corsi | progetto | https://www.articulatesupport.com/article/Storyline-360-Choosing-Player-Features | generale |
| S-PLY-23 | Ripresa alla riapertura | Tornare dove si era | player | https://www.articulate.com/360/storyline/compare/ | generale |
| S-PLY-24 | Player responsive e limiti di orientamento | Telefono e tablet | player | https://www.articulate.com/360/storyline/all/ | generale |
| S-PLY-25 | Numeri slide nel player | Orientamento del discente | player | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |

## Accessibilità

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-ACC-1 | Controllo accessibilità con ordinamento e miniature scene | Trovare problemi prima di pubblicare | progetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-ACC-2 | Testo alternativo per oggetto | Descrizione per screen reader | oggetto | https://community.articulate.com/articles/articulate-storyline-360-user-guide-how-to-add-alternate-text-for-screen-readers [estratto] | generale |
| S-ACC-3 | Alt text suggerito e in blocco (AI) | Ridurre il lavoro manuale | progetto | https://community.articulate.com/blog/product-updates/200-features-for-better-e-learning/1246624 [estratto] | generale |
| S-ACC-4 | Ordine di focus personalizzato | Ordine di lettura e tabulazione | slide | https://cdn.articulate.com/assets/kb/sl360/Articulate-Storyline-360-Accessibility-Conformance-Report.pdf | generale |
| S-ACC-5 | Oggetto escluso dall'accessibilità | Nascondere elementi decorativi | oggetto | https://community.articulate.com/articles/articulate-storyline-360-user-guide-how-to-add-alternate-text-for-screen-readers [estratto] | generale |
| S-ACC-6 | Testo accessibile (preferenza del discente) | Spaziatura e leggibilità | player | https://cdn.articulate.com/assets/kb/sl360/Articulate-Storyline-360-Accessibility-Conformance-Report.pdf | generale |
| S-ACC-7 | Zoom player e pinch | Ingrandire | player | https://cdn.articulate.com/assets/kb/sl360/Articulate-Storyline-360-Accessibility-Conformance-Report.pdf | generale |
| S-ACC-8 | Scorciatoie con modificatori, disattivabili | Uso da tastiera | player | https://cdn.articulate.com/assets/kb/sl360/Articulate-Storyline-360-Accessibility-Conformance-Report.pdf | generale |
| S-ACC-9 | Salto della navigazione | Arrivare subito al contenuto | player | https://cdn.articulate.com/assets/kb/sl360/Articulate-Storyline-360-Accessibility-Conformance-Report.pdf | generale |
| S-ACC-10 | Formattazione semantica (titoli, link, elenchi) | Navigazione con screen reader | oggetto | https://www.articulate.com/360/storyline/all/ | generale |
| S-ACC-11 | Layer di feedback accessibili di default | Contrasto e focus già corretti | master | https://www.articulate.com/360/storyline/all/ | generale |
| S-ACC-12 | Marker, hotspot e tendine da tastiera | Interazioni senza mouse | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-ACC-13 | Audio description (traccia o pausa video) | Alternative ai contenuti visivi | slide | https://cdn.articulate.com/assets/kb/sl360/Articulate-Storyline-360-Accessibility-Conformance-Report.pdf | generale |
| S-ACC-14 | Limite noto: drag and drop non usabile da tastiera | Esigenza: alternativa accessibile al trascinamento | slide | https://cdn.articulate.com/assets/kb/sl360/Articulate-Storyline-360-Accessibility-Conformance-Report.pdf | generale |
| S-ACC-15 | Limite noto: GIF non fermabili, posizioni slider senza etichette, lingua delle parti non dichiarabile (il piano non è allineato alla localizzazione multilingua) | Esigenza: pausa animazioni, etichette ai valori, multilingua | progetto | https://www.articulate.com/about/accessibility/storyline-360-accessibility-maturity-plan/ | generale |

## Temi

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-TEM-1 | Temi design (stili testo, colori, font, master, feedback master) | Look completo applicabile | progetto | https://community.articulate.com/series/articulate-storyline-360/articles/articulate-storyline-360-user-guide-how-to-use-design-themes [estratto] | generale |
| S-TEM-2 | Più temi nello stesso corso, applicazione a slide scelte | Sezioni con stili diversi | slide | https://community.articulate.com/series/articulate-storyline-360/articles/articulate-storyline-360-user-guide-how-to-use-design-themes [estratto] | generale |
| S-TEM-3 | Temi colore creabili e modificabili | Cambiare palette in un colpo | progetto | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-TEM-4 | Temi font (titoli e corpo) | Tipografia coerente | progetto | https://community.articulate.com/series/articulate-storyline-360/articles/articulate-storyline-360-user-guide-how-to-use-design-themes [estratto] | generale |
| S-TEM-5 | Stili sfondo | Sfondi riusabili | master | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-TEM-6 | Salva e importa tema | Riuso tra progetti | progetto | https://www.articulatesupport.com/article/Storyline-360-Using-Slide-Masters | generale |
| S-TEM-7 | Selettore colore con palette persistenti | Colori di marca a portata | editor | https://www.articulate.com/360/storyline/all/ | generale |
| S-TEM-8 | Palette generata da immagine o prompt (AI) | Partire da un riferimento | progetto | https://www.articulate.com/360/whats-new/april-2026/ | generale |
| S-TEM-9 | Impostazioni di brand (font, colori, loghi) | Coerenza aziendale | account | https://www.articulate.com/360/whats-new/ | ecosistema: Kit di marca condiviso |

## Anteprima

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-PRV-1 | Anteprima corso intero | Provare il risultato | progetto | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |
| S-PRV-2 | Anteprima slide, scena o selezione | Ciclo di prova rapido | slide | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |
| S-PRV-3 | Cambio slide e replay dentro l'anteprima | Muoversi senza chiudere | editor | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |
| S-PRV-4 | Edit slide dall'anteprima | Tornare al punto da correggere | editor | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |
| S-PRV-5 | Anteprima desktop, tablet, telefono nei due orientamenti | Verifica responsive | progetto | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |
| S-PRV-6 | Console JavaScript in anteprima | Debug | editor | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |
| S-PRV-7 | Limiti: web object, video da siti, stampa/email, fullscreen non provabili | Esigenza: anteprima fedele all'output | progetto | https://www.articulatesupport.com/article/Storyline-360-Previewing-a-Course | generale |

## Pubblicazione e tracciamento

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-PUB-1 | SCORM 1.2 | Pacchetto per LMS | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-2 | SCORM 2004 | Pacchetto per LMS | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-3 | xAPI (Activity ID, launch URL, lingua) | Statement verso LRS | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-4 | cmi5 | xAPI con lancio da LMS | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-5 | AICC | Standard LMS storico | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-6 | Web (HTML5) senza tracciamento | Pubblicazione su sito | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-Web-Distribution | generale |
| S-PUB-7 | Video MP4 | Corso lineare come video | progetto | https://www.articulate.com/360/storyline/compare/ | generale |
| S-PUB-8 | Microsoft Word | Storyboard o copia cartacea | progetto | https://www.articulate.com/360/storyline/compare/ | generale |
| S-PUB-9 | Review 360 | Bozza per revisori | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-to-Review-360 | ecosistema: Link di anteprima condivisibile |
| S-PUB-10 | Reach 360 | LMS del fornitore | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-to-Reach-360 [estratto] | ecosistema: Distribuzione senza LMS proprio |
| S-PUB-11 | LRS esterno oltre all'LMS (credenziali al lancio o manuali) | Doppio tracciamento | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-12 | Completamento per slide viste (% o numero; tutte, menu, con esclusioni) | Criterio di completamento | progetto | https://www.articulatesupport.com/article/Storyline-360-More-Quizzing-and-Tracking-Options | generale |
| S-PUB-13 | Completamento per quiz | Criterio di completamento | progetto | https://www.articulatesupport.com/article/Storyline-360-More-Quizzing-and-Tracking-Options | generale |
| S-PUB-14 | Completamento per trigger (quanti se ne vuole) | Criterio su misura; vale il primo criterio raggiunto | progetto | https://www.articulatesupport.com/article/Storyline-360-More-Quizzing-and-Tracking-Options | generale |
| S-PUB-15 | Stato riportato: Passed/Incomplete, Passed/Failed, Completed/Incomplete, Completed/Failed | Adattarsi all'LMS (SCORM, AICC) | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-16 | Identificatore stabile alla ripubblicazione | Non perdere lo storico nell'LMS | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-17 | Metadati (titolo, descrizione, autore, durata, versione, parole chiave, miniatura) | Catalogazione | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-18 | Qualità video adattiva o statica | Peso contro resa | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-19 | Compressione audio e JPG, reset ai default | Ridurre il peso | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-20 | Pubblica tutto, una scena o una slide | Output parziali | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-21 | Zip, FTP, email, apri cartella, visualizza | Consegna dell'output | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-for-LMS-LRS-Distribution | generale |
| S-PUB-22 | Aggiornamento di pacchetti nell'LMS senza ricaricare (Connected Packages) | Correzioni centralizzate | progetto | https://www.articulate.com/360/whats-new/ | ecosistema: Aggiornare corsi già distribuiti |

## Traduzione

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-TRD-1 | Traduzione AI in oltre 80 lingue, un file solo | Gestire tutte le versioni insieme | progetto | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | ecosistema: Traduzione integrata |
| S-TRD-2 | Ritraduzione solo dei segmenti cambiati | Aggiornamenti economici | progetto | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | generale |
| S-TRD-3 | Glossario di traduzione | Termini coerenti o non tradotti | progetto | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | generale |
| S-TRD-4 | Formalità (tu/lei) | Tono per lingua | progetto | https://www.articulate.com/360/whats-new/ | generale |
| S-TRD-5 | Traduzione di TTS, sottotitoli e asset localizzati | Media nella lingua giusta | progetto | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | generale |
| S-TRD-6 | Etichette player predefinite o personalizzate per lingua | Interfaccia tradotta | player | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | generale |
| S-TRD-7 | Lingue RTL miste a LTR | Arabo, ebraico e simili | progetto | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | generale |
| S-TRD-8 | Tempi per lingua | Testi e audio di durata diversa | slide | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | generale |
| S-TRD-9 | Correzioni di layout in blocco (overflow, spaziature) | Sistemare dopo la traduzione | progetto | https://www.articulate.com/blog/announcing-new-articulate-features-q2-2026/ | generale |
| S-TRD-10 | Export/import XLIFF 1.2 e 2.0 | Traduttori con strumenti CAT | progetto | https://community.articulate.com/discussions/exchange/localizing-e-learning-in-articulate-storyline-360-a-guide/1237396 [estratto] | generale |
| S-TRD-11 | Export/import Word | Traduzione manuale | progetto | https://www.articulatesupport.com/article/Storyline-360-Enhanced-Word-Translation [estratto] | generale |
| S-TRD-12 | Validazione delle traduzioni da parte di revisori | Controllo nel contesto | progetto | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Storyline-360-Projects | generale |

## Funzioni AI

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-AI-1 | Chat AI nell'editor | Generare contenuti con prompt | editor | https://community.articulate.com/blog/product-updates/200-features-for-better-e-learning/1246624 [estratto] | ecosistema: Assistente conversazionale |
| S-AI-2 | Generazione quiz dal contenuto del corso | Bozza di domande | progetto | https://community.articulate.com/blog/product-updates/200-features-for-better-e-learning/1246624 [estratto] | generale |
| S-AI-3 | Generazione immagini e modifica via prompt | Grafica su misura | oggetto | https://www.articulate.com/blog/announcing-new-articulate-features-q2-2026/ | generale |
| S-AI-4 | Voce e effetti sonori generati | Audio senza registrazione | oggetto | https://community.articulate.com/blog/product-updates/200-features-for-better-e-learning/1246624 [estratto] | generale |
| S-AI-5 | Avatar video da script (Labs) | Presentatore senza riprese | oggetto | https://community.articulate.com/discussions/labs/new-in-labs-ai-avatars-in-storyline-360/1264578 [estratto] | ecosistema: Presentatore sintetico |
| S-AI-6 | Animazione JavaScript da descrizione | Effetti senza programmare | oggetto | https://cdn.articulate.com/assets/kb/sl360/en-Storyline-360-Version-History.html | generale |
| S-AI-7 | Sottotitoli, alt text, temi colore, sincronia: vedi MED, ACC, TEM, TML | Automazione di compiti ripetitivi | progetto | https://www.articulate.com/360/whats-new/april-2026/ | generale |

## Review

| ID | Funzione / opzione | Cosa permette | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| S-REV-1 | Nuovo elemento o nuova versione sullo stesso link | Iterare senza rinviare link | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-to-Review-360 | generale |
| S-REV-2 | Commenti ancorati alla slide | Feedback in contesto | slide | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-to-Review-360 | generale |
| S-REV-3 | Commenti visibili dentro l'editor | Correggere senza cambiare strumento | editor | https://community.articulate.com/kb/user-guides/storyline-360-using-integrated-review-360-comments/1130908 [estratto] | generale |
| S-REV-4 | Risoluzione e riapertura commenti (solo versione corrente) | Tracciare le modifiche | progetto | https://community.articulate.com/kb/user-guides/storyline-360-using-integrated-review-360-comments/1130908 [estratto] | generale |
| S-REV-5 | Password, accesso a invitati, disattivazione commenti | Controllare chi vede | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-to-Review-360 | generale |
| S-REV-6 | Caricamento del file sorgente | Backup e accesso altrove | progetto | https://www.articulatesupport.com/article/Storyline-360-Publishing-a-Course-to-Review-360 | generale |
