import { avvia, BASE, pausa } from './cdp.mjs';
const b = await avvia({ w: 1440, h: 900 });
await b.vai(BASE + '?demo'); await pausa(500);
const test = async (nome, sel) => {
  await b.js(`document.querySelector(${JSON.stringify(sel)}).focus()`); const a = await b.att(); const ti = await b.js(`[...document.querySelector(${JSON.stringify(sel)}).parentElement.querySelectorAll('[role=radio]')].map(r=>r.tabIndex).join(',')`);
  await b.tasto('ArrowRight'); const d = await b.att();
  console.log(`${nome}: tabindex dei radio del gruppo = ${ti}; ArrowRight da [${a.split('|')[1].trim()}] -> ${d.split('|')[1].trim()} ${a === d ? '(FERMO: nessuna navigazione con frecce)' : '(si muove)'}`);
};
await test('Modalita (Modifica|Anteprima)', '.segmento[data-modo="modifica"]');
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(300);
await test('Dispositivo (Computer|Smartphone)', '.segmento[data-dispositivo="computer"]');
await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(300);
await b.clicTesto('.barra button', 'Tema'); await pausa(400);
await test('Tema: Carattere', 'dialog [role=radiogroup] [role=radio]');
// pillole del preset: aria-pressed
console.log('Tema: preset =', await b.js("[...document.querySelectorAll('dialog [aria-pressed]')].map(x=>x.textContent.trim().slice(0,12)+'['+x.getAttribute('aria-pressed')+']').join(' ')"));
await b.tasto('Escape'); await pausa(300);
// libreria: tessere con frecce
await b.js("document.querySelectorAll('.piu')[1].focus()"); await b.tasto('Enter'); await pausa(500);
await b.tasto('ArrowDown'); console.log('Libreria: dal campo ricerca, ArrowDown ->', await b.att());
await b.tasto('ArrowRight'); console.log('  ArrowRight ->', await b.att()); await b.tasto('End'); console.log('  End ->', await b.att()); await b.tasto('Home'); console.log('  Home ->', await b.att());
b.chiudi();
