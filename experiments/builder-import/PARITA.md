# Parità fra builder «da zero» e corso importato

Inventario dei comandi della modalità da zero. «Prima» è il corso importato al commit 27e4d58, «Ora» dopo questo lavoro.
Valori: sì, parte (c'è con dei limiti), no.

## Intestazione e indice

| Comando (da zero) | Prima | Ora | Nel corso importato / perché no |
|---|---|---|---|
| Apri e chiudi l'indice | sì | sì | |
| Marchio e posizione (briciole) | sì | sì | |
| Importa corso | sì | sì | |
| Annulla | sì | sì | |
| Ripristina | sì | sì | |
| Tema del corso | no | sì | pulsante «Tema» |
| Modifica / Anteprima | no | sì | player vero |
| Apri e chiudi Proprietà | no | sì | aperto da 1100 px in su |
| Cambiare lezione | sì | sì | |
| Cerca una lezione | no | sì | |
| Nuova lezione | no | sì | |
| Rinomina lezione (menu, F2) | parte | sì | prima solo dal titolo nel foglio; il doppio clic sulla riga non c'è |
| Duplica lezione | no | sì | |
| Elimina lezione | no | sì | |
| Sposta lezione (menu, Alt+frecce) | no | sì | le righe della presentazione seguono |
| Trascina lezione | no | no | non fatto: ci sono menu e tastiera |
| Rinomina il corso | no | sì | Proprietà > Corso |
| Nuovo corso vuoto | no | no | un corso importato nasce dall'importazione |
| Capitoli (nuovo, rinomina, elimina, sposta) | no | no | lo schema ha solo scene, che qui sono le lezioni |
| Finestra «Scorciatoie» | no | sì | la stessa del builder: le voci sui capitoli non si applicano |

## Blocchi, libreria, testo

| Comando | Prima | Ora | Note |
|---|---|---|---|
| «+» fra i blocchi e libreria | sì | sì | |
| Comando «/» | sì | sì | |
| Barra di formattazione (grassetto, corsivo, link) | sì | sì | |
| Sposta blocco su e giù | sì | sì | |
| Duplica blocco | sì | sì | |
| Elimina blocco | sì | sì | |
| Trasforma in | no | parte | titolo, paragrafo, elenco, avviso |
| Trascina blocco | no | sì | maniglia nella barra, si lascia su un «+» |
| Aggiungi titolo, paragrafo, immagine, immagine e testo, video, avviso, elenco, separatore | sì | sì | |
| Aggiungi schede, fisarmonica, quiz | sì | sì | pagine nuove |
| Aggiungi flashcard | no | sì | pagina di carte; si cambiano i testi, non il numero delle carte |
| Modelli di lezione | no | parte | in pagine nuove in fondo alla lezione; il video del modello va aggiunto a mano |
| Aggiungi e togli voce di elenco | sì | sì | |
| Sposta voce di elenco | no | sì | |
| Aggiungi e togli voce di schede o fisarmonica | sì | sì | |
| Sposta voce di schede o fisarmonica | no | sì | |
| Duplica voce di schede o fisarmonica | no | no | non fatto: «Aggiungi voce» e riscrivere |
| Aggiungi, togli, segna risposta corretta | sì | sì | |
| Sposta e duplica risposta | no | sì | |
| Aggiungi, togli, sposta carte | no | no | la pagina di carte ha un'impaginazione fissa: si fa in Studio |

## Proprietà

| Proprietà (da zero) | Prima | Ora | Note |
|---|---|---|---|
| Titolo della lezione | sì | sì | |
| Titolo: livello | no | sì | grandezza del carattere |
| Immagine: file e testo alternativo | sì | sì | |
| Immagine: didascalia | no | no | lo schema non ha il campo |
| Immagine: proporzione | no | parte | dimensione, allineamento, intera o ritagliata; il rapporto non si sceglie |
| Immagine e testo: posizione | no | sì | |
| Video: sorgente | sì | sì | un file, non un indirizzo web |
| Video: titolo e didascalia | no | no | lo schema non ha i campi |
| Avviso: variante | no | sì | cambia il colore |
| Elenco: puntato o numerato | no | sì | |
| Schede: orientamento | no | no | lo schema non ha il campo |
| Fisarmonica: apri la prima | no | sì | «Prima voce già aperta» (anche per le schede) |
| Fisarmonica: numera, aperture multiple | no | no | lo schema non ha i campi |
| Flashcard: mescola | no | no | lo schema non ha il campo |
| Quiz: mescola | no | no | il player non mescola le risposte a scelta |
| Quiz: punti | no | sì | |
| Quiz: messaggio se giusta o sbagliata | no | sì | |
| Separatore: stile | no | parte | linea o spazio; niente puntini |

Solo nel corso importato (lo schema li ha e il player li applica): lingua, navigazione libera, in ordine o bloccata,
tornare indietro, menu, protezione video, punteggio minimo, tentativi, regola di completamento; nome, menu e sfondo
della pagina; stile e icona del pulsante; sottotitoli del video.

## Tema

| Comando | Prima | Ora | Note |
|---|---|---|---|
| Temi pronti | no | parte | Oceano, Foresta, Terracotta; «Notte» renderebbe illeggibili i riquadri chiari scritti nei blocchi |
| Colori primario, sfondo, testo | no | sì | più il colore dei riquadri |
| Colore d'accento | no | parte | segue il primario se coincidevano |
| Famiglia dei caratteri | no | sì | titoli e testo separati |
| Scala dei caratteri | no | no | le misure sono scritte nei blocchi |
| Spaziatura | no | no | le pagine sono a posizioni fisse |
| Pulsanti: stile | no | sì | pieni o a contorno |
| Pulsanti: raggio | no | no | non fatto |
| Schede, fisarmonica, animazioni | no | no | il tema dello schema non le ha e i corsi importati non hanno animazioni |
| Immagini: angoli e ombra | no | parte | sulle immagini presenti; quelle aggiunte dopo non li ereditano |
| Immagini: proporzione | no | no | è la misura del singolo blocco |
| Avvisi di contrasto | no | no | non fatto |

## Anteprima, tastiera, salvataggio

| Comando | Prima | Ora | Note |
|---|---|---|---|
| Anteprima interattiva | no | sì | il player dell'esportazione, con le modifiche non salvate |
| Computer / Smartphone | no | sì | |
| Ctrl+Z, Ctrl+Maiusc+Z, Ctrl+Y | sì | sì | |
| Alt+Su, Alt+Giù sul blocco | sì | sì | |
| Ctrl+K | no | sì | |
| Ctrl+/ | no | sì | |
| Ctrl+Alt+T | no | sì | |
| Ctrl+Alt+P | no | sì | |
| Ctrl+D | no | sì | |
| Frecce, Inizio, Fine, Invio, Esc sul blocco | no | sì | |
| Canc sul blocco | no | sì | |
| Alt+Invio (proprietà) | no | sì | |
| Doppio clic sul blocco apre le proprietà | no | no | il pannello è già aperto e segue il blocco scelto |
| Salva | sì | sì | esplicito, su disco |
| Salvataggio automatico nel browser | no | no | il corso sta su disco; chiudendo con modifiche il browser avvisa |
| Scarica e apri una copia JSON | no | no | non serve: il corso è su disco e si esporta in SCORM |
| Esporta | sì | sì | SCORM 1.2 |

In più nel corso importato: riepilogo dell'importazione; in anteprima «Da questa pagina» e «Navigazione libera» (solo lì).
