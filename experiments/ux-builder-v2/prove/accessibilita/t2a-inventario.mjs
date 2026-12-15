import { avvia, BASE, pausa } from './cdp.mjs';
import { PAGINA, nomiAx } from './inventario.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = [];
const stato = async (nome, radice) => {
  const p = await b.js(PAGINA); const n = await nomiAx(b, radice);
  const r = [`\n--- ${nome} ---`, `controlli resi: ${p.totale} (di cui opacita0/pointer-events:none finche non c'e fuoco/hover: ${p.oculti}); nomi AX interattivi: ${n.n}; piu piccoli: ${p.minimi.join(' ; ')}`];
  if (p.piccoli.length) r.push(`<24px (${p.piccoli.length}): ` + p.piccoli.join(' ; '));
  if (p.invisibiliFocalizzabili.length) r.push(`focalizzabili ma invisibili (${p.invisibiliFocalizzabili.length}): ` + p.invisibiliFocalizzabili.join(' ; '));
  if (p.fuoriSchermo.length) r.push(`fuori schermo (${p.fuoriSchermo.length}): ` + p.fuoriSchermo.join(' ; '));
  if (p.tabindexPositivo.length) r.push('tabindex>0: ' + p.tabindexPositivo.join(';'));
  if (n.vuoti.length) r.push('NOMI VUOTI: ' + n.vuoti.join(','));
  if (n.duplicati.length) r.push('nomi duplicati: ' + n.duplicati.join(' ; '));
  out.push(...r); console.log(r.join('\n'));
};
const chiudiDlg = async () => { await b.tasto('Escape'); await pausa(250); };
await b.vai(BASE);
await stato('S1 pagina vuota');
await b.clicTesto('button', 'Parti da un modello'); await pausa(400); await stato('S2 galleria modelli', 'dialog'); await chiudiDlg();
await b.clicTesto('button', 'Scorciatoie da tastiera'); await pausa(400); await stato('S3 scorciatoie', 'dialog'); await chiudiDlg();
await b.clicTesto('.barra button', 'Tema'); await pausa(500); await stato('S4 tema', 'dialog'); await chiudiDlg();
await b.clicTesto('button', 'Parti da zero'); await pausa(400); await stato('S5 libreria (da pagina vuota)', 'dialog'); await chiudiDlg();
await tutti12(b); await pausa(300);
await stato('S6 12 blocchi (ultimo selezionato, pannello chiuso)');
await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); await pausa(200);
await stato('S7 12 blocchi con pannello proprieta aperto');
for (const t of ['quiz', 'schede', 'immagine']) {
  const id = await b.js(`__builder.stato().blocchi.find(x=>x.tipo==='${t}').id`); await b.js(`__builder.bu.seleziona('${id}')`); await pausa(250);
  await stato(`S8 blocco ${t} selezionato + pannello`);
}
// vai a lezione, trasforma, slash, formattazione
await b.js("document.querySelectorAll('.piu')[1].focus()"); await b.tasto('Enter'); await pausa(400); await stato('S9 libreria (da +)', 'dialog'); await chiudiDlg();
await b.tasto('k', { mod: 2 }); await pausa(400); out.push('Ctrl+K dialog aperto: ' + await b.js("!!document.querySelector('dialog[open]')")); await stato('S10 vai a una lezione', 'dialog'); await chiudiDlg();
await b.vai(BASE + '?demo'); await pausa(400);
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(400); await stato('S11 anteprima demo');
await b.clicTesto('.segmento', 'Smartphone'); await pausa(300); await stato('S12 anteprima smartphone');
writeFileSync('risultati-inventario.txt', out.join('\n'));
console.log(b.log);
b.chiudi();
