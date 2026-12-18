# Importare un corso Rise nel builder (esperimento)

Ramo `spike/builder-import-20261216`. Il builder di `experiments/ux-builder-v2` importa lo zip SCORM esportato da Rise, lascia correggere i testi, aggiungere e riordinare blocchi, cambiare proprietà e tema, vedere il corso nel player, salva su disco ed esporta SCORM 1.2.

## Provarlo in 5 minuti

Servono: Rust (`cargo`), `dx` 0.7.10 con il target wasm, Python 3, macOS (su altri sistemi si apre l'indirizzo a mano).

1. Dalla radice del repository: `sh experiments/builder-import/avvia.sh`. La prima volta compila CLI e player, poi apre il builder su `http://127.0.0.1:4600/app/index.html`.
2. Premi **Importa corso** e scegli lo zip di Rise.
3. Correggi il testo di una voce (Fisarmonica, Schede, Flashcard, Processo) e cambia la risposta corretta di un quiz.
   Poi prova **Anteprima** (il player vero, anche prima di salvare) e il pannello **Proprietà** a destra.
4. Premi **Salva** (o Cmd+S), chiudi la scheda, ferma il ponte con Ctrl+C.
5. Rilancia `avvia.sh`, premi **Importa corso**: il corso è in "Corsi già importati".
6. Premi **Esporta SCORM 1.2** e scarica lo zip da caricare nell'LMS.

Variabili: `PORTA` (4600), `SENZA_BROWSER=1`, `CARGO_TARGET_DIR`, `SCORMCRAFT_PLAYER_DIR` (player già compilato da questo ramo), `CORSI_DIR`.

## Cosa si può fare su un corso importato

- **Scrivere in ogni testo**: i campi hanno bordo tratteggiato e matita. Titoli, paragrafi, voci di elenco (Invio ne aggiunge una), celle di tabella, titoli e testi delle voci di interazione, domanda, risposte, commenti, etichette dei pulsanti. Selezionando del testo compare la barra grassetto/corsivo/collegamento. Se un testo ha una formattazione che il builder non conserva (stile inline, per esempio), c'è «Modifica» con un avviso. I campi non toccati restano identici byte per byte.
- **Aggiungere blocchi** con «+» o con «/» in un paragrafo vuoto: titolo, testo, immagine, immagine e testo, video (file), avviso, elenco, fisarmonica, schede, flashcard, domanda a scelta singola (valutata), separatore; «Nuova pagina»; «Usa un modello» (in pagine nuove).
- **Gestire**: sposta su/giù (anche Alt+frecce o trascinando), duplica, elimina, «Trasforma», annulla (Ctrl/Cmd+Z), anche oltre un salvataggio finché la scheda è aperta; «Salvataggi precedenti» (gli ultimi 20, restano anche dopo aver chiuso); aggiungere, eliminare e riordinare voci e risposte; lezioni nuove, rinominate, duplicate, spostate, eliminate (menu «...» nell'indice). Le scorciatoie sono nella finestra «Scorciatoie».
- **Anteprima**: il player dell'esportazione dentro il builder, computer o smartphone, dall'inizio o dalla pagina corrente, con le modifiche non salvate. «Navigazione libera» vale solo lì. Il corso su disco non si tocca.
- **Proprietà** (pannello a destra): corso (titolo, lingua, navigazione, punteggio, tentativi, protezione video, completamento), pagina (nome, menu, sfondo), blocco (testo alternativo, dimensione, allineamento, stile e icona del pulsante, sottotitoli...), domanda (punti, tentativi, commenti). **Tema**: colori, caratteri, immagini, pulsanti.
- **Pagina di presentazione**: in cima all'indice, staccata dalle lezioni. Titolo, pulsante di avvio, copertina, logo e descrizione; non si sposta né si elimina, e l'elenco lezioni segue i titoli.
- **Pagine piene**: un blocco aggiunto resta nella pagina, che scorre; il builder lo dice. Solo nelle pagine a disposizione libera finisce in una pagina nuova con ciò che lo seguiva.
- **Navigazione e protezione video**: «Libera» e «Nessuna» (o «Solo su telefono», sul computer) spengono anche i blocchi di «Avanti» scritti dall'importatore; tornando indietro si riaccendono.
- **Pagine vuote**: una lezione nuova si riempie con il primo blocco; prima di esportare il builder avvisa se restano pagine vuote e offre di toglierle.
- **Non si fa qui**: posizione dei punti sulle immagini, disposizione libera, numero delle carte (si usa Studio). L'elenco completo di ciò che manca rispetto al builder da zero è in [PARITA.md](PARITA.md). Eliminando o spostando qualcosa a cui altri portano o che comandano, il ponte non cambia niente e chiede: un'altra destinazione, togliere il comando, o lasciare tutto.
- **Riepilogo importazione** (icona o pulsante in alto) dice, blocco per blocco, che cosa è successo.

Dopo un aggiornamento del codice il ponte va riavviato (Ctrl+C e di nuovo `avvia.sh`).

## Dove stanno i dati

`experiments/builder-import/locale/corsi/<id>/` (ignorato da git): `zip` originale, `corso/course.json`, `corso/media/`, `corso/origine.json` (tipo Rise, id e ordine di ogni blocco, regole importate e scelta sui «Continua» non applicati; lo schema del corso non cambia), `versioni/` (gli ultimi 20 contenuti di `course.json` prima di ogni salvataggio), `esporta/`.

Il ponte ascolta solo su 127.0.0.1, controlla Host e Origin e non accetta percorsi dal client. Non ha login: chi usa questo computer può usarlo.

## Tornare indietro e scelte sui «Continua»

- `GET /api/corsi/<id>` e la risposta di `/modifiche` hanno `versioni: [{revisione, sostituita}]`, dalla più recente (`sostituita` in secondi Unix).
- `POST /api/corsi/<id>/recupera` con `{revisione, versione}`: `revisione` è quella che si vede ora, `versione` una di `versioni`. 200 con la forma del GET (già salvato); 409 se il corso è cambiato; 404 se la versione non c'è più; 422 se è rovinata o il core la rifiuta. In errore il corso non cambia. Due volte `versioni[0]` torna al punto di partenza, non fa due passi.
- `POST /api/corsi/<id>/decisioni` con `{revisione, lesson, block, riseId, prima, decisione}`: la scelta su un «Continua» di Rise non applicato (`decisione`: `""` da decidere, `libera`, `studio`; `prima`: quella che si vede ora; gli altri tre campi sono quelli della voce `rule: "continue"` di `origine`). 200 `{revisione, origine}`; 409 se il corso o la scelta sono cambiati; 404 se il punto non c'è. La scelta sta in `origine.json` (chiave `decisione` della voce): non entra nel corso né nell'export e «recupera» non la tocca.

## Pezzi

| File | Cosa fa |
|---|---|
| `ponte/ponte.py` | server locale (solo libreria standard) fra il builder e `scormcraft mcp` |
| `ponte/operazioni.py` | inserisci, sposta, duplica, elimina blocchi, voci, risposte e pagine nel Course JSON (stesse forme dell'importatore) |
| `ponte/estensioni.py` | proprietà, tema, lezioni, modelli, riordini, «trasforma in» |
| `../ux-builder-v2/core/importato.js` | dal corso alla vista a lezioni e blocchi, e le modifiche ai testi |
| `../ux-builder-v2/app/ui/importato/` | interfaccia del corso importato |
| `crates/scorm`, `apps/cli` | `origine.json`, lingua scelta all'importazione, niente "Back of card N" |

Prove, esiti e limiti: [PROVE.md](PROVE.md). `prove/editor.mjs` ripete il giro completo (editor e player) su una copia di un corso importato; `prove/parita.mjs` prova pannello, tema, lezioni, modelli e anteprima.
