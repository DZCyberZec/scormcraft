# Criticità residue dello spike, per gravità

Fonti: `docs/COLLAUDO.md` (compresa la ripetizione dopo le correzioni), `docs/CONFRONTO.md`, `prove/ESITO-PLAYER.md`, `prove/ESITO-STATO.md`, `prove/PERCORSO-2-MINUTI.md`, note di `alternativa-a/` e `alternativa-b/`.

La revisione indipendente del codice è in `docs/REVISIONE.md`: 14 problemi, tutti corretti. I rilievi residui sono ai punti 29-33.

Stato dei difetti del collaudo: nessun bloccante. Dei 12 difetti trovati (1 alta, 4 medie, 7 basse) **tutti risultano corretti** nella ripetizione, più la prova di movimento ridotto, che ora è superata. Quello che resta sono i limiti sotto.

## Alta: cambiano il giudizio sullo spike

1. **Nessuna preferenza reale degli utenti è dichiarata.** Il punteggio A 73 contro B 53 è una stima di una revisione su schermate statiche e prototipi parziali. Nessun test con formatori che usano Rise o Storyline. Gli stessi autori dicono che i voti sono "stime e ipotesi". Il verdetto regge anche cambiando alcuni voti (A 71, B 61 nel caso più sfavorevole provato), ma non è una misura.
2. **Il confronto è sbilanciato.** A ha una demo interattiva e B una sola schermata statica senza JavaScript. Una parte dei difetti di B (niente modifica diretta, schede e fisarmonica finte) dipende da quanto è stato costruito, non dall'idea. Anche correggendoli, restano limiti strutturali (testo ridotto al 66%, resa al telefono).
3. **Rischio di integrazione: due editor che divergono.** Lo Studio di oggi è a diapositive. Per avere A serve un editor a flusso nuovo e conservare il tipo Rise all'importazione, cioè cambiare lo schema. Vedi `INTEGRAZIONE.md`, passi 4 e 5.
4. **Mai provato su un LMS né con un pacchetto reale.** La demo non produce nessun pacchetto SCORM. Ripresa, completamento e punteggio su SCORM 1.2 sono tutti da provare con l'app vera.

## Media: prove non eseguite

5. **Lettore di schermo**: nessuna prova con VoiceOver. Sono controllati solo ruoli, nomi e `aria-*` nel codice della pagina e gli annunci nelle regioni di stato. Un attributo giusto non garantisce un'esperienza giusta.
6. **Safari e Firefox**: provato solo Chrome su Mac.
7. **Schermi a tocco**: nessuna prova su telefono o tablet veri. Le misure dei bersagli (48 px) sono calcolate, non provate col dito.
8. **Zoom reale del browser al 200%**: emulato con finestre più piccole (683x384 al posto di 1366x768) e cornici da 640 e 320 px. Gli strumenti usati non potevano premere Cmd+. La resa reale può differire.
9. **Misure a 1366 e 1440 dopo le correzioni**: la ripetizione del collaudo è stata fatta su una finestra di 1512x762, non su 1366x725, quindi la prova 15 (barra del blocco a 1366/1440) non è stata rifatta nelle dimensioni esatte. L'esito atteso è uguale per qualunque larghezza sopra 760 px, ma non è misurato.
10. **Fisarmonica e quiz nel player su smartphone dopo le modifiche**: nella prova di percorso non sono stati riaperti nell'anteprima (il collaudo successivo ha controllato fisarmonica e quiz modificati nella prova 5, ma solo una volta e prima delle correzioni).
11. **Casi del player non provati**: immagine con punti in un contenitore più basso dell'immagine (letterbox); attesa "solo smartphone e tablet" con dispositivo desktop (deve non bloccare); il conto dell'attesa se si mette in pausa durante il conto.
12. **`impeccable detect`** (controllo automatico di design) eseguito su `index.html` e sul player: nessuna segnalazione. Non sostituisce una revisione umana.

## Media: limiti di progetto della demo

