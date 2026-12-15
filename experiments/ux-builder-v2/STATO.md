# STATO - seconda iterazione (builder da zero)

Branch: `spike/ux-articulate-v2-20261215`. Commit di partenza: `ee9b47c` (fine del primo spike). Mai pubblicato né unito. Cartella: `experiments/ux-builder-v2/`. Richiesta: `docs/RICHIESTA.md`.

Ultimo commit al momento della consegna: `afc1e25` ("correzioni da collaudo, accessibilita e revisione; salvataggio locale"). I file della consegna (README, documenti, schermate finali, script di avvio) e alcune correzioni successive risultano **non ancora in un commit**: controllare con `git status`. Nessun commit, push o stash è stato fatto da chi ha scritto la consegna.

| Fase | Contenuto | Esito reale |
|---|---|---|
| 0 | Isolamento, richiesta, stato | **Fatto** |
| 1 | Nucleo senza interfaccia (stato, registro dei 12 blocchi, cronologia, selezione, tema, modelli, trasformazioni) + test Node | **Fatto.** `core/`; `node --test prove/` = 171 test su 171 al commit `afc1e25` (nucleo 80, testo ricco e impostazioni 52, robustezza 15, salvataggio 14, libreria 10); 174 su 174 nell'albero di lavoro con le correzioni in corso (robustezza 18) |
| 2 | Tre direzioni grafiche con gli stessi contenuti | **Fatto.** `direzioni/a-carta`, `b-studio`, `c-atelier` (schermate statiche) |
| 3 | Confronto indipendente e scelta | **Fatto.** `docs/CONFRONTO-DIREZIONI.md`: A 72, B 51, C 70. Scelta: struttura A "Carta" con libreria e primo accesso di C. B scartata. Sono stime su schermate statiche |
| 4 | Interfaccia completa sulla direzione scelta | **Fatto.** `app/`: indice a capitoli virtualizzato, pagina vuota, libreria, "/", 12 blocchi, trasformazioni, testo ricco, tema (15 opzioni), modelli, trascinamento, anteprima Computer/Smartphone, salvataggio nel browser |
| 5 | Collaudo indipendente (scenari, risoluzioni, zoom, tastiera, clic) e audit di accessibilità | **Fatto con riserve.** `docs/COLLAUDO.md` (197 controlli superati su 197 negli scenari A/B, 0 falliti; ripetizione dopo le correzioni), `docs/ACCESSIBILITA.md`. Restano 3 difetti del collaudo non corretti (D-7, D-10, D-11) e D14 di accessibilità. Solo Chrome headless, nessun lettore di schermo |
| 6 | Revisione del codice, correzioni, ripetizione dei test | **Fatto.** `docs/REVISIONE.md` (18 punti: 12 corretti più 14 e 17, 13 e 16 non corretti, 15 e 18 in parte) e `docs/REVISIONE-FINALE.md` (nessuna regressione; **2 difetti di perdita dati nel salvataggio locale, non corretti**) |
| 7 | Consegna: confronto v1/v2, fattibilità Dioxus, riuso del core, piano di integrazione, criticità, schermate | **Fatto** (documenti: `README.md`, `docs/CONFRONTO-V1-V2.md`, `docs/FATTIBILITA-DIOXUS.md`, `docs/RIUSO-CORE.md`, `INTEGRAZIONE.md`, `CRITICITA.md`; 28 schermate in `prove/screenshot-finali/`). **Caricamento sul Drive privato: NON fatto da chi ha scritto la consegna** |

## Cosa è ancora aperto
Nel commit `afc1e25` i punti qui sotto sono aperti. Nell'albero di lavoro (non in un commit) altri agenti stavano correggendo i punti 1-4 e 6 della revisione finale (`app/ui/salvataggio-locale.js`, `core/cronologia.js`, `app/ui/testo-dom.js`, `core/tipi-blocco.js`, `core/stato.js`): **non riprovati nel browser da chi ha scritto la consegna**.
- **Perdita dati nel salvataggio locale** (revisione finale, punti 1 e 2): una correzione minima di circa 15 righe in `app/ui/salvataggio-locale.js`; fino ad allora usare una sola scheda ed esportare una copia.
- **Ctrl+Z annulla tutto il testo scritto di fila** (punto 3): raggruppamento 1,5 s in `core/cronologia.js`.
- Prove mai fatte: persone vere, lettore di schermo, Safari, Firefox, tocco, zoom reale, IME, LMS (vedi `CRITICITA.md`).
- Integrazione nel prodotto: **solo proposta** (`INTEGRAZIONE.md`). L'utente **non** ha autorizzato i passi 1-3 del piano vecchio.

## Come riprendere
```
cd "/Users/danielezecca/Documents/Cyberzec Data/ScormCraftbyDz/_rami/spike-ux-v2/experiments/ux-builder-v2"
git status                  # branch spike/ux-articulate-v2-20261215
./avvia-builder.sh          # apre http://127.0.0.1:4175/app/index.html  (PORTA=4180 per cambiare porta)
node --test prove/          # 171 test, circa 1 secondo
```
Per rifare le schermate: vedi `prove/screenshot-finali/INDICE.md` (server `no-store` sulla porta 4195, Chrome installato).

Regole: nessun push/merge/deploy; lavoro solo dentro `_rami/`; l'usabilità con persone vere **NON è provata**.
