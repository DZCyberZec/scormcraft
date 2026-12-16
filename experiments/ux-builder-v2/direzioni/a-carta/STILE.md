# Direzione A: "Carta"

Builder calmo, da documento. Il foglio e la cosa principale; tutto il resto (indice, proprietà, barre) sta ai bordi o compare solo quando serve. Pile di sistema, nessun font esterno, nessun logo di terzi (marchio "foglio piegato" disegnato per l'occasione).

File: `01-pagina-vuota.html`, `02-libreria-blocchi.html`, `03-modifica-quiz.html`, `04-modifica-fisarmonica.html`, `05-pagina-con-contenuto.html` + `carta.css` (token e componenti condivisi). Screenshot in `screenshot/` (1440x900 e 1366x768).

## Motivazione (10 righe)
1. Il formatore arriva da Rise e Word: la metafora piu familiare e il documento, non il canvas.
2. Un solo foglio centrale (max 820 px) fissa il punto di attenzione; il corso e le proprietà fanno da cornice.
3. Titoli serif editoriali dicono "contenuto", testo sans dice "strumento": la gerarchia si legge senza etichette.
4. Un solo accento (verde abete) per azione, selezione e "corretto"; terracotta solo per eliminare/errore.
5. Indice lezioni come outline sottile con filo verticale, non come pannello pieno di schede.
6. '+' tra i blocchi, maniglie nel margine e barra del blocco compaiono solo su hover/selezione: pagina pulita a riposo.
7. Menu "/" e libreria sono la stessa cosa: la libreria si apre sotto il cursore, con miniature e ricerca.
8. Barra di formattazione scura sul testo selezionato: unico elemento a contrasto invertito, quindi inconfondibile.
9. Pannello proprieta a destra, richiudibile (binario di 48 px), con soli controlli che cambiano il risultato.
10. Poche ombre (solo per cio che galleggia), bordi sottili, raggi piccoli: calma e leggibilità prima dell'effetto.

## Colori (rapporti di contrasto WCAG calcolati sulle formule di luminanza relativa)
| Token | Valore | Uso |
|---|---|---|
| `--fondo` | #EEE9DF | scrivania, barra alta, indice |
| `--foglio` | #FFFEFB | pagina, pannelli, controlli |
| `--incavo` | #F6F2EA | hover, superfici incavate |
| `--inchiostro` | #24211C | testo principale |
| `--inchiostro-2` | #5A5448 | testo secondario |
| `--inchiostro-3` | #6F6859 | segnaposto, aiuti |
| `--linea` | #DED7C8 | filetti decorativi |
| `--bordo` | #878069 | bordo di controlli e maniglie |
| `--abete` | #1F5A4C | accento unico |
| `--abete-tinta` | #E3EFEA | selezione, stato attivo |
| `--abete-scuro` | #164236 | hover del primario |
| `--terracotta` | #A84A22 | elimina, errore |
| `--terracotta-tinta` | #F8E8DF | hover elimina |
| `--evidenziatore` | #F6EBCB | avviso, testo evidenziato |

Coppie usate (testo / sfondo, rapporto):
- inchiostro / foglio 15.90; / fondo 13.26; / incavo 14.36; / hover indice #E7E1D4 12.31; / selezione #F5F9F7 15.10
- inchiostro-2 / foglio 7.45; / fondo 6.21; / incavo 6.73; / #E7E1D4 5.76
- inchiostro-3 / foglio 5.48; / incavo 4.95; / fondo 4.57 (supera 4.5 ovunque)
- abete / foglio 7.93; / abete-tinta 6.78; / fondo 6.61; / selezione 7.53
- foglio / abete (testo del bottone primario) 7.93; foglio / abete-scuro 11.15
- terracotta / foglio 5.68; / terracotta-tinta 4.80
- inchiostro / evidenziatore 13.49; icona avviso #7A5A0A / evidenziatore 5.36
- barra formattazione: #E9E4D8 / inchiostro 12.64
- `--bordo` (componenti non testuali, soglia 3:1): su foglio 3.91; su fondo 3.26
- Eccezioni dichiarate: `--linea` / foglio 1.42 e bordo avviso #C99A2E / evidenziatore 2.17 sono decorativi (il significato e portato da testo e icona, non dal solo bordo); testo disabilitato #8F8777 / incavo 3.19 (i controlli disabilitati sono esenti, ma restano leggibili).

## Tipografia
- Serif (titoli): `"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif`
- Sans (testo e interfaccia): `system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif`

| Ruolo | Dimensione / interlinea | Famiglia, peso |
|---|---|---|
| Titolo lezione | 40 / 1.14 | serif 700, -0.015em |
| Titolo di sezione | 26 / 1.25 | serif 700 |
| Domanda del quiz | 23 / 1.3 | serif 700 |
| Titolo voce, sottotitolo blocco | 18-21 / 1.25-1.3 | serif 700 |
| Testo guida (lead) | 20 / 1.55 | serif corsivo |
| Testo pagina | 17 / 1.65 | sans 400 |
| Testo risposte, avviso | 16 / 1.4-1.55 | sans 400 |
| Interfaccia (pannello, indice) | 13-14 / 1.45 | sans 400-600 |
| Etichette e aiuti | 12-12.5 / 1.35 | sans 400-600 |
Minimo assoluto 12 px. Etichette di sezione in maiuscoletto solo per "CORSO" e "CAPITOLO n".

## Spaziature (base 4)
`--s1` 4, `--s2` 8, `--s3` 12, `--s4` 16, `--s5` 24, `--s6` 32, `--s7` 48, `--s8` 64. Foglio: padding 64-72 laterale, 48 in alto nelle lezioni. Barra alta 48; indice 264 (248 sotto 1400 px); proprieta 304 (288), chiusa 48. Distanza minima tra bersagli cliccabili: 2 px; bersagli minimi 28-32 px (30 per i comandi in riga).

## Raggi
`--r-s` 4 (tasti, evidenziazioni) · `--r-m` 6 (campi, righe, blocchi) · `--r-l` 10 (barre flottanti, libreria, invito) · `--r-pill` 999 (chip, interruttori).

## Ombre
- `--ombra-foglio`: `0 1px 0 rgba(36,33,28,.04), 0 8px 28px -12px rgba(60,48,28,.22)` (solo il foglio)
- `--ombra-fluttuante`: `0 1px 2px rgba(36,33,28,.10), 0 10px 30px -8px rgba(36,33,28,.28)` (barra blocco, formattazione, libreria, riga trascinata)
Nient'altro ha ombra: elevazione = oggetto che si muove o galleggia.

## Stati
| Stato | Trattamento |
|---|---|
| Hover | sfondo `--incavo` (liste: #E7E1D4); i comandi di riga compaiono (opacita 1); bordo da linea a `--bordo` |
| Focus tastiera | `outline: 2px solid --abete; offset 2px` su ogni controllo; campi e righe: bordo abete + alone 3 px `--abete-tinta` |
| Selezionato (blocco) | anello 1.5 px abete + fondo #F5F9F7, maniglie e barra del blocco visibili |
| Selezionato (voce indice, tessera, segmento) | fondo `--abete-tinta` + testo abete 600 / bordo abete |
| Corretto (risposta) | bordo abete, fondo `--abete-tinta`, radio pieno con spunta, etichetta "Corretta" |
| Disabilitato | testo #8F8777, fondo incavo, cursore `not-allowed`; mai usato come "funzione": solo annulla/ripristina senza cronologia |
| Trascinamento | riga con bordo abete e ombra fluttuante; destinazione = filo verde con '+' (`.tra.visibile`) |
Le transizioni (120 ms su colore/bordo/ombra) sono disattivate con `prefers-reduced-motion`.

## Verifiche fatte
- Screenshot Chrome headless a 1440x900 e 1366x768 per tutte le 5 schermate, letti uno a uno; difetti corretti (tessere troppo alte nella libreria, barra di formattazione che copriva il testo, "Immagine a sinistra" a capo nel pannello, filo '+' attaccato al testo, bordo di controllo 2.56:1 sul fondo portato a 3.26:1).
- `impeccable detect`: strisce laterali sui blocchi e sull'avviso (reali, rimosse: selezione ad anello pieno, avviso con bordo completo); testo sotto 12 px (reale, portato a 12); cornici annidate nel quiz (reale, appiattita).
- Segnalazioni restate e volutamente non seguite: `cream-palette` (il fondo caldo neutro e la richiesta esplicita della direzione; resta come scelta da giudicare), `cramped-padding` su `segmenti` (2 px interni sono il tratto del controllo segmentato), `nested-cards` residuo (righe risposta/voce dentro il blocco selezionato: sono il contenuto editabile), illustrazione SVG di esempio (segnaposto dimostrativo).

## Punti di forza
- Leggibilita e calma: bassa densita, un solo accento, gerarchia affidata a tipografia e spazio.
- Aderenza all'abitudine da Rise/Word: il formatore vede subito "la sua pagina", con anteprima fedele del risultato in pagina.
- Coerenza: tutti i comandi di blocco (barra, margine, '+', "/") ruotano attorno alla stessa posizione; pannello e barra usano gli stessi nomi.
- Costo tecnico basso: HTML/CSS puro, token in variabili, nessun effetto pesante; adatto a Dioxus.
- Pannello richiudibile: a pannello chiuso il foglio respira (la schermata 1 e 2 lo mostrano).

## Punti di debolezza (onesti)
- Poca personalita rispetto a B e C: rischia di sembrare "un altro Notion"; l'identita sta soprattutto nel serif, nell'abete e nel marchio.
- Il fondo crema e la palette calda sono un riflesso comune; il detector lo segnala. Va deciso se e un'identita o un'abitudine.
- Le interazioni complesse (schede, flashcard) in un foglio lineare lasciano poco spazio visivo: la fisarmonica e il quiz funzionano bene, un'anteprima a più schede affiancate e piu stretta.
- Scoperta delle azioni: maniglie, '+' e comandi di riga compaiono solo su hover; su touch o per chi non esplora il mouse sono meno evidenti (compensato dalla barra del blocco e dalla tastiera, ma da provare con utenti).
- Il foglio largo 820 px a 1366 con pannello aperto scende a ~780: va bene per il testo, stretto per griglie di 4 schede.
- Serif di sistema: Iowan e solo su macOS/iOS; su Windows si ricade su Palatino/Georgia, con metriche diverse (da ricontrollare gli a capo).
- Nessuna prova con utenti reali: tutto da validare.