13. **Nessun salvataggio.** Le modifiche vivono in memoria; un refresh azzera tutto. È dichiarato in pagina ("Demo con dati di esempio: ..."), ma chi prova potrebbe aspettarsi il contrario.
14. **Formattazione non salvata.** Grassetto, corsivo, link, elenco sono visibili e non si conservano nei dati.
15. **Tipi di blocco**: "Aggiungi contenuto" crea solo Paragrafo e Titolo. Gli altri tipi, "Aggiungi risposta", "Rimuovi scheda", SCORM 2004 e "Diapositiva libera" dichiarano di non essere disponibili.
16. **Sotto 1100 px** l'indice è chiuso di partenza (si riapre da "Indice") e il pannello Proprietà, se aperto, **copre** la pagina invece di spingerla. Nel collaudo è una scelta dichiarata, ma la SPEC chiede che non copra il contenuto: è una scelta da riconfermare.
17. **Schede nel player: soglia prudente.** Dopo la correzione A1 le schede passano in verticale quando i titoli non stanno su 2 righe, con 28 px riservati ai segni "visitata/completata". Con 3 schede su 390 px quasi ogni parola lunga porta alla lista verticale. Voluto per non spezzare le parole; può essere troppo prudente.
18. **Flashcard**: tutte le carte sono visibili in griglia, ciascuna con "Carta n di 3". Non è un mazzo con una carta alla volta.
19. **Timer dell'attesa**: parte all'arrivo sulla pagina, non al primo Play (scelta dichiarata). Il tempo scorre anche in pausa, come richiesto. La "Demo veloce" porta 5 minuti a 10 secondi: in prodotto il conto va rivalutato.
20. **Il documento indica 12 pagine, la demo ne ha di sostanza una sola.** Solo la pagina 4 è completa; le altre sono titoli per l'indice. Le 80 pagine di prova sono sintetiche.
21. **Testi di `demo/dati.js` e di `alternativa-b/`** non sono allineati del tutto (B ha altri testi, come dichiarato nelle sue note). Il confronto usa lo stesso contenuto di A, ma le schermate non sono confrontabili riga per riga.
22. **Contrasto dopo le correzioni**: il testo "non disponibile in questa demo" (classe `nd`, #526078) non è stato rimisurato; il colore è lo stesso del testo secondario, che su fondo bianco misura 6,36:1.

## Bassa

23. **Testo piccolo**: 13 px per percorso, tipo di blocco e piede dei pannelli, dentro il limite 13-14 px della SPEC.
24. **Bersagli sotto i 48 px nell'editor** (Semplice/Avanzata 30 px, Annulla/Ripristina e barra del blocco 32 px, "Aggiungi contenuto" 32 px, radio "Segna come corretta" 20x20 solo sul cerchio). La regola dei 48 px è per il corsista, non per l'autore col mouse; per un editor usato anche a tocco sarebbero troppo piccoli.
25. **Annulla** riporta in vista il blocco cambiato, ma l'avviso dice il tipo di blocco ("Annullato: Quiz"), non cosa è cambiato.
26. **Documentazione**: `docs/MAPPA-CODICE.md` è una verifica statica, non provata. Alcuni percorsi nella SPEC erano incompleti (annotato nella mappa), il selettore di `player.css` è dichiarato "non verificato".
27. **Modifiche non registrate**: al momento della consegna il lavoro del collaudo e delle correzioni è nell'albero di lavoro ma non committato (`STATO.md`).
28. **Prove su una finestra non reale**: gli screenshot finali sono scattati con Chrome headless; quelli di quiz, attesa e anteprima ripresi dal collaudo sono a 1366x725 e vengono da prima delle correzioni B4 e B6 (aspetto leggermente diverso, funzione uguale).

## Residui dopo la revisione (`docs/REVISIONE.md`)

29. **Punto 2 non provato a 1366x768.** La finestra non si è ridimensionata: la prova è a 1512x762. In Avanzata la nota occupa una riga in più nella testata (circa 36 px), che toglie altezza alla pagina.
30. **Annulla/Ripristina nell'anteprima**: i pulsanti restano visibili e, da anteprima, non fanno nulla (nessun avviso e nessuno stato disabilitato). Sono ignorati anche i tasti, ma la UI non lo dice.
31. **Prove del fuoco con tasti veri solo su Chrome**, non con lettore di schermo. Gli `aria-controls` e l'elenco "Tipo di pagina" sono controllati nel DOM, non ascoltati con VoiceOver.
32. **Chiusura del pannello al ridimensionamento** provata in un iframe (1200 -> 900 px), non ridimensionando la finestra del browser.
33. **Conto dell'attesa**: riparte quando l'attesa diventa attiva, ma se la si disattiva e riattiva sulla stessa pagina riparte da capo. Se si cambia formato nell'anteprima, il player viene rimontato e riparte da capo (dichiarato nella barra dell'anteprima).

## Cosa dovrebbe fare chi valuta
- Fare il percorso di 2 minuti con occhi nuovi e dire se "si capisce senza spiegazioni".
- Provare con 2-3 formatori (Rise e Storyline) prima di fidarsi del punteggio.
- Decidere se la demo basta o se serve un secondo giro sulle prove non eseguite (punti 5-8) prima di approvare `INTEGRAZIONE.md`.
