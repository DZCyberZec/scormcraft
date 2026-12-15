# Interfaccia del builder (FASE 1)

HTML/CSS/JS nativo, moduli ES, nessuna dipendenza, nessun build. Si apre servendo la cartella `ux-builder-v2`:

```
cd experiments/ux-builder-v2 && python3 -m http.server 4180 --bind 127.0.0.1
# poi http://127.0.0.1:4180/app/index.html        (corso vuoto, primo accesso)
#      http://127.0.0.1:4180/app/index.html?demo   (corso di esempio del nucleo; ?pannello apre anche il pannello proprieta)
```

Direzione: struttura di A "Carta" (indice | foglio | proprieta richiudibile, modifica diretta, '+' tra i blocchi) + primo accesso e miniature di C. Un solo accento (abete), titoli serif, testo sans, pile di sistema. Il foglio usa il TEMA DEL CORSO (variabili `--tema-*` del nucleo), l'interfaccia i token fissi di `stile/token.css`.

## Regole del codice
- Un solo `creaBuilder()` (in `main.js`). Nessuna logica dei dati qui: tutto passa dai comandi del nucleo (`bu.*`) e dalle funzioni pure di `core/`.
- Testo dell'utente solo con `textContent`/nodi (`ui/dom.js`: `h()`); mai `innerHTML`. `svgStatico()` accetta solo markup del codice.
- `ctx` (creato in `main.js`) e passato a tutti i moduli: `bu`, `eventi` (EventTarget), `emetti(nome, detail)`, `annuncia(testo, {tipo, azione})`, `esito(r, {annulla})` (mostra errori/avvisi di un comando), `annulla()`, `ripristina()`, `eliminaBlocco(id)`, `focalizzaBlocco(id, {inFondo})`, `focalizzaTitolo()`, `focalizzaInvito()`.
- Ogni modulo di vista esporta `monta...(ctx, contenitore) -> { aggiorna(vista) }`; `main.js` li chiama a ogni cambio. I moduli "evento" esportano `collega(ctx)`.
- Debug solo per i test: `window.__builder = { creaBuilder, bu, stato() }` (`stato()` -> `{ vista, lezione, blocchi, selezione }`).

## Mappa dei file
| File | Cosa fa |
|---|---|
| `index.html`, `main.js` | pagina e montaggio, sottoscrizione unica, `ctx`, `window.__builder` |
| `stile/token.css` | token di interfaccia (Carta) + valori di riserva `--tema-*` |
| `stile/base.css` | azzeramento, fuoco 3px, pulsanti (bersagli 40px), segmenti, movimento ridotto |
| `stile/interfaccia.css` | tre colonne, barra alta, indice, foglio, '+', barra blocco, invito, pannello, finestre, messaggi, anteprima, adattamento stretto (<1100, <900 px) |
| `stile/blocchi.css` | aspetto dei blocchi (modifica e anteprima), solo variabili del tema |
| `ui/dom.js` | `h()`, `aggiungi()`, `svgStatico()`, `ordina()` (riordino con minimi spostamenti: non toglie fuoco/cursore) |
| `ui/icone.js`, `ui/miniature.js` | icone proprie; miniature dei 12 tipi e illustrazioni delle "porte" |
| `ui/testo-dom.js`, `ui/campo.js` | testo ricco <-> DOM; campo modificabile controllato (IME, incolla solo testo, Invio/Backspace) |
| `ui/pagina.js` | foglio: titolo lezione, blocchi per chiave, '+', pagina vuota (due porte + 5 tipi rapidi) |
| `ui/blocchi/*.js` | un componente di modifica per tipo (12) + `comune.js` (campi, `elencoVoci`) + `index.js` (registro) |
| `ui/barra-blocco.js` | sposta su/giu, duplica, elimina, "Trasforma in" da `tabellaCompatibilita()` |
| `ui/anteprima.js` | anteprima interattiva (schede, fisarmonica, carte, quiz), Computer/Smartphone (390 px) |
| `ui/intestazione.js` | barra alta: indice (cassetto sotto 900 px), posizione, annulla/ripristina, Tema, Modifica/Anteprima, pannello |
| `ui/avvisi.js`, `ui/dialogo.js`, `ui/tema-applica.js` | messaggi aria-live con "Annulla"; `<dialog>` modale; `temaToCssVars` sugli elementi |

