import { avvia, BASE, pausa } from './cdp.mjs';
const b = await avvia({ w: 683, h: 384 });
await b.dim(683, 384, 1); await b.vai(BASE + '?demo'); await pausa(500);
const sosteFuori = new Set(); await b.js('document.activeElement.blur()');
for (let i = 0; i < 40; i++) { await b.tasto('Tab'); const d = await b.att(); sosteFuori.add(d.split('|')[1]?.trim().slice(0, 25) + (await b.js("document.activeElement.closest('.indice')?'[INDICE]':''"))); }
console.log('Cassetto CHIUSO: soste che toccano l\'indice (non devono esserci):', [...sosteFuori].filter((x) => x.includes('[INDICE]')));
console.log('  indice: visibility=' + await b.js("getComputedStyle(document.querySelector('.indice')).visibility") + ' transform=' + await b.js("getComputedStyle(document.querySelector('.indice')).transform"));
await b.js("document.querySelector('.btn-indice').focus()"); await b.tasto('Enter'); await pausa(400);
console.log('Cassetto APERTO: aria-pressed=' + await b.js("document.querySelector('.btn-indice').getAttribute('aria-pressed')") + '; fuoco=' + await b.att());
const dentro = new Set(); let fuori = 0;
for (let i = 0; i < 40; i++) { await b.tasto('Tab'); const inI = await b.js("!!document.activeElement.closest('.indice')"); if (inI) dentro.add(await b.att()); else fuori++; }
console.log(`  40 Tab: ${dentro.size} controlli distinti nell'indice, ${fuori} soste fuori dall'indice (dietro il cassetto)`);
await b.tasto('Escape'); await pausa(300);
console.log('  Esc: aperto=' + await b.js("document.querySelector('.app').classList.contains('indice-aperto')") + '; fuoco=' + await b.att() + '; aria-pressed=' + await b.js("document.querySelector('.btn-indice').getAttribute('aria-pressed')"));
// Il pulsante indice ha nome e stato
console.log('  AX pulsante indice:', JSON.stringify((await b.ax()).filter((n) => n.nome === 'Indice del corso').map((n) => [n.ruolo, n.stati.pressed])));
// cassetto aperto: sfondo dietro e inerte per il puntatore? e per il lettore (aria-hidden/inert)?
await b.js("document.querySelector('.btn-indice').click()"); await pausa(300);
console.log('  con cassetto aperto, il tavolo e inert/aria-hidden? inert=' + await b.js("!!document.querySelector('.tavolo').closest('[inert]')") + ' aria-hidden=' + await b.js("document.querySelector('.tavolo').getAttribute('aria-hidden')"));
b.chiudi();
