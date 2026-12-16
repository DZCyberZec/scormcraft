// Stati di partenza per le prove (usano solo i comandi pubblici del nucleo esposti da window.__builder)
export const TIPI = ['titolo', 'paragrafo', 'immagine', 'immagine-testo', 'video', 'avviso', 'elenco', 'schede', 'fisarmonica', 'flashcard', 'quiz', 'separatore'];
export const tutti12 = (b) => b.js(`(()=>{const bu=__builder.bu;for(const t of ${JSON.stringify(TIPI)}){const r=bu.inserisciBlocco(t);if(!r.ok)throw new Error(t+':'+r.errore)}return __builder.stato().blocchi.length})()`);
