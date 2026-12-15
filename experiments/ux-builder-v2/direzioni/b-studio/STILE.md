# Direzione B "Studio" - builder a canvas con pannelli flottanti

Stato: schermate statiche ad alta fedelta (HTML+CSS puro, pile di sistema, nessuna dipendenza). Riferimento 1440x900, verificato anche a 1366x768. Usabilita con utenti reali NON provata.

## Motivazione (10 righe)
1. Il formatore deve vedere la pagina esattamente come la vedra il corsista: la pagina resta bianca, fissa al centro, senza cromature di documento.
2. Tutto cio che e strumento sta fuori dalla pagina, su una cornice grafite: la distinzione "sto costruendo / sto leggendo" e immediata e non richiede etichette.
3. Gli strumenti compaiono dove servono: barra del blocco ancorata sopra il blocco, proprieta vicino al blocco, libreria vicino all'icona che la apre.
4. A riposo la schermata ha solo barra superiore minima, binario a icone e pagina: a un primo accesso non c'e nulla da imparare prima di scrivere.
5. L'accento lime e usato in un solo ruolo, "qui e dove stai agendo" (strumento attivo, tipo di blocco, interruttori accesi, esito primario): niente colori decorativi.
6. Sulla pagina chiara la selezione e un anello nero 2 px piu un alone lime: contrasto 19:1 con la pagina, riconoscibile anche a colpo d'occhio laterale.
7. Il filo nero-lime che collega blocco e pannello proprieta rende esplicito a cosa si riferiscono i controlli, senza intestazioni lunghe.
8. L'interruttore Desktop / Smartphone cambia la larghezza reale della pagina nella cornice (720 / 390), non una finta anteprima separata.
9. Per elementi interni (risposta, voce) l'azione e doppia: in pagina (maniglia, cestino al passaggio) e nel pannello (Su, Giu, Duplica, Elimina), cosi non dipende dal solo trascinamento.
10. Identita originale: segni di taglio agli angoli della pagina (richiamo alla stampa), griglia a punti, pillola nera per la barra, marchio ricavato dagli stessi segni di taglio.

## Differenza reale dalle altre direzioni
A (carta calda, documento) e C (libreria colorata): qui cambia la struttura, non solo i colori. Pagina = oggetto isolato su una scrivania scura; comandi = strati flottanti contestuali; nessuna colonna fissa, nessun nastro, nessuna sidebar a larghezza piena; densita alta, colore quasi assente nei pannelli.

## Design token (nomi come in `studio.css`)

### Colori - cornice di lavoro (scura)
| Token | Valore | Uso |
|---|---|---|
| `--st-canvas-0` | #101114 | barra superiore, campi incassati |
| `--st-canvas` | #16171B | cornice di lavoro (con griglia a punti) |
| `--st-panel` | #202227 | pannelli flottanti |
| `--st-panel-2` / `-3` | #2A2D33 / #353941 | hover, controlli, pulsanti |
| `--st-line` | #34373E | linee sottili decorative |
| `--st-line-strong` | #7B818E | bordi dei controlli (interruttore, campo ricerca attivo) |
| `--st-text` / `-2` / `-3` | #EEF0F2 / #B0B5BF / #8F95A1 | testo primario / secondario / terziario |
| `--st-lime` | #D4F25A | accento (stato attivo, azione primaria) |
| `--st-lime-press` | #BFDD42 | accento premuto |
| `--st-lime-ink` | #12150A | testo su lime |
| `--st-lime-soft` | rgba(212,242,90,.16) | riga corrente, alone selezione miniatura |
| `--st-danger` | #FF8A80 | azione distruttiva (hover) |

### Colori - pagina del corso (chiara, tema del corsista)
| Token | Valore | Uso |
|---|---|---|
| `--pg-bg` | #FFFFFF | pagina |
| `--pg-ink` | #0E0F12 | titoli, anello di selezione, pulsante primario in pagina |
| `--pg-text` / `-2` | #1A1D24 / #4A5060 | testo / secondario |
| `--pg-line` | #D9DCE3 | filetti decorativi |
| `--pg-tint` | #F3F4F7 | fondo voce aperta |
| `--pg-brand` / `-soft` | #0F6E6A / #E3F2F1 | colore del corso (esempio: verde petrolio) |
| `--pg-warn-bg` / `--pg-warn-bar` | #FFF4D9 / #B26B00 | avviso |

