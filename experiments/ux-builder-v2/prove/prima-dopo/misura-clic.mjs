// Conta i clic e i tasti "di servizio" (non i caratteri scritti) per le operazioni toccate dalla rifinitura, con eventi REALI (Chrome headless via CDP).
// VERSIONE=prima|dopo sceglie i selettori: "prima" = codice del commit 23b6b67 (estratto con `git archive` in una cartella a parte e servita), "dopo" = codice attuale.
// Uso: BASE_URL=http://127.0.0.1:4197/app/index.html VERSIONE=prima CDP_PORT=9399 node prove/prima-dopo/misura-clic.mjs
//      BASE_URL=http://127.0.0.1:4198/app/index.html VERSIONE=dopo  CDP_PORT=9399 node prove/prima-dopo/misura-clic.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const V = process.env.VERSIONE ?? 'dopo';
process.env.CDP_PORT ??= '9399';
process.env.CDP_PROFILO ??= `/private/tmp/claude-501/s/594878210744/scratchpad/pv/profilo-misura-${V}`;
const { avvia, attesa, blocchi, selezionaTutto } = await import('../collaudo/cdp.mjs');
const b = await avvia({ w: 1366, h: 768, url: process.env.BASE_URL });
const prima = V === 'prima';
const out = {};
const misura = async (nome, fai) => { b.azzeraConteggio(); await fai(); out[nome] = { clic: b.conta.clic, tasti: b.conta.tasti }; console.log(`${V.padEnd(5)} ${nome.padEnd(62)} clic=${b.conta.clic} tasti di servizio=${b.conta.tasti}`); };
const R = () => b.js(`document.querySelectorAll('.b-quiz-voci > .riga-voce').length`);
const apriLibreria = () => b.clicSel(prima ? '.porta.principale' : '.vuoto-aggiungi');

// 1) primo accesso, pagina vuota: scrivere titolo e primo paragrafo (con la tastiera dove si puo)
await misura('titolo + primo paragrafo (tastiera dove si puo)', async () => {
  if (prima) { await b.clicSel('.lezione-titolo'); await selezionaTutto(b); b.conta.tasti++; } // il titolo "Lezione 1" va selezionato per sostituirlo
  await b.digita('Sicurezza al videoterminale');
  await b.tasto('Enter'); // dal titolo al paragrafo
  await b.digita('Il monitor va posto davanti a chi lavora.');
});
const x = await blocchi(b);
console.log(`      controllo: titolo=${await b.js(`document.querySelector('.lezione-titolo').textContent`)} blocchi=${x.map((y) => y.tipo + ':' + (y.testo ?? '')).join('|')}`);
out.controllo1 = { blocchi: x.length, testo: x[0]?.testo };

// 2) solo mouse: primo paragrafo da pagina vuota
await attesa(900); await b.vai(process.env.BASE_URL); // si aspetta il salvataggio (0,5 s): niente avviso di uscita
await misura('primo paragrafo solo con il mouse (da pagina vuota)', async () => {
  if (prima) { await apriLibreria(); await attesa(250); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); }
  else await b.clicSel('.vuoto-testo');
  await b.digita('Testo');
});

// quiz da zero con 3 risposte
await attesa(900); await b.vai(process.env.BASE_URL); // si aspetta il salvataggio (0,5 s): niente avviso di uscita
await apriLibreria(); await attesa(250); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(300);
console.log(`      quiz da zero: ${await R()} risposte`);
const riga = (i) => `.b-quiz-voci > .riga-voce:nth-child(${i})`;
const azione = async (i, az, voce) => { if (prima) await b.clicSel(`${riga(i)} [data-azione="${az}"]`); else { await b.clicSel(`${riga(i)} .azioni`); await b.clicTesto('.menu-nav [role=menuitem]', voce); } await attesa(150); };

await misura('segnare una risposta come corretta', async () => { await b.clicSel(`${riga(2)} .radio`); });
await misura('aggiungere una risposta', async () => { await b.clicSel('.b-quiz .aggiungi-voce'); await attesa(150); });
await misura('duplicare una risposta', async () => { await azione(2, 'dup', 'Duplica'); });
await misura('spostare una risposta (su o giu)', async () => { await azione(3, 'giu', 'Sposta giù'); });
await misura('eliminare una risposta', async () => { await azione(4, 'elimina', 'Elimina'); });
out.risposteFinali = await R();
writeFileSync(fileURLToPath(new URL(`./misura-clic-${V}.json`, import.meta.url)), JSON.stringify(out, null, 1));
b.chiudi(); process.exit(0);
