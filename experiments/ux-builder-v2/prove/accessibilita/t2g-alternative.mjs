// 2.5.7: ogni spostamento fatto trascinando ha un'alternativa con un solo puntatore/tastiera. Si provano con eventi reali.
import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
const b = await avvia({ w: 1440, h: 900 });
const log = (s) => console.log(s);
await b.vai(BASE + '?demo'); await pausa(500);
const ordine = () => b.js("__builder.stato().blocchi.map(x=>x.tipo[0]+x.tipo.slice(1,3)).join(' ')");
// blocchi
await b.vai(BASE); await tutti12(b); await pausa(300);
const id = await b.js("(()=>{const x=__builder.stato().blocchi.find(x=>x.tipo==='avviso');__builder.bu.seleziona(x.id);return x.id})()"); await pausa(300);
log('blocchi: ' + await ordine());
await b.js(`document.querySelector('.blocco[data-blocco-id="${id}"]').focus()`);
await b.tasto('ArrowUp', { mod: 1 }); log('Alt+Su dalla cornice  : ' + await ordine());
await b.js(`document.querySelector('.blocco[data-blocco-id="${id}"] .campo-testo').focus()`); await b.tasto('ArrowDown', { mod: 1 }); log('Alt+Giu da dentro il campo: ' + await ordine());
await b.clicTesto('.barra-blocco button', 'Sposta il blocco su'); log('clic sul pulsante "Sposta il blocco su": ' + await ordine());
// voci
const e = await b.js("(()=>{const x=__builder.stato().blocchi.find(x=>x.tipo==='elenco');__builder.bu.seleziona(x.id);return x.voci.map(v=>v.id).length})()"); await pausa(200);
await b.js("__builder.bu.modificaVoce(__builder.stato().blocchi.find(x=>x.tipo==='elenco').id, __builder.stato().blocchi.find(x=>x.tipo==='elenco').voci[0].id,'testo','prima'); 1");
const voci = () => b.js("__builder.stato().blocchi.find(x=>x.tipo==='elenco').voci.map(v=>v.testo||'-').join(',')");
log('voci elenco: ' + await voci()); await b.js("document.querySelector('button.azioni[aria-label=\"Azioni della voce 1 di 3\"]').focus()"); await pausa(700); await b.tasto('Enter'); await pausa(150); await b.tasto('ArrowDown'); await b.tasto('ArrowDown'); await b.tasto('Enter'); /* menu "...": Duplica, Sposta su (non disponibile se prima), Sposta giu */ log('Sposta giu: voce 1 -> ' + await voci());
// indice: menu riga + tastiera
await b.vai(BASE + '?demo'); await pausa(500);
const lez = () => b.js("[...document.querySelectorAll('.riga-lez')].map(x=>x.textContent.trim().slice(0,10)).slice(0,4).join(' | ')");
log('indice (prime lezioni): ' + await lez());
await b.js("document.querySelector('.riga-lez.corrente .riga-menu').focus()"); await b.tasto('Enter'); await pausa(250);
log('menu riga: ' + await b.js("[...document.querySelectorAll('.menu:not([hidden]) [role=menuitem]')].map(x=>x.textContent.trim().slice(0,22)).join(' | ')"));
await b.tasto('Escape'); await pausa(150);
await b.js("document.querySelector('.riga-lez.corrente').focus()"); await b.tasto('ArrowDown', { mod: 1 }); await pausa(300); log('Alt+Giu sulla lezione: ' + await lez() + ' | fuoco: ' + await b.att());
for (let i = 0; i < 3; i++) await b.tasto('ArrowDown', { mod: 1 }); await pausa(300);
log('Alt+Giu x3 (attraversa i capitoli): capitolo della lezione corrente = ' + await b.js("(()=>{const l=__builder.bu.leggi();return l.contenuti.capitoli.findIndex(c=>c.lezioni.some(x=>x.id===l.selezione.lezioneId))+1})()"));
// capitolo con tastiera
await b.js("document.querySelector('.riga-cap').focus()"); await b.tasto('ArrowDown', { mod: 1 }); await pausa(300);
log('Alt+Giu sul capitolo 1: ordine capitoli = ' + await b.js("__builder.bu.leggi().contenuti.capitoli.map(c=>c.titolo.slice(0,10)).join(' | ')"));
b.chiudi();
