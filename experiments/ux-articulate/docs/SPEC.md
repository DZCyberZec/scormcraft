# SPEC — requisiti dello spike (sintesi fedele di 00-03 dalla cartella Drive del progetto)

Obiettivo: un formatore abituato a Rise ritrova una lezione leggibile e interviene sul contenuto con un clic; chi usa Storyline riconosce diapositive, anteprima e accesso agli strumenti avanzati. Demo locale: correggere un testo lungo, modificare una scheda e una risposta di quiz, capire il vincolo video, verificare lo smartphone, arrivare alla conferma di esportazione SCORM 1.2. Mostrare cosa è reale e cosa è simulato.

## Perimetro (vincolante)
- Solo in `experiments/ux-articulate/`. HTML/CSS/JS locali, nessuna dipendenza, nessun CDN, nessun invio dati. Stato in memoria (un refresh può azzerare la sessione: dichiararlo).
- Nessuna modifica a core, player, importatore, export, editor di produzione, lockfile. Nessun push/merge. Dati sintetici. Non copiare loghi/asset/schermate Articulate.
- Demo avviabile con `python3 -m http.server 4173 --bind 127.0.0.1` dalla cartella `demo/`.
- Pulsanti secondari non implementati: nascosti o dichiarati "non disponibile in questa demo".

## Contenuto identico per A e B
Corso "Accoglienza in azienda", capitolo 2 "Il primo giorno", pagina 4 di 12. Titolo "Il primo giorno", foto/illustrazione locale (SVG), un paragrafo, tre schede "Prima di arrivare", "All'ingresso", "A chi rivolgersi per ricevere il badge temporaneo". Una domanda quiz "Dove ritiri il badge?" (risposta corretta "In reception"), un video dimostrativo di 5 minuti (esempio con durata nota). Finestra 1366×768 per il confronto.

## A. Lezione continua (preferita per corsi importati da Rise)
Sinistra: indice per capitoli (titolo, tipo, ricerca). Centro: pagina bianca scorrevole, colonna di lettura 720-780 px, pulsante "Aggiungi contenuto" tra i blocchi (anche da tastiera). Clic sul testo per scrivere, barra di formattazione contestuale, comandi Sposta su / Sposta giù / Duplica / Rimuovi. Pannello destro solo quando serve, non copre il contenuto. Scorrere non cambia la selezione durante la modifica.
## B. Studio a diapositive (per chi usa Storyline)
Sinistra miniature con titoli, centro diapositiva, sopra nastro compatto, destra proprietà contestuali. Stessa modifica diretta di A. Mostra la differenza fra pagina adattabile e diapositiva libera; non simulare il passaggio come conversione senza conseguenze.

## Elementi comuni
- Intestazione: nome corso, stato "Modifiche nella demo", Anteprima, Esporta SCORM. "Demo con dati di esempio" anche nella finestra di esportazione. Mai "Salvato su server".
- Semplice come partenza; accesso visibile ad Avanzata, con indicazione se la funzione è solo illustrativa. Nascondere geometria, trigger, livelli tecnici, timeline, variabili, controlli duplicati. Accessibilità, annulla, ripristina, feedback errori.
- Selezionare una scheda cambia il contenuto; "Modifica titolo" modifica l'etichetta; azioni distinguibili. Quiz: domanda e risposte prima dei punti; avviso immediato se manca una risposta corretta. Le modifiche si preservano cambiando dispositivo e tornando.
- "Attesa prima di proseguire", ambito "Intero corso", opzioni: disattivata / solo smartphone e tablet / tutti i dispositivi. Spiegare che il timer continua in pausa e non attesta la visione. "Esempio con durata nota, 5 minuti". Nessuna nuova regola di completamento.
- Anteprima corsista senza barre di modifica. Desktop e Smartphone cambiano il formato della pagina; il ritorno conserva blocco, posizione e contenuto. Esporta apre il riepilogo simulato con SCORM 1.2 selezionato e pulsante "Chiudi simulazione".

## Linguaggio visivo
Sfondo #F3F5F8, superfici bianche, testo #172033, secondario #526078, azione #1D4ED8; colore di marca del corso distinto da quello dell'editor. Font di sistema, spaziatura 4/8/12/16/24/32. Etichette 13-14 px, campi 15-16 px, testo lezione 18 px interlinea 1,55, titoli 32 px (26 su telefono). Pochi bordi e ombre; niente griglia di riquadri per ogni paragrafo. Icone SVG locali coerenti con testo per le azioni principali. A 1366 px: indice 208 px, proprietà 300 px, margini elastici; sotto 1100 px pannelli richiudibili. Sul telefono: il player vero della demo, non l'editor rimpicciolito.

