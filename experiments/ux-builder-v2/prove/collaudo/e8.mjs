import { avvia, URL_V2, attesa, blocchi, tipi } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo' });
const desc = () => b.js(`(()=>{const e=document.activeElement; if(!e||e===document.body) return 'BODY (fuoco perso)'; return e.tagName+' "'+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)+'"'})()`);
async function campoN(i) { await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[${i}].scrollIntoView({block:'center'})`); await attesa(300);
  const c = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[${i}].querySelector('[contenteditable]'); const r=e.getBoundingClientRect(); return [Math.round(r.x+20),Math.round(r.y+10)]})()`); await b.clic(c[0], c[1]); }
for (const dir of ['ArrowUp', 'ArrowDown']) {
  await campoN(3);
  console.log('campo, prima', await desc());
  await b.tasto(dir, 1); await attesa(300); console.log('campo, dopo Alt+' + dir, await desc());
  await b.tasto('x'); await attesa(200); console.log('digito x ->', await b.js(`JSON.stringify(__builder.stato().blocchi.map(x=>x.testo?.slice?.(-3)).slice(0,6))`));
}
// dalla barra del blocco (clic)
await campoN(3); await b.clicSel('.barra-blocco [data-azione="su"]'); await attesa(300); console.log('barra su ->', await desc());
// Ctrl+D da cornice
await b.tasto('Escape'); console.log('Esc', await desc()); await b.tasto('d', 2); await attesa(300); console.log('Ctrl+D da cornice ->', await desc());
b.chiudi();
