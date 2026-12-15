import { avvia, URL_V2, attesa } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
const desc = () => b.js(`(()=>{const e=document.activeElement; if(!e||e===document.body) return 'BODY'; return e.tagName+'|'+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)+'|'+e.className.toString().slice(0,30)})()`);
console.log('start', await desc());
await b.tasto('Enter'); await attesa(300); console.log('dopo Enter', await desc());
await b.digita('quiz'); await b.tasto('Enter'); await attesa(300); console.log('quiz inserito', await desc());
for (let i = 0; i < 22; i++) { await b.tasto('Tab'); console.log('Tab', i + 1, await desc()); }
b.chiudi();
