import { nuova, attesa, verifica, riepilogo, URL_V2, stato, att } from './r-fix-util.mjs';
const b = await nuova({ w: 1440, h: 900 });
await b.vai(URL_V2 + '?senzasalvataggio', 1000);
// 1. Ctrl+Z e finestra di raggruppamento
await b.clicSel('.porta.principale'); await attesa(300);
await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(400);
await b.digita('uno due tre'); await attesa(1800); await b.digita(' quattro'); await attesa(200);
let t = (await stato(b))[0].testo; verifica('testo scritto', JSON.stringify(t) === '"uno due tre quattro"', t);
await b.tasto('z', 2, false); await attesa(200);
t = (await stato(b))[0].testo; verifica('un Ctrl+Z toglie solo l\'ultimo pezzo (dopo la pausa)', JSON.stringify(t) === '"uno due tre"', t);
await b.tasto('z', 2, false); await attesa(200);
t = (await stato(b))[0].testo; verifica('il secondo Ctrl+Z toglie il resto', t === '', JSON.stringify(t));

// 2. Annulla annuncio vale solo per l'azione annunciata
await b.digita('primo'); await attesa(100); await b.tasto('Escape'); await attesa(100); // cornice
await b.tasto('Enter'); await attesa(100);
// aggiungo secondo blocco paragrafo via Enter a fine testo
await b.tasto('Enter'); await attesa(300); await b.digita('secondo'); await attesa(200);
await b.tasto('Escape'); await attesa(100);
let a = await att(b); console.log('fuoco', a);
await b.tasto('Delete'); await attesa(300); // elimina il secondo (cornice)
let msg = await b.js('document.querySelector(".avvisi").textContent');
verifica('messaggio Blocco eliminato con Annulla', /Blocco eliminato/.test(msg), msg);
await b.foto('1-msg');
// scrivo nel primo blocco (azione successiva): il messaggio deve chiudersi
await b.js('document.querySelector(".blocco [contenteditable]").focus()'); await b.digita('X'); await attesa(300);
msg = await b.js('document.querySelector(".avvisi").textContent');
verifica('scrivendo, il messaggio con Annulla si chiude', msg === '', JSON.stringify(msg));
let n = (await stato(b)).length; verifica('il blocco eliminato non e tornato (1 blocco)', n === 1, n);
console.log(riepilogo());
b.chiudi();
