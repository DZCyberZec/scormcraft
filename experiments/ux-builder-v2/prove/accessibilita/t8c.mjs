import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
const b = await avvia({ w: 1366, h: 768 });
await b.vai(BASE); await tutti12(b); await pausa(300);
await b.js("document.querySelector('button.radio[aria-label^=\"Risposta corretta: risposta 1\"]').focus()"); const a = await b.att();
await b.tasto('ArrowDown'); console.log('Quiz in modifica: tabindex radio =', await b.js("[...document.querySelectorAll('button.radio')].map(r=>r.tabIndex).join()"), '; ArrowDown da', a.split('|')[1].trim(), '->', (await b.att()).split('|')[1].trim());
// pannello: gruppi a segmenti (role=radiogroup?) con frecce
await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); const id = await b.js("__builder.stato().blocchi.find(x=>x.tipo==='avviso').id"); await b.js(`__builder.bu.seleziona('${id}')`); await pausa(300);
console.log('Pannello avviso, ruoli dei controlli:', await b.js("[...document.querySelectorAll('.pannello [role]')].map(e=>e.getAttribute('role')+':'+(e.getAttribute('aria-label')||e.textContent.trim().slice(0,14))).join(' | ')"));
const r = await b.js("document.querySelector('.pannello [role=radio]')?1:0"); if (r) { await b.js("document.querySelector('.pannello [role=radio]').focus()"); const x = await b.att(); await b.tasto('ArrowRight'); console.log('  frecce nel gruppo del pannello:', x.split('|')[1].trim(), '->', (await b.att()).split('|')[1].trim()); }
b.chiudi();
