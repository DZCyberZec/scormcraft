import { avvia, BASE, pausa } from './cdp.mjs';
const b = await avvia({ w: 1366, h: 768 });
await b.vai(BASE); await pausa(400);
await b.clicTesto('.barra button', 'Tema'); await pausa(500);
await b.js("window.__l=[];new MutationObserver((ms)=>{for(const m of ms){const r=(m.target.nodeType===1?m.target:m.target.parentElement)?.closest('[role=status]');if(r&&r.textContent.trim())window.__l.push(r.className+': '+r.textContent.trim().slice(0,200))}}).observe(document.querySelector('dialog'),{subtree:true,childList:true,characterData:true})");
// colore del testo: grigio chiaro su bianco (modifica simulata: il selettore colore nativo non si pilota da CDP)
await b.js("(()=>{const i=[...document.querySelectorAll('input.campo-colore')][2];i.value='#bbbbbb';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()"); await pausa(400);
console.log('annunci:', [...new Set(await b.js('window.__l'))]);
console.log('riepilogo leggibilita (testo):', await b.js("document.querySelector('.leggibilita-riepilogo').textContent"));
console.log('elenco:', await b.js("[...document.querySelectorAll('.tema-leggibilita li, .leggibilita li, dialog ul li')].map(l=>l.textContent.trim().slice(0,70)).slice(0,5).join(' | ')"));
console.log('solo colore? icone/testo in elenco:', await b.js("[...document.querySelectorAll('dialog [class*=legg] li')].slice(0,4).map(l=>l.innerHTML.replace(/<svg.*?<\\/svg>/g,'[svg]').slice(0,140)).join('\\n')"));
b.chiudi();
