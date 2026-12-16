# Confronto fra il primo spike (v1) e la seconda iterazione (v2)

v1 = `../ux-articulate/` (la "Lezione continua", modifica di una lezione già pronta). v2 = questa cartella (costruzione da zero). Le cifre vengono dai documenti e dai file citati: dove un numero non c'è, non è stato inventato.

## In una frase
v1 mostrava che una lezione già fatta si può ritoccare con un clic. v2 mostra che una lezione si può costruire da una pagina bianca, con più tipi di blocco, un tema, modelli, testo formattato e salvataggio. In cambio v2 ha lasciato fuori cose che v1 faceva bene (anteprima del corsista più ricca, attesa del video, esportazione simulata). Nessuna delle due è stata provata da utenti reali.

## Cosa v1 non faceva (e v2 fa)

| Funzione | v1 | v2 |
|---|---|---|
| Creare da zero (nuovo corso, capitolo, lezione, pagina vuota, primo blocco) | No. Il corso era fisso: "Accoglienza in azienda", 12 pagine in 3 capitoli, di cui una sola di sostanza. "Nuova pagina" e rinomina: non disponibili | Sì. Primo accesso con pagina vuota e due porte ("Parti da un modello" / "Parti da zero"); nuovo capitolo e nuova lezione dall'indice; rinomina con doppio clic o F2, duplica, riordina, elimina (annullabile) |
| Libreria dei blocchi | No. "Aggiungi contenuto" creava solo Paragrafo e Titolo | Sì. 12 tipi con miniature, 5 categorie, ricerca, inserimento immediato; stesso elenco dal comando "/" e dal "+" tra i blocchi |
| Modelli di lezione | No | Sì. 5: Introduzione, Lezione teorica, Lezione con video, Caso pratico, Verifica finale |
| Tema globale | No | Sì. 15 impostazioni (colori, carattere, scala, spaziatura, pulsanti, schede, fisarmonica, animazioni, immagini) con 4 colori pronti, controllo di leggibilità e anteprima dal vivo |
| Trasformare un blocco in un altro tipo conservando i dati | No | Sì. 29 coppie ammesse; le perdite sono dichiarate nel menu e l'annulla ripristina |
| Trascinamento dei blocchi | No (solo "sposta su/giù") | Sì, con maniglia, linea "Sposta qui", fantasma e Esc per annullare; stesso motore per le lezioni nell'indice. Restano su/giù e Alt+Su/Giù per chi non usa il mouse |
| Testo ricco (grassetto, corsivo, collegamenti) | Simulato: i pulsanti c'erano, la formattazione non si salvava | Reale: barra flottante sulla selezione, Ctrl/Cmd+B, I, K, link solo http, https, mailto, salvato nei dati |
| Quiz da zero, voci di schede, fisarmonica e flashcard | No ("Aggiungi risposta", "Rimuovi scheda": non disponibili) | Sì. Aggiungi, duplica, sposta, elimina; minimo 2 risposte e una sola corretta |
| Salvataggio | Nessuno: un refresh azzerava tutto | Reale ma solo nel browser (`localStorage`), con indicatore "Salvato alle ...", esporta e apri una copia `.json` |
| Indice del corso con 100 lezioni | 80 pagine "sintetiche" | 100 lezioni (e 500 misurate) con indice virtualizzato: 24 righe nel DOM |

## Cosa v1 faceva e v2 non fa
Lo dichiaro perché il confronto non sia a senso unico.

| Funzione | v1 | v2 |
|---|---|---|
| Player del corsista come finestra a sé | Sì (`player-solo.html`, cornici 360/390/768) | No. C'è solo l'anteprima Computer/Smartphone dentro l'editor |
| "Attesa prima di proseguire" per il video, con timer e demo veloce | Sì | No |
| Immagine con punti numerati ancorati | Sì | No |
| Finestra "Esporta SCORM" (simulata) con avvisi | Sì, simulata | No. Il salvataggio è una copia `.json`, che non è un formato del prodotto |
| Interfaccia Semplice/Avanzata | Solo illustrativa | No |
| Alternativa B "Studio a diapositive" | Schermata statica | Le tre direzioni di v2 sono tutte "a lezione continua" |

La priorità di v2 era il builder; il player era dichiarato secondario.

## Tabella dei clic (da `docs/COLLAUDO.md`, scenario D)
Conteggio con eventi reali del mouse (Chrome headless). "non disponibile" = v1 non ha la funzione. I numeri sono quelli del collaudo; non ne ho aggiunti.

