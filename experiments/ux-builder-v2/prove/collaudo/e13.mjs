import { avvia, URL_V2, attesa, copertura } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo', w: 1366, h: 768, zoom: 2 });
await b.dim(1366, 768, 2); await attesa(300); await b.vai(URL_V2 + '?demo', 800);
console.log('viewport', await b.js(`innerWidth+'x'+innerHeight`));
await b.clicSel('.btn-indice'); await attesa(400); await b.shot('e13-drawer-200.png');
console.log('Nuovo capitolo', await copertura(b, '.indice-piede button'), 'scorciatoie', await copertura(b, '.indice-piede button:nth-child(2)'));
await b.tasto('Escape', 0, false); await attesa(300);
await b.clicSel('button[aria-label="Proprietà del blocco"]'); await attesa(400);
await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[2].scrollIntoView({block:'center'})`); await attesa(300);
const c = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[2].querySelector('.blocco'); const r=e.getBoundingClientRect(); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
await b.clic(c[0], c[1], 2); await attesa(500); await b.shot('e13-pannello-200.png');
console.log('doppio clic apre pannello?', await b.js(`!document.querySelector('.pannello').classList.contains('chiuso')`));
// anteprima a 200%
await b.clicTesto('.segmento', 'Anteprima').catch(async () => { await b.clicSel('.segmento[data-modo="anteprima"]'); }); await attesa(500); await b.shot('e13-anteprima-200.png');
console.log('doc overflow', await b.js(`document.scrollingElement.scrollWidth+'/'+document.scrollingElement.clientWidth`));
b.chiudi();
