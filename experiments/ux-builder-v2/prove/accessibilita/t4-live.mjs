// Annunci aria-live: si registrano le modifiche del DOM nelle regioni live (role=status/alert, aria-live) durante azioni reali da tastiera.
import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = []; const log = (s) => { out.push(s); console.log(s); };
const OSS = `(() => { if (window.__live) return; window.__live = []; const reg = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; return e?.closest('[aria-live],[role=status],[role=alert]'); };
  new MutationObserver((ms) => { for (const m of ms) { const r = reg(m.target); if (!r) continue; const t = r.textContent.trim(); if (t) window.__live.push({ regione: (r.getAttribute('role') || '') + '/' + (r.getAttribute('aria-live') || '-') + '/atomic=' + (r.getAttribute('aria-atomic') || '-') + '.' + String(r.className).trim().split(/\\s+/)[0], testo: t.slice(0, 160), disp: getComputedStyle(r).display, vis: getComputedStyle(r).visibility, inert: !!r.closest('[inert]'), inDialog: !!r.closest('dialog'), dialogModale: !!r.closest('dialog[open]') }); } })
  .observe(document.body, { subtree: true, childList: true, characterData: true }); })()`;
const vuota = () => b.js('window.__live.length=0');
const letto = async (nome) => { await pausa(300); const l = await b.js('JSON.stringify(window.__live)'); const a = JSON.parse(l); const u = [...new Map(a.map((x) => [x.regione + x.testo, x])).values()]; log(`${nome}\n   ` + (u.length ? u.map((x) => `[${x.regione}${x.disp === 'none' || x.vis === 'hidden' ? ' NASCOSTA' : ''}${x.inert ? ' INERT' : ''}] "${x.testo}"`).join('\n   ') : 'NESSUN ANNUNCIO')); await vuota(); };
await b.vai(BASE); await b.js(OSS); await tutti12(b); await pausa(200); await vuota();
const sel = (t) => b.js(`(()=>{const x=__builder.stato().blocchi.find(x=>x.tipo==='${t}');__builder.bu.seleziona(x.id);document.querySelector('.blocco[data-blocco-id="'+x.id+'"]').focus();return x.id})()`);
log('=== Annunci nelle regioni live ===');
await sel('avviso'); await b.tasto('ArrowDown', { mod: 1 }); await letto('Alt+Giu sposta il blocco');
await b.tasto('ArrowUp', { mod: 1 }); await letto('Alt+Su sposta il blocco');
await b.js("document.querySelector('.barra-blocco [data-azione=\"giu\"]').focus()"); await b.tasto('Enter'); await letto('Pulsante "Sposta giu" (Invio)');
await b.tasto('d', { mod: 2 }); await letto('Ctrl+D duplica');
await sel('avviso'); await b.tasto('Delete'); await letto('Canc elimina il blocco');
await b.tasto('z', { mod: 2 }); await letto('Ctrl+Z annulla');
await b.tasto('z', { mod: 2 | 8 }); await letto('Ctrl+Maiusc+Z ripristina');
await b.tasto('z', { mod: 2 }); await letto('Ctrl+Z (di nuovo)');
// annulla senza cronologia
await b.js("__builder.bu.importa(JSON.parse(JSON.stringify({versione:2,corso:__builder.bu.leggi().contenuti,tema:__builder.bu.leggi().tema})))"); await vuota();
await b.js("document.querySelector('button[aria-label=Annulla]').focus()"); await b.tasto('Enter'); await letto('Annulla senza niente da annullare');
// errori: ultima lezione
await b.js("document.querySelector('.riga-lez').focus()"); await b.tasto('Delete'); await letto('Canc sull\'unica lezione (errore atteso)');
// rinomina con titolo vuoto
await b.js("document.querySelector('.riga-lez').focus()"); await b.tasto('F2'); await pausa(200); await b.tasto('a', { mod: 2 }); await b.tasto('Backspace'); await b.tasto('Enter'); await letto('Rinomina con titolo vuoto (errore atteso)');
await b.tasto('Escape'); await pausa(200);
// ogni voce ha UN solo "..." con menu (Duplica, Sposta su, Sposta giu, Elimina): "elimina l'ultima" = aprire il suo menu e scegliere Elimina da tastiera
const eliminaVia = async (prefisso) => { const sel = `button.azioni[aria-label^="Azioni della ${prefisso}"]`; const n = await b.js(`document.querySelectorAll('${sel}').length`); if (!n) return false; await b.js(`[...document.querySelectorAll('${sel}')].at(-1).focus()`); await pausa(700); await b.tasto('Enter'); await pausa(150); for (let k = 0; k < 3; k++) await b.tasto('ArrowDown'); await b.tasto('Enter'); await pausa(150); return true; };
// quiz: elimina fino a sotto il minimo
await sel('quiz');
for (let i = 0; i < 3; i++) { if (!(await eliminaVia('risposta'))) break; }
await letto('Quiz: elimina risposte fino al minimo (errore atteso)');
// elenco: elimina le voci fino all'ultima
await sel('elenco');
for (let i = 0; i < 4; i++) { if (!(await eliminaVia('voce'))) break; }
await letto('Elenco: elimina voci fino all\'ultima');
// libreria: ricerca
await b.js("document.querySelectorAll('.piu')[1].focus()"); await b.tasto('Enter'); await pausa(300); await vuota(); await b.scrivi('qui'); await letto('Libreria: scrivo "qui"');
await b.scrivi('zzzz'); await letto('Libreria: nessun risultato');
await b.tasto('Escape'); await pausa(200);
// tema
await b.clicTesto('.barra button', 'Tema'); await pausa(400); await vuota();
await b.clicTesto('button', 'Foresta'); await letto('Tema: scelgo il preset Foresta');
await b.js("document.querySelector('input[type=color]').focus()"); 
await b.clicTesto('button', 'Ripristina predefiniti'); await letto('Tema: Ripristina predefiniti');
await b.tasto('Escape'); await pausa(200);
// indice: ricerca
await b.js("document.querySelector('.indice-cerca').focus()"); await vuota(); await b.scrivi('xx'); await letto('Indice: ricerca senza risultati');
// galleria modelli su lezione non vuota
log('\n(Il test della galleria modelli e dello slash e nel file t7-testo-ricco.mjs)');
writeFileSync('risultati-live.txt', out.join('\n')); b.chiudi();