| Operazione | v2 | v1 |
|---|---|---|
| 1. Inserire un paragrafo | 2 clic ("+" poi tassello), cursore già nel blocco. Da tastiera: Invio a fine testo = 1 tasto | 2 clic ("Aggiungi contenuto", "Paragrafo") |
| 2. Quiz da zero con 3 risposte | 2 clic per la struttura (3 risposte, 1 corretta di default). 5 clic con domanda e 3 risposte scritte | non disponibile |
| 3. Aggiungere una voce a una fisarmonica | 1 clic se il blocco è selezionato; 2 clic se non lo è (il primo si perdeva: difetto D-1, **corretto** nella ripetizione) | non disponibile |
| 4. Spostare un blocco di una posizione | 2 clic (seleziona + giù). Alt+Giù = 1 tasto; oppure trascinamento | 2 clic |
| 5. Duplicare | 2 clic. Ctrl+D = 1 tasto | 2 clic |
| 6. Eliminare e annullare | 3 clic. Ctrl+Z = 1 tasto | 3 clic |
| 7. Colore principale del tema | 2 clic con le tavolozze pronte ("Tema" + preset). Colore libero: 2 clic + selettore nativo (non misurabile in headless) | non disponibile |
| 8. Applicare un modello | pagina vuota: 2 clic. Pagina non vuota: 4 clic + 2 tasti + 7 caratteri ("modello" dopo "/") | non disponibile |
| 9. Nuova lezione e rinomina | 1 clic + digitazione (il nome provvisorio è già selezionato) | non disponibile |

Lettura onesta (dal collaudo): sulle operazioni che esistono in entrambe (1, 4, 5, 6) v2 è uguale a v1: **nessun peggioramento nei clic**, nessun miglioramento. v2 aggiunge 5 funzioni che v1 non ha (2, 3, 7, 8, 9). Questo dimostra il numero di clic, non che un utente reale riesca a farle.

Solo tastiera (collaudo scenario C, dopo le correzioni): da pagina vuota a lezione di 5 blocchi con quiz e fisarmonica = 50 azioni (di cui 34 Tab) più 225 caratteri digitati, nessun punto di blocco. Prima delle correzioni erano 54 azioni (39 Tab). Il file `app/README.md` dichiara un percorso più corto, 10 tasti e 0 Tab, per 5 blocchi semplici (senza i campi del quiz): sono due misure diverse e non vanno sommate.

## Test automatici: v1 contro v2

| | v1 | v2 |
|---|---|---|
| Totale (`node --test prove/`) | **34** | **182** (commit `6e6ec4f`) |
| Cosa copre | Solo lo stato di `demo/stato.js` e i dati: selezione, sessione, attesa, modifica del testo, risposta corretta del quiz, aggiunta di paragrafo/titolo, sposta/duplica/rimuovi, cronologia (limite 100), notifiche, 80 pagine, un test che i moduli non usino API di Node | Nucleo senza interfaccia e interfaccia in parte |
| Dettaglio v2 | | `nucleo.test.mjs` 80 (registro dei tipi, corso/capitoli/lezioni, blocchi, voci, input ostili, trasformazioni, cronologia, selezione, tema, modelli, dati demo, carico), `testo-ricco-impostazioni.test.mjs` 52 (testo ricco, interazioni, effetto reale di ogni impostazione del tema), `robustezza.test.mjs` 18 (importazione ostile, finestra di raggruppamento e durata massima, limite della cronologia, contratto tema-CSS e pannello-renderer), `salvataggio.test.mjs` 22 (logica del salvataggio, copia tenuta da parte, rilevazione dell'altra scheda), `libreria.test.mjs` 10 (ricerca) |

Cosa i test NON coprono, in v1 e in v2: l'interfaccia grafica. Per v2 l'interfaccia è provata da script separati (`prove/collaudo/`, `prove/accessibilita/`, 82 file con eventi reali, compresi gli script di supporto: 50 in `collaudo/`, 32 in `accessibilita/`), che non fanno parte di `node --test` e vanno lanciati a mano. 182 contro 34 misura quanto codice di logica è coperto, non la qualità dell'esperienza.

## Difetti e limiti di v2
Elenco completo in `CRITICITA.md`. In sintesi:
- **Dati.** La revisione finale aveva trovato due perdite di lavoro nel salvataggio locale (due schede aperte; un salvataggio che non si ripristina). Sono **corrette** (commit `6e6ec4f`) e riprovate nel browser. Restano: la copia tenuta da parte è una sola e si sovrascrive; il salvataggio è nel browser, non su un server.
- **Annulla.** Un Ctrl+Z dopo una digitazione continua toglie ora al massimo gli ultimi 4 secondi (prima tutto il testo di fila). "Apri copia" e "Ricomincia" azzerano i passi di annulla, e i messaggi lo dicono.
- **Impostazioni deboli.** "Stile dei pulsanti" si vede solo su "Riprova" del quiz in anteprima e sui pulsanti del campione (il pannello lo dichiara). Il video non si riproduce e le immagini non si caricano.
- **Accessibilità.** Nessuna prova con lettore di schermo, Safari, Firefox. Il campo del menu "/" ha ruolo ARIA non corretto; il titolo della lezione non è un h1 in modifica.
- **Dimensioni piccole.** A zoom 200% la pagina vuota non mostra "Parti da zero" senza scorrere; la barra del blocco copre il "+" sopra il blocco.
- **Modelli.** Su pagina non vuota si raggiungono solo con "/" e poi "modello".
- **Cosa non è mai stato fatto:** nessun test con persone reali, nessun LMS, nessun pacchetto SCORM, nessun confronto con il prodotto vero.
- **Origine del confronto grafico.** Le tre direzioni sono state confrontate su schermate statiche e con corsi diversi (A, B, C); nessuna interazione è stata eseguita sulle direzioni scartate.
