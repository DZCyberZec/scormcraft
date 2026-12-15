// Dopo ogni azione fatta da tastiera, dove va il fuoco? Se finisce sul corpo della pagina e un difetto (2.4.3 / 3.2.x).
import { avvia, BASE, pausa } from './cdp.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = []; const log = (s) => { out.push(s); console.log(s); };
const corpo = () => b.js("document.activeElement===document.body||document.activeElement===null");
async function prova(nome, prepara, azione) {
  await b.vai(BASE); await tutti12(b); await pausa(250); await prepara?.();
  await azione(); await pausa(450);
  const c = await corpo(); log(`${c ? 'FUOCO PERSO' : 'ok         '} | ${nome} -> ${c ? 'document.body' : await b.att()}`);
}
const sel = (t) => b.js(`(()=>{const x=__builder.stato().blocchi.find(x=>x.tipo==='${t}');__builder.bu.seleziona(x.id);return x.id})()`);
const foc = (css) => b.js(`document.querySelector(${JSON.stringify(css)}).focus()`);
const bl = (t) => b.js(`__builder.stato().blocchi.find(x=>x.tipo==='${t}').id`);
await prova('Trasforma in: Invio su una voce del menu', () => sel('paragrafo'), async () => { await b.clicTesto('.barra-blocco .barra-trasforma', 'Trasforma'); await b.tasto('Enter'); });
await prova('Elimina il blocco (pulsante barra, Invio)', () => sel('avviso'), async () => { await foc('.barra-blocco [data-azione="elimina"]'); await b.tasto('Enter'); });
await prova('Duplica il blocco (pulsante, Invio)', () => sel('avviso'), async () => { await foc('.barra-blocco [data-azione="dup"]'); await b.tasto('Enter'); });
await prova('Sposta il blocco giu (pulsante, Invio)', () => sel('avviso'), async () => { await foc('.barra-blocco [data-azione="giu"]'); await b.tasto('Enter'); });
await prova('Elimina blocco con tasto Canc sulla cornice', async () => { const id = await sel('avviso'); await b.js(`document.querySelector('.blocco[data-blocco-id="${id}"]').focus()`); }, async () => { await b.tasto('Delete'); });
await prova('Elimina voce (pulsante Elimina: voce 2 di 3)', () => sel('elenco'), async () => { await foc('button[aria-label="Elimina: voce 2 di 3"]'); await b.tasto('Enter'); });
await prova('Duplica voce', () => sel('elenco'), async () => { await foc('button[aria-label="Duplica: voce 2 di 3"]'); await b.tasto('Enter'); });
await prova('Sposta voce giu', () => sel('elenco'), async () => { await foc('button[aria-label="Sposta giù: voce 1 di 3"]'); await b.tasto('Enter'); });
await prova('Aggiungi una voce', () => sel('elenco'), async () => { await foc('button.aggiungi-voce'); await b.tasto('Enter'); });
await prova('Quiz: segna come corretta la risposta 2', () => sel('quiz'), async () => { await foc('button[aria-label^="Risposta 2"]'); await b.tasto('Enter'); });
await prova('Quiz: elimina risposta 3', () => sel('quiz'), async () => { await foc('button[aria-label="Elimina: risposta 3 di 3"]'); await b.tasto('Enter'); });
await prova('Messaggio "Annulla" (dopo eliminazione), Invio sul pulsante', () => sel('avviso'), async () => { await foc('.barra-blocco [data-azione="elimina"]'); await b.tasto('Enter'); await pausa(300); await foc('.avvisi .btn'); await b.tasto('Enter'); });
await prova('Messaggio: "Chiudi il messaggio"', () => sel('avviso'), async () => { await foc('.barra-blocco [data-azione="elimina"]'); await b.tasto('Enter'); await pausa(300); await foc('.avvisi .btn-icona'); await b.tasto('Enter'); });
await prova('Annulla dalla barra alta (Invio)', () => sel('avviso'), async () => { await foc('.barra-blocco [data-azione="elimina"]'); await b.tasto('Enter'); await pausa(300); await foc('button[aria-label="Annulla"]'); await b.tasto('Enter'); });
await prova('Ctrl+Z dal campo', async () => { const id = await sel('paragrafo'); await b.js(`document.querySelector('.blocco[data-blocco-id="${id}"] .campo-testo').focus()`); await b.js("__builder.bu.eliminaBlocco(__builder.stato().blocchi[0].id)"); }, async () => { await b.tasto('z', { mod: 2 }); });
// indice
await prova('Indice: Nuova lezione (treeitem "Aggiungi una lezione")', null, async () => { await foc('.riga-nuova'); await b.tasto('Enter'); });
await prova('Indice: Nuovo capitolo', null, async () => { await foc('.indice-piede .aggiungi-voce'); await b.tasto('Enter'); });
await prova('Indice: Ctrl+D duplica lezione', null, async () => { await foc('.riga-lez'); await b.tasto('d', { mod: 2 }); });
await prova('Indice: Canc elimina lezione (dopo duplicare)', null, async () => { await foc('.riga-lez'); await b.tasto('d', { mod: 2 }); await pausa(300); await foc('.riga-lez.corrente'); await b.tasto('Delete'); });
await prova('Indice: F2 rinomina + Invio', null, async () => { await foc('.riga-lez'); await b.tasto('F2'); await pausa(200); await b.scrivi('Nuovo nome'); await b.tasto('Enter'); });
await prova('Indice: Alt+Giu sposta lezione', null, async () => { await foc('.riga-lez'); await b.tasto('d', { mod: 2 }); await pausa(300); await b.tasto('ArrowDown', { mod: 1 }); });
await prova('Modalita Anteprima (Invio su radio)', null, async () => { await foc('.segmento[data-modo="anteprima"]'); await b.tasto('Enter'); });
await prova('Anteprima -> Modifica (Invio)', null, async () => { await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(200); await foc('.segmento[data-modo="modifica"]'); await b.tasto('Enter'); });
await prova('Pannello proprieta: Invio su "Proprieta del blocco"', null, async () => { await foc('.barra button[aria-label="Proprietà del blocco"]'); await b.tasto('Enter'); });
writeFileSync('risultati-focus-perso.txt', out.join('\n')); console.log(b.log); b.chiudi();
