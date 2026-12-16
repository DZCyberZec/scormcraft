# STATO - seconda iterazione (builder da zero)

Branch: `spike/ux-articulate-v2-20261215`. Commit di partenza: `ee9b47c` (fine del primo spike). Mai pubblicato né unito. Cartella: `experiments/ux-builder-v2/`. Richiesta: `docs/RICHIESTA.md`.

Ultimo commit: `6e6ec4f` ("correzioni della revisione finale, consegna e screenshot"). Contiene il codice con le correzioni della revisione finale e i documenti di consegna. Dopo quel commit sono state aggiornate nell'albero di lavoro (**non in un commit**: controllare con `git status`) le parti di documentazione che descrivevano ancora il codice di `afc1e25`, il percorso di prova del `README.md` (rifatto con eventi reali) e le schermate di `prove/screenshot-finali/`. Nessun commit, push o stash è stato fatto da chi ha scritto i documenti.

`node --test prove/`: **200 test su 200** (i 182 di prima + 11 del menu delle azioni + 7 dell'indice), circa 0,2 secondi.

**Rifinitura dopo `4bd952c` (nell'albero di lavoro, non in un commit):** quiz con un solo "..." per risposta (`app/ui/menu-azioni.js`), pagina vuota con titolo e primo paragrafo scrivibili subito, titoli lunghi dell'indice su due righe, messaggio "Annulla" spostato fuori dal foglio. Prima/dopo, clic e schermate: `prove/prima-dopo/INDICE.md`; esito: `docs/COLLAUDO.md` (sezione "Rifinitura quiz e pagina vuota"). Il difetto D-10/riga 25 (messaggio sul "+") è chiuso; limiti nuovi in `CRITICITA.md` righe 26-34.

| Fase | Contenuto | Esito reale |
|---|---|---|
| 0 | Isolamento, richiesta, stato | **Fatto** |
| 1 | Nucleo senza interfaccia (stato, registro dei 12 blocchi, cronologia, selezione, tema, modelli, trasformazioni) + test Node | **Fatto.** `core/`; 182 test verdi (vedi sopra) |
| 2 | Tre direzioni grafiche con gli stessi contenuti | **Fatto.** `direzioni/a-carta`, `b-studio`, `c-atelier` (schermate statiche) |
| 3 | Confronto indipendente e scelta | **Fatto.** `docs/CONFRONTO-DIREZIONI.md`: A 72, B 51, C 70. Scelta: struttura A "Carta" con libreria e primo accesso di C. B scartata. Sono stime su schermate statiche |
| 4 | Interfaccia completa sulla direzione scelta | **Fatto.** `app/`: indice a capitoli virtualizzato, pagina vuota, libreria, "/", 12 blocchi, trasformazioni, testo ricco, tema (15 opzioni), modelli, trascinamento, anteprima Computer/Smartphone, salvataggio nel browser |
| 5 | Collaudo indipendente (scenari, risoluzioni, zoom, tastiera, clic) e audit di accessibilità | **Fatto con riserve.** `docs/COLLAUDO.md` (197 controlli su 197 negli scenari A/B, 0 falliti; ripetizione dopo le correzioni), `docs/ACCESSIBILITA.md`. Dei difetti trovati restano aperti **D-7, D-10, D-11** (collaudo) e **D14** (campo "/" con ruolo ARIA non corretto), con **D12 e D16 corretti solo in parte** (accessibilità). Solo Chrome headless, nessun lettore di schermo |
| 6 | Revisione del codice, correzioni, ripetizione dei test | **Fatto.** `docs/REVISIONE.md` (18 punti: 14 corretti, **13 e 16 non corretti, 15 e 18 corretti in parte**) e `docs/REVISIONE-FINALE.md`: i 7 difetti trovati sono **tutti chiusi** nel commit `6e6ec4f` e riprovati nel browser (sezione "Ripetizione dopo le correzioni"): 5 e 7 sono chiusi *dichiarandoli*, non cambiando il comportamento. Nessuna regressione |
| 7 | Consegna: confronto v1/v2, fattibilità Dioxus, riuso del core, piano di integrazione, criticità, schermate | **Fatto** (documenti: `README.md`, `docs/CONFRONTO-V1-V2.md`, `docs/FATTIBILITA-DIOXUS.md`, `docs/RIUSO-CORE.md`, `INTEGRAZIONE.md`, `CRITICITA.md`; 32 schermate in `prove/screenshot-finali/`, tutte rifatte dopo le correzioni). **Caricamento sul Drive privato: NON fatto** |

## Cosa è ancora aperto
Il codice di `6e6ec4f` chiude i difetti di perdita dati e di annulla della revisione finale. Resta aperto, e dichiarato in `CRITICITA.md`:
- **Collaudo:** D-7 (a zoom 200% la pagina vuota non mostra "Aggiungi blocco" senza scorrere), D-10 (la barra del blocco copre il "+" sopra il blocco), D-11 (i modelli su una pagina già piena si raggiungono solo con "/").
- **Accessibilità:** D14 (campo "/" con `role=textbox` e attributi da combobox), D12 (il titolo della lezione in modifica non è un h1) e D16 (carta e video con doppio segnale) corretti solo in parte.
- **Revisione del codice:** punti 13 (passi di cronologia vuoti), 16 (`window.__builder` sempre esposto, moduli senza `smonta()`), 15 e 18 in parte.
- **Salvataggio:** la copia di un salvataggio non ripristinabile si sovrascrive se ne arriva un secondo e non c'è un pulsante per eliminarla; un video con indirizzo senza `http`/`https` salvato prima non si importa più (finisce in quella copia); una sola copia per browser, la cronologia di annulla non si salva; "Apri copia" e "Ricomincia" azzerano i passi di annulla (lo dicono i messaggi).
- **"Stile dei pulsanti"** del tema si vede solo su "Riprova" del quiz in anteprima e sui pulsanti del campione: dichiarato dal pannello, non esteso.
- **Mai fatto:** persone vere, lettore di schermo, Safari, Firefox, tocco, zoom reale, IME, LMS, pacchetto SCORM (vedi `CRITICITA.md`).
- **Integrazione nel prodotto: solo proposta** (`INTEGRAZIONE.md`). L'utente **non** ha autorizzato i passi 1-3 del piano vecchio.

## Come riprendere
```
cd "/Users/danielezecca/Documents/Cyberzec Data/ScormCraftbyDz/_rami/spike-ux-v2/experiments/ux-builder-v2"
git status                  # branch spike/ux-articulate-v2-20261215
./avvia-builder.sh          # apre http://127.0.0.1:4175/app/index.html  (PORTA=4180 per cambiare porta)
node --test prove/          # 200 test, meno di un secondo
```
Per rifare le schermate: vedi `prove/screenshot-finali/INDICE.md` (server `no-store`, Chrome installato).

Regole: nessun push/merge/deploy; lavoro solo dentro `_rami/`; l'usabilità con persone vere **NON è provata**.
