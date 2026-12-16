import { avvia, URL_V2, attesa, blocchi } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo' });
await b.clicSel('.elenco-blocchi > .unita:nth-child(2) > .tra .piu'); await attesa(250); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(300);
const c = await b.centroF(null, '.elenco-blocchi > .unita:nth-child(2) > .tra .piu'); console.log(c);
await b.clic(c[0], c[1]); await attesa(300);
console.log(await b.js(`!!document.querySelector('dialog[open]')`), await b.js(`document.activeElement.className`));
await b.shot('e10.png');
b.chiudi();
