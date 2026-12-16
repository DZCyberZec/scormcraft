import { avvia, URL_V2, attesa } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
await b.shot('00-vuota-1440.png');
console.log(await b.js(`JSON.stringify({sel:[...document.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>(x.getAttribute('aria-label')||x.textContent).trim().slice(0,30)), focus:document.activeElement.className})`));
console.log(b.log.join('\n'));
b.chiudi();
