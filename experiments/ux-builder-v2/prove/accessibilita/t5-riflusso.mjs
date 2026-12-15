// WCAG 1.4.4 / 1.4.10 / 1.4.12: zoom 200% e 400% (viewport CSS 683x384 e 341x192, equivalenti a 1366x768), piu 320x256.
import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ w: 1366, h: 768 });
const out = []; const log = (s) => { out.push(s); console.log(s); };
const MISURA = `(() => {
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight; const se = document.scrollingElement;
  const r = { vw, vh, paginaOrizzontale: se.scrollWidth > vw + 1, paginaVerticale: se.scrollHeight > vh + 1, scorrimentoOrizzontale: [], tagliati: [], fuoriDestra: [], doppio: [], sovrapposti: 0 };
  const eVisibile = (e) => e.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true });
  const nome = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  for (const e of document.querySelectorAll('body *')) {
    if (!eVisibile(e)) continue; const s = getComputedStyle(e); const rc = e.getBoundingClientRect(); if (rc.width === 0 || rc.height === 0) continue;
    const sx = /(auto|scroll)/.test(s.overflowX), sy = /(auto|scroll)/.test(s.overflowY);
    if (sx && e.scrollWidth > e.clientWidth + 1) { r.scrollOrizzontale = true; r.scrorrimentoOrizzontale; r.scorrimentoOrizzontale.push(nome(e) + ' ' + e.scrollWidth + '>' + e.clientWidth + (sy && e.scrollHeight > e.clientHeight + 1 ? ' (anche verticale: 2D)' : '')); }
    if (sx && sy && e.scrollWidth > e.clientWidth + 1 && e.scrollHeight > e.clientHeight + 1) r.doppio.push(nome(e));
    if (/(hidden|clip)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2 && e.children.length === 0 && e.textContent.trim() && s.textOverflow !== 'ellipsis') r.tagliati.push(nome(e) + ' "' + e.textContent.trim().slice(0, 30) + '" ' + e.scrollWidth + '>' + e.clientWidth);
    if (/(hidden|clip)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2 && e.children.length === 0 && e.textContent.trim() && s.display !== 'inline' && parseFloat(s.lineHeight) > 0 && !/ellipsis/.test(s.textOverflow) && !s.webkitLineClamp) r.tagliati.push('(verticale) ' + nome(e) + ' "' + e.textContent.trim().slice(0, 30) + '" ' + e.scrollHeight + '>' + e.clientHeight);
    // fuori dal bordo destro e non dentro uno scroller orizzontale/nascosto
    if (rc.right > vw + 2 && rc.left < vw) { let p = e.parentElement, dentro = false; while (p && p !== document.body) { const ps = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(ps.overflowX) && p.getBoundingClientRect().right <= vw + 2) { dentro = true; break; } p = p.parentElement; } if (!dentro && !e.closest('[hidden]')) r.fuoriDestra.push(nome(e) + ' right=' + Math.round(rc.right)); }
  }
  r.fuoriDestra = r.fuoriDestra.slice(0, 6); r.tagliati = [...new Set(r.tagliati)].slice(0, 8); r.scorrimentoOrizzontale = [...new Set(r.scorrimentoOrizzontale)].slice(0, 8);
  return r; })()`;
const stati = {
  'pagina vuota': async () => {},
  'pagina con 12 blocchi (quiz selezionato)': async () => { await tutti12(b); const q = await b.js("__builder.stato().blocchi.find(x=>x.tipo==='quiz').id"); await b.js(`__builder.bu.seleziona('${q}')`); },
  'pannello proprieta aperto (quiz)': async () => { await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); },
  'anteprima (12 blocchi)': async () => { await b.js("__builder.bu.impostaUi('pannelloProprieta', false); __builder.bu.impostaUi('modalita','anteprima')"); },
  'anteprima smartphone': async () => { await b.clicTesto('.segmento', 'Smartphone'); },
};
const dialoghi = {
  'libreria': async () => { await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(300); await b.js("document.querySelectorAll('.piu')[1].focus()"); await b.tasto('Enter'); },
  'tema': async () => { await b.clicTesto('.barra button', 'Tema'); },
  'scorciatoie': async () => { await b.clicTesto('button', 'Scorciatoie da tastiera'); },
};
const viewport = [['100% 1366x768', 1366, 768, 1], ['200% (683x384 CSS)', 1366, 768, 2], ['400% (341x192 CSS)', 1366, 768, 4], ['reflow 320x256', 320, 256, 1]];
for (const [nome, w, h, z] of viewport) {
  log(`\n##### ${nome} #####`);
  await b.dim(w, h, z); await b.vai(BASE); await pausa(400);
  for (const [sn, fai] of Object.entries(stati)) {
    await fai(); await pausa(450);
    const m = await b.js(MISURA);
    log(`${sn}: viewport ${m.vw}x${m.vh}; scorrimento orizzontale pagina=${m.paginaOrizzontale}; scroller orizzontali=${m.scorrimentoOrizzontale.length ? m.scorrimentoOrizzontale.join(' ; ') : 'nessuno'}; 2D=${m.doppio.length}; testo tagliato=${m.tagliati.length ? m.tagliati.join(' ; ') : 'nessuno'}; fuori dal bordo destro=${m.fuoriDestra.length ? m.fuoriDestra.join(' ; ') : 'nessuno'}`);
    if (nome.startsWith('400') || nome.startsWith('reflow') || nome.startsWith('200')) await b.shot(`schermate/${nome.split(' ')[0].replace('%', '')}-${sn.split(' ')[0]}-${sn.includes('smartphone') ? 'tel' : sn.includes('pannello') ? 'pan' : sn.includes('12') ? '12' : 'x'}.png`);
  }
  // dialoghi (dalla modalita modifica)
  for (const [dn, fai] of Object.entries(dialoghi)) {
    await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(300);
    await fai(); await pausa(500);
    const m = await b.js(MISURA);
    const dr = await b.js("(()=>{const d=document.querySelector('dialog[open]');if(!d)return null;const r=d.getBoundingClientRect();const corpo=[...d.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+2&&/(auto|scroll)/.test(getComputedStyle(e).overflowY)).map(e=>e.className+' '+e.scrollHeight+'>'+e.clientHeight);const chiudi=d.querySelector('[aria-label=Chiudi]').getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),top:Math.round(r.top),left:Math.round(r.left),scroller:corpo,chiudiVisibile:chiudi.top>=0&&chiudi.bottom<=innerHeight&&chiudi.right<=innerWidth&&chiudi.left>=0,dialogScrollY:d.scrollHeight>d.clientHeight+2}})()");
    log(`finestra ${dn}: ${JSON.stringify(dr)}; pagina oriz=${m.paginaOrizzontale}; scroller oriz=${m.scorrimentoOrizzontale.length ? m.scorrimentoOrizzontale.join(' ; ') : 'nessuno'}; 2D=${m.doppio.length}; tagliato=${m.tagliati.join(' ; ') || 'nessuno'}`);
    if (nome.startsWith('400') || nome.startsWith('200')) await b.shot(`schermate/${nome.split(' ')[0].replace('%', '')}-dlg-${dn}.png`);
    await b.tasto('Escape'); await pausa(300);
  }
}
writeFileSync('risultati-riflusso.txt', out.join('\n')); console.log(b.log); b.chiudi();
