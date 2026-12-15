import { avvia, URL_V2, attesa, blocchi, tipi } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo' });
const desc = () => b.js(`(()=>{const e=document.activeElement; if(!e||e===document.body) return 'BODY (fuoco perso)'; return e.tagName+' "'+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)+'"'})()`);
// clic su un campo di un blocco centrale, Esc -> cornice
await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[2].scrollIntoView({block:'center'})`); await attesa(300);
const c = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[2].querySelector('[contenteditable]'); const r=e.getBoundingClientRect(); return [Math.round(r.x+20),Math.round(r.y+10)]})()`);
await b.clic(c[0], c[1]); await b.tasto('Escape');
console.log('dopo Esc', await desc(), (await tipi(b)).join(','));
await b.tasto('ArrowUp', 1); await attesa(300); console.log('dopo Alt+Su', await desc(), (await tipi(b)).join(','));
await b.tasto('ArrowDown', 1); await attesa(300); console.log('dopo Alt+Giu', await desc(), (await tipi(b)).join(','));
await b.tasto('Delete'); await attesa(300); console.log('dopo Canc', await desc(), (await tipi(b)).join(','));
await b.tasto('Escape'); await b.tasto('Escape'); await attesa(200); console.log('dopo Esc Esc', await desc());
await b.tasto('ArrowDown'); await attesa(200); console.log('Giu dopo Esc Esc', await desc(), await b.js(`JSON.stringify(__builder.stato().selezione)`));
b.chiudi();
