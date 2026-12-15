# ESITO prove stato (dati.js, stato.js)

- Data: 2026-12-15
- Ambiente: Node v26.14.0, comando `node --test prove/` dalla cartella `experiments/ux-articulate/`
- Eseguito: solo in Node. **Non provato nel browser**: i moduli sono scritti per `<script type="module">` (nessun import Node, verificato da un test sul sorgente), ma il caricamento reale in pagina non è stato eseguito.
- Esito: superata (29 su 29)

## Output reale

```
  80 pagine: 15 ms per 100+ modifiche
✔ dati: corso, 12 pagine in 3 capitoli, pagina 4 completa (0.645042ms)
✔ dati: id unici, immagini risolvibili, punti in percentuale (1.32975ms)
✔ dati: ogni chiamata è indipendente; scala = 80 pagine (0.323458ms)
✔ moduli senza dipendenze Node (girano nel browser) (0.190791ms)
✔ creaStato: tre parti separate, dati di partenza non toccati (0.453542ms)
✔ snapshot immutabili: lo snapshot vecchio non cambia (0.22725ms)
✔ anteprima: legge la stessa sorgente, senza copie né ricreare i dati (0.172458ms)
✔ selezionaBlocco: seleziona, deseleziona, rifiuta id sconosciuti o non blocchi (0.115541ms)
✔ impostaSessione: scheda attiva, voce aperta, flashcard, punto; valida gli id (0.103709ms)
✔ impostaAttesa: tre valori, altri rifiutati (0.090958ms)
✔ preferenze: modalità e pannelli (0.083417ms)
✔ modificaTesto: blocco, voce e campi diversi (0.280667ms)
✔ modificaTesto: errori e nessuna modifica = nessuna cronologia (0.1915ms)
✔ modificaTitoloScheda: cambia l'etichetta e conserva il testo (0.220458ms)
✔ modificaRispostaQuiz: cambia il testo, rifiuta risposte di altri quiz (0.225792ms)
✔ impostaRispostaCorretta: una sola corretta; null = avviso 'Seleziona almeno una risposta corretta' (0.44825ms)
✔ aggiungiRiga: dopo un blocco, in fondo, tipi non disponibili rifiutati (0.280166ms)
✔ spostaSu / spostaGiu: scambiano, rifiutano ai bordi (0.275917ms)
✔ duplica: copia sotto con id nuovi, contenuto identico, originale intatto (0.282542ms)
✔ rimuovi: toglie il blocco e azzera i riferimenti di sessione (0.17375ms)
✔ cambiaDispositivo: conserva contenuti, selezione e posizione, andata e ritorno (0.184833ms)
✔ annulla/ripristina: 'Il primo giorno' -> 'Il primo giorno in sede' e ritorno (0.095916ms)
✔ annulla/ripristina: più passi, e una nuova modifica svuota il ripristino (0.165209ms)
✔ annulla ripristina anche struttura e quiz; il dispositivo non è annullabile (0.151083ms)
✔ cronologia limitata a 100 snapshot (3.985667ms)
✔ sottoscrivi: notifica a ogni cambio, non su rifiuti o no-op, si può annullare l'iscrizione (0.188542ms)
✔ notifica: un ascoltatore che lancia non blocca gli altri (0.099166ms)
✔ testo triplicato, titolo di 80 caratteri, sequenza senza spazi: conservati integralmente (0.305ms)
✔ 80 pagine: stato, modifica sull'ultima, selezione, annulla e tempi ragionevoli (15.317667ms)
ℹ tests 29
ℹ suites 0
ℹ pass 29
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 79.567125
```
