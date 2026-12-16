import { avvia, URL_V2, attesa, blocchi, copertura } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo' });
// inserisco paragrafo e quiz, poi guardo il pulsante aggiungi-voce della fisarmonica
await b.js(`(()=>{const bu=__builder.bu; bu.seleziona(__builder.stato().blocchi[1].id);})()`);
const fi = (await blocchi(b)).findIndex((x) => x.tipo === 'fisarmonica');
await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[${fi}].scrollIntoView({block:'center'})`); await attesa(300);
const sel = `.elenco-blocchi > .unita:nth-child(${fi + 1}) .aggiungi-voce`;
console.log(await copertura(b, sel));
const c = await b.centroF(null, sel); console.log(c);
console.log(await copertura(b, sel));
await b.clic(c[0], c[1]); await attesa(300);
console.log((await blocchi(b))[fi].voci.length);
await b.shot('e11.png');
b.chiudi();
