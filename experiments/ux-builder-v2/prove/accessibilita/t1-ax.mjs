import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = [];
const sez = async (titolo, sel) => { out.push(`\n===== ${titolo} =====`); out.push(...await b.axAlbero(sel)); };
const click = async (sel) => { await b.clicSel(sel); await pausa(400); };
await b.vai(BASE);
// galleria modelli (dalla pagina vuota)
await click('.porta:not(.principale)'); await sez('A galleria modelli', 'dialog');
await b.tasto('Escape'); await pausa(200);
// scorciatoie
await b.clicTesto('button','Scorciatoie da tastiera'); await pausa(400); await sez('B finestra scorciatoie', 'dialog'); await b.tasto('Escape'); await pausa(200);
// tema
await b.clicTesto('.barra button','Tema'); await pausa(500); out.push('tema dialog? ' + await b.js("!!document.querySelector('dialog[open]')")); await sez('C pannello tema', 'dialog'); await b.tasto('Escape'); await pausa(200);
await tutti12(b); await pausa(300);
// libreria
await b.js("document.querySelectorAll('.piu')[1].focus()"); await b.tasto('Enter'); await pausa(500);
await sez('D libreria aperta', 'dialog');
await b.tasto('Escape'); await pausa(200);
// pannello proprieta su quiz
await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); await pausa(200);
const qid = await b.js("__builder.stato().blocchi.find(x=>x.tipo==='quiz').id"); await b.js(`__builder.bu.seleziona('${qid}')`); await pausa(300);
await sez('E pannello proprieta (quiz)', '.pannello');
const iid = await b.js("__builder.stato().blocchi.find(x=>x.tipo==='immagine').id"); await b.js(`__builder.bu.seleziona('${iid}')`); await pausa(300);
await sez('F pannello proprieta (immagine)', '.pannello');
// anteprima popolata (corso demo)
await b.vai(BASE+'?demo'); await pausa(500);
const lez = await b.js("__builder.bu.leggi().contenuti.capitoli.flatMap(c=>c.lezioni).map(l=>l.id+':'+l.blocchi.length+':'+[...new Set(l.blocchi.map(x=>x.tipo))].length).join(' ')"); out.push('lezioni demo (id:blocchi:tipi) '+lez);
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(400);
await sez('G anteprima (12 blocchi)', '.anteprima');
writeFileSync('ax-sezioni.txt', out.join('\n'));
console.log(out.join('\n')); console.log(b.log);
b.chiudi();
