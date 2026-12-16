import { avvia, URL_V2, attesa, blocchi, tipi } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo' });
const desc = () => b.js(`(()=>{const e=document.activeElement; if(!e||e===document.body) return 'BODY (fuoco perso)'; return e.tagName+' "'+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)+'"'})()`);
await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[2].scrollIntoView({block:'center'})`); await attesa(300);
const c = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[2].querySelector('[contenteditable]'); const r=e.getBoundingClientRect(); return [Math.round(r.x+20),Math.round(r.y+10)]})()`);
await b.clic(c[0], c[1]); await b.tasto('Escape'); console.log('Esc1', await desc());
await b.tasto('Escape'); await attesa(200); console.log('Esc2', await desc(), await b.js(`__builder.stato().selezione.bloccoId`));
await b.shot('e9-dopo-esc2.png');
for (const k of ['ArrowDown', 'Enter', 'Delete']) { const n0 = (await tipi(b)).length; await b.tasto(k); await attesa(200); console.log(k, await desc(), 'sel', await b.js(`__builder.stato().selezione.bloccoId`), 'n', n0, '->', (await tipi(b)).length); }
await b.tasto('Tab'); console.log('Tab ->', await desc());
b.chiudi();
