# Nucleo del builder (senza interfaccia)

Moduli ES nativi, nessuna dipendenza, nessun `window`/`document`: gira nel browser e in Node.
`core/package.json` dichiara `"type": "module"`. Prove: `node --test prove/` (dalla cartella `ux-builder-v2`).

**Chi costruisce l'interfaccia usa quasi solo `stato.js` (`creaBuilder`)** e legge i dati dei tipi da `tipi-blocco.js`, del tema da `tema.js`. Gli altri moduli sono pure funzioni, usabili da soli.

## Regole che valgono ovunque

- Stato **immutabile**: ogni operazione restituisce un nuovo oggetto e condivide i nodi non toccati. Non modificare mai a mano `contenuti` o `tema` letti da `leggi()`.
- Nessuna operazione lancia. Esito: `{ ok:true, ... }` oppure `{ ok:false, errore:'testo in italiano' }` (stato invariato).
- `ok:true` puo avere `avviso` (messaggio da mostrare all'utente, es. "Hai eliminato la risposta corretta") e `cambiato:false` se non c'era nulla da fare (es. spostare in su il primo blocco): in quel caso non si crea un passo di cronologia.
- Le funzioni di `contenuti.js` sono pure e restituiscono anche `stato`; i comandi del builder (`creaBuilder`) restituiscono lo stesso esito **senza** `stato` (lo stato si legge con `leggi()`).
- Struttura: `corso { id, titolo, capitoli[ { id, titolo, lezioni[ { id, titolo, blocchi[ blocco ] } ] } ] }`. Blocco: `{ id, tipo, ...campi, voci?[ { id, ... } ] }`.
- Campi: testo = qualunque stringa (nessun limite: titoli da 5000 caratteri e paragrafi da 200000 verificati); **testo ricco** = stringa oppure lista di frammenti (vedi `testo-ricco.js`); scelte = solo i valori del registro (es. `livello` e un **numero** 1/2/3); interruttori = `true`/`false`; numeri = interi nell'intervallo del registro.
- Indici: `0..n` per inserire (n = in fondo), `0..n-1` per spostare; `'su'`/`'giu'` sono sempre ammessi. Fuori range = `ok:false`.

## `stato.js` — `creaBuilder({ corso?, tema?, limiteCronologia = 200, finestraMs?, durataMaxMs?, ora? })`

```js
import { creaBuilder } from './core/stato.js';
const bu = creaBuilder();                       // corso vuoto: 1 capitolo, 1 lezione, pagina vuota
const bu2 = creaBuilder({ corso: corsoDemo() });
const unsub = bu.sottoscrivi((vista) => render(vista)); // chiamata a ogni cambio
```

`bu.leggi()` -> `{ contenuti, selezione, tema, ui, cronologia }`
- `selezione`: `{ lezioneId, bloccoId, voceId }` (sempre coerente: mai id inesistenti)
- `ui`: `{ pannelloProprieta: bool, libreria: bool, modalita: 'modifica'|'anteprima' }`
- `cronologia`: `{ puoAnnullare, puoRipristinare, etichettaAnnulla, etichettaRipristina, passi }`

Comandi (tutti annullabili tranne selezione/ui):

| Area | Comandi |
|---|---|
| Corso | `nuovoCorso(titolo)`, `rinominaCorso(titolo)` |
| Capitoli | `aggiungiCapitolo(titolo?)`, `rinominaCapitolo(id, titolo)`, `spostaCapitolo(id, dest)`, `eliminaCapitolo(id)` |
| Lezioni | `aggiungiLezione(capitoloId, titolo?, indice?)`, `rinominaLezione(id, titolo)`, `duplicaLezione(id)`, `spostaLezione(id, dest)`, `eliminaLezione(id)`, `nuovaLezioneDaModello(capitoloId, modelloId, titolo?)`, `applicaModello(lezioneId, modelloId, { modo:'aggiungi'\|'sostituisci' })` |
| Blocchi | `inserisciBlocco(tipo, { indice?, lezioneId?, valori? })`, `duplicaBlocco(id)`, `spostaBlocco(id, dest)`, `eliminaBlocco(id)`, `modificaCampo(id, campo, valore)`, `trasformaBlocco(id, nuovoTipo)` |
| Formattazione | `formattaSelezione(id, campo, da, a, { grassetto?, corsivo?, link? }, voceId?)`, `rimuoviLink(id, campo, da, a, voceId?)` (un passo annullabile ciascuno) |
| Voci | `aggiungiVoce(id, indice?)`, `duplicaVoce(id, voceId)`, `spostaVoce(id, voceId, dest)`, `rimuoviVoce(id, voceId)`, `modificaVoce(id, voceId, campo, valore)`, `impostaRispostaCorretta(id, voceId)` |
| Tema | `modificaTema(percorso, valore)`, `applicaPreset(id)` |
| Cronologia | `annulla()`, `ripristina()`, `chiudiGruppo()` |
| Selezione / ui | `apriLezione(id)`, `seleziona(bloccoId, voceId?)`, `deseleziona()`, `bloccoVicino('su'\|'giu'\|'primo'\|'ultimo')`, `voceVicina('su'\|'giu')`, `impostaUi(chiave, valore)` |
| Salvataggio | `esporta()` -> `{versione:2, corso, tema}` (JSON), `importa(dati)` (rigoroso: vedi sotto) |

`dest` = `'su'` \| `'giu'` \| indice finale (0..n-1). Per `spostaLezione` anche `{ capitoloId, indice }` (cosi si trascina tra capitoli); `'su'`/`'giu'` attraversano i capitoli.

Comportamenti da conoscere:
- `inserisciBlocco` mette il blocco **subito dopo quello selezionato** (altrimenti in fondo alla lezione aperta) e **lo seleziona**; con `{ indice }` lo mette li; con `{ valori }` (campi iniziali, es. `{ testo }`) lo crea gia scritto in un solo passo di cronologia (lo usa la pagina vuota: scrivere nel primo paragrafo). Esito: `{ ok, id, indice, lezioneId }`.
- `duplicaBlocco`/`duplicaLezione`/`aggiungiVoce`/`duplicaVoce` selezionano la copia; `eliminaBlocco` seleziona il blocco che prende il suo posto (o il precedente; `null` se la pagina resta vuota); `eliminaLezione` apre la successiva (o la precedente).
- **Digitazione**: `modificaCampo`/`modificaVoce` su campi di testo e `modificaTema` su colori e numeri si fondono in un solo passo finche non cambia campo. Chiama `bu.chiudiGruppo()` quando l'utente esce dal campo (blur), cosi la modifica successiva e un passo nuovo.
- `trasformaBlocco` restituisce `{ ok, perdite:[...], avviso? }`: mostra `avviso` (o chiedi conferma) quando `perdite` non e vuoto; l'annulla riporta tutto com'era.
- `modificaCampo`/`modificaVoce` su un campo di testo ricco accettano **una stringa** (testo senza formattazione) **o una lista di frammenti**; il valore salvato e sempre quello canonico. Se l'editor passa una stringa la formattazione di quel campo si perde: durante la digitazione ricostruisci i frammenti dal testo e dagli stili del campo e passa la lista.
- `modificaTema` accetta anche un colore con contrasto insufficiente ma risponde con `avviso`.
- `annulla()`/`ripristina()` -> `{ ok, etichetta }` (es. "Eliminazione del blocco"), `ok:false` se non c'e nulla.
- **`importa(dati)`** e tutto-o-niente: accetta v1 e v2, **copia** il corso (`structuredClone`) e il tema (`normalizzaTema`: copia solo i percorsi di `OPZIONI_TEMA`, colori normalizzati, preset valido o `'personalizzato'`), **rifiuta le chiavi non dichiarate** (anche `__proto__`) in corso, capitoli, lezioni, blocchi e voci, valida, calcola la selezione e solo alla fine assegna lo stato e azzera la cronologia. Su `ok:false` (`'File non valido'` o l'errore preciso) lo stato non cambia. Non tiene riferimenti all'oggetto passato: modificarlo dopo non tocca il builder.
- **`finestraMs`**: la digitazione continua si fonde in un solo passo; con `finestraMs` il passo si chiude se tra due modifiche passano piu di `finestraMs` millisecondi (l'app usa **1500**: dopo una pausa Ctrl+Z toglie solo l'ultimo pezzo scritto, non tutto il campo). Con `durataMaxMs` (l'app usa **4000**) il passo si chiude anche scrivendo senza pause, dopo quel tempo dal primo tasto del gruppo: 10 s di digitazione continua sono piu passi e un Ctrl+Z non svuota il campo. Senza `finestraMs` e `durataMaxMs` il gruppo dura finche si chiama `chiudiGruppo()` o si cambia campo.
- **`leggi().cronologia.passoId`**: identificatore stabile del passo corrente (non e l'indice: resta valido anche quando la pila da 200 passi e piena e scorre). L'interfaccia lo usa per legare "Annulla" di un messaggio all'azione annunciata: se `passoId` e cambiato, quell'Annulla non agisce piu. Il tema e un passo come gli altri: il limite di 200 non puo piu perdere il punto di partenza dell'annulla del pannello Tema.

```js
const r = bu.inserisciBlocco('quiz');            // { ok:true, id:'b-..', indice:0, lezioneId:'l-..' }
bu.modificaCampo(r.id, 'domanda', 'Quanto fa 2+2?');
const q = bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi[0];
bu.modificaVoce(r.id, q.voci[0].id, 'testo', '4');
bu.impostaRispostaCorretta(r.id, q.voci[0].id);
bu.rimuoviVoce(r.id, q.voci[1].id);              // { ok:true } ; sotto le 2 risposte -> { ok:false, errore:'Servono almeno 2 risposte' }
bu.annulla();
```

## `tipi-blocco.js` — registro dei tipi

I 12 tipi: `titolo, paragrafo, immagine, immagine-testo, video, avviso, elenco, schede, fisarmonica, flashcard, quiz, separatore`.

- `ELENCO_TIPI` (ordine), `TIPI[id]`, `CATEGORIE` (`testo, media, interattivi, verifica, struttura`), `eTipo(x)`.
- `TIPI[id]`: `{ id, nome, categoria, icona, descrizione, parole[], campi, pannello, voci, crea(sov?), migra(b), valida(b), testoPrincipale(b) }`
  - `campi[nome]`: spec del campo. `tipo` e anche **il tipo di controllo**: `testo` | `testoRicco` | `scelta` (`valori`) | `interruttore` | `numero` (`min`, `max`, interi). Poi `etichetta` (italiano), `suggerimento`, `richiesto`, `predefinito`, `media?`, `effetto`.
  - `voci` (o `null`): `{ nome, plurale, min, campi, crea(n) }` per schede/fisarmonica/flashcard/elenco/quiz.
- **`campiPannello(tipo)`**: elenco (congelato) dei campi che il pannello proprieta mostra, `[{ nome, tipo, etichetta, predefinito, valori|min,max, effetto, ... }]`, ricavato dal registro. **Il pannello si costruisce solo da qui** (piu `OPZIONI_TEMA` per il tema): un campo non registrato non esiste, e un campo registrato ha un effetto. Per `paragrafo` e vuoto (si scrive tutto nella pagina). Cio che non e nel pannello (titolo, testo, domanda, titoli e testi delle voci) si scrive direttamente nella pagina.
- `creaBlocco(tipo, sov?)` crea un blocco con id nuovi e i valori di partenza (lancia solo per campi non ammessi: usa `bu.inserisciBlocco` nell'interfaccia). `validaBlocco(b)` -> `{ ok, errori[], avvisi[] }` (rifiuta anche **chiavi non dichiarate** nel blocco e nelle voci) (avvisi = campi richiesti vuoti, **testo alternativo dell'immagine mancante**, quiz senza risposta corretta). `migraBlocco(b)` porta un blocco v1 alla forma attuale.
- **Indirizzi**: `indirizzoAmmesso(valore, 'immagine'|'video')` e `erroreValore(spec, campo)`. Immagine: `http:`, `https:`, `data:image/...` o percorso relativo (anche i segnaposto SVG). Video: `http:`, `https:` o `demo:` (video dimostrativo); un percorso senza schema ("evil.com/x", "video/v.mp4") e rifiutato. Sempre rifiutati: `javascript:`, `vbscript:`, `file:`, `data:` non-immagine, `//host`, `\\`, caratteri di controllo (anche `java\nscript:`). `modificaCampo`/`modificaVoce`/`importa` rispondono `ok:false` con un messaggio ("Indirizzo non ammesso: usa http o https"); i campi del registro che li usano hanno `indirizzo: 'immagine'|'video'`. Un indirizzo valido non e verificato in rete.
- `cercaTipi(query)` -> id dei tipi per la libreria (nome, descrizione, parole chiave; senza accenti; vuota = tutti). `tuttoIlTesto(b)` (testo semplice, senza impostazioni), `testoPrincipale(b)` (sempre **stringa** semplice, per anteprime e miniature).

Valori di partenza: schede e fisarmonica 3 voci, flashcard 2, quiz 3 risposte con la prima corretta, elenco 3 voci. Vincoli: schede/fisarmonica/flashcard/elenco min 1 voce, quiz min 2 risposte e una sola corretta (la copia di una risposta non e mai la corretta; se si elimina la corretta arriva `avviso`).

### Campi del pannello e cosa cambiano

Il rendering HTML e dell'anteprima (`app/`): questa tabella e il contratto. Le funzioni dei comportamenti (`interazioni.js`, `proporzioneImmagine`) sono nel nucleo e verificate; gli attributi/aspetti sono per il renderer. Predefinito tra parentesi.

| Tipo | Campo (controllo) | Valori | Cosa cambia |
|---|---|---|---|
| titolo | `livello` (scelta) | 1, 2, 3 (2) | h1/h2/h3 |
| immagine | `src`, `alt`, `didascalia` (testo) | libero | sorgente; **alt obbligatorio** (se manca `validaBlocco` da un avviso); `figcaption`, vuota = nessuna |
| immagine | `proporzione` (scelta) | tema, 16:9, 4:3, 1:1, originale (tema) | `proporzioneImmagine(tema, valore)` -> `aspect-ratio`; `tema` usa quella del tema |
| immagine-testo | `src`, `alt` (testo), `posizione` (scelta) | sinistra, destra (sinistra) | sorgente e alt (obbligatorio); lato dell'immagine; la **proporzione** e quella del tema (`--tema-immagine-proporzione`, letta da CSS) |
| video | `url` (testo, indirizzo ammesso), `titolo`, `didascalia` (testo) | http/https/relativo | anteprima e foglio mostrano l'**host** e il link «Apri il video» (`rel="noopener noreferrer"`, solo http/https); il video **non si riproduce dentro la lezione**. `titolo` = nome accessibile, `didascalia` = `figcaption` |
| avviso | `variante` (scelta, etichetta "Tono") | info, suggerimento, attenzione, importante (info) | colore e icona del riquadro |
| elenco | `stile` (scelta) | puntato, numerato (puntato) | `ul` o `ol` |
| separatore | `stile` (scelta) | linea, spazio, puntini (linea) | aspetto del divisore |
| schede | `orientamento` (scelta) | automatico, orizzontale, verticale (automatico) | linguette in orizzontale o verticale; automatico = verticale su schermi stretti |
| fisarmonica | `apriPrima` (interruttore) | false | `vociAperteIniziali(b)` -> id aperti all'avvio |
| fisarmonica | `apertureMultiple` (interruttore) | false | `alternaVoce(b, aperte, voceId)` -> nuovi id aperti (una sola o piu) |
| fisarmonica | `numera` (interruttore) | false | il renderer antepone 1, 2, 3... al titolo di ogni voce |
| flashcard | `mescola` (interruttore) | false | `ordineVoci(b, seme)` -> ordine delle carte |
| quiz | `mescola` (interruttore) | false | `ordineVoci(b, seme)` -> ordine delle risposte |
| quiz | `punti` (numero) | 0-100 (10) | `esitoQuiz(b, voceId).punti` (solo se giusta); 0 = non valutato |
| quiz | `messaggioGiusto`, `messaggioSbagliato` (testo) | libero ("Risposta corretta!", "Risposta non corretta.") | `esitoQuiz(...).messaggio`; vuoto = nessun messaggio |

Decisioni da conoscere: **niente "partenza automatica" del video** (i browser la bloccano, toglie il controllo a chi guarda e un interruttore che non si puo accendere sarebbe un controllo morto); `variante` dell'avviso e `stile` del separatore mantengono un valore in piu di quelli chiesti (`suggerimento`, `puntini`) perche gia presenti nei modelli.

## `testo-ricco.js` — grassetto, corsivo, collegamenti

Valore = **stringa** (testo senza formattazione) oppure **lista di frammenti** `[{ t:'testo', g?:true, c?:true, link?:'https://...' }]`. Mai HTML. La forma canonica e: stringa se non c'e formattazione, altrimenti lista senza frammenti vuoti ne adiacenti identici (e quella che il nucleo salva). **Per leggere usa sempre `frammenti(v)`** (lista, anche per le stringhe) e inserisci ogni frammento con `textContent`; i collegamenti come `<a href rel="noopener noreferrer">` creato con `setAttribute`, mai `innerHTML`.

- Campi ricchi: testo di paragrafo, avviso e immagine-testo; testo delle voci di elenco, schede, fisarmonica e risposte del quiz; fronte e retro delle flashcard. **Non** ricchi: titoli (anche di scheda e fisarmonica), domanda e spiegazione del quiz, didascalie.
- Collegamenti: solo `http:`, `https:`, `mailto:` (`linkValido(url)`); rifiutati `javascript:`, `data:`, `vbscript:`, `file:`, `//host`, spazi, caratteri di controllo (anche `java\nscript:`), `< > "`, oltre 2048 caratteri.
- `formatta(v, da, a, formato)` -> `{ ok, valore }` | `{ ok:false, errore }`. Selezione `[da, a)` in indici del **testo semplice** (`testoSemplice(v)`), con `da < a`; non spezza mai una coppia surrogata (emoji). `formato`: `{ grassetto?: bool, corsivo?: bool, link?: url|null }` (almeno uno; `link:null` toglie il collegamento; l'url si ripulisce dagli spazi). Esplicito, non "alterna": per un pulsante a due stati leggi prima `formatoSelezione(v, da, a)` -> `{ grassetto, corsivo, link }` (vero solo se **tutta** la selezione lo ha; `link` = url comune, `null`, o `'misto'`) e passa il contrario.
- `normalizza(v)`, `frammenti(v)`, `testoSemplice(v)`, `eTestoRicco(v)`, `dividiRighe(v)`/`unisci(righe)` (righe separate da `\n`, formattazione conservata), `contaFormati(v)`.
- Comandi sul builder: vedi la riga "Formattazione". Con un `voceId` il campo e quello della voce. Formattare cio che e gia formattato non crea passi.

## `interazioni.js` — comportamento delle impostazioni

Funzioni pure per anteprima e player: `ordineVoci(blocco, seme)`, `esitoQuiz(blocco, voceId)`, `vociAperteIniziali(blocco)`, `alternaVoce(blocco, aperte, voceId)`. Vedi la tabella sopra.

## `contenuti.js` — operazioni pure

Stessi nomi dei comandi, con lo stato come primo argomento: `inserisciBlocco(stato, lezioneId, indice, tipo, sov?)`, `duplicaBlocco(stato, id)`, `modificaCampoBlocco(stato, id, campo, valore)`, `aggiungiVoce(stato, bloccoId, indice?)`, `rimuoviVoce(stato, bloccoId, voceId)`, ... Ritorno `{ ok, stato, errore?|avviso?|cambiato? }`.
Whitelist: `modificaCampoBlocco`/`modificaVoce` accettano solo i campi del registro (mai `id`, `tipo`, `voci`, `corretta`) e valori del tipo giusto. `inserisciBlocco` ignora gli `id` passati da fuori.
Utilita: `nuovoCorso(titolo?)` -> `{ ok, stato, id, lezioneId }`, `trovaLezione/trovaBlocco/trovaCapitolo(corso, id)`, `lezioniPiatte(corso)`, `totaleLezioni`, `validaCorso(corso)` -> `{ ok, errori[] }`.
Vincoli: il corso ha sempre almeno 1 lezione (non si elimina l'ultima, ne un capitolo che le contiene tutte).

## `trasformazioni.js`

La tabella delle coppie e **esplicita e non sempre simmetrica**; `tabellaCompatibilita()` e anche l'unica regola (test su tutte le 144 coppie).

| Da | A |
|---|---|
| titolo, paragrafo, avviso | gli altri due di questo gruppo, elenco |
| elenco | titolo, paragrafo, avviso, schede, fisarmonica, flashcard |
| schede, fisarmonica, flashcard | gli altri due, elenco |
| immagine | immagine-testo |
| immagine-testo | immagine, paragrafo |
| quiz | paragrafo, elenco |
| video, separatore | nessuno |

```js
tipiCompatibili('titolo');          // ['paragrafo','avviso','elenco']  (anche con un blocco)
tabellaCompatibilita();             // { titolo:[{ a:'paragrafo', perde:['dimensione del titolo'] }, ...], ... }
trasformaBlocco(blocco, 'avviso');  // { ok, blocco, perdite:[...] } | { ok:false, errore }
```
L'id del blocco e quello delle voci non cambiano. Cosa succede:
- **Quiz -> elenco**: domanda e risposte diventano voci (formattazione delle risposte compresa); **perde** la risposta corretta, la spiegazione (se scritta) e le impostazioni cambiate. **Quiz -> paragrafo**: stesse righe nel testo, stesse perdite.
- **Immagine e testo -> immagine**: immagine e alt restano, titolo e testo diventano la didascalia (semplice); **perde** la posizione e la formattazione del testo. **-> paragrafo**: titolo e testo restano; **perde** immagine e testo alternativo.
- **Schede / fisarmonica / flashcard** tra loro: ogni voce passa 1 a 1 (titolo=fronte, testo=retro). **-> elenco**: ogni voce diventa "**titolo**: testo" (titolo in grassetto) e si dichiara la perdita della distinzione. **Elenco -> voci**: la voce diventa il titolo/fronte, testo/retro vuoto (nessun dato perso, da completare).
- **Formattazione**: dove il tipo di arrivo ha un campo ricco resta; dove no (titolo, didascalia, titolo di scheda) va in `perdite` come `grassetto del testo`, `corsivo del testo`, `collegamenti del testo` (solo se c'e davvero; la tabella dice cosa *potrebbe* perdersi, calcolandolo su un blocco di prova tutto formattato).
- **Impostazioni** senza posto nel nuovo tipo (punti del quiz, numerazione, orientamento, proporzione...) e quelle gia note (dimensione del titolo, tono dell'avviso, elenco numerato, posizione dell'immagine) vanno in `perdite` solo se diverse dal valore di partenza.
- Altre perdite: ritorni a capo (verso titolo), righe vuote (verso elenco).

## `tema.js`

```js
import { temaPredefinito, modificaTema, applicaPreset, temaToCssVars, temaToAttributi, validaTema, contrasti, contrasto, OPZIONI_TEMA, PRESET } from './core/tema.js';
Object.entries(temaToCssVars(tema)).forEach(([k, v]) => el.style.setProperty(k, v)); // variabili --tema-*
Object.entries(temaToAttributi(tema)).forEach(([k, v]) => el.setAttribute(k, v));    // data-tema-schede / -fisarmonica / -animazioni
```
- `OPZIONI_TEMA[percorso]`: `{ tipo:'colore'|'scelta'|'intero', etichetta, valori?|min,max }` — elenca **tutte** le impostazioni (15) per costruire il pannello; ognuna cambia davvero le variabili o gli attributi, **ogni valore ammesso dà un risultato diverso dagli altri**, e **ogni variabile `--tema-*` / attributo `data-tema-*` prodotto e letto da una regola CSS o dal renderer** (test `robustezza.test.mjs` sul testo dei file: se un'impostazione smette di essere letta il test fallisce). Rimosso `data-tema-pulsanti` (nessun CSS lo leggeva): lo stile dei pulsanti passa da `--tema-pulsante-*`.
- `proporzioneImmagine(tema, valoreDelBlocco)` -> valore CSS di `aspect-ratio` (il blocco puo dire `tema`).
- Percorsi: `colori.primario|sfondo|testo|accento`, `tipografia.famiglia|scala`, `spaziatura`, `pulsanti.raggio|stile`, `interazioni.schede|fisarmonica|animazioni`, `immagini.raggio|ombra|proporzione`.
- Variabili principali: `--tema-primario/-sfondo/-testo/-accento/-superficie/-bordo/-testo-attenuato/-su-primario`, `--tema-font`, `--tema-font-base/-piccolo/-h1/-h2/-h3`, `--tema-interlinea`, `--tema-spazio-blocchi/-interno/-sezione`, `--tema-pulsante-raggio/-sfondo/-testo/-bordo`, `--tema-durata`, `--tema-immagine-raggio/-ombra/-proporzione`.
- `contrasti(tema)` -> `[{ nome, rapporto, minimo, superato }]` (WCAG AA: 4,5 testo, 3 accento; include **«Testo secondario (didascalie, etichette)»**, calcolato sul testo attenuato come lo vede il lettore). `normalizzaTema(t)` -> copia pulita e completa del tema; `validaTema(tema)` -> `{ ok, errori, avvisi, contrasti }`; `contrasto('#000','#fff')` -> 21.
- Preset: `oceano, foresta, terracotta, notte` (tutti AA). Cambiare un colore a mano imposta `preset:'personalizzato'`.

## `modelli.js`

`MODELLI` -> `[{ id, nome, descrizione, tipi[] }]`: `introduzione`, `teorica` (Lezione teorica), `video` (Lezione con video), `caso-pratico` (Caso pratico), `verifica` (Verifica finale: 4 quiz). Testi d'esempio pronti da adattare (nessun campo richiesto vuoto).
`applicaModello(stato, lezioneId, modelloId, { modo })` (pura), `creaBlocchiModello(id)`. Nell'interfaccia: `bu.nuovaLezioneDaModello(capitoloId, id)` (un solo annulla) o `bu.applicaModello(lezioneId, id, { modo:'sostituisci' })` (con `avviso` sui blocchi sostituiti).

## `selezione.js`, `cronologia.js`, `id.js`, `segnaposto.js`

- `selezione.js`: funzioni pure `selezionaLezione/Blocco/Voce`, `deseleziona`, `bloccoVicino`, `voceVicina`, `riconcilia(sel, corso, hint)` (porta una selezione sporca a una valida). Il builder le chiama da solo.
- `cronologia.js`: `creaCronologia(iniziale, { limite=200, finestraMs, durataMaxMs, ora })` generica (registra/annulla/ripristina/chiudiGruppo/info); il builder la usa su `{ contenuti, tema }`. Ogni passo ha un numero di serie; `info().passoId` e quello del passo corrente.
- `id.js`: `nuovoId(prefisso)`. `segnaposto.js`: `svgSegnaposto(etichetta, variante)` -> data-URI SVG (nessuna rete), `eSegnaposto(valore)` (vero per i data-URI prodotti da `svgSegnaposto`: il pannello li mostra come campo vuoto invece del testo lungo, e **non svuota** un `data:` incollato dall'utente), `URL_VIDEO_DEMO` = `'demo:video-dimostrativo'` (il player lo disegna come video sintetico).

## `demo-dati.js`

`corsoDemo()` (deterministico: 4 capitoli, 8 lezioni, tutti i 12 tipi, una lezione vuota), `generaLezione(nBlocchi, { titolo?, caratteriTitolo?, caratteriParagrafo? })` (restituisce una **lezione**, i tipi ciclano sui 12), `generaCorso(nLezioni, { blocchiPerLezione=5, lezioniPerCapitolo=10 })`, `titoloLungo(n)`, `paragrafoEnorme(n)`. Servono ai test di carico e alle demo.

## Limiti noti

- Tempi misurati in Node: ogni operazione < 2 ms anche con 100 lezioni o 30 blocchi (limite richiesto 100 ms). Il costo del *rendering* di testi enormi e dell'interfaccia non e misurato qui.
- Nessun controllo sulla dimensione del testo e nessuna sanificazione HTML: il testo dei campi non e mai HTML, **l'interfaccia deve inserirlo come testo (`textContent`) e costruire i nodi dei frammenti, non usare `innerHTML`**.
- Testo ricco: gli offset sono nel testo semplice (code unit UTF-16, allineati alle emoji); non c'e un comando "sostituisci il testo mantenendo la formattazione": chi scrive nel campo deve ricostruire i frammenti. Nelle trasformazioni la perdita di formattazione e per tipo di formato (grassetto, corsivo, collegamenti) e per quantita di caratteri, non per singolo campo. Un collegamento e un indirizzo valido, non raggiungibile: non lo si verifica in rete.
- Mescola e punti sono funzioni pure (`ordineVoci`, `esitoQuiz`); ordine casuale e punteggio effettivo nel player non sono qui. Numerazione, orientamento e aspetto delle impostazioni sono solo documentate per il renderer.
- `src` delle immagini e `url` dei video: ammessi solo gli schemi elencati sopra, ma non si controlla che l'indirizzo esista o che sia un'immagine vera; un `data:image/...` enorme e accettato (nessun limite di dimensione). Un video con indirizzo http/https non si incorpora (nessun player: solo link).
- Le operazioni di `contenuti.js` accettano un corso gia valido: con un corso malformato non lanciano ma non garantiscono l'esito (usa `validaCorso`/`importa`).
- La selezione non e nella cronologia: dopo annulla/ripristina si ripristina quella di prima del passo, riconciliata.
