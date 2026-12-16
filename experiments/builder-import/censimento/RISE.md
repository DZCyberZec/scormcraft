# Censimento funzionalità Articulate Rise 360

Data dello stato: 2026-12-16. Solo documentazione ufficiale Articulate; nessun accesso ad account o corsi.

## Come leggere e quanto fidarsi

- Testi riscritti; nessuna copia.
- Le pagine sono state lette con WebFetch, che restituisce un riassunto automatico: numeri, limiti e valori predefiniti vanno ricontrollati sulla fonte prima di diventare requisiti.
- Il supporto ufficiale `articulate.com/support` reindirizza a `articulatesupport.com`: è il dominio della maggior parte delle fonti.
- Tipo: "generale" = bisogno valido per qualunque strumento; "specifica Articulate" = legata all'ecosistema, con fra parentesi il bisogno generale da conservare quando c'è.
- L'assenza di una riga non prova che Rise non abbia la funzione.

## Aree non verificate

- `community.articulate.com` (knowledge base, guide, post "what's new" Q1-Q3 2026) risponde 403: non letto, non usato come fonte.
- Version history ufficiale: la pagina si ferma a fine 2025. Le novità 2026 vengono da what's new, blog Q2/Q3 e piano di accessibilità; non tutte le pagine mensili 2026 sono state lette.
- Blocco citazione (articolo vuoto) e articoli dedicati a blocco audio e blocco embed (non trovati): varianti note, opzioni fini non verificate. Idem banner, divisore, spaziatore.
- Regola con cui una lezione a blocchi (senza Continue né quiz) risulta completata.
- Calcolo del punteggio: credito parziale per scelta multipla e abbinamento, combinazione di più quiz, punteggio inviato con tracciamento a percentuale.
- Knowledge check: possibilità di ritentare e comportamento del nuovo tentativo.
- Contenuto delle istruzioni xAPI/cmi5 oltre al testo delle domande; comportamento SCORM 2004 di sequenziamento.
- Visibilità condizionata o nascondimento di singoli blocchi: non trovati nella documentazione letta.
- Guide, video interattivo, scenario, training deck, Reach 360, Review 360: coperti a livello di sintesi, non opzione per opzione. Frontline e Storyline 360 fuori perimetro.
- Dettagli di AI Avatar, impostazioni voce per modello, costi in crediti.

## Riepilogo

410 voci in 21 aree.

| Area | Contenuto | Voci |
|---|---|---|
| STR | Struttura del corso e contenitore | 19 |
| LEZ | Tipi di lezione e formati di contenuto | 18 |
| BLK | Gestione dei blocchi (comune) | 19 |
| TXT | Testo, elenchi, citazioni, evidenze | 34 |
| IMG | Immagini, gallerie e grafici | 23 |
| MED | Video, audio, sottotitoli, embed, allegati | 35 |
| INT | Interazioni | 47 |
| CUS | Blocchi custom, codice, Storyline | 14 |
| DIV | Continue, divisori, avanzamento | 10 |
| KC | Verifiche nel contenuto (knowledge check) | 9 |
| QZ | Quiz: domande | 16 |
| QS | Quiz: impostazioni, punteggio, banche | 26 |
| NAV | Navigazione e restrizioni | 15 |
| THM | Temi, brand, etichette | 15 |
| ACC | Accessibilità | 14 |
| PRE | Anteprima, versioni | 6 |
| PUB | Pubblicazione ed esportazione | 23 |
| TRK | Completamento, tracciamento, reporting | 17 |
| AI | Funzioni AI | 27 |
| COL | Collaborazione e revisione | 12 |
| TRA | Traduzione e lingue | 11 |

