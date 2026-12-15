// D: stesse operazioni nella demo precedente (v1) con clic reali
import { avvia, URL_V1, attesa } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ url: URL_V1 });
const out = [];
const cnt = () => `${b.conta.clic} clic${b.conta.tasti ? ' + ' + b.conta.tasti + ' tasti' : ''}`;
// la demo apre la pagina 4 "Il primo giorno"; conta i blocchi nel DOM
const nb = () => b.js(`document.querySelectorAll('#pagina .blocco').length`);
const ordine = () => b.js(`JSON.stringify([...document.querySelectorAll('#pagina .blocco')].map(x=>x.dataset.id))`).then(JSON.parse);
console.log('blocchi iniziali', await nb(), await b.js(`document.querySelector('#pagina h1,#pagina .titolo-pagina')?.textContent`));
// 1 paragrafo: "Aggiungi contenuto" dopo il primo blocco, poi "Paragrafo"
b.azzeraConteggio(); const n0 = await nb();
await b.clicSel('#pagina [data-az="ins"]'); await attesa(250);
await b.clicSel('#pagina [data-az="ins-tipo"][data-tipo="paragrafo"]'); await attesa(300);
const f1 = await b.js(`document.activeElement.className+'|'+document.activeElement.getAttribute('contenteditable')`);
out.push(['1', `${cnt()} (blocchi ${n0} -> ${await nb()}; fuoco: ${f1})`]);
console.log('1', out.at(-1)[1]);
// 4 sposta: seleziona 3o blocco con un clic e usa la barra
b.azzeraConteggio(); const o0 = await ordine();
const c = await b.js(`(()=>{const e=document.querySelectorAll('#pagina .blocco')[2]; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return [Math.round(r.x+r.width/2), Math.round(r.y+10)]})()`);
await b.clic(c[0], c[1]); await attesa(250);
console.log('barra visibile?', await b.js(`JSON.stringify([...document.querySelectorAll('[data-az^="sposta"],[data-az=duplica],[data-az=elimina],[data-az=rimuovi]')].map(x=>x.dataset.az+':'+(x.offsetParent!==null)))`));
await b.shot('v1-02-blocco-selezionato.png');
const azioniBarra = await b.js(`JSON.stringify([...document.querySelectorAll('.barra-blocco [data-az], [data-k^="barra"]')].map(x=>x.dataset.az))`);
console.log('barra', azioniBarra);
await b.clicSel('[data-az="sposta-giu"]'); await attesa(250);
const o1 = await ordine();
out.push(['4', `${cnt()} (${o1[3] === o0[2] ? 'spostato' : 'KO'})`]); console.log('4', out.at(-1)[1]);
// 5 duplica
b.azzeraConteggio(); const d0 = await nb();
await b.clicSel('[data-az="duplica"]'); await attesa(300);
out.push(['5', `${cnt()} dal blocco gia selezionato; da zero (selezione + duplica) = ${b.conta.clic + 1} clic (${d0} -> ${await nb()})`]); console.log('5', out.at(-1)[1]);
// 6 elimina e annulla
b.azzeraConteggio(); const e0 = await nb();
await b.clicSel('[data-az="elimina"], [data-az="rimuovi"]'); await attesa(300);
const e1 = await nb();
await b.clicSel('[data-az="annulla"]'); await attesa(300);
out.push(['6', `${cnt()} dal blocco gia selezionato; da zero = ${b.conta.clic + 1} clic (${e0} -> ${e1} -> ${await nb()})`]); console.log('6', out.at(-1)[1]);
writeFileSync(new URL('./d-v1.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(b.log.join('\n') || '(console pulita)');
b.chiudi();
