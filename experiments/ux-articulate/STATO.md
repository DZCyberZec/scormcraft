# STATO — spike UX/UI Articulate

- Creato: 2026-12-15
- Branch: spike/ux-articulate-20261215 (worktree _rami/spike-ux-articulate, mai pushato)
- SHA di partenza: 7fb80cde6b35ce23a35a0b1b32a7a9582b07a597 (ramo sviluppo, albero pulito)
- Regola: si lavora solo in experiments/ux-articulate/. Nessuna modifica a core, player, importatore, export, editor, lockfile. Nessun push/merge.

## Fasi
| # | Fase | Responsabile | Stato |
|---|------|--------------|-------|
| 0 | Worktree, STATO, piano | coordinatore | fatto |
| 1 | Dati + funzioni di stato condivisi (dati.js, stato.js, test node) | costruttore-stato | FATTO: 29/29 test node (prove/ESITO-STATO.md) |
| 2 | Alternativa A "Lezione continua" (schermata statica) | costruttore-a | FATTO: 3 screenshot, controllo design pulito |
| 3 | Alternativa B "Studio a diapositive" (schermata statica) | costruttore-b | FATTO: 1 screenshot, controllo design pulito |
| 4 | Mappa codice verificata sullo SHA (docs/MAPPA-CODICE.md) | esploratore | FATTO: discrepanze annotate |
| 5 | Confronto A/B con griglia, scelta (docs/CONFRONTO.md) | revisore indipendente | FATTO: A 73 vs B 53 (stime su schermate statiche) |
| 6 | Prototipo interattivo A: editor (index.html, editor.js) + player (player.js) | costruttore-editor, costruttore-player | IN CORSO |
| 7 | Collaudo (viewport, tastiera, contrasto, stati) | collaudatore | da fare |
| 8 | Revisione indipendente + correzioni | revisore + costruttore | da fare |
| 9 | README, INTEGRAZIONE, schermate, esiti | coordinatore | da fare |

## Registro
(si aggiorna a ogni fase)
- 2026-12-15 17:0x: VPS aggiornata alla v5 (commit 7fb80cd), fuori dallo spike. Scelta: alternativa A. dati.js da allineare ai testi di A (lo fa costruttore-editor).
