// B: quiz da zero; aggiunta/duplica/sposta/rimozione voci di schede, fisarmonica, flashcard, elenco
import { avvia, URL_V2, attesa, st, blocchi, tipi, inserisci, clicCampo, selezionaTutto, verifica, riepilogo } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
const bl = async (i = 0) => (await blocchi(b))[i];
const avviso = () => b.js(`[...document.querySelectorAll('[role=status],[role=alert]')].map(x=>x.textContent.trim()).filter(Boolean).join(' | ')`);
const riga = (i) => `.blocco .riga-voce:nth-child(${i + 1})`;
// azione di una risposta/voce: UN "..." per riga (apre il menu) e poi la voce (data-azione) del menu
const az = async (i, a) => { await b.muovi(10, 10); await b.clicSel(`.blocco .voci > .riga-voce:nth-child(${i + 1}) .azioni`); await attesa(100); await b.clicSel(`.menu-nav [data-azione="${a}"]`); await attesa(150); };
const nCorrette = async () => (await bl()).voci.filter((v) => v.corretta).length;

// ---------- QUIZ da zero ----------
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(300); // chip rapido: Quiz
verifica('B quiz inserito dalla pagina vuota (chip rapido)', (await bl()).tipo === 'quiz' && (await bl()).voci.length === 3);
await b.scrivi('Quando si indossa il casco?');
verifica('B quiz: domanda scritta nel campo', (await bl()).domanda === 'Quando si indossa il casco?', (await bl()).domanda);
const testi = ['Sempre in cantiere', 'Solo in quota', 'Mai'];
for (let i = 0; i < 3; i++) { await clicCampo(b, 0, 1 + i); await b.scrivi(testi[i]); }
verifica('B quiz: 3 risposte scritte', JSON.stringify((await bl()).voci.map((v) => v.testo)) === JSON.stringify(testi), JSON.stringify((await bl()).voci.map((v) => v.testo)));
verifica('B quiz: una sola corretta all\'inizio (la prima)', (await nCorrette()) === 1 && (await bl()).voci[0].corretta);
// aggiungi risposta
await b.clicTesto('button', 'Aggiungi risposta'); await attesa(200);
verifica('B quiz: aggiungi una risposta (4), cursore nella nuova', (await bl()).voci.length === 4 && (await b.js(`document.activeElement.closest('.riga-voce')?.dataset.voceId`)) === (await bl()).voci[3].id);
await b.scrivi('Quando fa freddo');
// duplica la risposta 1 (indice 0: la corretta)
await az(0, 'dup');
let v = (await bl()).voci;
verifica('B quiz: duplica la risposta corretta -> la copia NON e corretta, una sola corretta', v.length === 5 && v[1].testo === 'Sempre in cantiere' && !v[1].corretta && v[0].corretta && (await nCorrette()) === 1, JSON.stringify(v.map((x) => [x.testo, x.corretta])));
// scegli un'altra corretta con il clic sul cerchio
await b.clicSel(`.blocco .voci > .riga-voce:nth-child(3) .radio`); await attesa(150);
v = (await bl()).voci;
verifica('B quiz: scegliere un\'altra risposta come corretta lascia UNA sola corretta (la 3a)', (await nCorrette()) === 1 && v[2].corretta && !v[0].corretta, JSON.stringify(v.map((x) => x.corretta)));
// sposta giu la 3a
await az(2, 'giu');
verifica('B quiz: sposta giu la risposta (la corretta resta corretta)', (await bl()).voci[3].testo === 'Solo in quota' && (await bl()).voci[3].corretta);
// rimuovi fino a 2
await az(4, 'elimina'); // risposta non corretta (la 5a)
await az(0, 'elimina'); await attesa(100);
verifica('B quiz: rimozione a 3 e poi 4 risposte', (await bl()).voci.length === 3, (await bl()).voci.length);
await az(0, 'elimina');
verifica('B quiz: rimozione a 2 risposte', (await bl()).voci.length === 2);
await az(0, 'elimina'); await attesa(150);
verifica('B quiz: oltre il minimo (2) la rimozione e rifiutata con messaggio', (await bl()).voci.length === 2, `risposte ${(await bl()).voci.length}; messaggio: ${await avviso()}`);
await b.shot('b3-quiz-minimo.png');
// elimina la corretta (con 3 risposte ok): aggiungi una e togli la corretta
await b.clicTesto('button', 'Aggiungi risposta'); await attesa(200);
const corId = (await bl()).voci.find((x) => x.corretta).id;
const idxCor = (await bl()).voci.findIndex((x) => x.corretta);
await az(idxCor, 'elimina'); await attesa(150);
verifica('B quiz: eliminare la risposta corretta -> avviso e quiz senza corretta segnalato', (await nCorrette()) === 0 && (await b.js(`!document.querySelector('.nota-attenzione').hidden`)), `avviso: ${await avviso()}`);
await b.shot('b3-quiz-senza-corretta.png');
await b.tasto('z', 2); await attesa(150);
verifica('B quiz: Ctrl+Z riporta la risposta corretta', (await nCorrette()) === 1 && (await bl()).voci.length === 3);
await b.clicSel('.chip, button', 1, false).catch(() => {});

