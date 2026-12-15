import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = []; const log = (s) => { out.push(s); console.log(s); };
const dlg = () => b.js("!!document.querySelector('dialog[open]')");
const ID = async (t) => b.js(`__builder.stato().blocchi.find(x=>x.tipo==='${t}')?.id`);
async function trappola(nome, n = 45) { // Tab e Shift+Tab dentro una finestra modale: il fuoco non deve uscire
  const dentro = new Set(); let fuori = 0;
  for (let i = 0; i < n; i++) { await b.tasto('Tab'); const d = await b.js("(()=>{const a=document.activeElement;return a.closest('dialog')?a.tagName+':'+(a.getAttribute('aria-label')||a.textContent.trim().slice(0,20)):'FUORI '+a.tagName})()"); if (d.startsWith('FUORI')) fuori++; else dentro.add(d); }
  for (let i = 0; i < 10; i++) { await b.tasto('Tab', { mod: 8 }); const d = await b.js("document.activeElement.closest('dialog')?'in':'FUORI'"); if (d !== 'in') fuori++; }
  log(`  [${nome}] ciclo di Tab: ${dentro.size} controlli distinti dentro la finestra, uscite dal dialogo: ${fuori}`);
}
async function ritorno(nome, apri, attesoDesc) {
  await apri(); await pausa(450);
  const aperto = await dlg(); const dentro = await b.att();
  log(`${nome}: aperto=${aperto}; fuoco iniziale = ${dentro}`);
  await trappola(nome);
  await b.tasto('Escape'); await pausa(300);
  const dopo = await b.att();
  log(`  dopo Esc: finestra aperta=${await dlg()}; fuoco = ${dopo}${attesoDesc ? (dopo.includes(attesoDesc) ? '  [OK, torna all\'origine]' : '  [ATTESO: ' + attesoDesc + ']') : ''}`);
}
await b.vai(BASE);
log('=== Ritorno del fuoco e trappole ===');
await ritorno('Scorciatoie (clic sul pulsante)', () => b.clicTesto('button', 'Scorciatoie da tastiera'), 'Scorciatoie da tastiera');
await ritorno('Tema (clic)', () => b.clicTesto('.barra button', 'Tema'), 'Tema');
// da tastiera: focus sul pulsante, Invio
await ritorno('Tema (Invio da tastiera)', async () => { await b.js("[...document.querySelectorAll('.barra button')].find(x=>x.textContent.includes('Tema')).focus()"); await b.tasto('Enter'); }, 'Tema');
await ritorno('Galleria modelli (porta)', () => b.clicTesto('button', 'Parti da un modello'), 'Parti da un modello');
await ritorno('Libreria da "Parti da zero"', () => b.clicTesto('button', 'Parti da zero'), 'Parti da zero');
await ritorno('Vai a una lezione (Ctrl+K)', async () => { await b.tasto('k', { mod: 2 }); }, null);
// scelta di un modello dalla pagina vuota: dove va il fuoco quando l'origine sparisce?
await b.vai(BASE); await b.clicTesto('button', 'Parti da un modello'); await pausa(400); await b.tasto('Enter'); await pausa(500);
log(`Modello scelto da pagina vuota: finestra aperta=${await dlg()}; blocchi=${await b.js('__builder.stato().blocchi.length')}; fuoco = ${await b.att()}`);
// libreria: scelta con Invio da "Parti da zero"
await b.vai(BASE); await b.clicTesto('button', 'Parti da zero'); await pausa(400); await b.scrivi('quiz'); await pausa(200); await b.tasto('Enter'); await pausa(500);
log(`Libreria: cerco "quiz" + Invio: blocchi=${await b.js("__builder.stato().blocchi.map(x=>x.tipo).join()")}; fuoco = ${await b.att()}`);
// libreria dal "+" con la tastiera
await b.js("document.querySelector('.piu').focus()"); await b.tasto('Enter'); await pausa(400);
await b.tasto('Escape'); await pausa(300); log('"+" -> Esc: fuoco = ' + await b.att());
// Libreria via Ctrl+/ (origine = elemento col fuoco)
await b.js("document.querySelector('.b-quiz-domanda')?.focus()"); await b.tasto('/', { mod: 2 }); await pausa(400);
log('Ctrl+/ dal campo domanda: finestra=' + await dlg()); await b.tasto('Escape'); await pausa(300); log('  dopo Esc: fuoco = ' + await b.att());
// Esc dal campo -> cornice -> Esc -> deseleziona
await b.js("document.querySelector('.b-quiz-domanda').focus()"); await b.tasto('Escape'); log('Esc dal campo: fuoco = ' + await b.att());
await b.tasto('Escape'); log('Esc dalla cornice: selezione=' + await b.js('__builder.stato().selezione.bloccoId') + '; fuoco = ' + await b.att());
// --- menu "Trasforma in"
await b.vai(BASE); await tutti12(b); await pausa(300);
await b.js(`__builder.bu.seleziona('${await ID('paragrafo')}')`); await pausa(300);
await b.clicTesto('.barra-blocco .barra-trasforma', 'Trasforma'); await pausa(300);
log('Menu Trasforma in: aperto=' + await b.js("!document.querySelector('.barra-blocco .menu').hidden") + '; fuoco = ' + await b.att() + '; aria-expanded=' + await b.js("document.querySelector('.barra-trasforma').getAttribute('aria-expanded')"));
await b.tasto('ArrowDown'); log('  ArrowDown -> ' + await b.att());
await b.tasto('Escape'); log('  Esc -> aperto=' + await b.js("!document.querySelector('.barra-blocco .menu').hidden") + '; fuoco = ' + await b.att());
await b.clicTesto('.barra-blocco .barra-trasforma', 'Trasforma'); await b.tasto('Tab'); log('  Tab dal menu -> aperto=' + await b.js("!document.querySelector('.barra-blocco .menu').hidden") + '; fuoco = ' + await b.att());
// --- trasforma: scelta con Invio e dove va il fuoco
await b.clicTesto('.barra-blocco .barra-trasforma', 'Trasforma'); await b.tasto('Enter'); await pausa(400);
log('  Invio su prima voce: blocchi tipo=' + await b.js("__builder.stato().blocchi[1].tipo") + '; fuoco = ' + await b.att());
// --- menu azioni dell'indice
await b.js("document.querySelector('.riga-lez .riga-menu').focus()"); await b.tasto('Enter'); await pausa(300);
log('Menu azioni riga: fuoco = ' + await b.att() + '; menu visibile=' + await b.js("!!document.querySelector('.menu:not([hidden])') "));
await b.tasto('Escape'); await pausa(200); log('  Esc -> fuoco = ' + await b.att());
// --- pannello proprieta
await b.js(`__builder.bu.seleziona('${await ID('quiz')}')`); await pausa(300);
await b.js(`document.querySelector('.blocco[data-blocco-id="${await ID('quiz')}"]').focus()`); await b.tasto('Enter', { mod: 1 }); await pausa(400);
log('Alt+Invio sul blocco: pannello aperto=' + await b.js("__builder.bu.leggi().ui.pannelloProprieta") + '; fuoco = ' + await b.att());
await b.tasto('Escape'); await pausa(300); log('  Esc: pannello aperto=' + await b.js("__builder.bu.leggi().ui.pannelloProprieta") + '; fuoco = ' + await b.att());
await b.clicTesto('.barra button', 'Proprietà del blocco'); await pausa(300);
log('Clic "Proprieta del blocco" (barra alta): pannello=' + await b.js("__builder.bu.leggi().ui.pannelloProprieta") + '; fuoco = ' + await b.att());
await b.clicTesto('.pannello button', 'Chiudi'); await pausa(300);
log('  clic "Chiudi il pannello": pannello=' + await b.js("__builder.bu.leggi().ui.pannelloProprieta") + '; fuoco = ' + await b.att());
// tastiera: Tab fino a "Chiudi", Invio
await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); await pausa(200);
await b.js("document.querySelector('.pannello button[aria-label*=\"Chiudi\"]').focus()"); await b.tasto('Enter'); await pausa(300);
log('  Invio su "Chiudi il pannello": pannello=' + await b.js("__builder.bu.leggi().ui.pannelloProprieta") + '; fuoco = ' + await b.att());
// --- annulla/ripristina disabilitati
log('Annulla aria-disabled=' + await b.js("document.querySelector('button[aria-label=Annulla]').getAttribute('aria-disabled')") + ' disabled=' + await b.js("document.querySelector('button[aria-label=Annulla]').disabled"));
writeFileSync('risultati-focus.txt', out.join('\n')); console.log(b.log); b.chiudi();