Il colore del corso (`--pg-brand`) e un esempio del tema globale: nel prodotto lo decide il formatore. Il lime non entra mai nella pagina del corsista (solo selezione dell'editor).

### Rapporti di contrasto (WCAG 2.x, calcolati con luminanza relativa, arrotondati a 2 decimali)
Testo (soglia 4.5:1; 3:1 se grande/grassetto)
| Coppia | Rapporto |
|---|---|
| testo #EEF0F2 su pannello #202227 | 13.93 |
| testo #EEF0F2 su cornice #16171B | 15.68 |
| testo-2 #B0B5BF su pannello | 7.74 |
| testo-2 su pannello-2 #2A2D33 | 6.71 |
| testo-2 su barra superiore #101114 | 9.18 |
| testo-3 #8F95A1 su pannello | 5.29 |
| testo-3 su pannello-2 | 4.59 |
| testo-3 su barra superiore | 6.28 |
| lime #D4F25A su pannello | 12.62 |
| lime-ink #12150A su lime | 14.64 |
| lime-ink su lime-press | 11.99 |
| danger #FF8A80 su pannello | 6.97 |
| pagina: testo #1A1D24 su bianco | 16.87 |
| pagina: testo-2 #4A5060 su bianco | 8.05 |
| pagina: ink #0E0F12 su bianco | 19.17 |
| pagina: brand #0F6E6A su bianco | 6.07 |
| pagina: brand su brand-soft | 5.27 |
| pagina: testo su brand-soft | 14.65 |
| avviso: testo #3A2A07 su #FFF4D9 | 12.68 |
| avviso: titolo #4A2F00 su #FFF4D9 | 11.31 |
| pagina: segnaposto #6B7282 su bianco | 4.82 |
| pagina: etichette maiuscole #5D6475 su bianco | 5.92 |

Elementi non testuali (soglia 3:1)
| Elemento | Rapporto |
|---|---|
| anello di selezione #0E0F12 su bianco | 19.17 |
| `--st-line-strong` #7B818E su pannello | 4.07 |
| `--st-line-strong` su campi incassati #101114 | 4.83 |
| bordo cerchio risposta #8A91A1 su bianco | 3.16 |
| bordo tratteggiato zona vuota #8A91A1 su bianco | 3.16 |

Dichiarato come decorativo, sotto 3:1 di proposito: `--st-line` (filetti tra sezioni), `--pg-line` 1.37 (bordo delle righe di risposta: il controllo reale e il cerchio, a 3.16), alone lime della selezione 1.08 (l'anello nero porta il contrasto), differenza pannello/cornice 1.13 (la separazione la fanno ombra e filo chiaro).

### Tipografia (solo pile di sistema)
- UI: `ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
- Segni tecnici (scorciatoie, etichette di sezione): `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`

| Ruolo | Dimensione / interlinea | Peso |
|---|---|---|
| Etichetta di sezione (maiuscolo, mono, +0.06em) | 12 / 1 | 600 |
| Meta, descrizioni nei pannelli, kbd | 12 / 1.35 | 400-600 |
| UI base (pulsanti, campi, righe) | 13 / 1.4 | 500-650 |
| Titolo pannello | 14 / 1.4 | 650 |
| Pagina: corpo | 16.5 / 1.6 | 400 |
| Pagina: titolo blocco immagine e testo | 19 / 1.25 | 700 |
| Pagina: domanda del quiz | 20 / 1.35 | 700 |
| Pagina: titolo sezione (h2) | 25 / 1.2 | 720 |
| Pagina: titolo lezione (h1) | 38 / 1.08, -0.02em | 780 |
| Pagina smartphone: h1 / h2 / corpo | 29 / 21 / 16 | idem |

Minimo 12 px in tutta l'interfaccia. Nessun font esterno.

### Spaziature (base 4)
4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 48 px nei pannelli. In pagina: margine verticale tra blocchi 52 px (lascia posto alla barra del blocco, alta 38 px, senza coprire il blocco precedente), margini laterali della pagina 64 px (22 px su smartphone), zona di lavoro dalla barra superiore: 52 px.

### Raggi
| Token | Valore | Uso |
|---|---|---|
| `--r-pill` | 999 px | segmenti, chip, pulsante "Aggiungi il primo blocco" |
| `--r-panel` | 14 px (binario 18) | pannelli flottanti |
| barra del blocco | 12 px | pillola nera |
| `--r-thumb` | 10 px | miniature, campi |
| `--r-ctl` | 8 px | pulsanti, righe |
| `--r-page` | 6 px | la pagina (fissa, quasi squadrata: e un foglio) |
| contenuti pagina | 10-16 px | righe risposta 10, avviso 12, voci 14, zona vuota 16 |

### Ombre
| Token | Valore | Uso |
|---|---|---|
| `--sh-panel` | 0 0 0 1px rgba(255,255,255,.06), 0 14px 36px rgba(0,0,0,.5), 0 2px 6px rgba(0,0,0,.4) | pannelli |
| `--sh-bar` | 0 0 0 1px rgba(255,255,255,.08), 0 8px 20px rgba(0,0,0,.35) | barra del blocco, suggerimenti |
| `--sh-page` | 0 0 0 1px rgba(255,255,255,.06), 0 32px 80px rgba(0,0,0,.6) | pagina sulla cornice |

### Stati
| Stato | Sulla cornice scura | Sulla pagina chiara |
|---|---|---|
| Riposo | testo-2, sfondo trasparente | contenuto normale; maniglie e cestini attenuati |
| Hover | sfondo `--st-panel-2`, testo `--st-text`; miniatura: anello 2 px `--st-line-strong` | riga di inserimento tra blocchi: filo nero con "+" |
| Focus tastiera | contorno 2 px `--st-lime`, offset 2 px | anello nero 2 px + alone lime (stesso della selezione) |
| Selezionato / attivo | sfondo `--st-lime`, testo `--st-lime-ink`, peso 650; miniatura: anello lime 2 px + alone | blocco: contorno nero 2 px, offset 10 px, alone lime 28%; riga risposta in modifica: bordo nero + alone lime 70% |
| Disabilitato | opacita .38, nessun puntatore (usato solo dove la regola lo impone: "Sposta su" sul primo blocco, "Ripristina" senza cronologia) | non applicabile: in pagina non ci sono controlli disabilitati |
| Corretta (quiz) | - | bordo e fondo `--pg-brand`, spunta piena, etichetta "Corretta" (non solo colore) |
| Distruttivo | icona `--st-danger` all'hover | cestino con fondo tinta e icona #8A1F14 quando la riga e attiva |

## File
`01-pagina-vuota.html`, `02-libreria-blocchi.html`, `03-modifica-quiz.html`, `04-modifica-fisarmonica.html`, `05-pagina-con-blocco-selezionato.html` (le 5 richieste); `06-smartphone.html` (extra: stessa pagina con l'interruttore su Smartphone, larghezza 390). CSS condiviso `studio.css`. Screenshot in `screenshot/` (1440x900 e 1366x768). `_sorgente/genera.py` rigenera gli HTML (serve solo a non duplicare sprite e frammenti; si puo cancellare).

## Punti di forza
- La pagina e il protagonista e coincide con il risultato finale: meno sorpresa tra modifica e anteprima.
- Primo accesso senza istruzioni: un solo gesto in evidenza, scorciatoie per chi vuole accelerare.
- Barra del blocco e proprieta vicine al punto d'azione: movimento del mouse minimo.
- Accento usato con disciplina: dove si vede il lime, li c'e il fuoco.
- Contrasti alti su tutto il testo (minimo 4.59), selezione leggibile a distanza.
- Largo spazio per il vero lavoro: a 1440 la pagina (720) lascia 300+ px per pannello a destra senza coprirla.

## Punti deboli (onesti)
- Carico cognitivo: fino a cinque strati contemporanei (barra superiore, binario, pannello a sinistra, barra del blocco, proprieta). Nelle schermate 3 e 4 ce ne sono quattro, alcuni in aree lontane (binario a sinistra, proprieta a destra). Mitigazioni previste: un solo pannello a sinistra alla volta, proprieta chiuse di default (si aprono dal comando "Proprieta" della barra del blocco o con doppio clic), Esc chiude tutto. Questa mitigazione NON e provata con utenti.
- Il tema scuro e un cambio di mondo per formatori abituati a Rise/PowerPoint (chiari): rischio di sembrare "strumento da designer". Va validato.
- Pannelli flottanti coprono la pagina a 1366 px (libreria 468 px sovrapposta alla pagina da 720): accettabile per un menu transitorio, non per un pannello fisso.
- Il pannello proprieta a destra richiede almeno ~1340 px; sotto va ancorato sopra o sotto il blocco, o diventare cassetto. Non progettato qui.
- Le azioni sono presenti due volte (barra/pagina e pannello) per accessibilita da tastiera: e ridondanza voluta, ma va misurata contro il requisito "niente comandi ridondanti".
- Contrasto dei filetti decorativi basso di proposito; la verifica reale con schermi a bassa qualita non e stata fatta.
- Schermate statiche: nessuna interazione, trascinamento, tastiera, zoom 125-200% o animazione verificati. L'interruttore smartphone e mostrato in 06, ma barra del blocco e maniglie non sono ridisegnate per il tocco.

## Verifiche eseguite
- Screenshot Chrome headless a 1440x900 e 1366x768 per tutte le schermate, controllati uno a uno.
- Rapporti di contrasto calcolati con script (formula WCAG), valori sopra.
- `impeccable detect` su ogni HTML: corretti kicker sopra al titolo, banda laterale dell'avviso, testo sotto 12 px, spaziature interne e bordo troppo debole dei controlli. Restano segnalazioni giudicate non reali: "nested-cards" (la pagina e per definizione un foglio con dentro contenuti; fisarmonica e righe del quiz hanno un solo bordo sottile, nessuna ombra) e "cramped-padding" sul blocco selezionato (il contorno e a 10 px dal contenuto, il rilevatore non considera l'offset).
