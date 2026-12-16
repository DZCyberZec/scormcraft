import { avvia, BASE, pausa } from './cdp.mjs';
import { INFO, valuta } from './fuoco.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = [];
const log = (s) => { out.push(s); console.log(s); };
async function sweep(nome, max = 160) {
  log(`\n=== Sweep Tab: ${nome} ===`);
  const visti = []; const problemi = []; let corpo = 0; let primo = null;
  for (let i = 0; i < max; i++) {
    await b.tasto('Tab');
    const f = await b.js(INFO);
    if (f.corpo) { corpo++; visti.push('<BODY>'); if (i > 0 && corpo > 1) break; continue; }
    if (primo === null) primo = f.desc; else if (f.desc === primo && i > 2) { visti.push('(ritorno al primo)'); break; }
    const v = valuta(f); visti.push(f.desc);
    if (!v.ok || !f.focusVisible || f.oscurato || !f.inVista || f.opacita < 1) problemi.push(`${f.desc} -> outline ${f.outlineW}px ${f.outlineStyle} offset ${f.outlineOffset} contrasto ${v.contrastoFuori} fv=${f.focusVisible} oscurato=${f.oscurato}${f.copertoDa ? '(' + f.copertoDa + ')' : ''} inVista=${f.inVista} opacita=${f.opacita}`);
  }
  log(`soste di Tab: ${visti.length}; fuoco finito sul corpo: ${corpo} volte`);
  log(visti.map((v, i) => `${String(i + 1).padStart(3)} ${v}`).join('\n'));
  log(problemi.length ? `PROBLEMI FUOCO (${problemi.length}):\n` + problemi.join('\n') : 'Nessun problema di fuoco (outline>=2px, contrasto>=3:1, non oscurato, in vista).');
  return visti.length;
}
// 1) pagina vuota
await b.vai(BASE);
await b.js('document.activeElement.blur()');
await sweep('pagina vuota (primo accesso)');
// 2) shift+tab: stesso numero?
let n = 0; await b.js('document.activeElement.blur()'); const set = new Set();
for (let i = 0; i < 80; i++) { await b.tasto('Tab', { mod: 8 }); const f = await b.js(INFO); if (f.corpo) { n++; if (n > 1) break; continue; } if (set.has(f.desc)) break; set.add(f.desc); }
log(`Shift+Tab: ${set.size} soste distinte, fuoco sul corpo ${n}`);
// 3) pagina con 12 blocchi, pannello aperto
await b.vai(BASE); await tutti12(b); await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); await pausa(300);
const qid = await b.js("__builder.stato().blocchi.find(x=>x.tipo==='quiz').id"); await b.js(`__builder.bu.seleziona('${qid}')`); await pausa(300);
await b.js('document.activeElement.blur()');
await sweep('12 blocchi, quiz selezionato, pannello aperto', 260);
// 4) anteprima demo
await b.vai(BASE + '?demo'); await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(400); await b.js('document.activeElement.blur()');
await sweep('anteprima demo');
writeFileSync('risultati-tab.txt', out.join('\n'));
console.log(b.log); b.chiudi();