## Punti di estensione per la FASE 2 (file marcati `[FASE2]`, gia funzionanti in versione minima)
- **Libreria, comando "/" e modelli (FASE 2, fatto)**: `ui/libreria.js` (finestra `<dialog>` aperta dall'evento `apri-libreria` `{ indice, origine }`: ricerca per nome e sinonimi, categorie con conteggio, miniature, frecce/Home/End tra le tessere, Invio sulla ricerca sceglie la prima, Esc riporta il fuoco all'origine, a <=720 px occupa tutto lo schermo; esporta `apriLibreria` e `inserisciEFocalizza`), `ui/libreria-ricerca.js` (ricerca/raggruppamento puri, provati in `prove/libreria.test.mjs`), `stile/libreria.css`.
- **`ui/comando-slash.js`**: "/" come primo e unico carattere di un paragrafo vuoto apre un menu sotto il campo (13 voci: i 12 blocchi + Modello), filtrabile scrivendo; il fuoco resta nel paragrafo (`aria-activedescendant`). Frecce, Invio, Esc (chiude e lascia "/"). Scegliendo un blocco il paragrafo vuoto e eliminato e al suo posto va il blocco (2 passi di cronologia: il messaggio "Annulla" li annulla insieme, Ctrl+Z uno alla volta); "Paragrafo" svuota solo il testo; "Modello" apre la galleria. In un testo non vuoto "/" non e intercettato.
- **`ui/navigazione.js`**: oggi scelta lezione + "Nuova lezione/capitolo". Da fare: rinomina, duplica, sposta, elimina (corso, capitoli, lezioni), capitoli richiudibili, ricerca, lezione attiva sempre in vista, 100 lezioni.
- **`ui/pannello-proprieta.js`**: oggi solo intestazione e apri/chiudi (`ui.pannelloProprieta`). Da fare: controlli SOLO da `campiPannello(tipo)` + `bu.modificaCampo`. Nota: nei blocchi immagine e video la descrizione (alt), il titolo e l'indirizzo del video si scrivono gia sotto il blocco quando e selezionato; la sorgente dell'immagine, `livello`, `variante`, `stile`, `posizione`, `proporzione`, interruttori e punti si cambiano solo qui.
- **`ui/barra-formattazione.js`**: `collega(ctx)` vuoto. Da fare: barra sulla selezione con `bu.formattaSelezione` / `bu.rimuoviLink` (offset nel testo semplice del campo; un `.campo-testo` ricco gia legge `<strong>`, `<em>`, `<a>`).
- **`ui/pannello-tema.js`**: oggi 4 preset. Da fare: tutte le `OPZIONI_TEMA`, avvisi di contrasto.
- **`ui/galleria-modelli.js`** (evento `apri-galleria-modelli`): 5 modelli con anteprima a miniature dei blocchi, descrizione e "Quando usarlo". Lezione vuota (nessun blocco o solo paragrafi vuoti): applica subito (`applicaModello` modo `sostituisci`). Altrimenti la stessa finestra chiede "Aggiungi in fondo" / "Sostituisci" / "Scegli un altro modello". Un solo passo annullabile; il messaggio ha "Annulla". Non c'e "In una nuova lezione" (`nuovaLezioneDaModello` non e usato qui).
- **`ui/trascinamento.js`**: `collega(ctx)` vuoto. Aggancio: `.margine` dentro ogni `.blocco[data-blocco-id]`, `.riga-voce[data-voce-id]`, indicatore `.tra`.
- **`ui/tastiera.js`**: oggi Ctrl/Cmd+Z, Ctrl/Cmd+Maiusc+Z, Ctrl+Y. Da fare: frecce tra blocchi (`bu.bloccoVicino`), Alt+frecce, duplica, elimina, Esc.

## Limiti noti
- Testato con Chrome headless (non con l'estensione, non collegata) a 1366x768, 1440x900, 1920x1080 e zoom 150/200%; nessun utente reale; Safari/Firefox non provati.
- Il pannello proprieta parte chiuso (primo accesso calmo); sotto 1100 px e un cassetto sopra il foglio.
- In modifica schede e fisarmonica mostrano tutte le voci aperte; linguette e apri/chiudi si vedono nell'anteprima.
- Invio a meta di un paragrafo inserisce un a capo (nuovo paragrafo solo a fine testo); Ctrl+B/I funzionano per il comportamento nativo del browser ma senza barra e senza stato nel pulsante.
- Fino al blocco da trascinare, con la tastiera servono molti Tab per arrivare al corpo della pagina (c'e il link "Vai al contenuto").
- Menu "Trasforma in": le perdite sono il testo del nucleo, a volte lungo.
- Fondo crema dell'interfaccia: lo segnala `impeccable detect` (`cream-palette`); e la palette scelta di A, da giudicare.
