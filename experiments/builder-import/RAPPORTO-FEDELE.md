# Aggiornamento fedele dei corsi Rise (17/12/2026)

Ramo `fix/rise-fedele-20261217`, da `38e04ef`. Nessun push, merge o deploy. Il pacchetto e il player di Rise restano;
cambiano solo i valori richiesti in `scormcontent/runtime-data.js` e, per le immagini, un file nuovo.

Avvio: `python3 -I experiments/builder-import/ponte/ponte.py --porta 4620`, pagina `/app/fedele.html`.

## Osservato nell'editor Rise (corso «07», sola lettura)

Domanda: testo, media, audio, risposte, corretta, commenti, obbligo di risposta giusta, risposte mostrate, tentativi.
Schede: titolo, testo formattato, immagine con testo alternativo e ritaglio, aggiungi/elimina voce.
Continua: tipo di completamento, etichetta, suggerimento. Non ho aperto gli altri tipi di blocco né l'anteprima corsista di Rise.

## Per blocco

«Importato» = il blocco resta nel pacchetto. «Fedele» = stesso player dell'originale. «Export» = provato nel player dallo zip.

| Blocco | Importato | Modificabile | Fedele visivamente | Provato nell'export |
|---|---|---|---|---|
| Titoli e testi | sì | testo | sì (senza modifiche: 0% pixel diversi, 1366 e 390 px) | 07 |
| Domanda | sì | testo, risposte, corretta, commenti, due regole | sì | 07: vecchia e nuova risposta, «Continua» |
| Schede / fisarmonica | sì | titoli, testi, immagine, alt | sì | schede 07; fisarmonica no |
| Carte | sì | testi, immagine | sì | immagine di una carta, 07 |
| Immagine con punti / processo | sì | testi, immagine | sì | immagine del processo, 11 |
| Immagine con testo | sì | testi, immagine, alt | sì | non modificata nel player |
| Continua | sì | scritta, avviso | sì | comportamento invariato; scritte non provate |
| Video, allegati | sì | no | sì | avvio, ripresa (video 07 e 11) |
| Altri tipi | sì | no | sì | non provati |

Senza modifiche l'export è identico byte per byte sugli 8 pacchetti locali. Con API SCORM finta, 07 e 11 arrivano
a «passed» come l'originale e riprendono a metà. Gli stati inviati non hanno punteggio, neanche nell'originale.
Il collaudo nel player è precedente alle correzioni del commit `467904b`.

## Difetti trovati e corretti (commit 467904b, con prova)

| Difetto | Prima | Dopo |
|---|---|---|
| «Rimetti come in origine» poi riscrittura | testo perso in silenzio | resta il nuovo (`prove/fedele.mjs`) |
| Zip rifatto su macOS con nomi accentati | nomi rovinati | conservati (`test_fedele.py`) |
| Stile o id dentro i testi del corso | coprivano o rompevano la pagina | confinati |
| Un campo rifiutato | salvataggio bloccato senza indicare quale | campo evidenziato |
| «Annulla modifiche» | senza conferma | chiede conferma |
| Testo scritto durante il salvataggio | perso | pagina bloccata per quell'istante |
| Commento formattato svuotato | rifiutato | accettato |
| Sfondo di domanda non mostrato dal player | offerto senza effetto | non offerto |
| Grassetto nuovo | `<b>`, quasi invisibile in Rise | `<strong>` |
| Cambio della risposta corretta | commenti contraddittori senza avviso forte | conferma richiesta |

Seconda revisione (dopo `467904b`), corretta con prove: corso inapribile con uno sfondo già sostituito; risposte
salvate diverse da quelle a schermo dopo «Rimetti»; ripristino annullato senza segnale; conferma commenti mancante nel
ripristino; commenti a elenco non svuotabili; domanda senza risposta corretta non indicata; nomi doppi nello zip.

Test: ponte 139/139 (27 + 32 + 24 + 56), browser 10/10. Questa seconda correzione non è stata rivista.

## Aperto

- LMS reale non provato (nemmeno Forma); Safari, Firefox, telefono vero, screen reader no.
- Nessuna modifica fatta su una copia in Rise e ripubblicata: il confronto fra risultati modificati manca.
- Non si cambiano: titolo del corso, video, sottotitoli, allegati, tentativi, numero di voci, ritaglio immagini.
- Un'immagine con proporzioni diverse dalla vecchia può risultare ritagliata (non verificato).
- Lezioni quiz: assenti nei pacchetti disponibili.
- Un formato diverso di una futura versione di Rise viene rifiutato o mostrato in sola lettura, non provato.
- Licenza Articulate sulla modifica del pacchetto pubblicato: da verificare da parte tua.

## Prova di 5 minuti

1. Apri la pagina, carica lo zip `07-…` dalla cartella del progetto.
2. Cambia una parola nel primo titolo e il testo di una risposta; premi Salva.
3. Cambia la risposta corretta: conferma solo dopo aver sistemato i commenti.
4. Anteprima: controlla titolo, domanda e «Continua».
5. Esporta SCORM 1.2 e caricalo in un corso di prova del tuo LMS.
