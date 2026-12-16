// WCAG 2.1.4: nessuna scorciatoia a un solo carattere sempre attiva. Si premono tasti SINGOLI con il fuoco in vari punti
// (corpo, barra alta, titolo di pagina fuori dai campi, pulsanti) e si controlla che non cambi niente.
import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = []; const log = (s) => { out.push(s); console.log(s); };
const firma = () => b.js("(()=>{const v=__builder.bu.leggi();return JSON.stringify([v.contenuti,v.selezione,v.ui,v.cronologia,!!document.querySelector('dialog[open]'),document.querySelectorAll('.menu:not([hidden])').length])})()");
await b.vai(BASE); await tutti12(b); await pausa(300);
await b.js("__builder.bu.deseleziona()"); await pausa(200);
const TASTI = [...'abcdefghijklmnopqrstuvwxyz0123456789/?.,;'.split(''), 'Delete', 'Backspace', 'Enter', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'F2', ' '];
const posizioni = {
  'corpo (nessun fuoco)': () => b.js('document.activeElement.blur(); document.body.focus()'),
  'tavolo (main) col fuoco': () => b.js("document.getElementById('contenuto').focus()"),
  'pulsante Tema nella barra alta': () => b.js("[...document.querySelectorAll('.barra button')].find(x=>x.textContent.includes('Tema')).focus()"),
  'pulsante "Aggiungi un blocco" (+)': () => b.js("document.querySelector('.piu').focus()"),
  'link "Vai al contenuto"': () => b.js("document.querySelector('.salta').focus()"),
};
let tot = 0; const effetti = [];
for (const [nome, vai] of Object.entries(posizioni)) {
  for (const t of TASTI) {
    if (['Enter', ' '].includes(t) && nome !== 'corpo (nessun fuoco)' && nome !== 'tavolo (main) col fuoco') continue; // Invio/Spazio su un pulsante lo attivano per definizione
    await vai(); const prima = await firma(); await b.tasto(t); await pausa(30);
    const dopo = await firma(); tot++;
    if (prima !== dopo) effetti.push(`${nome}: tasto "${t}" ha cambiato lo stato`);
    if (await b.js("!!document.querySelector('dialog[open]')")) { await b.tasto('Escape'); await pausa(100); }
  }
}
log(`2.1.4: ${tot} pressioni di tasti singoli in ${Object.keys(posizioni).length} posizioni del fuoco: ${effetti.length} effetti inattesi`);
effetti.forEach((e) => log('  ' + e));
// con il fuoco sulla cornice di un blocco i tasti singoli (Canc, frecce, Invio) funzionano: e il pattern "attiva solo con il fuoco" (eccezione 2.1.4 "solo con il fuoco")
const id = await b.js("__builder.stato().blocchi[1].id"); await b.js(`__builder.bu.seleziona('${id}'); document.querySelector('.blocco[data-blocco-id="${id}"]').focus()`);
const n0 = await b.js('__builder.stato().blocchi.length'); await b.tasto('Delete'); await pausa(200);
log(`Con il fuoco SULLA cornice del blocco, Canc elimina (blocchi ${n0} -> ${await b.js('__builder.stato().blocchi.length')}): scorciatoia legata al fuoco, annullabile (Ctrl+Z / pulsante Annulla): conforme a 2.1.4 (attiva solo con il componente focalizzato).`);
// lettere con il fuoco su un campo non fanno altro che scrivere
await b.js('__builder.bu.annulla()'); await pausa(300); // Canc ha tolto il paragrafo (blocco 2): si annulla per riavere un campo dove scrivere
await b.js("document.querySelector('.b-paragrafo-testo').focus()"); const f0 = await firma(); await b.scrivi('xyz'); log('Scrivere in un campo non attiva comandi: ' + ((await b.js("document.querySelector('.b-paragrafo-testo').textContent")) === 'xyz'));
writeFileSync('risultati-scorciatoie.txt', out.join('\n')); b.chiudi();
