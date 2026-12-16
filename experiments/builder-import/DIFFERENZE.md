# Fedeltà dell'importazione Rise: differenze (controllo del 2026-12-16)

Fixture F1..F8 (stessa corrispondenza di `IMPORTAZIONE.md`). `Bn` = blocco n della lezione (tutte hanno una sola lezione), `Sn` = diapositiva. Nessun testo dei corsi.

**Due versioni confrontate**
- **HEAD** (`6811f80`, binario delle 10:21). I numeri `Sn` e le righe di codice si riferiscono a questa.
- **WT**: copia del working tree delle 11:03, con modifiche non committate a `crates/scorm` in `html.rs`, `model.rs`, `rise.rs`. Compila e importa le 8 fixture. Il lavoro è in corso: lo stato "WT" va ricontrollato dopo il commit.

**Metodo.** Pacchetto Rise originale servito da 127.0.0.1 dentro un LMS finto, Chrome headless con profilo nuovo e rete esterna bloccata; per arrivare a tutti i blocchi, in una copia ho tolto i divisori "continua" e i vincoli. Nostro lato: `course_import` + export `web` (in copia, navigazione libera). 1440x900 e 390x844. Il telefono su WT è stato guardato solo per F2 e F4.

Gravità: **alta** contenuto perso o diviso, **media** comportamento diverso, **bassa** estetica. Stima: P piccola, M media, G grande.

## Prime 10

