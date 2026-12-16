import { avvia, URL_V2, attesa } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo' });
await b.clicTesto('button', 'Tema'); await attesa(400);
const stato = () => b.js(`JSON.stringify(__builder.bu.leggi().tema.preset+' '+__builder.bu.leggi().tema.colori.sfondo)`);
// scorri in fondo la finestra
await b.js(`(()=>{const d=document.querySelector('dialog[open]'); for(const e of [d,...d.querySelectorAll('*')]) if(e.scrollHeight>e.clientHeight+20 && getComputedStyle(e).overflowY!=='visible') e.scrollTop=e.scrollHeight;})()`); await attesa(300);
console.log('prima', await stato());
const c = await b.centroF(null, 'dialog[open] .preset', 'Notte'); console.log('centro', c);
await b.clic(c[0], c[1]); await attesa(300);
console.log('dopo', await stato());
await b.shot('e5.png');
b.chiudi();
