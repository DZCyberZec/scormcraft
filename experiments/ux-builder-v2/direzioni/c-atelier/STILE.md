# Direzione C: "Atelier"

Builder guidato dalla libreria visuale, spirito Canva + Rise: si sceglie dalle miniature, non da menu testuali. Caldo, arrotondato, colori vivi ma sobri. Pile di sistema, nessun font esterno, marchio originale disegnato per l'occasione.

File: `01-pagina-vuota.html`, `02-libreria-blocchi.html`, `03-modifica-quiz.html`, `04-modifica-fisarmonica.html`, `05-pagina-con-contenuto.html`, `06-galleria-modelli.html`, `07-tema.html` + `atelier.css` (token e componenti). `_genera.mjs` produce gli HTML (sprite icone e miniature condivisi): `node _genera.mjs`. Screenshot in `screenshots/` (1440x900 e 1366x768, 14 file).

## Motivazione (10 righe)
1. Il formatore che arriva da Rise e Canva sceglie guardando: la libreria e fatta di miniature illustrate, non di nomi.
2. Colonna sinistra a 4 schede (Lezioni, Blocchi, Modelli, Tema): un solo posto per ogni scelta, nessuna barra multipla.
3. Cinque famiglie di blocchi, ognuna con il suo colore (testo indaco, media petrolio, interattivi magenta, verifica verde, struttura ocra): il colore dice "che tipo e" senza leggere.
4. Terracotta riservato all'azione e alla selezione (Esporta, primo blocco, blocco selezionato, lezione attiva): un solo colore "premi qui".
5. Pagina vuota con due porte grandi, "Parti da un modello" e "Parti da zero": l'inizio e una scelta guidata, non uno schermo bianco.
6. Fondo rosato-prugna e inchiostro prugna al posto del nero/grigio: l'editor e caldo ma non beige ne carta.
7. Raggi generosi (14-28 px) e pillole: forma amichevole, bersagli ampi (40-60 px).
8. Il corsista vede il tema del corso (Mare, ecc.), l'editor resta Atelier: due identita separate, cosi il tema non inquina gli strumenti.
9. Barra del blocco a pillola flottante sul blocco selezionato; pannello proprieta richiudibile a destra con soli controlli efficaci.
10. Ombre solo per cio che galleggia o si solleva; il resto si separa con filetti e tinte.

## Distinzione da A e B (verificata sugli screenshot)
| | A "Carta" | B "Studio" | C "Atelier" |
|---|---|---|---|
| Superficie | beige caldo + foglio avorio | grafite scuro, pannelli flottanti | rosa-prugna chiaro + foglio bianco |
| Accento | verde abete unico | lime | terracotta + 5 colori di categoria |
| Tipografia | serif editoriale per i titoli | sans tecnica, mono | sans tonda e pesante (Avenir Next / Segoe UI) |
| Forma | raggi 4-10 px, filetti | raggi medi, canvas | raggi 14-28 px, pillole |
| Libreria | menu sotto il cursore | pannello flottante | colonna fissa di miniature illustrate |
| Pagina vuota | foglio con cursore | canvas | due porte illustrate (modello / da zero) |

Nota di onesta: C usa la stessa ossatura a tre colonne di A (elenco a sinistra, foglio al centro, proprieta a destra). La distinzione e cromatica, formale e di approccio (libreria illustrata sempre visibile), non strutturale. Nella prima versione il fondo era beige caldo come A: l'analizzatore lo segnalava come "cream" e le schermate somigliavano ad A; e stato portato a rosa-prugna.

## Colori
Neutri (prugna chiaro) e inchiostro:
| Token | Valore | Uso |
|---|---|---|
| `--paper` | #FBF5FA | barra alta, pannelli |
| `--card` | #FFFCFE | colonne laterali |
| scrivania (`.center`) | #F4EAF3 | fondo dietro il foglio |
| `--sand-50` / `-100` / `-200` / `-300` | #F8F1F7 / #F3EAF2 / #E7D9E5 / #CDBACB | hover, tinte, filetti, bordi decorativi |
| `--line-ctl` | #86708A | bordo di campi e interruttore spento |
| `--ink-900` / `-700` / `-500` | #2A1F2B / #4A3C4B / #675766 | testo / secondario / aiuti |
| `--terra-50` / `-100` / `-500` / `-600` / `-700` | #FDF0EA / #F9DCCF / #D4502F / #BC3F25 / #9A3019 | azione, selezione, hover |
| `--focus` | #2E48C8 | anello di focus (indaco, mai usato per altro) |

