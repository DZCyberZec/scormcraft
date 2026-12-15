import { avvia, URL_V2, attesa, blocchi, verifica, riepilogo } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
await b.js(`__builder.bu.inserisciBlocco('immagine')`); await attesa(300);
await b.clicSel('button[aria-label="Proprietà del blocco"]'); await attesa(300);
const cornice = await b.js(`(()=>{const e=document.querySelector('.blocco'); const r=e.getBoundingClientRect(); return [Math.round(r.right-60),Math.round(r.y+r.height/2)]})()`);
await b.clic(cornice[0], cornice[1]); await attesa(300);
const opz = await b.js(`[...document.querySelector('#pp-proporzione, .pannello select').options].map(o=>o.value+':'+o.text).join(' | ')`);
console.log('opzioni', opz, '| id select', await b.js(`document.querySelector('.pannello select').id`));
const prima = JSON.stringify((await blocchi(b))[0]);
// tastiera: focus sul select e freccia (senza popup)
await b.js(`document.querySelector('.pannello select').focus()`);
await b.tasto('ArrowDown', 0, false); await attesa(200);
console.log('valore select dopo freccia', await b.js(`document.querySelector('.pannello select').value`));
const dopo1 = JSON.stringify((await blocchi(b))[0]);
// cambio via JS + evento change (come farebbe il popup nativo)
await b.js(`(()=>{const s=document.querySelector('.pannello select'); s.value=[...s.options].find(o=>o.value!==s.value).value; s.dispatchEvent(new Event('change',{bubbles:true}));})()`); await attesa(200);
const dopo2 = JSON.stringify((await blocchi(b))[0]);
console.log('dati:', prima === dopo1 ? 'freccia: nessun cambio' : 'freccia: cambia', '|', dopo1 === dopo2 ? 'change JS: nessun cambio' : 'change JS: cambia');
console.log('stile frame', await b.js(`getComputedStyle(document.querySelector('.blocco img, .blocco .immagine-finta, .blocco [class*=immagine]')).aspectRatio`));
verifica('Proporzioni (menu a tendina): il cambio arriva ai dati (via evento change)', dopo1 !== dopo2 || prima !== dopo1, '');
riepilogo(); b.chiudi();