| # | Gr. | Differenza | Frequenza | Stato in WT | Dove correggere | Stima |
|---|---|---|---|---|---|---|
| 1 | alta | La descrizione del corso (testo lungo con elenchi sotto la copertina Rise) non si vede nel player: finisce solo in `metadata.description`, che `player-ui` non usa. La slide di copertina ha titolo e logo. | 8/8 fixture | aperta | `rise.rs` `build` (437) e `Look::apply` (557): slide di testo dopo la copertina, con `html::layout` | M |
| 2 | alta | Sottotitoli dei video persi: i `.vtt` sono nel pacchetto (`media.video.captions[]`), i blocchi video escono senza `captions`. Nessuna nota di importazione. | 7 video: F2 (3 su 7), F4 (4 su 4) | aperta | `rise.rs` `media` (717), `Piece::Media` e il blocco video in `html.rs`; lo schema li ha già (`core/src/schema/blocks.rs:983`). Controllare che l'archivio dei file accetti `.vtt` | P |
| 3 | alta | Il testo di consegna prima di una domanda va su una slide a sé, con titolo inventato (nome lezione + numero); la domanda è sulla successiva, senza titolo. | 7: F2 B35, B44, B50 (S15, S19, S22); F4 B4, B16, B22, B31 (S3, S8, S11, S15) | aperta | `rise.rs` `knowledge` (1040): passare i pezzi in attesa a `placed_quiz_slide` (`model.rs`) | M |
| 4 | alta | Intestazioni consecutive: la seconda, che introduce la pila di schede, diventa corpo della slide precedente; la pila resta col nome della lezione. | F4 B36-B38 (S18, S19) | aperta | `rise.rs` `item` (760), regola `promote`: l'ultima intestazione prima di un'interazione deve essere il suo titolo | P |
| 5 | alta | Immagine e testo dello stesso blocco divisi su due slide (originale: affiancati o testo sopra l'immagine). | `image/text aside` F1 B4 (S3, S4); `image/text overlay` F2 B11 (S5, S6) | overlay risolto (una slide; a telefono l'ultima riga richiede lo scorrimento interno). Aside aperto | `rise.rs` `block`/`item`, `html.rs` `layout` (513) | M |
| 6 | alta | Spazi persi dopo grassetto/corsivo/link quando lo spazio è `&nbsp;`: parole attaccate. | 44 punti: F1 (3), F2 (30), F4 (4), F8 (7) | **risolta** (0 punti su 8 fixture) | `html.rs` `Walk::text` (già modificata) | - |
| 7 | media | A telefono le slide con video e con immagine a punti non si riadattano: la pagina 1280x720 è rimpicciolita, testo illeggibile; i punti numerati scendono a circa 14 px. | video: 38 blocchi, 8/8; punti: 4 blocchi, F1 e F2 | aperta | `html.rs` `layout` (colonna flessibile come `model.rs` `page`); `labeled_graphic_slide` | M |
| 8 | media | Interfaccia e testi generati in inglese su corsi italiani (Submit, Next, Not quite, Try again, Question N, Step, Download, Close): senza `language` il corso esce `en`. `labelSet.iso639Code` nelle fixture vale `fr` anche con etichette italiane, quindi non basta. | 8/8 (F3 ha anche `labelSet` inglese) | aperta | `rise.rs` `build` (195): dedurre dalle etichette di `labelSet`, oppure il chiamante passa sempre la lingua (`course_import` ha già `language`) | P |
| 9 | media | `process`: il riepilogo compare prima dei passi (ordine dell'array, Rise lo mostra per ultimo). | F8 B11 (S5) | aperta | `rise.rs` `tabs` (912): mettere `summary` in coda | P |
| 10 | media | Domanda troppo lunga per la slide: pannello fluttuante sopra una slide vuota. | 1 su 24: F2 B5 (S3) | aperta | `model.rs` `placed_quiz_slide`: pagina che scorre o si riadatta invece di `None` | M |

## Altre differenze

| Gr. | Differenza | Frequenza | Stato / dove | Stima |
|---|---|---|---|---|
| media | `accordion`, `flashcard`, `stack`, `tabs`, punti su immagine resi tutti come riga di pulsanti e livelli ("Card N", etichette tagliate, niente voltata, punto a tutta pagina). | 13 blocchi | In gran parte **risolta** in WT: righe a fisarmonica, barra di schede, carte che si voltano, fumetto accanto al punto. La voltata non l'ho provata con un clic | - |
| media | `stack`: l'originale mostra una carta alla volta con contatore e frecce; in WT sono carte affiancate (a telefono in colonna). | F4 B38 | `rise.rs` `tabs` | M |
| media | Immagine dentro una scheda sotto il testo: finisce fuori dalla parte visibile, senza segnale evidente di scorrimento. | F2 B25 (anche in WT) | `html.rs` `place_or_scroll` | P |
| media | Ingrandimento dell'immagine al clic (`zoomOnClick`) assente. | aside, overlay, accordion, tabs, process, punti: 13 blocchi | player / blocco immagine | M |
| media | Esito della domanda: originale in linea (giusto/sbagliato, commento, ricomincia); nostro finestra modale. Commento per risposta conservato. | 24 domande, 6 fixture | scelta del player | M |
| media | Menu: originale chiuso, una sola lezione; nostro elenco aperto di tutte le slide, con nomi derivati. | 8/8 | `navigation.showMenu` in `rise.rs` `rules` (346) | P |
| bassa | Fasce di sfondo colorate o con immagine (`backgroundType` ACCENT, TINT, IMAGE) rese su bianco. | 10 blocchi (ACCENT 8, TINT 1, IMAGE 1), esclusi i divisori | `rise.rs` `Look` | M |
| bassa | Tipografia delle intestazioni appiattita (dimensioni, giustificato, colore per parola). | 85 intestazioni | `html.rs` | M |
| bassa | Video più piccolo, controlli del browser, niente immagine di anteprima; didascalia in grassetto nero. | 38 video | `html.rs` blocco video | P |
| bassa | Copertina: niente pulsante di avvio, logo su riquadro bianco, velo tinto col colore d'accento; a telefono resta un piccolo rettangolo 16:9. | 8/8 | `Look::apply` | P |
| bassa | Intestazione di lezione (titolo con filetto) assente. | 8/8 | `rise.rs` `build` | P |
| bassa | Allegato: pulsante "Download" invece della scheda con nome, tipo e peso. | F4 B35, F5 B6 | `html.rs` `Piece::Download` | P |
| bassa | Pulsante "continua" (75) reso come fine slide con Avanti: atteso. | 8/8 | nessuna | - |

## Cosa torna
- Titoli, paragrafi, elenchi, didascalie e commenti alle risposte: nessuna parola mancante in `course.json` (confronto lessicale), salvo quelle attaccate del punto 6. I testi predefiniti delle carte sono tolti, come previsto.
- Domande a scelta singola con pallini e pulsante di invio, numero e ordine delle risposte; video e allegati presenti.

## Non confrontato
- **Assenti dalle 8 fixture:** scelta multipla a caselle (`MULTIPLE_RESPONSE`), citazioni, tabelle, gallerie, carosello, timeline, pulsanti, blocco elenco a sé, audio, altri tipi di domanda, quiz finale, più lezioni (menu e intestazioni fra lezioni). Restano coperti al più dai test unitari.
- **Non riprovati nel browser:** blocco di Avanti fino a risposta corretta o fine video (l'ho tolto nella copia per scattare), limite di avanzamento nel video, ricerca nel corso, lettore di schermo.

Screenshot (con contenuti reali, fuori dal repository): `<cartella-temporanea>/globale/shot/` (`R` originale, `N` HEAD, `N2` WT; `d` computer, `m` telefono).
