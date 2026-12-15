# STATO - spike UX/UI Articulate

- Creato: 2026-12-15. Ultimo aggiornamento: 2026-12-15 (consegna).
- Branch: `spike/ux-articulate-20261215` (worktree `_rami/spike-ux-articulate`, mai pushato)
- SHA di partenza: `7fb80cde6b35ce23a35a0b1b32a7a9582b07a597` (ramo `sviluppo`, albero pulito). Commit dello spike: `84ae04d` (requisiti, mappa, alternative, confronto), `93c654d` (prototipo interattivo). Collaudo, correzioni, documenti di consegna e screenshot finali sono nell'albero di lavoro **non ancora committati**.
- Regola: si lavora solo in `experiments/ux-articulate/`. Nessuna modifica a core, player, importatore, export, editor di produzione, lockfile. Nessun push/merge.

## Fasi
| # | Fase | Esito reale |
|---|------|-------------|
| 0 | Worktree, STATO, piano | Fatto |
| 1 | Dati e funzioni di stato condivisi (`dati.js`, `stato.js`, test node) | Fatto. `node --test prove/`: 34 test su 34 superati (29 iniziali, 1 per l'attesa nella cronologia, 4 dalla revisione). Dettagli in `prove/ESITO-STATO.md` |
| 2 | Alternativa A, schermata statica | Fatto: 3 schermate |
| 3 | Alternativa B, schermata statica | Fatto: 1 schermata |
| 4 | Mappa del codice sullo SHA | Fatto: `docs/MAPPA-CODICE.md`, solo verifica statica, discrepanze annotate; riga su `icons.rs` corretta (aggiunto dopo lo SHA) |
| 5 | Confronto A/B con griglia | Fatto: A 73, B 53 (stime su schermate statiche, nessun test con utenti) |
| 6 | Prototipo interattivo A: editor e player | Fatto: `demo/` (editor, player del corsista, anteprima Smartphone, dialogo Esporta). Percorso di 2 minuti: 6 passi superati (`prove/PERCORSO-2-MINUTI.md`) |
| 7 | Collaudo indipendente | Fatto: 33 prove, 29 superate, 3 fallite (13, 18b, 26), 1 non eseguita (28). Nessun bloccante. `docs/COLLAUDO.md` |
| 8 | Correzioni e ripetizione del collaudo | Fatto: i 12 difetti (A1, M1-M4, B1-B7) risultano corretti, `prefers-reduced-motion` ora superata. **Revisione indipendente del codice: in corso**, `docs/REVISIONE.md` non c'è ancora; i suoi rilievi vanno aggiunti a `CRITICITA.md` |
| 9 | Consegna | Fatto: `README.md`, `avvia-demo.sh`, `INTEGRAZIONE.md`, `CRITICITA.md`, `prove/screenshot-finali/` (con `INDICE.md`) |

## Non provato (vedi CRITICITA.md)
Lettore di schermo, Safari, Firefox, tocco, zoom reale al 200%, test con utenti, LMS, app reale.

## Per riprendere
```
cd "/Users/danielezecca/Documents/Cyberzec Data/ScormCraftbyDz/_rami/spike-ux-articulate/experiments/ux-articulate"
git status --short          # modifiche non committate
node --test prove/          # 34 test dello stato
./avvia-demo.sh             # demo su http://127.0.0.1:4173
```
Poi: leggere `CRITICITA.md`, aggiungere i rilievi di `docs/REVISIONE.md` quando c'è, decidere se committare sul ramo dello spike (con attenzione ai file `prove/collaudo/` e `prove/screenshot-finali/`, che sono immagini).

## Registro
- 2026-12-15 17:0x: VPS aggiornata alla v5 (commit 7fb80cd), fuori dallo spike. Scelta: alternativa A. `dati.js` allineato ai testi di A.
- 2026-12-15: collaudo indipendente e ripetizione dopo le correzioni (`docs/COLLAUDO.md`).
- 2026-12-15: consegna scritta (README, INTEGRAZIONE, CRITICITA, screenshot finali). Revisione indipendente del codice ancora aperta.
