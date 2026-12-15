import { avvia, BASE, pausa } from './cdp.mjs';
const b = await avvia({ w: 1440, h: 900 });
await b.vai(BASE + '?demo'); await pausa(500);
console.log(await b.js("[...document.querySelectorAll('.riga')].slice(0,6).map(r=>r.className.replace('riga ','')+' | role='+r.getAttribute('role')+' sel='+r.getAttribute('aria-selected')+' cur='+r.getAttribute('aria-current')+' exp='+r.getAttribute('aria-expanded')+' lvl='+r.getAttribute('aria-level')+' tabindex='+r.tabIndex+' | '+(r.getAttribute('aria-label')||'').slice(0,50)).join('\\n')"));
console.log('AX tree:'); console.log((await b.axAlbero('.albero')).slice(0, 14).join('\n'));
// ordine di lettura: elementi della pagina in ordine DOM vs ordine visivo (sinistra->destra)
console.log('Regioni (DOM order):', await b.js("[...document.querySelectorAll('header,aside,main,nav,[role=banner],[role=main]')].map(e=>e.tagName.toLowerCase()+'.'+e.className.split(' ')[0]+' x='+Math.round(e.getBoundingClientRect().x)).join(' | ')"));
console.log('Blocchi: nome/ruolo:', await b.js("[...document.querySelectorAll('.blocco')].slice(0,2).map(e=>e.getAttribute('role')+' '+e.getAttribute('aria-label')).join(' | ')"));
console.log('Pannello chiuso: aria-hidden/inert/hidden?', await b.js("(()=>{const p=document.querySelector('.pannello');return 'chiuso='+p.classList.contains('chiuso')+' hidden='+p.hidden+' inert='+p.inert+' aria-hidden='+p.getAttribute('aria-hidden')+' ; bottoni='+[...p.querySelectorAll('button')].map(b=>b.getAttribute('aria-label')+(b.checkVisibility()?'(visibile)':'(nascosto)')).join(',')})()"));
b.chiudi();