Categorie (testo / riempimento illustrazione / tinta): testo #3A4FB8 / #5B6EE1 / #E8EBFA; media #0F6F7B / #1FA3B0 / #D9F0F2; interattivi #A32D66 / #D6478A / #F9E1EE; verifica #1B7550 / #2FA876 / #DCF1E6; struttura #85560A / #E0A12A / #F8EACB.
Tema del corso dimostrativo "Mare": accento #1B6F8A, tinta #E0F0F5.

### Rapporti di contrasto (formula WCAG: luminanza relativa sRGB, (L1+0,05)/(L2+0,05), calcolati con script)
Testo (soglia 4,5):
- ink-900 su card 15,50; su paper 14,70; su scrivania 13,47; su sand-100 13,44; su sand-50 14,23; su terra-50 14,16
- ink-700 su bianco 10,30; su scrivania 8,78
- ink-500 su bianco 6,71; su paper 6,24; su sand-100 5,70; su scrivania 5,72
- segnaposto #716071 su bianco 5,81; su scrivania 4,96
- bianco su terra-600 (Esporta, primario) 5,42; su terra-700 (hover) 7,47
- terra-700 su terra-50 (scheda attiva) 6,70; su terra-100 5,75
- bianco su ink-900 (chip attivo) 15,80; bianco su verifica (badge "Corretta") 5,67; bianco su accento tema 5,70
- categoria su tinta: testo 5,92; media 4,94; interattivi 5,45; verifica 4,79; struttura 5,29
- ink-900 su tinta verifica (risposta corretta) 13,37; su tinta interattivi (voce aperta) 12,81; su tinta avviso 13,50; su tinta struttura (guida) 13,26
- etichetta capitolo (accento tema su tinta) 4,87; verifica su paper ("Salvato") 5,27; elimina in hover #9B2A1A su #FBE3DF 6,26
Non testo (soglia 3):
- `--line-ctl` su bianco 4,47; su paper 4,16
- bordo di selezione terra-600 su bianco 5,42; su scrivania 4,62; terra-500 tratteggiato su paper 3,92
- focus #2E48C8 su bianco 7,30; su scrivania 6,22; sull'alone terra-100 5,62
Eccezioni dichiarate: filetti e bordi di chip/tile/pulsanti "+" (sand-200 1,36; sand-300 1,83 su bianco) sono decorativi: il significato e portato da etichetta o icona (ink-500 >= 5,70). I controlli disabilitati (opacita .4) sono esenti.

## Tipografia
Famiglia unica `"Avenir Next","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif`; titoli e comandi in 700, corpo 400/600. Scala: 12 (etichette scheda, badge) / 13 (secondario) / 15 (base) / 17 (testo della pagina) / 22 (titoli di blocco, domanda) / 28 (titolo lezione, galleria) / 36 (riservato, non usato nelle schermate). Interlinea 1,5 corpo, 1,15-1,3 titoli; titoli con tracking -0,01/-0,015 em. Il carattere del corso (Calda/Classica/Neutra) cambia solo la pagina, non l'editor.

## Spaziature, raggi, ombre
- Spaziatura base 4: 4, 8, 12, 16, 24, 32, 48. Foglio con padding 44x56 (40x44 sotto 1400 px).
- Raggi: 10 / 14 (controlli, campi) / 20 (righe, blocchi) / 28 (foglio, schede modello) / pillola (pulsanti, chip, barra blocco). Il tema del corso porta il proprio raggio (Netti / Morbidi / Tondi).
- Ombre (inchiostro quasi neutro, rgba(32,24,32)): `sh-1` 0 1/2 .10 (interruttore, scheda attiva), `sh-2` 0 8/24 .20 (hover tile, scheda modello), `sh-3` 0 16/40 .32 (barra blocco flottante). Il foglio non ha ombra: bordo da 1,5 px.

