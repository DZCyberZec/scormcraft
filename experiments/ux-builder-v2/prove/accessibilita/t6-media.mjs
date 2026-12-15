// prefers-reduced-motion, forced-colors, prefers-color-scheme: emulazione con Emulation.setEmulatedMedia.
import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ w: 1440, h: 900 });
const out = []; const log = (s) => { out.push(s); console.log(s); };
const ANIM = `(() => { const r = { transizioni: [], animazioni: [] };
  for (const e of document.querySelectorAll('body *')) { if (!e.checkVisibility()) continue; const s = getComputedStyle(e);
    const td = s.transitionDuration.split(',').map((x) => parseFloat(x) * (x.includes('ms') ? 1 : 1000)); if (td.some((d) => d > 0) && s.transitionProperty !== 'none') r.transizioni.push(e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\\s+/)[0] + ' ' + s.transitionDuration + ' ' + s.transitionProperty.slice(0, 40));
    if (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0) r.animazioni.push(e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\\s+/)[0] + ' ' + s.animationName + ' ' + s.animationDuration); }
  r.transizioni = [...new Set(r.transizioni)].slice(0, 12); r.animazioni = [...new Set(r.animazioni)]; return r; })()`;
async function prepara() { // lezione completa in anteprima con una carta girata e video in riproduzione
  await b.vai(BASE + '?demo'); await pausa(500); await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
}
for (const [nome, feat] of [['no-preference', [{ name: 'prefers-reduced-motion', value: 'no-preference' }]], ['reduce', [{ name: 'prefers-reduced-motion', value: 'reduce' }]]]) {
  await b.media(feat); await prepara();
  await b.clicTesto('.carta', 'Chi e il tuo referente'); await b.clicTesto('.fisa-testa', 'Dove si pranza'); await b.clicTesto('.b-video-gioca', 'Riproduci'); await pausa(120);
  const a = await b.js(ANIM); const web = await b.js('document.getAnimations().map(x=>x.constructor.name+":"+(x.animationName||x.transitionProperty||"")+" "+x.effect.getTiming().duration).slice(0,8)');
  const flip = await b.js("(()=>{const c=document.querySelector('.carta-interno');const s=getComputedStyle(c);return s.transitionDuration+' '+s.transform.slice(0,30)})()");
  log(`prefers-reduced-motion: ${nome} -> transizioni attive: ${JSON.stringify(a.transizioni)}; animazioni CSS: ${JSON.stringify(a.animazioni)}; animazioni Web in corso: ${JSON.stringify(web)}; carta (durata, transform): ${flip}`);
}
// tema "animazioni: ridotte" (impostazione del corso) senza preferenza di sistema
await b.media([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await prepara();
await b.js("__builder.bu.modificaTema('interazioni.animazioni','ridotte'); __builder.bu.impostaUi('modalita','modifica'); __builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
const fl = await b.js("(()=>{const c=document.querySelector('.carta-interno');return getComputedStyle(c).transitionDuration+' | var durata='+getComputedStyle(document.querySelector('.anteprima-pagina')).getPropertyValue('--tema-durata')})()");
log('Tema Animazioni=ridotte (senza preferenza di sistema): carta ' + fl);
// scroll-behavior
log('scroll-behavior in reduce: ' + await b.js("getComputedStyle(document.documentElement).scrollBehavior"));
// --- forced-colors
await b.media([{ name: 'forced-colors', value: 'active' }, { name: 'prefers-reduced-motion', value: 'no-preference' }]);
await b.vai(BASE + '?demo'); await pausa(500); await tutti12(b); await pausa(300);
log('\nforced-colors attivo: ' + await b.js("matchMedia('(forced-colors: active)').matches"));
const stile = (sel) => `(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const s=getComputedStyle(e);return [s.color,s.backgroundColor,s.borderTopColor,s.borderTopWidth,s.outlineColor,s.textDecorationLine,s.forcedColorAdjust].join(' / ')})()`;
const coppie = [
  ['Modifica|Anteprima (segmento scelto vs non scelto)', '.segmento.on', '.segmento:not(.on)'],
  ['Indice: lezione corrente vs altra', '.riga-lez.corrente', '.riga-lez:not(.corrente)'],
];
for (const [n, a, c] of coppie) { const x = await b.js(stile(a)), y = await b.js(stile(c)); log(`${n}\n   scelto: ${x}\n   altro : ${y}\n   -> ${x === y ? 'INDISTINGUIBILI (solo il colore di sfondo li distingueva)' : 'diversi'}`); }
// blocco selezionato / quiz radio corretta / pulsanti toggle
const id = await b.js("__builder.stato().blocchi.find(x=>x.tipo==='quiz').id"); await b.js(`__builder.bu.seleziona('${id}')`); await pausa(300);
const rad = await b.js("[...document.querySelectorAll('.radio')].map(r=>r.getAttribute('aria-checked')+': '+getComputedStyle(r,'::before').backgroundColor+' / '+getComputedStyle(r,'::before').borderTopColor+' / icona '+(getComputedStyle(r.querySelector('.i')).opacity)).join(' | ')");
log('Quiz (modifica) radio della risposta corretta: ' + rad);
await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); await pausa(300);
const prs = await b.js(stile('.barra .btn-icona[aria-pressed="true"]')); log('Pulsante "Proprieta del blocco" premuto: ' + prs + ' | non premuto: (confronto in screenshot)');
await b.shot('schermate/forced-colors-modifica.png');
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
await b.clicTesto('.quiz-scelta', 'Alla reception'); await pausa(200); await b.clicTesto('.scheda-tab', 'Sedi'); await b.clicTesto('.carta', 'Chi'); await pausa(300);
await b.shot('schermate/forced-colors-anteprima.png');
const tab = [await b.js(stile('.scheda-tab[aria-selected="true"]')), await b.js(stile('.scheda-tab[aria-selected="false"]'))]; log('Scheda selezionata vs non: ' + tab[0] + '  ||  ' + tab[1] + (tab[0] === tab[1] ? '  -> INDISTINGUIBILI' : ''));
const qz = [await b.js(stile('.quiz-scelta.giusta')), await b.js(stile('.quiz-scelta:not(.giusta):not(.sbagliata)'))]; log('Quiz risposta giusta vs neutra: ' + qz[0] + '  ||  ' + qz[1] + (qz[0] === qz[1] ? '  -> INDISTINGUIBILI (resta pero il testo "Corretta" e l icona)' : ''));
// focus in forced colors
await b.js("document.querySelector('.quiz-scelta').focus()"); await b.tasto('Tab', { mod: 8 }); await b.tasto('Tab');
const fcs = await b.js("(()=>{const a=document.activeElement;const s=getComputedStyle(a);return a.className+' outline='+s.outlineStyle+' '+s.outlineWidth+' '+s.outlineColor})()"); log('Fuoco in forced-colors: ' + fcs);
// --- color scheme / contrasto
await b.media([{ name: 'forced-colors', value: 'none' }, { name: 'prefers-color-scheme', value: 'dark' }]);
await b.vai(BASE); await pausa(500);
log('\nprefers-color-scheme: dark -> sfondo body ' + await b.js("getComputedStyle(document.body).backgroundColor") + ', color-scheme=' + await b.js("getComputedStyle(document.documentElement).colorScheme") + ' (l\'interfaccia non ha tema scuro: resta chiara, leggibile; i controlli nativi restano chiari)');
await b.media([{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-contrast', value: 'more' }]);
await b.vai(BASE); await pausa(500);
log('prefers-contrast: more -> nessuna regola dedicata (grep): bordo controlli ' + await b.js("getComputedStyle(document.querySelector('.segmenti')).borderTopColor"));
writeFileSync('risultati-media.txt', out.join('\n')); console.log(b.log); b.chiudi();
