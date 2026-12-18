# Correzione e collaudo del ramo sperimentale (16/12/2026)

- Ramo: `fix/builder-import-collaudo-20261216` (worktree `_rami/collaudo`). Nessun push, merge o deploy.
- SHA iniziale: `b3beb9a`. SHA finale del codice: `88a860c` (dopo c'è solo il commit di questo rapporto).
- Commit per correzione: `git log --oneline b3beb9a..HEAD`.

## Decisione sul pilota

**Pronto per la tua prova. Non ancora per un pilota con corsisti veri**: manca la prova su un LMS reale. Superata quella, il ramo regge un pilota sorvegliato su corsi Rise con video, interazioni e domande nelle lezioni.

La revisione indipendente ha trovato 5 difetti, poi corretti con test. Le ultime correzioni hanno superato tutte le prove, ma **non sono state riviste di nuovo** da un revisore.

## I nove rilievi

Prefissi: `P/` = `experiments/builder-import/ponte/`, `B/` = `experiments/ux-builder-v2/app/ui/importato/`.

| # | Esito | Dove | Prova prima → dopo | Rischio residuo |
|---|---|---|---|---|
| 1 Eliminazioni e riferimenti | Aperto, corretto | `P/operazioni.py:689`, `:875`, `:1131` | test falliti → `test_integrita.py` verde | i percorsi condizionali vengono rifiutati senza scelta di destinazione |
| 2 Punteggio e completamento | Aperto, corretto | `crates/scorm/src/rise.rs:672`, `:803`; `P/operazioni.py:833` | 12 falliti e 1 passato → verdi | la soglia arriva solo se Rise indica il quiz; la lezione quiz non è verificata su un originale; `masteryscore` del manifest ignorato |
| 3 Più media sulla pagina | Aperto, corretto | `rise.rs:645`; `P/operazioni.py:318`, `:605` | 6 su 9 falliti (ponte) → verdi | i media nascosti all'apertura non sono richiesti |
| 4 «Continua» condizionato | Aperto, corretto | `rise.rs:1486`; scelta in `origine.json` | falliti → verdi | non confrontato a schermo con l'originale Rise |
| 5 Anteprima con modifiche saltate | Aperto, corretto | `P/ponte.py:353`, `:534`; `B/anteprima.js` | 5 falliti → verdi | la modifica saltata nel builder è provata solo alterando la richiesta |
| 6 Duplicazione | Aperto, corretto | `P/operazioni.py:744` | falliti → verdi | — |
| 7 Upload interrotti e ponte | Parziale: corretti i temporanei residui e le richieste troncate | `P/ponte.py:625`, `:635`, `:780` | falliti → `test_robustezza.py` 24/24 | niente `fsync` (blackout); un ponte ucciso durante un'importazione lascia una cartella invisibile. Host, Origin, percorsi, limiti e isolamento: invariati e verificati |
| 8 Tastiera e accessibilità | Corretti fuoco perso, video senza segno di fuoco, sosta di Tab | `B/modalita.js` | `tastiera.mjs` 35/35 (1366×768 e zoom 200%) | circa 270 pressioni di Tab; il «menu escluso» non è stato identificato; VoiceOver e Safari non provati; è una prova automatica |
| 9 Annulla dopo Salva | Aperto, corretto | `P/ponte.py:140`, `:147`, `:168`; `B/modalita.js:1006` | 6 falliti → verdi | dopo la chiusura del browser si usa «Salvataggi precedenti» (ultimi 20) |

## Problemi nuovi trovati

| Gravità | Problema | Stato |
|---|---|---|
| Alta | Dati di ripresa vicini al limite SCORM 1.2 di 4096 caratteri | corretto |
| Alta | Pagina lasciata con «sblocca e vai avanti» mai completata (anche corsi di Studio) | corretto |
| Alta | Rifatta l'unica domanda, chi sbagliava risultava «failed» invece di «incomplete» | corretto |
| Media | Parole incollate in importazione (un caso reale) | corretto |
| Media | Commenti delle risposte contraddittori dopo il cambio di risposta corretta | avviso persistente (memorizzato solo nel browser) |
| Media | Domanda aggiunta fuori dal quiz contava nel punteggio | corretto |
| Bassa | Dopo un conflitto, due risposte mostrate corrette; voce aggiunta non richiesta; ripresa che contava due volte | corretti |
| Bassa | Con i comandi in ordine «vai avanti, poi sblocca» la pagina resta non completata | aperto |
| Bassa | Eliminate la pagina del punteggio e tutte le domande, la domanda nuova nasce da 10 punti | aperto |
| Bassa | La pagina dei risultati mostra solo la percentuale | aperto |

Un corso importato prima di queste correzioni va **reimportato** dal pacchetto Rise.

## Matrice delle funzionalità

Sì = provato. Parz. = con limiti. Sint. = solo su corso sintetico. LMS = simulatore.

| Funzione | Importa | Modifica | Salva/riapre | Anteprima | Export | Player/LMS |
|---|---|---|---|---|---|---|
| Testi e titoli | Sì | Sì | Sì | Sì | Sì | Sì |
| Pagina di presentazione | Sì | Sì | Sì | Sì | Sì | Sì |
| Immagini e immagine con punti | Sì | Parz. | Sì | Sì | Sì | Sì |
| Video, sottotitoli, audio | Sì | Parz. (sostituzione) | Sì | Sì | Sì | Sì |
| Allegati | Sì | Sì | Sì | Sì | Sì | Sì |
| Schede, fisarmonica, flashcard | Sì | Sì | Sì | Sì | Sì | Sì |
| Domande nelle lezioni e tentativi | Sì | Sì | Sì | Sì | Sì | Sì |
| Lezione quiz con soglia | Sint. | Sint. | Sint. | Sint. | Sint. | Sint. |
| Pulsante tra lezioni | Sint. | Sint. | Sint. | Sint. | Sint. | Sint. |
| «Continua» e avanzamento | Sì | Parz. | Sì | Sì (libera: di prova) | Sì | Sì |
| Ripresa a metà corso | — | — | — | — | Sì | Sint. |
| Elimina, sposta, duplica | — | Sì | Sì | Sì | Sì | Sint. |

## Verifiche eseguite

Ambiente: macOS 26.6.2, rustc 1.94.1, dx 0.7.10, node 26.14.0, Python 3.13.12, Chrome 159 headless. CLI e player compilati da zero su `88a860c`.

| Comando | Esito |
|---|---|
| `cargo test --workspace --locked` | 1434 passati, 0 falliti, 2 ignorati |
| `cargo clippy --workspace --locked --all-targets` | fallisce per 2 errori **già presenti** in `crates/designs/src/content.rs:309` |
| `node --test` builder / strumenti | 207/207, 11/11 |
| `test_integrita` / `test_ponte` / `test_robustezza` | 56/56, 32/32, 24/24 |
| `reale` / `player` / `editor` `.mjs` | 26/26, 9/9, 29/29 |
| `parita` / `collaudo` / `tastiera` `.mjs` | 104/104, 70/70, 35/35 |
| Pacchetto dimostrativo nel simulatore | 10/10 (`passed`, 100, a 1440 e 390 px) |

Percorsi di collaudo (su `2d3923e`, prima della revisione): fedeltà senza modifiche su corso sintetico e 8 pacchetti autentici; modifica mirata su sintetico (16/16) e su un autentico (15/16, il difetto dei commenti), con solo 3 valori cambiati in `course.json`; tracciamento e soglia 70 su sintetico (24/24, 12/12). I 9 pacchetti (8 autentici locali e il sintetico) non sono mai entrati nei file versionati.

Fixture sintetica: `experiments/builder-import/fixtures/rise_demo.py`.

## Prova personale (5 minuti)

Builder corretto: http://127.0.0.1:4610/app/index.html
File (cartella non versionata): `_rami/collaudo/experiments/builder-import/locale/dimostrazione/`

1. Importa `rise-sintetico-sorgente.zip`.
2. Prova a eliminare la lezione «Il magazzino»: il builder avvisa del pulsante che ci porta (o spiega perché non si può). Scegli **Annulla**.
3. In «Il magazzino» cambia il testo della scheda «Scaffali», poi cambia la risposta corretta della domanda: resta l'avviso sui commenti.
4. **Salva**, premi **Annulla**, poi **Salva** di nuovo.
5. Apri **Anteprima**, poi **Esporta**.

Pacchetto SCORM 1.2 già pronto: `scorm12-sintetico-modificato.zip`.

### Prova residua su Forma LMS 4.0.11 (istanza di test)

1. Carica `scorm12-sintetico-modificato.zip` come oggetto SCORM in un corso di prova.
2. Entra con un utente di prova, sbaglia il quiz finale: stato atteso «incomplete».
3. Esci a metà corso e rientra: deve riprendere dalla stessa pagina.
4. Rifai il quiz correttamente e finisci: atteso «passed», punteggio 100 (il quiz finale è l'unico che conta).
5. Annota stato, punteggio e tempo mostrati nel report del corso.

## Cosa manca ancora

**Impedisce un pilota**
1. Prova su LMS reale (il manifest non contiene `adlcp:masteryscore`: verificare come Forma valuta la soglia).
2. La tua prova da formatore: nessun utente reale ha usato queste schermate.

**Limita alcuni corsi Rise**
1. Lezioni quiz e pulsanti tra lezioni non verificati su un pacchetto Rise autentico.
2. Abbinamenti, completamento di frasi, «passToContinue», link web ed email restano testo o non sono applicati.
3. Video nascosti (retro di carte, tendine chiuse) non obbligatori.
4. Corsi molto grandi: la ripresa riduce il dettaglio per stare in 4096 caratteri.

**Miglioramenti successivi**
1. Telefono vero, Safari, VoiceOver, Firefox.
2. Comandi del builder da zero assenti nel corso importato (vedi `PARITA.md`).
3. Controllo dei commenti salvato con il corso; comando per togliere il punteggio minimo (oggi solo nello Studio).
4. Percorso da tastiera più corto; video più grande su computer; punti sulle immagini più visibili su telefono.
