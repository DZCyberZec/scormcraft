import { avvia, BASE, pausa } from './cdp.mjs';
const b = await avvia({ w: 320, h: 256 });
await b.dim(320, 256, 1); await b.vai(BASE); await pausa(500);
console.log(await b.js(`(()=>{const sc=document.querySelector('.tavolo-scroll');const out=[];for(const e of sc.querySelectorAll('*')){const r=e.getBoundingClientRect();const s=sc.getBoundingClientRect();if(r.right>s.right-0.5&&r.width>0&&e.checkVisibility())out.push(e.tagName+'.'+String(e.className).slice(0,40)+' right='+Math.round(r.right)+' w='+Math.round(r.width)+' scrollerRight='+Math.round(s.right))}return out.slice(0,10).join('\\n')})()`));
// drawer dell'indice: scorciatoie raggiungibile?
await b.clicTesto('.btn-indice', 'Indice'); await pausa(400);
console.log('cassetto aperto:', await b.js("document.querySelector('.app').classList.contains('indice-aperto')"), 'fuoco:', await b.att());
await b.clicTesto('button', 'Scorciatoie da tastiera'); await pausa(500);
console.log('dialog scorciatoie:', await b.js("(()=>{const d=document.querySelector('dialog[open]');if(!d)return null;const r=d.getBoundingClientRect();return [r.width,r.height,d.querySelector('.scorciatoie-corpo').clientHeight,d.querySelector('.scorciatoie-corpo').scrollHeight]})()"));
// focus dentro lo scroller del dialogo? Tab
for (let i=0;i<3;i++){await b.tasto('Tab'); console.log(' Tab ->', await b.att());}
await b.tasto('Escape'); await pausa(300);
// cassetto: Esc e ritorno del fuoco
console.log('Esc: cassetto aperto=', await b.js("document.querySelector('.app').classList.contains('indice-aperto')"), 'fuoco=', await b.att());
await b.shot('schermate/reflow-vuota-320.png');
b.chiudi();
