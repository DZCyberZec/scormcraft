# Spike UX: "Lezione continua" per ScormCraft

## Cos'è
Una demo che gira nel browser per rispondere a una domanda: **un formatore abituato a Rise può modificare una lezione con un clic, senza imparare un nuovo strumento?**

Abbiamo disegnato due proposte e le abbiamo confrontate:

- **Alternativa A, "Lezione continua"**: una pagina che scorre, come in Rise. È la scelta consigliata (73 punti contro 53 nel confronto, vedi `docs/CONFRONTO.md`).
- **Alternativa B, "Studio a diapositive"**: miniature, diapositiva al centro e nastro, come in Storyline. È solo una schermata statica.

La demo vera e propria (`demo/`) è l'alternativa A, resa interattiva, con l'anteprima del corsista su smartphone.

Il corso di esempio si chiama "Accoglienza in azienda" e i dati sono inventati. Lo spike non tocca il prodotto: tutto sta in questa cartella e nulla è stato pubblicato o unito al ramo principale.

## Come avviarla (un comando)
Serve solo Python 3, che c'è già su macOS. Nessuna installazione, nessun accesso a internet.

```
cd demo && python3 -m http.server 4173 --bind 127.0.0.1
```
poi apri http://127.0.0.1:4173 in Chrome.

Oppure, dalla cartella `experiments/ux-articulate/`, fai doppio clic su `avvia-demo.sh` o scrivi `./avvia-demo.sh`: avvia il server e apre il browser da solo (Ctrl+C per fermarlo). Se la porta 4173 è occupata: `PORTA=4180 ./avvia-demo.sh`.

Per vedere solo il player del corsista, senza l'editor: http://127.0.0.1:4173/player-solo.html

Attenzione: le modifiche restano solo in memoria. Se ricarichi la pagina, la demo riparte da capo.

## Percorso di prova di 2 minuti
Finestra del browser larga almeno 1366 px. Si parte dalla pagina 4, "Il primo giorno", già aperta.