// ---------- schede, fisarmonica, flashcard, elenco: voci ----------
async function provaVoci(tipo, nomeBtn, n0) {
  await b.js(`(()=>{const bu=__builder.bu; for(const x of __builder.stato().blocchi.slice().reverse()) bu.eliminaBlocco(x.id);})()`); await attesa(100);
  await b.clicSel('.vuoto-aggiungi'); await attesa(250); await b.clicSel(`.tessera[data-tipo="${tipo}"]`); await attesa(300);
  let x = await bl(); verifica(`B ${tipo}: parte con ${n0} voci`, x.voci.length === n0, x.voci.length);
  await b.clicTesto('button', nomeBtn); await attesa(200);
  x = await bl(); verifica(`B ${tipo}: aggiungi voce (${n0 + 1})`, x.voci.length === n0 + 1);
  const campoNuovo = await b.js(`document.activeElement.closest('.riga-voce')?.dataset.voceId`);
  verifica(`B ${tipo}: cursore nella nuova voce`, campoNuovo === x.voci.at(-1).id, campoNuovo);
  await b.scrivi('NUOVA');
  await az(0, 'dup'); x = await bl();
  verifica(`B ${tipo}: duplica voce (${n0 + 2}) con id diverso`, x.voci.length === n0 + 2 && x.voci[0].id !== x.voci[1].id && JSON.stringify({ ...x.voci[0], id: 0 }) === JSON.stringify({ ...x.voci[1], id: 0 }));
  const idPrima = x.voci[0].id; await az(0, 'giu'); x = await bl();
  verifica(`B ${tipo}: sposta giu`, x.voci[1].id === idPrima);
  await az(1, 'su'); x = await bl();
  verifica(`B ${tipo}: sposta su`, x.voci[0].id === idPrima);
  const campo0 = Object.keys(x.voci[0]).find((k) => k !== 'id' && typeof x.voci[0][k] === 'string');
  await b.clicSel(`.blocco .voci > .riga-voce:nth-child(1) [contenteditable]`); await selezionaTutto(b); await b.scrivi('MODIFICATA'); x = await bl();
  verifica(`B ${tipo}: modifica voce`, JSON.stringify(x.voci[0]).includes('MODIFICATA'));
  let guard = 0;
  while ((await bl()).voci.length > 1 && guard++ < 10) await az(0, 'elimina');
  x = await bl(); verifica(`B ${tipo}: rimozione fino a 1 voce`, x.voci.length === 1);
  await az(0, 'elimina'); await attesa(150);
  x = await bl(); verifica(`B ${tipo}: l'ultima voce non si rimuove (minimo 1), messaggio mostrato`, x.voci.length === 1, `messaggio: ${await avviso()}`);
  await b.shot(`b3-voci-${tipo}.png`);
}
await provaVoci('schede', 'Aggiungi una scheda', 3);
await provaVoci('fisarmonica', 'Aggiungi una sezione', 3);
await provaVoci('flashcard', 'Aggiungi una carta', 2);
await provaVoci('elenco', 'Aggiungi una voce', 3);
console.log(b.log.join('\n') || '(console pulita)');
riepilogo(); b.chiudi();
