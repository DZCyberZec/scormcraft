# ESITO prove stato (dati.js, stato.js)

- Data: 2026-12-15 (rieseguito dopo le correzioni della revisione: +4 test, 34 in totale)
- Ambiente: Node v26.14.0, comando `node --test prove/` dalla cartella `experiments/ux-articulate/`
- Eseguito: solo in Node. **Non provato nel browser**: i moduli sono scritti per `<script type="module">` (nessun import Node, verificato da un test sul sorgente), ma il caricamento reale in pagina non è stato eseguito.
- Esito: superata (34 su 34)

## Output reale

```
  80 pagine: 16 ms per 100+ modifiche
✔ dati: corso, 12 pagine in 3 capitoli, pagina 4 completa (0.77775ms)
✔ dati: id unici, immagini risolvibili, punti in percentuale (0.43ms)
✔ dati: ogni chiamata è indipendente; scala = 80 pagine (0.304167ms)
✔ moduli senza dipendenze Node (girano nel browser) (0.168083ms)
✔ creaStato: tre parti separate, dati di partenza non toccati (0.467209ms)
✔ snapshot immutabili: lo snapshot vecchio non cambia (0.240375ms)
✔ anteprima: legge la stessa sorgente, senza copie né ricreare i dati (0.218917ms)
✔ selezionaBlocco: seleziona, deseleziona, rifiuta id sconosciuti o non blocchi (0.129667ms)
✔ impostaSessione: scheda attiva, voce aperta, flashcard, punto; valida gli id (0.114083ms)
✔ impostaAttesa: tre valori, altri rifiutati (0.196ms)
✔ impostaAttesa: entra nella cronologia, si annulla e si ripristina; lo snapshot precedente non cambia (0.2125ms)
✔ preferenze: modalità e pannelli (0.085333ms)
✔ modificaTesto: blocco, voce e campi diversi (0.264917ms)
✔ modificaTesto: errori e nessuna modifica = nessuna cronologia (0.156208ms)
✔ modificaTitoloScheda: cambia l'etichetta e conserva il testo (0.239083ms)
✔ modificaRispostaQuiz: cambia il testo, rifiuta risposte di altri quiz (0.230416ms)
✔ impostaRispostaCorretta: una sola corretta; null = avviso 'Seleziona almeno una risposta corretta' (0.482459ms)
✔ aggiungiRiga: dopo un blocco, in fondo, tipi non disponibili rifiutati (0.288042ms)
✔ spostaSu / spostaGiu: scambiano, rifiutano ai bordi (0.271583ms)
✔ duplica: copia sotto con id nuovi, contenuto identico, originale intatto (0.3405ms)
✔ rimuovi: toglie il blocco e azzera i riferimenti di sessione (0.184666ms)
✔ cambiaDispositivo: conserva contenuti, selezione e posizione, andata e ritorno (0.214375ms)
✔ annulla/ripristina: 'Il primo giorno' -> 'Il primo giorno in sede' e ritorno (0.095083ms)
✔ annulla/ripristina: più passi, e una nuova modifica svuota il ripristino (0.16325ms)
✔ annulla ripristina anche struttura e quiz; il dispositivo non è annullabile (0.211542ms)
✔ cronologia limitata a 100 snapshot (3.773167ms)
✔ sottoscrivi: notifica a ogni cambio, non su rifiuti o no-op, si può annullare l'iscrizione (0.249667ms)
✔ notifica: un ascoltatore che lancia non blocca gli altri (0.116ms)
✔ testo triplicato, titolo di 80 caratteri, sequenza senza spazi: conservati integralmente (0.362875ms)
✔ 80 pagine: stato, modifica sull'ultima, selezione, annulla e tempi ragionevoli (16.806959ms)
✔ cambiare pagina (anche per Annulla) toglie la selezione di un blocco di un'altra pagina (0.161375ms)
✔ modificaTesto: solo campi di testo, solo se il valore attuale è una stringa (0.3115ms)
✔ creaStato: l'attesa dei contenuti passa nella sessione (0.084833ms)
✔ aggiungiRiga: senza pagina corrente rifiuta invece di lanciare (0.117916ms)
ℹ tests 34
ℹ suites 0
ℹ pass 34
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 86.651292
```