1. **Correggere il titolo.** Clicca sul titolo "Il primo giorno", scrivi " in sede" e premi Invio. Il titolo diventa "Il primo giorno in sede" e cambia anche la voce nell'indice a sinistra. Premi **Annulla** (la freccia indietro in alto): torna "Il primo giorno". Premi **Ripristina**: torna "Il primo giorno in sede".
2. **Fisarmonica e schede.** Nella fisarmonica clicca "Dove parcheggiare", poi clicca nel testo e aggiungi tre righe (Invio tra una riga e l'altra). Clicca sulla terza scheda ("A chi rivolgersi per ricevere il badge temporaneo"). Nel pannello a destra premi **Modifica titolo**, scrivi un titolo nuovo (per esempio "Badge temporaneo") e premi Invio. Il testo della scheda resta intatto.
3. **Quiz.** Nel quiz "Dove ritiri il badge?" clicca **Segna come corretta** accanto a "Nell'ufficio del personale". Nel pannello a destra premi **Togli la risposta corretta**: compare subito l'avviso "Seleziona almeno una risposta corretta". Clicca **Segna come corretta** accanto a "In reception": l'avviso sparisce.
4. **Attesa prima di proseguire.** Clicca sul video. Nel pannello a destra scegli **Tutti i dispositivi**. Leggi la spiegazione: il timer continua anche in pausa e non prova che il video sia stato visto. L'esempio ha una durata nota, 5 minuti.
5. **Smartphone.** In alto scegli l'icona **Smartphone**. Si apre il player del corsista in una cornice 390x844: titolo, fisarmonica, quiz e scheda rinominata sono quelli che hai modificato. Premi **Torna all'editor**: sei di nuovo sulla stessa pagina, con lo stesso blocco selezionato.
6. **Esporta.** Premi **Esporta SCORM**. Si apre una finestra con "Demo con dati di esempio", SCORM 1.2 già scelto, il riepilogo, l'avviso sull'attesa e la scritta "Nessuno: è una simulazione". Premi **Chiudi simulazione** (o Esc).

Nel player puoi anche provare: le frecce sulle schede, le flashcard ("Mostra risposta", "Torna alla domanda"), i tre punti numerati sull'immagine e il video simulato. Nel player l'attesa è accelerata (vedi sotto).

## Cosa è reale e cosa è simulato

| Cosa | Reale o simulato | Spiegazione |
|---|---|---|
| Modifica di titoli, paragrafi, risposte, etichette delle schede | **Reale** | Si scrive nella pagina e il testo resta nei dati della demo |
| Annulla e Ripristina (anche Cmd/Ctrl+Z) | **Reale** | Vale anche per la scelta dell'attesa |
| Schede, fisarmonica, flashcard | **Reale** | Funzionano con mouse e tastiera, anche nel player |
| Punti numerati sull'immagine | **Reale** | Restano ancorati all'immagine a qualsiasi larghezza |
| Quiz con risposta corretta e avviso | **Reale** | Il corsista può rispondere più volte; l'esito è mostrato e letto dai lettori di schermo |
| Attesa prima di proseguire | **Reale, ma a tempo accelerato** | Il blocco di "Avanti" funziona davvero. Nel player 5 minuti diventano 10 secondi (casella "Demo veloce", attiva all'inizio) |
| Anteprima smartphone | **Reale** | È il player vero della demo, non l'editor rimpicciolito. Mostra le tue modifiche |
| Finestra di esportazione | **Reale come finestra** | Si apre, si chiude, riporta gli avvisi giusti |
| Salvataggio | **Simulato: non esiste** | Niente server, niente file. Un refresh cancella tutto |
| Pacchetto SCORM | **Simulato: non esiste** | Esporta non produce nessun file. SCORM 2004 è "non disponibile in questa demo" |
| Video | **Simulato** | Nessun file video: una barra di avanzamento finta di 5:00 |
| Formattazione (grassetto, corsivo, link, elenco) | **Simulata** | I pulsanti ci sono ma la formattazione non viene salvata |
| Altri tipi di blocco in "Aggiungi contenuto" | **Non disponibili** | Si possono aggiungere solo Paragrafo e Titolo; il resto lo dichiara la demo |
| Avanzata, Diapositiva libera | **Solo illustrative** | Mostrano che esistono, non cambiano nulla |

## Le due proposte e i documenti
- Proposta A (schermata statica): `alternativa-a/index.html` (note: `alternativa-a/NOTE.md`)
- Proposta B (schermata statica): `alternativa-b/index.html` (note: `alternativa-b/NOTE.md`)
- Requisiti: `docs/SPEC.md`
- Confronto A/B con i punteggi: `docs/CONFRONTO.md`
- Collaudo e ripetizione dopo le correzioni: `docs/COLLAUDO.md`
- Dove si innesta nel codice del prodotto: `docs/MAPPA-CODICE.md`
- Piano di trasferimento nel progetto originale: `INTEGRAZIONE.md`
- Cosa resta da sistemare o da provare: `CRITICITA.md`
- Schermate finali con didascalie: `prove/screenshot-finali/INDICE.md`
- Percorso di prova, esiti e prove: `prove/PERCORSO-2-MINUTI.md`, `prove/ESITO-PLAYER.md`, `prove/ESITO-STATO.md`
- Stato del lavoro e come riprenderlo: `STATO.md`

## Limiti noti (i principali)
- Nessun test con utenti veri: il punteggio A 73 contro B 53 è una stima di chi ha confrontato le schermate, non una preferenza misurata.
- Provato solo in Chrome su Mac. Non provati: lettore di schermo, Safari, Firefox, schermi a tocco, zoom reale del browser al 200% (emulato con finestre più piccole).
- La demo non si salva e non esporta davvero.
- Sotto 1100 px di larghezza l'indice si chiude e il pannello Proprietà si apre sopra la pagina invece di spingerla.
- Il confronto con B è stato fatto con una B incompleta (una sola schermata statica, senza interazione). Una parte dei suoi difetti dipende da questo.
- L'elenco completo, in ordine di gravità, è in `CRITICITA.md`.

## Cosa NON è questo spike
Non è codice del prodotto e non va unito al prodotto. È un modello da guardare e valutare. Il prodotto è in Rust/Dioxus; come portare le idee migliori è in `INTEGRAZIONE.md`.
