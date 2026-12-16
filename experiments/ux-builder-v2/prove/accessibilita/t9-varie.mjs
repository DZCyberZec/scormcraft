// 2.5.3 etichetta nel nome, 1.4.12 spaziatura del testo, 2.5.8 maniglie di trascinamento, intestazioni in modifica, lang.
import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ w: 1366, h: 768 });
const out = []; const log = (s) => { out.push(s); console.log(s); };
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const ETICHETTA_NEL_NOME = `(() => { const r = [];
  for (const e of document.querySelectorAll('button,[role=button],[role=radio],[role=tab],[role=menuitem],a[href],[role=treeitem],[role=switch],input[type=submit]')) {
    if (!e.checkVisibility()) continue; const vis = (e.innerText || '').replace(/\\s+/g, ' ').trim().toLowerCase(); if (!vis) continue;
    const nome = ((e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('aria-labelledby') ? [...e.getAttribute('aria-labelledby').split(' ')].map((i) => document.getElementById(i)?.textContent).join(' ') : '')).replace(/\\s+/g, ' ').trim().toLowerCase();
    if (nome && !nome.includes(vis)) r.push(e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\\s+/)[0] + ' visibile="' + vis.slice(0, 40) + '" nome="' + nome.slice(0, 60) + '"'); }
  return r; })()`;
const SPAZI = `(() => { const s = document.createElement('style'); s.id = 'ts'; s.textContent = '*{line-height:1.5 !important;letter-spacing:.12em !important;word-spacing:.16em !important} p,li,h1,h2,h3{margin-bottom:2em !important}'; document.head.append(s); return 1 })()`;
const TAGLIATI = `(() => { const r = []; for (const e of document.querySelectorAll('body *')) { if (!e.checkVisibility() || !e.textContent.trim() || e.closest('svg')) continue; const s = getComputedStyle(e);
  if (e.scrollHeight > e.clientHeight + 3 && /(hidden|clip)/.test(s.overflowY) && e.clientHeight > 0 && s.display !== 'inline' && !e.matches('.solo-lettori,.salta')) r.push('V ' + e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\\s+/)[0] + ' ' + e.scrollHeight + '>' + e.clientHeight + ' "' + e.textContent.trim().slice(0, 25) + '"');
  if (e.scrollWidth > e.clientWidth + 3 && /(hidden|clip)/.test(s.overflowX) && e.clientWidth > 0 && s.display !== 'inline' && s.textOverflow !== 'ellipsis' && !e.matches('.solo-lettori,.salta')) r.push('H ' + e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\\s+/)[0] + ' ' + e.scrollWidth + '>' + e.clientWidth + ' "' + e.textContent.trim().slice(0, 25) + '"'); }
  return [...new Set(r)].slice(0, 12); })()`;
await b.vai(BASE + '?demo'); await pausa(500);
await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); await pausa(200);
const e1 = await b.js(ETICHETTA_NEL_NOME); log('2.5.3 (pagina demo, pannello aperto) etichette non contenute nel nome: ' + (e1.length ? '\n  ' + e1.join('\n  ') : 'nessuna'));
await b.clicTesto('.barra button', 'Tema'); await pausa(400); const e2 = await b.js(ETICHETTA_NEL_NOME); log('2.5.3 (finestra Tema): ' + (e2.length ? '\n  ' + e2.join('\n  ') : 'nessuna')); await b.tasto('Escape'); await pausa(200);
await b.js("__builder.bu.importa({versione:2,corso:__builder.bu.leggi().contenuti,tema:__builder.bu.leggi().tema})"); 
await b.js("document.querySelectorAll('.piu')[1].focus()"); await b.tasto('Enter'); await pausa(400); const e3 = await b.js(ETICHETTA_NEL_NOME); log('2.5.3 (libreria): ' + (e3.length ? '\n  ' + e3.join('\n  ') : 'nessuna')); await b.tasto('Escape'); await pausa(200);
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(400); const e4 = await b.js(ETICHETTA_NEL_NOME); log('2.5.3 (anteprima): ' + (e4.length ? '\n  ' + e4.join('\n  ') : 'nessuna'));
// 1.4.12
await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(300);
await b.js(SPAZI); await pausa(400);
log('\n1.4.12 testo tagliato con spaziatura aumentata (modifica): ' + JSON.stringify(await b.js(TAGLIATI)));
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(400);
log('1.4.12 (anteprima): ' + JSON.stringify(await b.js(TAGLIATI)));
await b.clicTesto('.barra button', 'Tema'); await pausa(500); log('1.4.12 (finestra Tema): ' + JSON.stringify(await b.js(TAGLIATI))); await b.tasto('Escape');
await b.js("document.getElementById('ts').remove()");
// maniglie
await b.vai(BASE); await tutti12(b); await pausa(300);
log('\n2.5.8 maniglie: ' + await b.js("(()=>{const m=document.querySelector('.maniglia');const r=m.getBoundingClientRect();const g=document.querySelector('.riga-grip');const rg=g?g.getBoundingClientRect():null;return 'blocco '+Math.round(r.width)+'x'+Math.round(r.height)+(rg?'; indice '+Math.round(rg.width)+'x'+Math.round(rg.height):'')})()"));
await b.vai(BASE + '?demo'); await pausa(500);
log('  riga-grip indice (visibile al passaggio): ' + await b.js("(()=>{const g=document.querySelector('.riga-lez .riga-grip');const r=g.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)})()"));
log('  html lang=' + await b.js('document.documentElement.lang') + '; title=' + await b.js('document.title') + '; viewport meta=' + await b.js("document.querySelector('meta[name=viewport]').content"));
await b.vai(BASE); await tutti12(b); await pausa(300);
log('  intestazioni in modifica: ' + (await b.ax()).filter((n) => n.ruolo === 'heading' && !n.ignorato).map((n) => 'h' + n.stati.level + ':"' + n.nome + '"').join(' | '));
writeFileSync('risultati-varie.txt', out.join('\n')); b.chiudi();
