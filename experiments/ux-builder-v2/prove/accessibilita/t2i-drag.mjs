import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
const b = await avvia({ w: 1366, h: 768 });
await b.vai(BASE); await tutti12(b); await pausa(300);
await b.js("__builder.bu.deseleziona(); window.scrollTo(0,0); document.querySelector('.tavolo-scroll').scrollTop=0"); await pausa(200);
const ordine = () => b.js("__builder.stato().blocchi.map(x=>x.tipo.slice(0,3)).join(' ')");
console.log('prima:', await ordine());
// maniglia del blocco 2 (paragrafo): passa col mouse per renderla visibile
const c = await b.js("(()=>{const bl=document.querySelectorAll('.blocco')[1];const r=bl.getBoundingClientRect();return [Math.round(r.left-28),Math.round(r.top+24)]})()");
const piu = await b.js("(()=>{const t=document.querySelectorAll('.tra .piu')[4].getBoundingClientRect();return [Math.round(t.x+t.width/2),Math.round(t.y+t.height/2)]})()");
const mouse = (type, x, y) => b.cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse' });
await b.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c[0] + 30, y: c[1] });
await pausa(150);
await mouse('mousePressed', c[0], c[1]);
for (let i = 1; i <= 12; i++) { await mouse('mouseMoved', c[0] + (piu[0] - c[0]) * i / 12, c[1] + (piu[1] - c[1]) * i / 12); await pausa(30); }
console.log('durante il trascinamento: indicatore =', await b.js("(()=>{const e=document.querySelector('.tra.destinazione, .tra[data-destinazione], .tra.bersaglio, .destinazione');return e?e.className+' | '+e.textContent.trim().slice(0,30):'(nessun elemento di destinazione trovato)'})()"), '| etichetta visibile:', await b.js("[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/Sposta qui/.test(e.textContent)&&e.checkVisibility()).map(e=>e.tagName+'.'+e.className+' aria-hidden='+(e.closest('[aria-hidden=true]')?'si':'no')).join(',')"));
await mouse('mouseReleased', piu[0], piu[1]); await pausa(400);
console.log('dopo:', await ordine());
console.log('annuncio live:', await b.js("document.querySelector('.avvisi').textContent"));
b.chiudi();
