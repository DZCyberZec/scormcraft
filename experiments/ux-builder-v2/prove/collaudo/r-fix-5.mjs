import { nuova, attesa, verifica, riepilogo, URL_V2, stato, att } from './r-fix-util.mjs';
const b = await nuova({ w: 1440, h: 900 });
await b.vai(URL_V2 + '?senzasalvataggio', 1000);
const bu = (e) => b.js(`JSON.stringify(__builder.bu.${e})`).then((x) => (x ? JSON.parse(x) : x));
// --- scorciatoia Tema
await b.js(`document.querySelector('.porta.principale').focus()`);
await b.tasto('t', 3, false); await attesa(500);   // Ctrl+Alt+T
verifica('Ctrl+Alt+T apre la finestra del tema', (await b.js(`document.querySelector('dialog[open] h2')?.textContent`)) === 'Tema del corso');
await b.foto('5-tema');
// leggibilita: elenco con testo secondario
const righe = await b.js(`[...document.querySelectorAll('.leggibilita-lista li')].map(l=>l.textContent.replace(/\\s+/g,' ')).join(' ## ')`);
verifica('leggibilita include "Testo secondario"', /Testo secondario/.test(righe), righe.slice(0, 160));
// testo #595959 su bianco: il secondario deve risultare NON leggibile
await b.js(`(()=>{__builder.bu.modificaTema('colori.testo','#595959');})()`); await attesa(300);
const r2 = await b.js(`[...document.querySelectorAll('.leggibilita-lista li')].map(l=>l.className+':'+l.textContent.replace(/\\s+/g,' ')).join(' ## ')`);
verifica('testo debole -> "Testo secondario" segnalato poco leggibile', /ok:Testo su sfondo7,0.*no:Testo secondario.*3,4/.test(r2), r2.slice(0, 300));
await b.tasto('Escape', 0, false); await attesa(300);
// Scorciatoie dialog elenca Ctrl+Alt+T
await b.clicTesto('.indice button', 'Scorciatoie'); await attesa(400);
const sc = await b.js(`document.querySelector('dialog[open]').textContent`);
verifica('finestra Scorciatoie elenca Ctrl+Alt+T e Ctrl+K con selezione', /Ctrl\+Alt\+T/.test(sc) && /collegamento/.test(sc));
await b.tasto('Escape', 0, false); await attesa(300);
// --- immagine-testo proporzione = tema
await bu("modificaTema('immagini.proporzione','1:1')");
await bu("inserisciBlocco('immagine-testo')"); await attesa(300);
const ar = await b.js(`(()=>{const c=document.querySelector('.b-imgtesto .b-img-cornice');const r=c.getBoundingClientRect();return [getComputedStyle(c).aspectRatio, Math.round(r.width), Math.round(r.height)]})()`);
verifica('immagine e testo segue la proporzione 1:1 del tema', ar[1] === ar[2] || Math.abs(ar[1] - ar[2]) < 3, JSON.stringify(ar));
await bu("modificaTema('immagini.proporzione','16:9')"); await attesa(200);
const ar2 = await b.js(`(()=>{const c=document.querySelector('.b-imgtesto .b-img-cornice');const r=c.getBoundingClientRect();return Math.round(r.width/r.height*100)/100})()`);
verifica('... e 16:9', Math.abs(ar2 - 1.78) < 0.05, ar2);
// --- raggio pulsanti su quiz anteprima
await bu("modificaTema('pulsanti.raggio',0)"); await bu("inserisciBlocco('quiz')"); await attesa(200);
await b.js(`__builder.bu.impostaUi('modalita','anteprima')`); await attesa(300);
const r0 = await b.js(`getComputedStyle(document.querySelector('.quiz-scelta')).borderRadius`);
await bu("modificaTema('pulsanti.raggio',40)"); await attesa(300);
const r40 = await b.js(`getComputedStyle(document.querySelector('.quiz-scelta')).borderRadius`);
verifica('il raggio dei pulsanti cambia le risposte del quiz', r0 === '0px' && r40 === '40px', r0 + ' / ' + r40);
await b.foto('5-quiz-raggio');
console.log(riepilogo());
b.chiudi();
