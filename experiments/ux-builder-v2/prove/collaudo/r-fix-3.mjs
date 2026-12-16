import { nuova, attesa, verifica, riepilogo, URL_V2, stato, att } from './r-fix-util.mjs';
const b = await nuova({ w: 1440, h: 900 });
await b.vai(URL_V2 + '?senzasalvataggio', 1000);
const bu = (e) => b.js(`JSON.stringify(__builder.bu.${e})`).then((x) => (x ? JSON.parse(x) : x));
// --- paste su piu righe + grassetto sui caratteri giusti
await bu("inserisciBlocco('paragrafo')"); await attesa(200);
await b.js(`document.querySelector('.blocco [contenteditable]').focus()`);
await b.js(`(()=>{const el=document.querySelector('.blocco [contenteditable]');const dt=new DataTransfer();dt.setData('text/plain','prima riga\\nseconda riga\\nterza riga');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))})()`); await attesa(300);
let dom = await b.js(`document.querySelector('.blocco [contenteditable]').innerHTML`);
let v = (await stato(b))[0].testo;
verifica('incolla multiriga: nessun <div>/<p> nel campo', !/<div|<p/.test(dom), dom);
verifica('incolla multiriga: il valore del nucleo ha i 3 a capo giusti', JSON.stringify(v) === JSON.stringify('prima riga\nseconda riga\nterza riga'), JSON.stringify(v));
// seleziono "terza" (ultima riga) con selezione reale: Range via JS (come mouse) poi Ctrl+B reale
await b.js(`(()=>{const el=document.querySelector('.blocco [contenteditable]');const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n,ult;while(n=w.nextNode())ult=n;const r=document.createRange();r.setStart(ult,0);r.setEnd(ult,5);const s=getSelection();s.removeAllRanges();s.addRange(r)})()`); await attesa(200);
await b.tasto('b', 2, false); await attesa(300);
v = (await stato(b))[0].testo;
const g = Array.isArray(v) ? v.filter((f) => f.g).map((f) => f.t).join('|') : 'nessun frammento';
verifica('Ctrl+B sulla terza riga mette in grassetto "terza" (offset corretti)', g === 'terza', JSON.stringify(v));
// seleziono "seconda" ... in DOM sporco: simulo Chrome che crea <div> (Invio nativo non gestito)
await b.js(`(()=>{const el=document.querySelector('.blocco [contenteditable]');el.innerHTML='prima<div>seconda</div><div>terza</div>';el.dispatchEvent(new InputEvent('input',{bubbles:true}))})()`); await attesa(300);
await b.js(`(()=>{const el=document.querySelector('.blocco [contenteditable]');const t=el.querySelectorAll('div')[1].firstChild;const r=document.createRange();r.setStart(t,0);r.setEnd(t,5);const s=getSelection();s.removeAllRanges();s.addRange(r)})()`); await attesa(250);
await b.tasto('b', 2, false); await attesa(300);
v = (await stato(b))[0].testo;
const g2 = Array.isArray(v) ? v.filter((f) => f.g).map((f) => f.t).join('|') : 'nessuno';
verifica('DOM con <div>: la stessa regola di conteggio -> "terza" e in grassetto', g2 === 'terza', JSON.stringify(v));

// --- data-campo: avviso con titolo = testo; selezione nel titolo + Ctrl+B non formatta il testo
await bu("inserisciBlocco('avviso')"); await attesa(200);
const id = (await stato(b)).at(-1).id;
await bu(`modificaCampo('${id}','titolo','Nota')`); await bu(`modificaCampo('${id}','testo','Nota')`); await attesa(200);
await b.js(`(()=>{const el=document.querySelector('.b-avviso-titolo');el.focus();const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r)})()`); await attesa(250);
await b.tasto('b', 2, false); await attesa(300);
const blk = (await stato(b)).at(-1);
verifica('data-campo: Ctrl+B nel titolo non formatta il campo testo', !Array.isArray(blk.testo) && blk.testo === 'Nota', JSON.stringify(blk.testo));
console.log(riepilogo());
b.chiudi();
