import { nuova, attesa, verifica, riepilogo, URL_V2, stato, att } from './r-fix-util.mjs';
const b = await nuova({ w: 1440, h: 900 });
await b.vai(URL_V2 + '?senzasalvataggio&pannello', 1000);
const bu = (e) => b.js(`JSON.stringify(__builder.bu.${e})`).then((x) => (x ? JSON.parse(x) : x));
// --- D1: fuoco dopo "Trasforma in"
let r = await bu("inserisciBlocco('paragrafo')"); await attesa(200);
await b.js(`document.querySelector('.blocco').focus()`); await attesa(100);
await b.clicSel('.barra-trasforma'); await attesa(200);
await b.tasto('ArrowDown', 0, false); await attesa(80);
await b.tasto('Enter', 0, false); await attesa(300);
let a = await att(b);
verifica('D1 fuoco dopo Trasforma in sulla cornice del blocco (non body)', a.startsWith('SECTION.blocco'), a);
// --- D2: Annulla/Chiudi nel messaggio
await b.tasto('Delete', 0, false); await attesa(250);
await b.js(`document.querySelector('.avvisi .btn').focus()`);
await b.tasto('Enter', 0, false); await attesa(300);
a = await att(b); verifica('D2 dopo Annulla del messaggio il fuoco non e sul body', a !== 'BODY', a);
await b.tasto('Delete', 0, false); await attesa(250);
await b.js(`document.querySelector('.avvisi .btn-icona').focus()`);
await b.tasto('Enter', 0, false); await attesa(300);
a = await att(b); verifica('D2 dopo Chiudi il fuoco non e sul body', a !== 'BODY', a);
// --- D15: il messaggio non sparisce col fuoco sopra
await bu("inserisciBlocco('paragrafo')"); await attesa(200);
await b.js(`document.querySelector('.blocco').focus()`); await b.tasto('Delete', 0, false); await attesa(250);
await b.js(`document.querySelector('.avvisi .btn').focus()`); await attesa(7600);
verifica('D15 messaggio ancora li dopo 7,6 s col fuoco sopra', (await b.js('document.querySelector(".avvisi").textContent')) !== '');
await b.js(`document.activeElement.blur()`); 
// --- D4: radio con frecce (Modifica/Anteprima)
await b.js(`document.querySelector('.segmento[data-modo="modifica"]').focus()`);
verifica('D4 tabindex dei radio modalita', (await b.js(`[...document.querySelectorAll('.segmento[data-modo]')].map(x=>x.tabIndex).join(',')`)) === '0,-1');
await b.tasto('ArrowRight', 0, false); await attesa(200);
verifica('D4 ArrowRight passa ad Anteprima e il fuoco la segue', (await b.js(`__builder.bu.leggi().ui.modalita`)) === 'anteprima' && (await att(b)).includes('Anteprima'), await att(b));
// dispositivo
await b.js(`document.querySelector('.segmento[data-dispositivo="computer"]').focus()`); await b.tasto('ArrowRight', 0, false); await attesa(150);
verifica('D4 Computer/Smartphone con frecce', (await b.js(`document.querySelector('.anteprima-schermo').dataset.dispositivo`)) === 'smartphone');
await b.tasto('Home', 0, false); await attesa(100);
verifica('D4 Home torna a Computer', (await b.js(`document.querySelector('.anteprima-schermo').dataset.dispositivo`)) === 'computer');
// quiz in anteprima: frecce spostano il fuoco senza rispondere; Riprova -> fuoco
await b.js(`__builder.bu.impostaUi('modalita','modifica')`);
await bu("inserisciBlocco('quiz')"); await attesa(200);
await b.js(`__builder.bu.impostaUi('modalita','anteprima')`); await attesa(300);
await b.js(`document.querySelector('.quiz-scelta').focus()`);
await b.tasto('ArrowDown', 0, false); await attesa(100);
verifica('D4 quiz anteprima: ArrowDown sposta il fuoco sulla 2a risposta', (await b.js(`[...document.querySelectorAll('.quiz-scelta')].indexOf(document.activeElement)`)) === 1);
verifica('D4 quiz anteprima: nessuna risposta data muovendosi', (await b.js(`document.querySelectorAll('.quiz-scelta.giusta,.quiz-scelta.sbagliata').length`)) === 0);
await b.tasto('Enter', 0, false); await attesa(150); // sceglie la 2a (sbagliata)
verifica('quiz: Invio da la risposta', (await b.js(`document.querySelectorAll('.quiz-scelta.sbagliata').length`)) === 1);
await b.js(`[...document.querySelectorAll('.p-quiz button')].find(x=>x.textContent==='Riprova').focus()`);
await b.tasto('Enter', 0, false); await attesa(200);
a = await att(b); verifica('D3 dopo Riprova il fuoco va a una risposta', a.includes('quiz-scelta'), a);
await b.foto('2-quiz');
console.log(riepilogo());
b.chiudi();