## Quattro interazioni
1. Schede: linea attiva 3 px, peso 600, titoli completi anche su 2 righe; se manca spazio lista verticale accessibile; distinguere selezione/visita/completamento; nessuna spunta automatica.
2. Fisarmonica: intestazione ≥56 px, chevron SVG, il contenuto spinge giù il resto; aprire la 2ª voce, modificare il testo, verificare su telefono.
3. Flashcard: domanda, "Mostra risposta", "Torna alla domanda", contatore; 2 colonne desktop, 1 su telefono; niente testo tagliato; animazioni facoltative e disattivabili (prefers-reduced-motion).
4. Immagine con 3 punti numerati ancorati all'immagine realmente visualizzata; area attiva 48 px; elenco equivalente sotto; dettaglio vicino al punto su desktop e sotto l'immagine su mobile; Esc chiude e restituisce il focus.

## Contratto minimo (stato.js)
Una sola sorgente dati per editor e anteprima; ID stabili per pagina, blocco, voce; separare contenuti, preferenze di visualizzazione, stato di sessione. Funzioni testabili: `selezionaBlocco`, `modificaTesto`, `modificaRisposta` (nel codice si chiama `modificaRispostaQuiz`), `cambiaDispositivo`, `annulla` (+ `ripristina`). Il contenuto modificato appare nell'anteprima senza ricreare i dati iniziali.

## Griglia di scelta A/B (1366×768, 0-5 per criterio, somma voto×peso/5)
Facilità per chi arriva da Rise 30 · Qualità visiva e leggibilità 20 · Continuità con Storyline 15 · Resa del corsista su telefono 15 · Accessibilità 10 · Costo di integrazione 10 (alto = più riuso/meno rischio). A parità vince la più semplice da integrare. Schermate statiche = stime/ipotesi, non risultati di test utente.

## Percorso di prova (2 minuti)
1. Pagina 4: "Il primo giorno" → "Il primo giorno in sede"; Annulla/Ripristina. 2. 2ª voce fisarmonica: +3 righe; tornare alle schede; cambiare titolo della 3ª senza perdere testo. 3. Quiz "Dove ritiri il badge?": selezionare "In reception"; rimuovere la corretta → avviso; correggere. 4. Attesa per tutti i dispositivi; spiegazione della pausa. 5. Smartphone: titolo, fisarmonica, quiz modificati; tornare all'editor senza perdere il punto. 6. Esporta SCORM: formato, avvisi, dicitura di simulazione, nessun pacchetto.

## Prove aggiuntive
Desktop 1366×768 e 1440×900; player 360×800, 390×844, 768×1024; zoom 200%. Paragrafo triplicato, titolo di 80 caratteri, sequenza senza spazi: nessuna perdita di testo, sovrapposizione o scroll orizzontale; indice con 80 pagine sintetiche. Quattro interazioni da tastiera (Tab/Shift+Tab, frecce nelle schede, Invio/Spazio, Esc; focus visibile e restituito; ruoli, nomi, aria-selected, aria-expanded). Contrasto testo ≥4,5:1, controlli essenziali ≥3:1, pulsanti corsista 48×48 CSS px dove possibile; stati attivo/inattivo/focus; prefers-reduced-motion. Il diff dallo SHA e i file non tracciati ricadono in experiments/ux-articulate/; la copia principale resta invariata. Per ogni prova: ambiente, atteso, osservato, esito (superata/fallita/non eseguita), evidenza. Una lettura del codice non è una prova nel browser.

## Mappa del codice (sola lettura, da riverificare sullo SHA)
Modalità: apps/studio/src/editor/interface.rs, mod.rs · Comandi: ribbon/commands.rs, office.rs (Cmd::Preview/Present/Export) · Proprietà: inspector/block.rs (ArrangeSection prima di KindPanel) · Quiz/video: inspector/slide.rs, crates/player/src/guard.rs (QuestionPanel, VideoGuardSetting) · Navigazione: thumbnails.rs, statusbar.rs, phone_view.rs, studio.css · Mobile: crates/render/src/flow.rs, crates/player-ui/src/app.rs · Interazioni: crates/scorm/src/rise.rs, model.rs (tabs, tabs_slide, duplicazione pulsanti nei livelli, taglio 28 caratteri, gruppi 2-8, marcatori) · Rendering: crates/render/src/components.rs, crates/player-ui/src/player.css.
Integrazione (incarico separato, dopo approvazione): 1) tema e gerarchia dietro opzione disattivabile; 2) navigazione e proprietà contestuali; 3) anteprima in parità col player; 4) conservare la tipologia Rise nelle nuove importazioni (schema/compatibilità prima di aggiungere metadati); 5) pagine a flusso solo nei casi compatibili. Per ogni proposta: file, dipendenze, rischio, test, come disattivare, confine Studio/player/core.
