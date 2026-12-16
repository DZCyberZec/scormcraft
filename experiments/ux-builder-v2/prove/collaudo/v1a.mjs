import { avvia, URL_V1, attesa } from './cdp.mjs';
const b = await avvia({ url: URL_V1 });
await b.shot('v1-01-iniziale.png');
console.log(await b.js(`JSON.stringify([...document.querySelectorAll('button,[role=button],input,a')].filter(x=>x.offsetParent!==null).map(x=>(x.getAttribute('aria-label')||x.textContent||x.placeholder||'').trim().replace(/\\s+/g,' ').slice(0,40)+'|'+(x.dataset.az||'')))`));
console.log(b.log.join('\n'));
b.chiudi();