## Stati
| Elemento | Riposo | Hover | Focus | Selezionato / attivo | Disabilitato |
|---|---|---|---|---|---|
| Primario (pillola) | terra-600, testo bianco | terra-700 + sh-2 | anello 3 px #2E48C8, offset 2 | - | opacita .4, no puntatore |
| Secondario (contorno) | bianco, bordo line-ctl | fondo sand-50 | idem | - | idem |
| Pulsante icona | ink-700 | fondo sand-100, ink-900 | idem | - | idem (frecce su/giu ai limiti) |
| Elimina | ink-700 | fondo #FBE3DF, #9B2A1A | idem | - | idem |
| Scheda sinistra | ink-700 | fondo sand-50 | idem | fondo terra-50, testo terra-700, anello terra-100 | - |
| Chip filtro | bianco, bordo sand-200 | bordo sand-300, sand-50 | idem | pieno ink-900, testo bianco | - |
| Miniatura blocco | bianco, bordo sand-200 | bordo del colore categoria, sale di 2 px, sh-2, compare "+" | idem | - | - |
| Blocco nella pagina | trasparente | barra e "+" tra blocchi | campo con anello indaco | bordo terra-600 + alone 5 px terra-100 | - |
| Lezione nell'indice | trasparente | sand-50 | idem | terra-50, numero su terra-600 | - |
| Interruttore | binario line-ctl | - | idem | terra-600, cursore a destra | opacita .4 |
| Controllo segmentato | binario sand-100 | - | idem | segmento bianco + sh-1 | - |
| Scheda modello / tema | bianco, sh-1 | sale di 2 px, sh-2 | idem | bordo terra-600 + alone, spunta | - |
Movimento: solo transizioni brevi (.12 s) su colore, ombra e posizione; disattivate con `prefers-reduced-motion`.

## Punti di forza
- Riconoscibilita: il colore di categoria e le miniature si imparano in una sessione e valgono ovunque (libreria, barra del blocco, pannello, modelli).
- Pagina vuota guidata: le due porte rispondono alla domanda "da dove parto?" senza istruzioni permanenti.
- Bersagli ampi (40-60 px) e contrasti alti: leggibile su 1366x768 e a zoom elevati senza perdere gerarchia.
- Separazione editor/tema: cambiare tema non cambia gli strumenti.

## Punti deboli (onesti)
- Rischio decorazione: cinque colori di categoria piu terracotta piu tema del corso fanno 7 tinte in una schermata (vedi 05); funziona perche sono tinte tenui, ma un autore con un tema forte (Corallo, Prugna) vedra il tema competere con terracotta e categorie.
- Carico cognitivo: la colonna con 4 schede + il pannello proprieta + la barra del blocco sono tre luoghi di azione; la libreria sempre aperta occupa 392 px. Meno calmo di A.
- Originalita parziale: ossatura a tre colonne comune ad A e a molti editor; l'identita sta in colore, forma e miniature, non nel modello d'uso. La somiglianza con lo stile Canva e voluta ma e il rischio piu alto di sembrare "generico amichevole".
- Dipendenza dal font di sistema: Avenir Next esiste solo su macOS; su Windows cade su Segoe UI, con proporzioni leggermente diverse (non verificato visivamente).
- Libreria di 12 miniature illustrate: costa disegnarle e mantenerle a ogni nuovo tipo di blocco (tutte in SVG/CSS puro, pero).
- Non verificato con utenti reali.

## Esito analizzatore (impeccable detect)
Zero segnalazioni su 7 HTML e su `atelier.css` dopo le correzioni. Corretti: bordi "side-tab / border-accent" (triangolo del video ora con `clip-path`, bordo a 7 px rimosso), schede annidate (foglio senza ombra, selezione del blocco con `outline` al posto di `box-shadow`), ombra colorata (ora quasi neutra), ombra a spigolo duro della miniatura flashcard (ora `drop-shadow`), fondo "cream" (ora rosa-prugna).
Residui voluti: nessuna segnalazione residua; resta il solo avviso di onesta sopra (7 tinte).
