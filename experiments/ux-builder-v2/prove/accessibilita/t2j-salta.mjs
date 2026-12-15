import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
const b = await avvia({ w: 1366, h: 768 });
await b.vai(BASE + '?demo'); await pausa(400);
await b.tasto('Tab'); console.log('1o Tab:', await b.att());
const v = await b.js("(()=>{const s=document.querySelector('.salta');const r=s.getBoundingClientRect();return Math.round(r.top)+' visibile='+(r.top>=0)})()"); console.log('link visibile al fuoco: top=', v);
await b.tasto('Enter'); await pausa(200); console.log('Invio sul link ->', await b.att(), '| hash=' + await b.js('location.hash'));
await b.tasto('Tab'); console.log('Tab dopo il salto ->', await b.att());
b.chiudi();