## STR - Struttura del corso e contenitore

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-STR-1 | Titolo del corso | Il formatore dà un titolo (massimo 100 caratteri) | corso | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course | generale |
| R-STR-2 | Descrizione del corso | Testo facoltativo mostrato in copertina sopra l'indice | corso | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course | generale |
| R-STR-3 | Autore visualizzato | Scegliere un altro autore o nasconderlo | corso | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course https://www.articulatesupport.com/article/Rise-360-Work-on-Content-with-Other-Team-Members | generale |
| R-STR-4 | Autore nascosto per singola lezione | Togliere il nome dell'autore solo da alcune lezioni, o tutti gli avatar | lezione | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-STR-5 | Pagina di copertina | Ingresso del corso con immagine, descrizione, indice e avvio | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-STR-6 | Sezioni | Intestazioni che raggruppano le lezioni nell'indice | corso | https://www.articulatesupport.com/article/Rise-360-Outline-a-Course-with-Section-Headers-and-Lesson-Titles | generale |
| R-STR-7 | Lezioni illimitate | Almeno una lezione richiesta, nessun massimo dichiarato | corso | https://www.articulatesupport.com/article/Rise-360-Outline-a-Course-with-Section-Headers-and-Lesson-Titles | generale |
| R-STR-8 | Aggiunta e inserimento | Nuove sezioni o lezioni anche fra due esistenti | corso | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course | generale |
| R-STR-9 | Riordino per trascinamento | Spostare sezioni e lezioni nell'indice | corso | https://www.articulatesupport.com/article/Rise-360-Outline-a-Course-with-Section-Headers-and-Lesson-Titles | generale |
| R-STR-10 | Rinomina ed elimina | Gestire voci dell'indice | lezione | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course | generale |
| R-STR-11 | Duplica lezione | Copia subito sotto l'originale | lezione | https://www.articulatesupport.com/article/Rise-360-Outline-a-Course-with-Section-Headers-and-Lesson-Titles | generale |
| R-STR-12 | Copia lezione in altro corso | Riuso fra corsi (finisce in fondo all'indice) | lezione | https://www.articulatesupport.com/article/Rise-360-Outline-a-Course-with-Section-Headers-and-Lesson-Titles | generale |
| R-STR-13 | Icona della lezione | Cambiare l'icona mostrata nell'indice | lezione | https://www.articulatesupport.com/article/Rise-360-Outline-a-Course-with-Section-Headers-and-Lesson-Titles | generale |
| R-STR-14 | Modelli di corso | Partire da contenuti pronti o con testi segnaposto | corso | https://www.articulatesupport.com/article/Rise-360-Build-Training-with-Content-Templates | specifica Articulate (bisogno: modelli di partenza riusabili) |
| R-STR-15 | Modelli di lezione | Aggiungere una singola lezione predefinita dalla libreria | lezione | https://www.articulatesupport.com/article/Rise-360-Build-Training-with-Content-Templates https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course | specifica Articulate (bisogno: modelli di lezione) |
| R-STR-16 | Duplica corso | Copia completa (proprietario e manager) | corso | https://www.articulatesupport.com/article/Rise-360-Use-Your-Dashboard-to-Manage-Content | generale |
| R-STR-17 | Invio di una copia | Cedere il sorgente a un altro autore come copia indipendente | corso | https://www.articulatesupport.com/article/Rise-360-Use-Your-Dashboard-to-Manage-Content https://www.articulatesupport.com/article/Rise-360-Work-on-Content-with-Other-Team-Members | specifica Articulate (bisogno: esportare e importare il sorgente) |
| R-STR-18 | Cartelle e scorciatoie | Organizzare i contenuti in cartelle, sottocartelle e segnalibri | corso | https://www.articulatesupport.com/article/Rise-360-Use-Your-Dashboard-to-Manage-Content | generale |
| R-STR-19 | Cestino | Eliminare, ripristinare o cancellare per sempre (solo proprietario) | corso | https://www.articulatesupport.com/article/Rise-360-Use-Your-Dashboard-to-Manage-Content | generale |

## LEZ - Tipi di lezione e formati di contenuto

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-LEZ-1 | Lezione a blocchi | Lezione composta impilando blocchi | lezione | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-LEZ-2 | Lezione quiz | Lezione di sola valutazione con impostazioni proprie; il tipo non è fra i blocchi | lezione | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-LEZ-3 | Riassunto generato come lezione | Lezione di sintesi del corso creata dall'AI | lezione | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | specifica Articulate (bisogno: lezione di riepilogo) |
| R-LEZ-4 | Formato corso | Percorso multi-lezione completo | corso | https://www.articulatesupport.com/article/Rise-360-Choose-Lesson-and-Block-Types | generale |
| R-LEZ-5 | Microlearning a scorrimento continuo | Contenuto breve su un solo obiettivo, pagina unica | corso | https://www.articulatesupport.com/article/Rise-360-Create-New-Microlearning | generale |
| R-LEZ-6 | Microlearning a passi | Avanzamento a step con frecce; indicatore senza numeri, numerato o spento | corso | https://www.articulatesupport.com/article/Rise-360-Create-New-Microlearning https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-LEZ-7 | Connect/Disconnect dei passi | Decidere quali blocchi stanno nello stesso passo | blocco | https://www.articulatesupport.com/article/Rise-360-Create-New-Microlearning | generale |
| R-LEZ-8 | Microlearning senza quiz | Si completa visualizzando il 100%; limite del formato | corso | https://www.articulatesupport.com/article/Rise-360-Create-New-Microlearning | specifica Articulate |
| R-LEZ-9 | Guida (procedura) | Passi numerati generati da registrazione video (max 45 min o 500 MB) con screenshot automatici | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Guide | specifica Articulate (bisogno: guida operativa passo-passo) |
| R-LEZ-10 | Blocco Step della guida | Un passo alla volta con il suo visuale | blocco | https://www.articulatesupport.com/article/Rise-360-Choose-Lesson-and-Block-Types | specifica Articulate (bisogno: procedura a passi) |
| R-LEZ-11 | Annotazioni sulle immagini della guida | Evidenziare, disegnare, forme, etichette, sfocare dati sensibili, ingrandire (le etichette non sono lette dagli screen reader) | blocco | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Guide | generale |
| R-LEZ-12 | Video interattivo | Video (max 45 min o 500 MB, con parlato) diviso in capitoli, con trascrizione e sottotitoli | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-an-Interactive-Video | generale |
| R-LEZ-13 | Checkpoint nel video | Il video si ferma per mostrare blocchi o domande, con completamento obbligatorio facoltativo | blocco | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-an-Interactive-Video | generale |
| R-LEZ-14 | Capitoli e trascrizione mostrabili | L'autore mostra o nasconde le due sezioni | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-an-Interactive-Video | generale |
| R-LEZ-15 | Scenario come formato | Simulazione a dialogo generata da prompt: brief modificabile (ruolo, personaggio, situazione, obiettivi) | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Scenario | specifica Articulate (bisogno: simulazione a dialogo) |
| R-LEZ-16 | Training deck | Presentazione a slide con modelli (titolo, indice, testo, affermazione, lista, immagine, multimedia, tabella/grafico, sequenza, team, sondaggio, checkpoint) | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Training-Deck | specifica Articulate (bisogno: slide per aula) |
| R-LEZ-17 | Note relatore e vista presentatore | Supporto a chi presenta dal vivo | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Training-Deck | generale |
| R-LEZ-18 | Sessioni live | Partecipazione del pubblico, link opzionale, nome/email richiesti, password | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Training-Deck | specifica Articulate (bisogno: interazione in aula) |

## BLK - Gestione dei blocchi (comune)

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-BLK-1 | Libreria blocchi e barra rapida | Inserire blocchi per categoria o dalla barra in basso, anche fra blocchi esistenti | blocco | https://www.articulatesupport.com/article/Rise-360-Choose-Lesson-and-Block-Types | generale |
| R-BLK-2 | Sposta su/giù | Riordinare i blocchi | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-3 | Gestione in blocco | Selezione multipla, seleziona tutto, trascinamento, eliminazione con conferma | lezione | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-4 | Duplica blocco | Copia del blocco | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-5 | Elimina e annulla | Rimuovere un blocco e recuperarlo | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-BLK-6 | Copia verso altro corso o lezione | Riuso di blocchi selezionati | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-7 | Link al singolo blocco | Copiare un collegamento che porta a quel blocco | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-BLK-8 | Cambio variante/tipo | Passare a un altro modello della stessa famiglia senza riscrivere | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks https://www.articulatesupport.com/article/Rise-360-How-to-Use-Flashcard-Blocks https://www.articulatesupport.com/article/Rise-360-How-to-Use-Chart-Blocks | generale |
| R-BLK-9 | Conversione istantanea con AI | Trasformare il blocco in un altro tipo (può cambiare testo e struttura) | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | specifica Articulate (bisogno: conversione fra tipi di blocco) |
| R-BLK-10 | Spaziatura sopra e sotto | Piccola, media, grande o personalizzata fino a 200 px, predefinita 30, legate o separate | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-11 | Sfondo del blocco | Chiaro, grigio, tema, tinta tema, scuro, nero, colore o immagine | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-12 | Colore personalizzato e contrasto | Esadecimale o selettore; contrasto auto (4.5:1), chiaro o scuro | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-13 | Sfondo immagine con velatura | Caricare, ritagliare, velatura chiara o scura con opacità | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings | generale |
| R-BLK-14 | Colori di numeri, punti, pulsanti, marcatori | Sovrascrivere il colore tema nel singolo blocco | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks | generale |
| R-BLK-15 | Larghezza del contenuto | Allargare o restringere testo e media | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks https://www.articulatesupport.com/article/Rise-360-How-to-Use-Statement-Blocks | generale |
| R-BLK-16 | Modelli di blocco | Salvare blocchi come modello (nome max 42 caratteri), rinominare, eliminare, cercare e ordinare | blocco | https://www.articulatesupport.com/article/Rise-Creating-Sharing-and-Reusing-Block-Templates | generale |
| R-BLK-17 | Modelli di blocco condivisi | Condividerli col team (piano Teams) | blocco | https://www.articulatesupport.com/article/Rise-Creating-Sharing-and-Reusing-Block-Templates | specifica Articulate (bisogno: libreria condivisa) |
| R-BLK-18 | Annulla e ripeti | Undo/redo a livello di corso o lezione (i blocchi custom hanno coda propria) | lezione | https://www.articulate.com/blog/announcing-new-articulate-features-q2-2026/ https://www.articulatesupport.com/article/Articulate-360-AI-Navigating-the-Top-Toolbar | generale |
| R-BLK-19 | Animazione di entrata dei blocchi | Attivabile o meno per tutto il corso, attiva di default | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |

## TXT - Testo, elenchi, citazioni, evidenze

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-TXT-1 | Paragrafo | Testo corrente | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-TXT-2 | Paragrafo con titolo | Titolo più testo | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-TXT-3 | Paragrafo con sottotitolo | Sottotitolo più testo | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-TXT-4 | Titolo | Solo intestazione | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-TXT-5 | Sottotitolo | Solo intestazione secondaria | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-TXT-6 | Colonne | Testo su più colonne, numero selezionabile, immagine facoltativa in cima a ciascuna | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Text-Blocks | generale |
| R-TXT-7 | Spazio dopo il titolo | Regolare la distanza fra intestazione e testo | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Text-Blocks | generale |
| R-TXT-8 | Font, dimensione, stile paragrafo | Formattazione sul testo selezionato (6-144 pt) | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-9 | Colore testo ed evidenziazione | Esadecimale, contagocce o palette tema/brand | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-10 | Grassetto, corsivo, sottolineato, barrato, apice, pedice | Enfasi | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-11 | Interlinea e spaziatura lettere | Interlinea 1-4, spaziatura da -2 a 10 | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-12 | Allineamento e rientri | Allineare e indentare | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-13 | Pulisci formattazione e incolla senza stile | Testo pulito da altre fonti | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-14 | Scorciatoie da tastiera | Formattazione rapida per l'autore | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-15 | Collegamenti | Testo o immagine verso URL, lezione o blocco | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-16 | Formule matematiche | Editor LaTeX nel testo | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-17 | Inserimento rapido | Tabelle, elenchi e formule dentro blocchi di testo | blocco | https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-TXT-18 | Livelli di intestazione | H2-H5 e testo normale, per struttura e screen reader | blocco | https://www.articulatesupport.com/article/Rise-360-Using-Heading-Levels | generale |
| R-TXT-19 | Blocco tabella | Tabella iniziale 3x5 con riga di intestazione nel colore tema | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course | generale |
| R-TXT-20 | Righe e colonne | Inserire, eliminare, ridimensionare trascinando i bordi, Tab per nuova riga | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course | generale |
| R-TXT-21 | Unisci e dividi celle | Layout tabellari complessi | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course | generale |
| R-TXT-22 | Intestazione ombreggiata, righe alternate, bordi | Stile tabella (tratteggio, bordi spessi, evidenza rossa) | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course | generale |
| R-TXT-23 | Sfondo cella e allineamento | Colore e allineamento orizzontale/verticale per cella | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course | generale |
| R-TXT-24 | Padding celle e larghezza tabella | Tre opzioni ciascuno | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Text-Blocks https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course | generale |
| R-TXT-25 | Limiti della tabella | Niente immagini, niente calcoli, copia di una sola cella, non convertibile | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course | specifica Articulate |
| R-TXT-26 | Elenco numerato | Numeri modificabili | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks | generale |
| R-TXT-27 | Elenco puntato | Voci con punto e spaziatura regolabile | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks | generale |
| R-TXT-28 | Elenco con caselle | Il corsista spunta le voci | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks | generale |
| R-TXT-29 | Affermazione A-D | Quattro stili per dare risalto a una frase, con divisore regolabile | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types https://www.articulatesupport.com/article/Rise-360-How-to-Use-Statement-Blocks | specifica Articulate (bisogno: frase in evidenza) |
| R-TXT-30 | Nota | Riquadro di avviso con icona (anche SVG propria), colore, raggio, dimensione, icona on/off | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Statement-Blocks | generale |
| R-TXT-31 | Citazione A-D | Quattro stili di citazione | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | specifica Articulate (bisogno: citazione con autore) |
| R-TXT-32 | Citazione su immagine | Citazione sovrapposta a una foto | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-TXT-33 | Carosello di citazioni | Più citazioni scorrevoli; bordi rimovibili | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-TXT-34 | Frammento di codice | Mostrare codice come solo testo | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |

## IMG - Immagini, gallerie e grafici

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-IMG-1 | Immagine centrata | Immagine nella colonna di lettura | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-IMG-2 | Immagine a tutta larghezza | Immagine estesa | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-IMG-3 | Banner | Immagine a fascia | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |
| R-IMG-4 | Immagine e testo | Posizione e dimensione dell'immagine accanto al testo | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks | generale |
| R-IMG-5 | Testo su immagine | Testo sovrapposto con opacità e colore regolabili | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks | generale |
| R-IMG-6 | Zoom al clic | Attivare o disattivare l'ingrandimento | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks https://www.articulatesupport.com/article/Rise-360-How-to-Use-Gallery-Blocks https://www.articulatesupport.com/article/Rise-How-to-Add-Alternative-Text-to-Images | generale |
| R-IMG-7 | Angoli arrotondati | Raggio dell'immagine (non a schermo intero) | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks | generale |
| R-IMG-8 | Carica, sostituisci, rimuovi | Gestione del file | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks | generale |
| R-IMG-9 | Ritaglio | Ritagliare l'immagine | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks | generale |
| R-IMG-10 | Ottimizzata o originale | Compressione automatica oppure conservazione qualità; immagini non ritagliate reversibili | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks | generale |
| R-IMG-11 | Limite dimensione immagine | 5 MB dichiarati nell'articolo sul blocco immagine | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks | specifica Articulate |
| R-IMG-12 | Libreria stock | Foto e illustrazioni dalla Content Library 360 | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media | specifica Articulate (bisogno: libreria di immagini libere) |
| R-IMG-13 | Testo alternativo | Descrizione per screen reader | blocco | https://www.articulatesupport.com/article/Rise-How-to-Add-Alternative-Text-to-Images | generale |
| R-IMG-14 | Immagine decorativa | Alt vuoto: ignorata dagli screen reader (predefinito) | blocco | https://www.articulatesupport.com/article/Rise-How-to-Add-Alternative-Text-to-Images | generale |
| R-IMG-15 | Carosello di immagini | Immagini a scorrimento, con didascalie | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Gallery-Blocks https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-IMG-16 | Griglia di immagini | Due, tre o quattro colonne | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types https://www.articulatesupport.com/article/Rise-360-Choose-Lesson-and-Block-Types | generale |
| R-IMG-17 | Cambio modello galleria senza perdita | Con meno spazi le immagini in più restano conservate | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Gallery-Blocks | generale |
| R-IMG-18 | Didascalie dentro accordion e tab | Didascalia per le immagini interne | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Tabs-Blocks | generale |
| R-IMG-19 | Grafico a barre | Confronto valori | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Chart-Blocks | generale |
| R-IMG-20 | Grafico a linee | Andamento; tipo di linea regolabile | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Chart-Blocks | generale |
| R-IMG-21 | Grafico a torta | Quote; colore per fetta, valori negativi ignorati | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Chart-Blocks | generale |
| R-IMG-22 | Dati del grafico | Fino a 12 voci, etichette max 30 caratteri, riordino, titolo, percentuali | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Chart-Blocks | generale |
| R-IMG-23 | Accessibilità dei grafici | L'articolo consiglia un'alternativa tabellare; il piano accessibilità dichiara supporto tastiera da agosto 2025 (fonti discordi) | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Chart-Blocks https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |

## MED - Video, audio, sottotitoli, embed, allegati

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-MED-1 | Video caricato | Blocco video con file proprio (fino a 5 GB) | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons | generale |
| R-MED-2 | Video dentro altri blocchi | Video in tab, processo, timeline e custom | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons | generale |
| R-MED-3 | Compressione e requisiti video | 16:9, max 1920x1080, bitrate 10 Mbps; altrimenti conversione MP4 H.264/AAC | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons | generale |
| R-MED-4 | Conserva qualità originale | Niente ricompressione | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons | generale |
| R-MED-5 | Larghezza, spaziatura, angoli del video | Aspetto del player | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons | generale |
| R-MED-6 | Miniatura | Immagine di anteprima da fotogramma, file o AI | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons | generale |
| R-MED-7 | Blocco dell'avanzamento video | Il corsista non può saltare avanti | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons | generale |
| R-MED-8 | Velocità di riproduzione | Il corsista la regola; l'autore può togliere il comando per tutto il corso | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-MED-9 | Picture-in-picture | Il video può uscire dalla pagina | blocco | https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-MED-10 | Niente download del video | Il player non offre lo scarico | blocco | https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | specifica Articulate |
| R-MED-11 | Ripresa della posizione | Audio e video ripartono dal punto lasciato cambiando lezione | lezione | https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-MED-12 | Avatar video AI | Presentatore sintetico da testo (consuma crediti) | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons https://www.articulate.com/blog/new-articulate-features-and-updates-q3-2026/ | specifica Articulate (bisogno: video con voce senza riprese) |
| R-MED-13 | Sottotitoli automatici | Generati di default al caricamento (MP4, MOV, AVI) | blocco | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-generated-Captions | generale |
| R-MED-14 | File VTT propri | Uno per lingua, senza limite di lingue, UTF-8, grassetto/corsivo/sottolineato/voce | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Add-Closed-Captioning-to-a-Video | generale |
| R-MED-15 | Editor dei sottotitoli | Modificare testo, dividere, unire, aggiungere righe, undo, anteprima | blocco | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-generated-Captions | generale |
| R-MED-16 | Tempi dei sottotitoli | Allungare o accorciare i cue sulla timeline (non spostarli trascinando) | blocco | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-generated-Captions | generale |
| R-MED-17 | Scarica o elimina sottotitoli | Export VTT | blocco | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-generated-Captions | generale |
| R-MED-18 | Sottotitoli on/off per il corsista | Attivabili; aspetto non personalizzabile | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-conformance-report-vpat/ | generale |
| R-MED-19 | Niente audiodescrizione nel player | Manca un controllo separato (limite dichiarato) | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-conformance-report-vpat/ | generale |
| R-MED-20 | Audio caricato | File audio (fino a 5 GB) | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media | generale |
| R-MED-21 | Audio registrato nel browser | Registrare narrazione | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media https://www.articulate.com/360/rise/all/ | generale |
| R-MED-22 | Audio dentro altri blocchi | Audio su testo, elenchi, affermazioni, immagini, interazioni, quiz | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Text-Blocks https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-MED-23 | Posizione dell'audio | Spostare il player rispetto al contenuto (non su titoli/sottotitoli) | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Text-Blocks | generale |
| R-MED-24 | Blocco avanzamento audio | Impedire di saltare avanti | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media | generale |
| R-MED-25 | Volume e muto | Controllo del corsista | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-MED-26 | Trascrizione audio | Automatica, modificabile a mano, mostrabile o nascosta | blocco | https://www.articulatesupport.com/article/Creating-AI-Generated-Text-to-Speech-Narrations https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-MED-27 | Narrazione con voce sintetica | Voci preferite, proprie di Articulate o della comunità, con anteprima; script max 5000 caratteri | blocco | https://www.articulatesupport.com/article/Creating-AI-Generated-Text-to-Speech-Narrations | specifica Articulate (bisogno: sintesi vocale) |
| R-MED-28 | Regolazione della voce | Stabilità, velocità, somiglianza, enfasi, tag di recitazione e pause secondo il modello | blocco | https://www.articulatesupport.com/article/AI-Assistant-Producing-Highly-Realistic-Audio | specifica Articulate (bisogno: sintesi vocale regolabile) |
| R-MED-29 | Velocità dell'audio sintetico | Il corsista la cambia, non può scaricare | blocco | https://www.articulatesupport.com/article/Creating-AI-Generated-Text-to-Speech-Narrations | generale |
| R-MED-30 | Effetti sonori AI | Da descrizione (max 450 caratteri, fino a 22 s) | blocco | https://www.articulatesupport.com/article/AI-Assistant-Producing-Highly-Realistic-Audio | specifica Articulate |
| R-MED-31 | Contenuto web incorporato | Video o documenti esterni via link o codice (oltre 400 fornitori) | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media https://www.articulate.com/360/rise/all/ | generale |
| R-MED-32 | Requisito HTTPS per embed | Contenuti non sicuri restano vuoti | blocco | https://www.articulatesupport.com/article/Rise-Embedded-Content-Is-Missing-or-Blank | generale |
| R-MED-33 | Embed senza pausa automatica | I video incorporati continuano se si lascia il contenuto | blocco | https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media | generale |
| R-MED-34 | Allegato scaricabile | Qualsiasi file fino a 5 GB | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Attachment-Blocks | generale |
| R-MED-35 | Nome visibile e di scarico | Rinominare l'allegato | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Attachment-Blocks | generale |

## INT - Interazioni

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-INT-1 | Accordion | Voci apribili con titolo, testo e media; numero illimitato | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Tabs-Blocks | generale |
| R-INT-2 | Comportamento dell'accordion | Regolare il modo di apertura delle voci | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Tabs-Blocks https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-INT-3 | Tab | Schede affiancate; scambiabile con accordion | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Tabs-Blocks | generale |
| R-INT-4 | Contenuto di accordion e tab | Immagine o embed, ritaglio, alt, audio, zoom disattivabile, riquadro bianco | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Tabs-Blocks | generale |
| R-INT-5 | Grafico con marcatori | Punti cliccabili su un'immagine | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Labeled-Graphic-Blocks | generale |
| R-INT-6 | Immagine del grafico | Sostituire, ritagliare, alt, larghezza 760/1100/piena, angoli | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Labeled-Graphic-Blocks | generale |
| R-INT-7 | Gestione dei marcatori | Aggiungere con un clic, trascinare, riordinare, eliminare | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Labeled-Graphic-Blocks | generale |
| R-INT-8 | Stile e colore dei marcatori | Numeri, icone e colore esadecimale | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Labeled-Graphic-Blocks | generale |
| R-INT-9 | Contenuto del marcatore | Titolo, descrizione, immagine/video/embed, audio | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Labeled-Graphic-Blocks | generale |
| R-INT-10 | Processo | Passi in sequenza sfogliabili | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Process-Blocks | generale |
| R-INT-11 | Introduzione e sintesi del processo | Schede iniziale e finale modificabili o nascondibili | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Process-Blocks | generale |
| R-INT-12 | Passi del processo | Aggiungere, riordinare (rinumerazione), eliminare, media allineato e audio | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Process-Blocks | generale |
| R-INT-13 | Etichetta del passo | Attivarla, disattivarla o rinominarla | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Process-Blocks | generale |
| R-INT-14 | Timeline | Eventi con data, titolo, descrizione | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Timeline-Blocks | generale |
| R-INT-15 | Eventi della timeline | Aggiungere, riordinare, eliminare; media allineabile e audio | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Timeline-Blocks | generale |
| R-INT-16 | Scenario ramificato | Scene con personaggio fotografico e sfondo | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-17 | Gestione delle scene | Aggiungere, duplicare, riordinare, comprimere, eliminare; titolo solo per l'autore | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-18 | Dialogo con risposte | Fino a tre risposte, ciascuna con posa e feedback | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-19 | Destinazione della risposta | Contenuto successivo, altra scena, fine scenario o nuovo tentativo | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-20 | Passaggio di solo testo | Battuta con un solo seguito, anche senza personaggio | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-21 | Sfondo e personaggio | Sfondo proprio o di libreria, sfocatura disattivabile, personaggio nascondibile | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-22 | Fine scenario e ricomincia | Messaggio finale e ripartenza | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-23 | Descrizioni di scena | Testo per screen reader | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-24 | Anteprima dello scenario | Dall'inizio o dal punto corrente | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks | generale |
| R-INT-25 | Attività di smistamento | Trascinare voci di testo in categorie | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Sorting-Activity-Blocks | generale |
| R-INT-26 | Limiti dello smistamento | Max 4 categorie, 80 voci per categoria, 80 caratteri, niente immagini | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Sorting-Activity-Blocks | specifica Articulate |
| R-INT-27 | Inserimento multiplo | Incollare un elenco per creare più voci | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Sorting-Activity-Blocks | generale |
| R-INT-28 | Feedback dello smistamento | Esito immediato e conteggio dei corretti al primo colpo; non valutato | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Sorting-Activity-Blocks | generale |
| R-INT-29 | Smistamento da tastiera e clic | Alternative al trascinamento e annunci per screen reader | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Sorting-Activity-Blocks | generale |
| R-INT-30 | Flashcard a griglia | Carte affiancate da girare | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Flashcard-Blocks | generale |
| R-INT-31 | Flashcard a pila | Carte una alla volta | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Flashcard-Blocks | generale |
| R-INT-32 | Fronte e retro | Testo, immagine centrata o a carta intera, alt, audio | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Flashcard-Blocks | generale |
| R-INT-33 | Gestione delle carte | Aggiungere, eliminare, riordinare | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Flashcard-Blocks | generale |
| R-INT-34 | Dimensione e suggerimento di rotazione | Autodimensionamento disattivabile, misura manuale, suggerimento nascondibile | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Flashcard-Blocks | generale |
| R-INT-35 | Pulsante singolo | Pulsante con titolo e descrizione | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks | generale |
| R-INT-36 | Pila di pulsanti | Più pulsanti con spaziatura regolabile (utile per bivi) | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks | generale |
| R-INT-37 | Destinazione: pagina web o URL relativo | Apre una nuova scheda | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks | generale |
| R-INT-38 | Destinazione: email | Bozza verso uno o più indirizzi con nome del corso in oggetto | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks | generale |
| R-INT-39 | Destinazione: altra lezione | Salto interno, base per diramazioni | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks | generale |
| R-INT-40 | Destinazione: esci dal corso | Solo su LMS | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks | generale |
| R-INT-41 | Aspetto del pulsante | Colore, contrasto, allineamento, angoli, larghezza, descrizione nascondibile | blocco | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks | generale |
| R-INT-42 | Sondaggio: scala lineare | Voto su 2-10 punti | domanda | https://www.articulatesupport.com/article/Rise-360-Using-Survey-Blocks-Beta | generale |
| R-INT-43 | Sondaggio: sentiment | Da 2 a 5 livelli | domanda | https://www.articulatesupport.com/article/Rise-360-Using-Survey-Blocks-Beta | generale |
| R-INT-44 | Sondaggio: scelta singola o multipla | Opinioni da elenco | domanda | https://www.articulatesupport.com/article/Rise-360-Using-Survey-Blocks-Beta | generale |
| R-INT-45 | Sondaggio: risposta breve o lunga | Testo libero fino a 300 o 5000 caratteri | domanda | https://www.articulatesupport.com/article/Rise-360-Using-Survey-Blocks-Beta | generale |
| R-INT-46 | Sondaggio obbligatorio | Per domanda; blocca il completamento | domanda | https://www.articulatesupport.com/article/Rise-360-Using-Survey-Blocks-Beta | generale |
| R-INT-47 | Sondaggio anonimo | Anonime le domande chiuse; testo libero può avere il nome con guestbook, LMS può includere l'ID | blocco | https://www.articulatesupport.com/article/Rise-360-Using-Survey-Blocks-Beta | generale |

## CUS - Blocchi custom, codice, Storyline

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-CUS-1 | Blocco codice scritto a mano | HTML, CSS, JavaScript con anteprima in tempo reale | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Code-Block | generale |
| R-CUS-2 | Blocco da progetto ZIP | index.html in radice, max 5 GB | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Code-Block | generale |
| R-CUS-3 | Segnale di completamento dal codice | Il codice invia un messaggio e Continue lo riconosce | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Code-Block | generale |
| R-CUS-4 | Aspetto del blocco codice | Sfondo, spaziatura, larghezza, altezza massima | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Code-Block | generale |
| R-CUS-5 | Limiti del blocco codice | Solo risorse proprie, non traducibile, non visibile in anteprima locale del pacchetto, resa PDF parziale | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Code-Block | specifica Articulate |
| R-CUS-6 | Editor blocco custom | Testo, forme, linee, immagini, audio, video, elementi AI, contenitori | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Custom-Blocks | generale |
| R-CUS-7 | Layout responsive o fisso | Adattivo oppure a dimensioni stabilite | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Custom-Blocks | generale |
| R-CUS-8 | Trigger al clic | Mostrare, nascondere o alternare oggetti (nessuna animazione) | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Custom-Blocks | generale |
| R-CUS-9 | Ordine del focus e alt nei custom | Accessibilità degli oggetti | blocco | https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-CUS-10 | Modelli custom predefiniti | 13 categorie (es. conversazioni, confronti, diagrammi, persona, testimonianze) | blocco | https://www.articulatesupport.com/article/Rise-360-Prebuilt-Custom-Block-Templates | specifica Articulate (bisogno: modelli pronti) |
| R-CUS-11 | Blocco Storyline | Inserire un'interazione Storyline pubblicata su Review 360 e sostituirla | blocco | https://www.articulatesupport.com/article/Rise-Use-Storyline-Blocks-to-Embed-Storyline-360-Courses | specifica Articulate (bisogno: interazione autonoma da strumento esterno) |
| R-CUS-12 | Larghezza e stile Storyline | Piccola, media, piena; spaziatura e angoli | blocco | https://www.articulatesupport.com/article/Rise-Use-Storyline-Blocks-to-Embed-Storyline-360-Courses | specifica Articulate |
| R-CUS-13 | Completamento e tracciamento Storyline | Obbligo via Continue o tracciamento del corso su trigger, risultato quiz o slide viste | blocco | https://www.articulatesupport.com/article/Rise-Use-Storyline-Blocks-to-Embed-Storyline-360-Courses https://www.articulatesupport.com/article/Rise-How-to-Track-Course-Completion-with-a-Storyline-Block | specifica Articulate (bisogno: completamento da un'attività incorporata) |
| R-CUS-14 | Ripresa Storyline | L'attività riparte sempre da capo | blocco | https://www.articulatesupport.com/article/Rise-Use-Storyline-Blocks-to-Embed-Storyline-360-Courses | specifica Articulate |

## DIV - Continue, divisori, avanzamento

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-DIV-1 | Blocco Continue senza requisiti | Rivela il seguito al clic | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Continue-Blocks | generale |
| R-DIV-2 | Continue: completare il blocco sopra | Obbligo sull'interazione immediatamente precedente | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Continue-Blocks | generale |
| R-DIV-3 | Continue: completare tutto sopra | Obbligo su tutte le interazioni fino al Continue precedente | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Continue-Blocks | generale |
| R-DIV-4 | Etichetta e suggerimento del Continue | Testo del pulsante e messaggio di aiuto | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Continue-Blocks | generale |
| R-DIV-5 | Stile del Continue | Colore, contrasto, larghezza, angoli | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Continue-Blocks | generale |
| R-DIV-6 | Blocchi che si possono rendere obbligatori | Carosello, checklist, audio, video, accordion, tab, grafico, processo, smistamento, flashcard, Storyline, verifica, scenario; non pulsanti né allegati (timeline non citata) | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Continue-Blocks | generale |
| R-DIV-7 | Continue in fondo alla lezione | Porta alla lezione successiva | lezione | https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-DIV-8 | Divisore | Linea di separazione con colore | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types https://www.articulatesupport.com/article/Rise-360-How-to-Use-Divider-Blocks | generale |
| R-DIV-9 | Divisore numerato | Numerazione progressiva azzerabile | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Use-Divider-Blocks | generale |
| R-DIV-10 | Spaziatore | Spazio vuoto | blocco | https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types | generale |

## KC - Verifiche nel contenuto (knowledge check)

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-KC-1 | Scelta singola | Verifica non valutata dentro la lezione | domanda | https://www.articulatesupport.com/article/Rise-How-to-Use-Knowledge-Check-Blocks https://www.articulatesupport.com/article/Rise-360-Choose-Lesson-and-Block-Types | generale |
| R-KC-2 | Scelta multipla | Più risposte corrette | domanda | https://www.articulatesupport.com/article/Rise-How-to-Use-Knowledge-Check-Blocks | generale |
| R-KC-3 | Completamento testo | Il corsista scrive la risposta | domanda | https://www.articulatesupport.com/article/Rise-How-to-Use-Knowledge-Check-Blocks | generale |
| R-KC-4 | Abbinamento | Coppie da trascinare | domanda | https://www.articulatesupport.com/article/Rise-How-to-Use-Knowledge-Check-Blocks | generale |
| R-KC-5 | Domanda pescata dalla banca | Una domanda casuale o una specifica fissa | blocco | https://www.articulatesupport.com/article/Rise-360-Use-Question-Banks-to-Create-Knowledge-Checks-and-Quizzes | generale |
| R-KC-6 | Feedback del knowledge check | Unico, corretto/errato o per singola scelta | domanda | https://www.articulatesupport.com/article/Rise-How-to-Use-Knowledge-Check-Blocks | generale |
| R-KC-7 | Senza punteggio né impostazioni quiz | Serve solo da allenamento | blocco | https://www.articulatesupport.com/article/Rise-360-Choose-Lesson-and-Block-Types | generale |
| R-KC-8 | Audio nelle domande | Audio in verifiche, quiz e banche | domanda | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-KC-9 | Analisi dei knowledge check | Superati al primo colpo, dopo più tentativi, non superati, non tentati; segnalazione oltre 20% | domanda | https://www.articulatesupport.com/article/Using-the-Analytics-Dashboard | specifica Articulate (bisogno: statistiche per domanda) |

## QZ - Quiz: domande

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-QZ-1 | Domanda a scelta singola | Almeno due opzioni, una corretta, nessun massimo dichiarato | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-2 | Domanda a scelta multipla | Almeno due opzioni, più corrette | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-3 | Cambio fra scelta singola e multipla | Senza ricreare la domanda | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-4 | Completamento testo | Fino a 10 risposte accettate | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-5 | Maiuscole significative | Opzione per risposta esatta | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-6 | Abbinamento | Fino a 10 coppie di solo testo | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-7 | Mescolamento dell'abbinamento | La colonna trascinabile è sempre mescolata, l'altra resta nell'ordine inserito | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-8 | Riordino opzioni | L'autore trascina le risposte | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-9 | Inserimento di più opzioni | Incollare un elenco | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-10 | Media nella domanda | Immagine (anche libreria), video o contenuto incorporato | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-11 | Feedback unico | Stesso messaggio per esito giusto o sbagliato | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-12 | Feedback corretto/errato | Due messaggi distinti | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-13 | Feedback per scelta | Messaggio per ogni opzione (documentato per la scelta singola) | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-14 | Formattazione del testo nel quiz | Grassetto, corsivo, collegamenti | domanda | https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-QZ-15 | Duplica, elimina, salva in banca | Gestione della domanda | domanda | https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons | generale |
| R-QZ-16 | Nessun peso per domanda | Il dato inviato all'LMS ha sempre peso 1; non risultano punti configurabili | domanda | https://www.articulatesupport.com/article/Rise-Quiz-Data-Sent-to-an-LMS | generale |

## QS - Quiz: impostazioni, punteggio, banche

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-QS-1 | Punteggio di superamento | Percentuale, predefinita 80 | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-2 | Tentativi | Illimitati di default o numero limitato | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-3 | Superamento obbligatorio | Blocca l'avanzamento; finiti i tentativi il corso non si completa | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-4 | Salta avanti se superato | Test d'ingresso: destinazione scelta, contenuto saltato segnato completo | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings https://www.articulate.com/blog/announcing-new-articulate-features-q2-2026/ | generale |
| R-QS-5 | Salto facoltativo ed etichetta | Il corsista decide se saltare; testo del pulsante modificabile | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-6 | Ordine casuale delle domande | Mescola le domande | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-7 | Risposte mescolate | Mescola le opzioni | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-8 | Mostra tutte le risposte | Soluzioni e feedback dopo l'invio | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-9 | Mostra solo le scelte | Feedback sulle scelte fatte senza svelare le corrette | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-10 | Nascondi le risposte | Nessuna soluzione | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-11 | Timer | Spento di default; durata (10 min) sull'intero quiz | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-12 | Visualizzazione del timer | Tempo residuo, trascorso o trascorso/totale; nascondibile dal corsista | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-13 | Invio automatico a tempo scaduto | Senza risposta = errata; il timer si azzera a ogni tentativo | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-14 | Stile del pulsante finale | Lezione successiva oppure Continue | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-QS-15 | Escludi il quiz dal conteggio lezioni | Non appare nella numerazione | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-16 | Colori corretto/errato | Personalizzabili per il singolo quiz | lezione | https://www.articulatesupport.com/article/Rise-Quiz-Settings | generale |
| R-QS-17 | Ripresa del quiz | Il corsista riprende dopo aver cambiato lezione | lezione | https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-QS-18 | Quiz non marcabile come completo | Va svolto | lezione | https://www.articulatesupport.com/article/Rise-Allow-Learners-to-Mark-Lessons-Complete | generale |
| R-QS-19 | Banca domande | Creazione, cartelle e sottocartelle, duplica, sposta, rinomina, cestino | corso | https://www.articulatesupport.com/article/Rise-360-Create-and-Manage-Question-Banks | generale |
| R-QS-20 | Modifica e anteprima in banca | Aggiungere domande, cambiare tipo, media, audio, anteprima | domanda | https://www.articulatesupport.com/article/Rise-360-Create-and-Manage-Question-Banks | generale |
| R-QS-21 | Condivisione della banca | Spazio team con ruoli proprietario, manager, editor, lettore; presa di controllo | corso | https://www.articulatesupport.com/article/Rise-360-Create-and-Manage-Question-Banks | specifica Articulate (bisogno: banca condivisa fra autori) |
| R-QS-22 | Estrazione casuale nel quiz | Numero di domande da pescare (tutte = ordine casuale) | lezione | https://www.articulatesupport.com/article/Rise-360-Use-Question-Banks-to-Create-Knowledge-Checks-and-Quizzes | generale |
| R-QS-23 | Domande specifiche dalla banca | Diventano domande modificabili nel quiz | lezione | https://www.articulatesupport.com/article/Rise-360-Use-Question-Banks-to-Create-Knowledge-Checks-and-Quizzes | generale |
| R-QS-24 | Escludi domanda dall'estrazione | Togliere singole domande dal pool | domanda | https://www.articulatesupport.com/article/Rise-360-Use-Question-Banks-to-Create-Knowledge-Checks-and-Quizzes | generale |
| R-QS-25 | Aggiorna estrazione | Riallineare dopo modifiche alla banca | lezione | https://www.articulatesupport.com/article/Rise-360-Use-Question-Banks-to-Create-Knowledge-Checks-and-Quizzes | generale |
| R-QS-26 | Più estrazioni e domande fisse | L'estrazione si inserisce come una domanda del quiz | lezione | https://www.articulatesupport.com/article/Rise-360-Use-Question-Banks-to-Create-Knowledge-Checks-and-Quizzes | generale |

## NAV - Navigazione e restrizioni

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-NAV-1 | Menu a barra laterale | Indice sempre disponibile (predefinito) | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-NAV-2 | Menu compatto | Scheda ridotta in basso a sinistra | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | specifica Articulate (bisogno: menu a scelta) |
| R-NAV-3 | Menu a sovrapposizione | Scheda grande in cima al corso | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | specifica Articulate (bisogno: menu a scelta) |
| R-NAV-4 | Navigazione disattivata | Si parte solo dalla copertina; niente indice né ricerca | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-5 | Sidebar aperta all'inizio | Scelta di apertura predefinita | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-6 | Sezioni espanse o chiuse | Stato iniziale delle sezioni | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-7 | Navigazione vincolata | Lezioni solo in ordine; disattiva ricerca e marcatura manuale | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-8 | Ricerca nel corso | Campo di ricerca disattivabile | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-9 | Segna lezione come completata | Il corsista salta ciò che conosce (spento di default) | corso | https://www.articulatesupport.com/article/Rise-Allow-Learners-to-Mark-Lessons-Complete https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-10 | Pulsanti precedente/successivo | A tutta larghezza, flottanti o assenti; chiaro, scuro o tema | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-11 | Etichetta "lezione N di M" | Disattivabile | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation | generale |
| R-NAV-12 | Intestazioni di lezione | Nascondibili (con conteggio, titolo, avatar), più layout anche con immagine, altezza | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-NAV-13 | Pulsante Inizia/Riprendi | Attivabile in copertina | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-NAV-14 | Diramazioni | Pulsanti verso lezioni, niente precedente/successivo, scenari | corso | https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation https://www.articulate.com/360/rise/all/ | generale |
| R-NAV-15 | Uscita dal corso | Pulsante o link per tornare all'LMS | corso | https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |

## THM - Temi, brand, etichette

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-THM-1 | Brand | Logo, colore primario, colori aggiuntivi, font; uno predefinito; duplicabile; gestione agli admin | corso | https://www.articulatesupport.com/article/Using-Brands-to-Style-Your-Content | generale |
| R-THM-2 | Stile di layout | Preimposta copertina, menu e intestazioni | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-THM-3 | Layout di copertina | Scelta fra disposizioni | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-THM-4 | Immagine di copertina | Caricata, generata o di libreria; ritaglio, velatura con opacità, alt | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-THM-5 | Logo | Caricato, generato o di libreria; ritaglio quadrato o libero; S, M, L | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-THM-6 | Colore tema | Suggerito, esadecimale, palette o contagocce | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-THM-7 | Contrasto | Automatico 4.5:1, chiaro o scuro | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-THM-8 | Colore di accento in copertina | Riga sotto titolo e autore | corso | https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course | generale |
| R-THM-9 | Coppie di font | Titoli e testo consigliati o combinati a mano | corso | https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme | generale |
| R-THM-10 | Font personalizzati | Caricare file propri | corso | https://www.articulate.com/360/rise/all/ https://www.articulatesupport.com/article/Using-Brands-to-Style-Your-Content | generale |
| R-THM-11 | Etichette dell'interfaccia | Cambiare i testi di pulsanti e messaggi, con ripristino | corso | https://www.articulatesupport.com/article/Rise-360-Edit-Text-Labels | generale |
| R-THM-12 | Lingua delle etichette | Set pronti che localizzano anche il player video | corso | https://www.articulatesupport.com/article/Rise-360-Edit-Text-Labels | generale |
| R-THM-13 | Etichette per screen reader | Gruppo separato (globali, navigazione, player, blocchi) | corso | https://www.articulatesupport.com/article/Rise-360-Edit-Text-Labels | generale |
| R-THM-14 | Set di etichette | Creare, rinominare, eliminare senza toccare altri corsi | corso | https://www.articulatesupport.com/article/Rise-360-Edit-Text-Labels | generale |
| R-THM-15 | Export/import etichette | XLIFF 1.2 | corso | https://www.articulatesupport.com/article/Rise-360-Edit-Text-Labels | generale |

## ACC - Accessibilità

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-ACC-1 | Conformità dichiarata | Rapporto VPAT del 9/9/2026 su WCAG 2.0-2.2, Section 508, EN 301 549, con eccezioni | corso | https://www.articulate.com/about/accessibility/rise-360-accessibility-conformance-report-vpat/ | generale |
| R-ACC-2 | Screen reader | JAWS, NVDA, Narrator, VoiceOver, TalkBack | corso | https://www.articulatesupport.com/article/Rise-360-How-to-Design-an-Accessible-Course | generale |
| R-ACC-3 | Tastiera: Tab, frecce, Invio, Spazio, Esc | Navigazione completa, con limiti dichiarati per caroselli, processo, trascinamento e grafici | corso | https://www.articulatesupport.com/article/Rise-Keyboard-Accessible-Navigation | generale |
| R-ACC-4 | Saltare la sidebar | Andare al contenuto | corso | https://www.articulatesupport.com/article/Rise-360-How-to-Design-an-Accessible-Course https://www.articulatesupport.com/article/Rise-Keyboard-Accessible-Navigation | generale |
| R-ACC-5 | Lingua del corso | Impostata dalle etichette, guida la pronuncia | corso | https://www.articulatesupport.com/article/Rise-360-How-to-Design-an-Accessible-Course | generale |
| R-ACC-6 | Lingua di singoli passaggi | Non supportata (una lingua per lezione) | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-conformance-report-vpat/ | generale |
| R-ACC-7 | Istruzioni nelle interazioni | Testi guida integrati | blocco | https://www.articulatesupport.com/article/Rise-360-How-to-Design-an-Accessible-Course | generale |
| R-ACC-8 | Livelli di intestazione su tutti i blocchi | Struttura per tecnologie assistive | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ https://www.articulatesupport.com/article/Rise-How-to-Use-Process-Blocks | generale |
| R-ACC-9 | Riduzione del movimento | Le interazioni non la rispettano (lacuna pianificata); marcatori pulsanti non disattivabili | corso | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-ACC-10 | Zoom e immagini senza alt | Con zoom attivo possono essere annunciate come file; consigliato spegnere lo zoom | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ https://www.articulatesupport.com/article/Rise-How-to-Add-Alternative-Text-to-Images | generale |
| R-ACC-11 | Scenario su schermi stretti | Lacuna dichiarata di reflow | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-ACC-12 | Tabelle senza didascalia programmatica | Lacuna dichiarata | blocco | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-ACC-13 | PDF non taggato | Lacuna dichiarata | corso | https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/ | generale |
| R-ACC-14 | Controlli a carico dell'autore | Alt, sottotitoli, trascrizioni, contrasto dei colori propri, niente lampeggi | corso | https://www.articulatesupport.com/article/Rise-360-How-to-Design-an-Accessible-Course | generale |

## PRE - Anteprima, versioni

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-PRE-1 | Anteprima corso o lezione | Provare dall'editor e tornare | lezione | https://www.articulatesupport.com/article/Rise-360-Preview-Content | generale |
| R-PRE-2 | Anteprima per dispositivo | Desktop, tablet, telefono | corso | https://www.articulatesupport.com/article/Rise-360-Preview-Content | generale |
| R-PRE-3 | Design responsive automatico | Lo stesso contenuto si adatta agli schermi | corso | https://www.articulate.com/360/rise/all/ | generale |
| R-PRE-4 | Link di anteprima | La pagina funzioni cita un link condivisibile, con password facoltativa | corso | https://www.articulate.com/360/rise/all/ | generale |
| R-PRE-5 | Istantanee manuali | Salvare, nominare, vedere, ripristinare, rinominare, eliminare | corso | https://www.articulatesupport.com/article/Rise-360-Restore-Content-with-Snapshots | generale |
| R-PRE-6 | Istantanee automatiche | A ogni pubblicazione verso Review, Reach, LMS o Quick Share | corso | https://www.articulatesupport.com/article/Rise-360-Restore-Content-with-Snapshots | generale |

## PUB - Pubblicazione ed esportazione

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-PUB-1 | SCORM 1.2 | Pacchetto LMS | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-2 | SCORM 2004 | Pacchetto LMS (2a, 3a, 4a edizione) | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web https://www.articulatesupport.com/article/Rise-How-to-Report-Completion-and-Success-Statuses-to-an-LMS | generale |
| R-PUB-3 | xAPI | Pacchetto Tin Can | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-4 | AICC | Pacchetto AICC | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-5 | cmi5 | Pacchetto cmi5 | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-6 | Pacchetto standard | Un caricamento manuale per versione; adatto al controllo di versione rigoroso | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-7 | Pacchetto connesso | Aggiornamenti senza ricaricare (SCORM 1.2/2004), contenuto ospitato da Articulate | corso | https://www.articulatesupport.com/article/Rise-360-Deploying-Content-with-Connected-Packages | specifica Articulate (bisogno: aggiornare un corso già caricato) |
| R-PUB-8 | Opzioni del pacchetto connesso | Avviso ai corsisti in corso, azzeramento dei progressi, conversione da/verso standard | corso | https://www.articulatesupport.com/article/Rise-360-Deploying-Content-with-Connected-Packages | specifica Articulate |
| R-PUB-9 | Schermata LMS nascosta | Solo SCORM 2004 standard | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-10 | Nascondi copertina | All'avvio si entra nel contenuto | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web https://www.articulatesupport.com/article/Storyline-360-and-Rise-360-Comparing-Features-for-LMS-Output | generale |
| R-PUB-11 | Link di uscita | Mostrarlo o no | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-12 | Raccolta dati d'uso | Disattivabile | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | specifica Articulate |
| R-PUB-13 | Pacchetto web | ZIP da mettere su un proprio server, senza tracciamento | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web https://www.articulatesupport.com/article/Rise-360-Publishing-Content-for-Web-Distribution | generale |
| R-PUB-14 | Incorporare in una pagina | iframe sul pacchetto web | corso | https://www.articulatesupport.com/article/Rise-360-How-to-Embed-Published-Content-in-a-Web-Page | generale |
| R-PUB-15 | PDF | Stampa/archivio di corso, microlearning, guida; media diventano immagini fisse, niente feedback quiz | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-PUB-16 | Pubblicazione su Review 360 | Nuovo elemento o nuova versione | corso | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | specifica Articulate (bisogno: condivisione per revisione) |
| R-PUB-17 | Quick Share: link | Distribuzione via URL senza scadenza né limite di visitatori, non incorporabile | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Deploying-Content-with-Quick-Share | specifica Articulate (bisogno: distribuzione senza LMS) |
| R-PUB-18 | Quick Share: accesso | Guestbook (disattivabile), password di almeno 8 caratteri, aggiornamenti live, scelta lingua | corso | https://www.articulatesupport.com/article/Articulate-360-AI-Deploying-Content-with-Quick-Share | specifica Articulate (bisogno: accesso protetto e registro lettori) |
| R-PUB-19 | Reach 360 | Distribuzione a persone e gruppi, libreria, argomenti, approvazione admin | corso | https://www.articulatesupport.com/article/Rise-360-Facilitate-Training-with-Reach-360 | specifica Articulate (bisogno: piattaforma di erogazione) |
| R-PUB-20 | Regole di completamento su Reach | Percentuale vista, quiz superato, entrambi o nessuna | corso | https://www.articulatesupport.com/article/Rise-360-Facilitate-Training-with-Reach-360 | generale |
| R-PUB-21 | Certificato, scadenze, durata stimata, coriandoli | Funzioni erogate da Reach | corso | https://www.articulatesupport.com/article/Rise-360-Facilitate-Training-with-Reach-360 | specifica Articulate (bisogno: attestato e scadenze) |
| R-PUB-22 | Thinkific | Pubblicazione diretta, ripubblicazione sullo stesso corso, azzeramento progressi facoltativo | corso | https://www.articulatesupport.com/article/Publishing-Content-to-Thinkific | specifica Articulate |
| R-PUB-23 | Licenza per LMS e web | Serve l'abbonamento AI standard | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | specifica Articulate |

## TRK - Completamento, tracciamento, reporting

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-TRK-1 | Completamento per percentuale vista | Il corso si completa a una soglia di lezioni viste | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web https://www.articulatesupport.com/article/Storyline-360-and-Rise-360-Comparing-Features-for-LMS-Output | generale |
| R-TRK-2 | Completamento e superamento da quiz | Il quiz scelto determina esito (solo corsi) | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web https://www.articulatesupport.com/article/Storyline-360-and-Rise-360-Comparing-Features-for-LMS-Output | generale |
| R-TRK-3 | Completamento da blocco Storyline | Con scelta del blocco se più d'uno; punteggio solo col risultato quiz | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web https://www.articulatesupport.com/article/Rise-How-to-Track-Course-Completion-with-a-Storyline-Block | specifica Articulate (bisogno: completamento da attività) |
| R-TRK-4 | Stati inviati | Passed/Incomplete, Passed/Failed, Completed/Incomplete, Completed/Failed | corso | https://www.articulatesupport.com/article/Rise-How-to-Report-Completion-and-Success-Statuses-to-an-LMS | generale |
| R-TRK-5 | Soglia 0% in SCORM 1.2 | Avviso: può impedire la ripresa | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-TRK-6 | Ripresa (bookmark) | Il corsista riparte da dove era | corso | https://www.articulatesupport.com/article/Storyline-360-and-Rise-360-Comparing-Features-for-LMS-Output | generale |
| R-TRK-7 | Azzeramento progressi dopo aggiornamento | Opzione di export (non xAPI); dati quiz conservati | corso | https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web | generale |
| R-TRK-8 | Dati di sospensione compressi | Limiti LMS: 1.2 4096, 2004 2a 4000, 3a/4a 64000 caratteri | corso | https://www.articulatesupport.com/article/Rise-Exceeding-SCORM-Suspend-Data-Limits | generale |
| R-TRK-9 | Interazioni quiz inviate | Id, tipo, risposta data e corretta, esito, peso, latenza (AICC/SCORM); testo completo domanda con 2004, xAPI, cmi5 | domanda | https://www.articulatesupport.com/article/Rise-Quiz-Data-Sent-to-an-LMS | generale |
| R-TRK-10 | Risposte dei sondaggi all'LMS | Inviate come interazioni neutre | domanda | https://www.articulatesupport.com/article/Rise-Quiz-Data-Sent-to-an-LMS | generale |
| R-TRK-11 | Lingua scelta dal corsista | Registrata in SCORM/AICC e nelle istruzioni xAPI/cmi5 | corso | https://www.articulatesupport.com/article/Articulate-Localization-Publish-Multi-Language-Rise-360-Courses | generale |
| R-TRK-12 | Modalità debug LMS | Diagnostica SCORM/AICC | corso | https://www.articulatesupport.com/article/Rise-360-How-To-Use-the-driverOptions-js-File | generale |
| R-TRK-13 | File driverOptions.js | Limiti di sospensione, frequenza di salvataggio, invio dopo completamento, endpoint e attore xAPI | corso | https://www.articulatesupport.com/article/Rise-360-How-To-Use-the-driverOptions-js-File | specifica Articulate (bisogno: configurazione avanzata del pacchetto) |
| R-TRK-14 | Analytics di distribuzione | Viste, sessioni, completamenti, tasso medio, tempo | corso | https://www.articulatesupport.com/article/Using-the-Analytics-Dashboard | specifica Articulate (bisogno: statistiche d'uso) |
| R-TRK-15 | Analytics dei quiz | Completamento, superamento al primo tentativo, tentativi necessari | lezione | https://www.articulatesupport.com/article/Using-the-Analytics-Dashboard | specifica Articulate (bisogno: statistiche quiz) |
| R-TRK-16 | Registro per corsista ed export CSV | Inizio, percentuale, durata attiva, completamento | corso | https://www.articulatesupport.com/article/Using-the-Analytics-Dashboard https://www.articulatesupport.com/article/Articulate-360-AI-Deploying-Content-with-Quick-Share | specifica Articulate (bisogno: report per persona) |
| R-TRK-17 | Tasso di coinvolgimento | Confronto con il pubblico atteso | corso | https://www.articulatesupport.com/article/Using-the-Analytics-Dashboard | specifica Articulate |

## AI - Funzioni AI

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-AI-1 | Bozza di corso da prompt | Descrizione più fonti (file, testo, URL) con istruzioni per fonte | corso | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-Course-Drafts | generale |
| R-AI-2 | Durata/formato della bozza | Lezione singola, corso breve, standard, esteso | corso | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-Course-Drafts https://www.articulate.com/blog/announcing-new-articulate-features-q2-2026/ | generale |
| R-AI-3 | Informazioni e obiettivi modificabili | Tema, tono, pubblico, finalità, obiettivi riordinabili | corso | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-Course-Drafts | generale |
| R-AI-4 | Indice modificabile e rigenerazione | Riordinare, aggiungere, togliere lezioni; istruzioni globali o per parte | corso | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-Course-Drafts | generale |
| R-AI-5 | Solo testo o interattivo, immagini, quiz finale | Scelte di generazione (quiz finale in beta) | corso | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-Course-Drafts | generale |
| R-AI-6 | Export di scheda e indice | PDF o Word per approvazione | corso | https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-Course-Drafts | generale |
| R-AI-7 | Genera una lezione | Aggiunta a corso esistente con indice rivedibile | lezione | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-8 | Genera un blocco | Da argomento, contenuto della lezione o fonti | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-9 | Modifica un blocco con istruzioni | Sostituire o inserire la revisione sotto | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-10 | Importazione magica di testo | Impaginare testo proprio in accordion, processo, tab, flashcard, liste, verifiche, scenario, smistamento, timeline e altri, senza riscriverlo | blocco | https://www.articulatesupport.com/article/AI-Assistant-Using-Magic-Text-Import-to-Transform-Existing-Content | generale |
| R-AI-11 | Importazione di documento in lezione | PDF, Word, PowerPoint in blocchi | lezione | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-12 | Importazione di quiz | Domande approvate diventano quiz senza riformulazioni | lezione | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-13 | Genera quiz | Dal contenuto, da 3 a 25 domande | lezione | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-14 | Genera knowledge check | Scelta del tipo, convertibile dopo | domanda | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-15 | Genera riassunto | Di corso o lezione, con dettaglio, tono, pubblico, stile | lezione | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-16 | Modifica testo selezionato | Grammatica, lunghezza, tono, semplificazione, pubblico, elenco o tabella | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More | generale |
| R-AI-17 | Scrivi con AI | Nuovo testo da prompt usando lezione e fonti | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant | generale |
| R-AI-18 | Fonti del corso | Documenti di riferimento per le generazioni successive | corso | https://www.articulatesupport.com/article/Rise-360-Get-Started-with-AI-Assistant | generale |
| R-AI-19 | Immagini da prompt | Generare, ritoccare, confrontare versioni | blocco | https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant https://www.articulate.com/blog/new-articulate-features-and-updates-q3-2026/ | generale |
| R-AI-20 | Estrazione immagini dalle fonti | Immagini di PDF/slide aggiunte ai media | corso | https://www.articulate.com/blog/announcing-new-articulate-features-q2-2026/ | generale |
| R-AI-21 | Aggiornamento massivo con conferma | Descrivere la modifica, rivedere, filtrare, accettare tutto o annullare (esclude media, custom, scenario, alt, sottotitoli e altro) | corso | https://www.articulatesupport.com/article/Rise-360-Update-Content-with-AI | generale |
| R-AI-22 | AI Tutor per il corsista | Chat sul contenuto: spiegazioni, esempi, riepiloghi; spenta in quiz e verifiche | corso | https://www.articulatesupport.com/article/Rise-360-Enabling-AI-Tutor https://www.articulatesupport.com/article/Rise-360-Get-Started-with-AI-Assistant | specifica Articulate (bisogno: assistente al corsista) |
| R-AI-23 | Impostazioni AI Tutor | On/off, testo pulsante, immagine intestazione, etichette, apertura automatica al 75% | corso | https://www.articulatesupport.com/article/Rise-360-Enabling-AI-Tutor | specifica Articulate |
| R-AI-24 | Report AI Tutor | Domande frequenti e lacune (min 6 sessioni, solo Quick Share; dati 30 giorni) | corso | https://www.articulatesupport.com/article/Rise-360-Enabling-AI-Tutor https://www.articulatesupport.com/article/Using-the-Analytics-Dashboard | specifica Articulate (bisogno: capire dove i corsisti si confondono) |
| R-AI-25 | Disattivazione AI da parte dell'admin | Per tutti o per gruppi | corso | https://www.articulatesupport.com/article/Rise-360-Get-Started-with-AI-Assistant | generale |
| R-AI-26 | Import da Google Drive e OneDrive | Selezione multipla di file (copia istantanea, non sincronizzata) | corso | https://www.articulatesupport.com/article/Importing-Content-from-Google-Drive | specifica Articulate (bisogno: import di fonti dal cloud) |
| R-AI-27 | Connettore MCP | Da Claude, ChatGPT o Copilot: bozza di indice ed elenco dei corsi; non pubblica | corso | https://www.articulatesupport.com/article/Using-Articulate-MCP | specifica Articulate |

## COL - Collaborazione e revisione

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-COL-1 | Co-autori | Più autori contemporanei su lezioni diverse (piano Teams) | corso | https://www.articulatesupport.com/article/Rise-360-Work-on-Content-with-Other-Team-Members | generale |
| R-COL-2 | Ruoli | Proprietario, manager, editor con permessi diversi | corso | https://www.articulatesupport.com/article/Rise-360-Work-on-Content-with-Other-Team-Members | generale |
| R-COL-3 | Blocco di modifica e presa di controllo | Una lezione alla volta per autore, con forzatura | lezione | https://www.articulatesupport.com/article/Rise-360-Work-on-Content-with-Other-Team-Members | generale |
| R-COL-4 | Cartelle di team | Permessi espliciti o ereditati, fino a cinque sottocartelle per cartella | corso | https://www.articulatesupport.com/article/Rise-360-Share-Content-with-Team-Folders | generale |
| R-COL-5 | Commenti nel contesto | Ogni commento ha la schermata vista dal revisore | lezione | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | generale |
| R-COL-6 | Risposte, modifica, eliminazione | Discussioni a thread | lezione | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | generale |
| R-COL-7 | Risolvi e riapri | Gestione dello stato dei commenti | corso | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | generale |
| R-COL-8 | Commenti raggruppati per lezione | Con salto alla lezione | corso | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | generale |
| R-COL-9 | Versioni di revisione | Passare fra elementi collegati | corso | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | generale |
| R-COL-10 | Immagini dai commenti al corso | Inserire l'immagine allegata come blocco, scaricarla o eliminarla | blocco | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | generale |
| R-COL-11 | Commenti sincronizzati con l'editor | Rispondere da Rise | corso | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 https://www.articulatesupport.com/article/Articulate-360-AI-Navigating-the-Top-Toolbar | generale |
| R-COL-12 | Revisori senza account e password | Accesso con email, password o utenti limitati | corso | https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360 | generale |

## TRA - Traduzione e lingue

| ID | Funzione/opzione | Cosa permette a formatore o corsista | Livello | Fonte | Tipo |
|---|---|---|---|---|---|
| R-TRA-1 | Traduzione automatica multilingua | Oltre 80 lingue gestite come un unico progetto | corso | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses | generale |
| R-TRA-2 | Lingue da destra a sinistra | Supportate per i corsi, non per i blocchi custom | corso | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses | generale |
| R-TRA-3 | Glossario | Termini tradotti o da non tradurre; più glossari | corso | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html | generale |
| R-TRA-4 | Registro formale o informale | Automatico o scelto, dove la lingua lo prevede | corso | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses | generale |
| R-TRA-5 | Narrazione e sottotitoli tradotti | Voce sintetica nelle lingue supportate | corso | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses https://www.articulate.com/360/whats-new/ | generale |
| R-TRA-6 | Validazione linguistica | Revisori su Review 360 con tabella dei segmenti, anche script, sottotitoli e banca domande | corso | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses | generale |
| R-TRA-7 | Aggiornamento traduzioni | Si conservano le correzioni e si richiede validazione solo del modificato | corso | https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses | generale |
| R-TRA-8 | Un pacchetto multilingua o uno per lingua | Il corsista sceglie la lingua all'avvio | corso | https://www.articulatesupport.com/article/Articulate-Localization-Publish-Multi-Language-Rise-360-Courses | generale |
| R-TRA-9 | XLIFF manuale: export | XLIFF 1.2 da copia duplicata, con o senza formattazione HTML | corso | https://www.articulatesupport.com/article/Rise-360-Manually-Translate-Your-Content | generale |
| R-TRA-10 | XLIFF manuale: import | Reimportare il tradotto e poi le etichette | corso | https://www.articulatesupport.com/article/Rise-360-Manually-Translate-Your-Content | generale |
| R-TRA-11 | Limiti XLIFF manuale | Niente banche domande, sondaggi, codice; nessun pacchetto multilingua | corso | https://www.articulatesupport.com/article/Rise-360-Manually-Translate-Your-Content | generale |

## Fonti consultate (96 citate)

- https://cdn.articulate.com/assets/kb/360/en-Rise-360-Version-History.html
- https://www.articulate.com/360/rise/all/
- https://www.articulate.com/360/whats-new/
- https://www.articulate.com/about/accessibility/rise-360-accessibility-conformance-report-vpat/
- https://www.articulate.com/about/accessibility/rise-360-accessibility-maturity-plan/
- https://www.articulate.com/blog/announcing-new-articulate-features-q2-2026/
- https://www.articulate.com/blog/new-articulate-features-and-updates-q3-2026/
- https://www.articulatesupport.com/article/AI-Assistant-Producing-Highly-Realistic-Audio
- https://www.articulatesupport.com/article/AI-Assistant-Using-Magic-Text-Import-to-Transform-Existing-Content
- https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-Course-Drafts
- https://www.articulatesupport.com/article/AI-Assistant-in-Rise-360-AI-generated-Captions
- https://www.articulatesupport.com/article/Articulate-360-AI-Deploying-Content-with-Quick-Share
- https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Guide
- https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Scenario
- https://www.articulatesupport.com/article/Articulate-360-AI-Generating-a-Training-Deck
- https://www.articulatesupport.com/article/Articulate-360-AI-Generating-an-Interactive-Video
- https://www.articulatesupport.com/article/Articulate-360-AI-Navigating-the-Top-Toolbar
- https://www.articulatesupport.com/article/Articulate-Localization-Create-Multi-Language-Rise-360-Courses
- https://www.articulatesupport.com/article/Articulate-Localization-Publish-Multi-Language-Rise-360-Courses
- https://www.articulatesupport.com/article/Creating-AI-Generated-Text-to-Speech-Narrations
- https://www.articulatesupport.com/article/Importing-Content-from-Google-Drive
- https://www.articulatesupport.com/article/Publishing-Content-to-Thinkific
- https://www.articulatesupport.com/article/Rise-360-Add-Text-Tables-and-More
- https://www.articulatesupport.com/article/Rise-360-Build-Training-with-Content-Templates
- https://www.articulatesupport.com/article/Rise-360-Choose-Lesson-and-Block-Types
- https://www.articulatesupport.com/article/Rise-360-Control-Course-Navigation
- https://www.articulatesupport.com/article/Rise-360-Create-Content-with-AI-Assistant
- https://www.articulatesupport.com/article/Rise-360-Create-Custom-Blocks
- https://www.articulatesupport.com/article/Rise-360-Create-New-Microlearning
- https://www.articulatesupport.com/article/Rise-360-Create-a-New-Course
- https://www.articulatesupport.com/article/Rise-360-Create-and-Manage-Question-Banks
- https://www.articulatesupport.com/article/Rise-360-Deploying-Content-with-Connected-Packages
- https://www.articulatesupport.com/article/Rise-360-Edit-Text-Labels
- https://www.articulatesupport.com/article/Rise-360-Enabling-AI-Tutor
- https://www.articulatesupport.com/article/Rise-360-Export-to-LMS-PDF-and-the-Web
- https://www.articulatesupport.com/article/Rise-360-Facilitate-Training-with-Reach-360
- https://www.articulatesupport.com/article/Rise-360-Get-Started-with-AI-Assistant
- https://www.articulatesupport.com/article/Rise-360-How-To-Use-the-driverOptions-js-File
- https://www.articulatesupport.com/article/Rise-360-How-to-Add-Closed-Captioning-to-a-Video
- https://www.articulatesupport.com/article/Rise-360-How-to-Add-Tables-to-Your-Course
- https://www.articulatesupport.com/article/Rise-360-How-to-Add-Videos-to-Your-Lessons
- https://www.articulatesupport.com/article/Rise-360-How-to-Design-an-Accessible-Course
- https://www.articulatesupport.com/article/Rise-360-How-to-Embed-Published-Content-in-a-Web-Page
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Attachment-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Chart-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Code-Block
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Continue-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Divider-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Flashcard-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Gallery-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Image-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-List-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Scenario-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Statement-Blocks
- https://www.articulatesupport.com/article/Rise-360-How-to-Use-Text-Blocks
- https://www.articulatesupport.com/article/Rise-360-Manage-Block-Settings
- https://www.articulatesupport.com/article/Rise-360-Manage-Course-Media
- https://www.articulatesupport.com/article/Rise-360-Manually-Translate-Your-Content
- https://www.articulatesupport.com/article/Rise-360-Outline-a-Course-with-Section-Headers-and-Lesson-Titles
- https://www.articulatesupport.com/article/Rise-360-Personalize-the-Theme
- https://www.articulatesupport.com/article/Rise-360-Prebuilt-Custom-Block-Templates
- https://www.articulatesupport.com/article/Rise-360-Preview-Content
- https://www.articulatesupport.com/article/Rise-360-Publish-Content-to-Review-360
- https://www.articulatesupport.com/article/Rise-360-Publishing-Content-for-Web-Distribution
- https://www.articulatesupport.com/article/Rise-360-Restore-Content-with-Snapshots
- https://www.articulatesupport.com/article/Rise-360-Share-Content-with-Team-Folders
- https://www.articulatesupport.com/article/Rise-360-Update-Content-with-AI
- https://www.articulatesupport.com/article/Rise-360-Use-Question-Banks-to-Create-Knowledge-Checks-and-Quizzes
- https://www.articulatesupport.com/article/Rise-360-Use-Your-Dashboard-to-Manage-Content
- https://www.articulatesupport.com/article/Rise-360-Using-Heading-Levels
- https://www.articulatesupport.com/article/Rise-360-Using-Survey-Blocks-Beta
- https://www.articulatesupport.com/article/Rise-360-Work-on-Content-with-Other-Team-Members
- https://www.articulatesupport.com/article/Rise-Allow-Learners-to-Mark-Lessons-Complete
- https://www.articulatesupport.com/article/Rise-Creating-Sharing-and-Reusing-Block-Templates
- https://www.articulatesupport.com/article/Rise-Embedded-Content-Is-Missing-or-Blank
- https://www.articulatesupport.com/article/Rise-Exceeding-SCORM-Suspend-Data-Limits
- https://www.articulatesupport.com/article/Rise-How-to-Add-Alternative-Text-to-Images
- https://www.articulatesupport.com/article/Rise-How-to-Report-Completion-and-Success-Statuses-to-an-LMS
- https://www.articulatesupport.com/article/Rise-How-to-Track-Course-Completion-with-a-Storyline-Block
- https://www.articulatesupport.com/article/Rise-How-to-Use-Button-Blocks
- https://www.articulatesupport.com/article/Rise-How-to-Use-Knowledge-Check-Blocks
- https://www.articulatesupport.com/article/Rise-How-to-Use-Labeled-Graphic-Blocks
- https://www.articulatesupport.com/article/Rise-How-to-Use-Process-Blocks
- https://www.articulatesupport.com/article/Rise-How-to-Use-Sorting-Activity-Blocks
- https://www.articulatesupport.com/article/Rise-How-to-Use-Tabs-Blocks
- https://www.articulatesupport.com/article/Rise-How-to-Use-Timeline-Blocks
- https://www.articulatesupport.com/article/Rise-Keyboard-Accessible-Navigation
- https://www.articulatesupport.com/article/Rise-Lesson-and-Block-Types
- https://www.articulatesupport.com/article/Rise-Question-Types-for-Quiz-Lessons
- https://www.articulatesupport.com/article/Rise-Quiz-Data-Sent-to-an-LMS
- https://www.articulatesupport.com/article/Rise-Quiz-Settings
- https://www.articulatesupport.com/article/Rise-Use-Storyline-Blocks-to-Embed-Storyline-360-Courses
- https://www.articulatesupport.com/article/Storyline-360-and-Rise-360-Comparing-Features-for-LMS-Output
- https://www.articulatesupport.com/article/Using-Articulate-MCP
- https://www.articulatesupport.com/article/Using-Brands-to-Style-Your-Content
- https://www.articulatesupport.com/article/Using-the-Analytics-Dashboard
