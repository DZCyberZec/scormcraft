// B: 5 modelli applicati (lezione vuota e non vuota)
import { avvia, URL_V2, attesa, st, blocchi, tipi, inserisci, clicCampo, selezionaTutto, verifica, riepilogo } from './cdp.mjs';
import { MODELLI } from '../../core/modelli.js';
import { creaBuilder } from '../../core/stato.js';
const b = await avvia({ url: URL_V2 });
const attesi = {};
for (const m of MODELLI) { const bu = creaBuilder(); const r = bu.applicaModello(bu.leggi().selezione.lezioneId, m.id, { modo: 'sostituisci' }); attesi[m.id] = bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.map((x) => x.tipo); }
const nomi = MODELLI.map((m) => m.nome);
verifica('B modelli: ci sono 5 modelli con i nomi richiesti', JSON.stringify(nomi) === JSON.stringify(['Introduzione', 'Lezione teorica', 'Lezione con video', 'Caso pratico', 'Verifica finale']), nomi.join(','));
// lezione vuota: "Usa un modello"
for (const m of MODELLI) {
  await b.clicSel('.vuoto-modello'); await attesa(300);
  if (m.id === 'introduzione') await b.shot('b6-galleria-1440.png');
  await b.clicSel(`.modello[data-modello="${m.id}"]`); await attesa(400);
  const t = await tipi(b);
  verifica(`B modello "${m.nome}" su lezione vuota: applicato subito, ${attesi[m.id].length} blocchi`, JSON.stringify(t) === JSON.stringify(attesi[m.id]), `${t.length} blocchi`);
  const bl = await blocchi(b);
  const vuoti = bl.filter((x) => JSON.stringify(x).includes('""') && ['titolo','paragrafo'].includes(x.tipo) && !x.testo).length;
  if (m.id === 'verifica' || m.id === 'introduzione') { await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`); await b.shot(`b6-modello-${m.id}.png`); }
  // anteprima del risultato: nessun errore, contenuti visibili
  await b.clicTesto('button', 'Anteprima'); await attesa(300);
  const nAnt = await b.js(`document.querySelector('.area-anteprima').innerText.length`);
  verifica(`B modello "${m.nome}": l'anteprima mostra il contenuto (${nAnt} car.)`, nAnt > 200, nAnt);
  await b.clicTesto('button', 'Modifica'); await attesa(300);
  await b.tasto('z', 2); await attesa(250);
  verifica(`B modello "${m.nome}": un solo Ctrl+Z riporta la lezione vuota`, (await tipi(b)).length === 0, (await tipi(b)).length);
}
// lezione NON vuota: costruisco 2 blocchi (clic reali) e apro la galleria da "/" in un paragrafo vuoto
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="titolo"]'); await attesa(300); await b.scrivi('Mio titolo');
await inserisci(b, 'paragrafo', 0); // un paragrafo vuoto in fondo, per il comando /
await b.digita('/modello'); await attesa(250); await b.tasto('Enter'); await attesa(400);
const dentro = await b.js(`document.querySelector('dialog[open]')?.innerText.slice(0,150)`);
console.log('galleria su lezione non vuota:', dentro);
const nPrima = (await tipi(b)).length;
await b.clicSel(`.modello[data-modello="verifica"]`); await attesa(300);
const conferma = await b.js(`JSON.stringify([...document.querySelectorAll('dialog[open] .conferma button')].map(x=>x.textContent.trim()))`);
verifica('B modello su lezione non vuota: la finestra chiede "Aggiungi in fondo" / "Sostituisci" / "Scegli un altro"', conferma.includes('Aggiungi in fondo') && conferma.includes('Sostituisci') && conferma.includes('Scegli un altro modello'), conferma);
await b.shot('b6-conferma-non-vuota.png');
await b.clicSel('.conferma [data-modo="aggiungi"]'); await attesa(400);
const t1 = await tipi(b);
verifica('B modello su lezione non vuota: "Aggiungi in fondo" mantiene i blocchi esistenti e accoda quelli del modello', t1.length === nPrima + attesi.verifica.length && t1[0] === 'titolo', `${nPrima} + ${attesi.verifica.length} = ${t1.length}`);
await b.tasto('z', 2); await attesa(250);
verifica('B modello "Aggiungi": un solo Ctrl+Z toglie tutto il modello', (await tipi(b)).length === nPrima, (await tipi(b)).length);
// sostituisci
await clicCampo(b, nPrima - 1, 0); await b.digita('/modello'); await attesa(250); await b.tasto('Enter'); await attesa(400);
await b.clicSel(`.modello[data-modello="caso-pratico"]`); await attesa(300);
await b.clicSel('.conferma [data-modo="sostituisci"]'); await attesa(400);
verifica('B modello su lezione non vuota: "Sostituisci" lascia solo i blocchi del modello', JSON.stringify(await tipi(b)) === JSON.stringify(attesi['caso-pratico']), (await tipi(b)).length);
await b.tasto('z', 2); await attesa(250);
verifica('B modello "Sostituisci": un solo Ctrl+Z ripristina la lezione di prima', (await tipi(b)).length === nPrima, (await tipi(b)).length);
console.log(b.log.join('\n') || '(console pulita)');
riepilogo(); b.chiudi();
