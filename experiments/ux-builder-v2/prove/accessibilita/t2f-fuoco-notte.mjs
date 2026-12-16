// Anello di fuoco: spessore e contrasto (anello e alone) sul fondo reale, nell'interfaccia e dentro il foglio con i 4 preset.
import { avvia, BASE, pausa, rapporto } from './cdp.mjs';
import { INFO } from './fuoco.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ w: 1440, h: 900 });
const out = []; const log = (s) => { out.push(s); console.log(s); };
const colAlone = (ombra) => { const m = ombra.match(/rgba?\(([^)]+)\)/); return m ? m[1].split(/[ ,]+/).slice(0, 3).map(Number) : null; };
async function sweep(nome, max) {
  let minAnello = 99, minAlone = 99, wmin = 99, n = 0, peggiore = '';
  await b.js('document.activeElement.blur()');
  for (let i = 0; i < max; i++) { await b.tasto('Tab'); const f = await b.js(INFO); if (f.corpo) break; n++;
    const ca = rapporto(f.outlineColor, f.sfondo); const al = colAlone(f.ombra); const ch = al ? rapporto(al, f.sfondo) : 0;
    const miglior = Math.max(ca, ch); // l'indicatore e visibile se almeno uno dei due (anello o alone) stacca dal fondo
    if (f.outlineW < wmin) wmin = f.outlineW; if (miglior < minAnello) { minAnello = miglior; peggiore = f.desc + ` anello ${ca.toFixed(2)} alone ${ch.toFixed(2)}`; } if (ca < minAlone) minAlone = ca; }
  log(`${nome}: ${n} soste; anello min ${wmin}px; contrasto anello/fondo min ${minAlone.toFixed(2)}:1; contrasto MIGLIORE tra anello e alone, minimo ${minAnello.toFixed(2)}:1 (peggiore: ${peggiore})`);
}
await b.vai(BASE + '?demo'); await pausa(400);
await sweep('interfaccia + foglio, preset oceano (modifica)', 80);
for (const p of ['foresta', 'terracotta', 'notte']) {
  await b.js(`__builder.bu.applicaPreset('${p}')`); await pausa(300); await sweep(`modifica, preset ${p}`, 80);
}
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(400);
for (const p of ['oceano', 'foresta', 'terracotta', 'notte']) {
  await b.js(`__builder.bu.applicaPreset('${p}'); __builder.bu.impostaUi('modalita','modifica'); __builder.bu.impostaUi('modalita','anteprima')`); await pausa(400); await sweep(`anteprima, preset ${p}`, 60);
}
// un campo e un pulsante in vari stati: stile del fuoco del campo di testo (contenteditable)
await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(300);
await b.js("document.querySelector('.b-paragrafo-testo, .lezione-titolo').focus()"); const f = await b.js(INFO);
log(`Campo di testo (contenteditable) col fuoco: anello ${f.outlineW}px ${f.outlineStyle} offset ${f.outlineOffset} colore ${JSON.stringify(f.outlineColor)} focus-visible=${f.focusVisible}`);
writeFileSync('risultati-fuoco-preset.txt', out.join('\n')); b.chiudi();
