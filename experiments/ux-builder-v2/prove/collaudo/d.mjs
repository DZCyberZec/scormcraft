// D: numero di clic/azioni (eventi reali contati dal collaudo) v2 vs v1
import { avvia, URL_V2, URL_V1, attesa, blocchi, tipi, clicCampo } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const out = [];
const riga = (op, v2, v1, note = '') => { out.push({ op, v2, v1, note }); console.log(`${op} | v2: ${v2} | v1: ${v1} | ${note}`); };
// ------------------------------------ V2 ------------------------------------
const b = await avvia({ url: URL_V2 + '?demo' });
const cnt = () => `${b.conta.clic} clic${b.conta.tasti ? ' + ' + b.conta.tasti + ' tasti' : ''}`;
const bl = async () => blocchi(b);
const sel = () => b.js(`__builder.stato().selezione.bloccoId`);
// stato di partenza: lezione "Il tuo primo giorno" con blocchi. Selezione: nessuna.
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`); await attesa(200);
// 1) inserire paragrafo
b.azzeraConteggio(); const n0 = (await bl()).length;
// clic su "+" dopo il primo blocco, poi tessera Paragrafo
await b.clicSel('.elenco-blocchi > .unita:nth-child(2) > .tra .piu'); await attesa(250); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(300);
const ok1 = (await bl()).length === n0 + 1 && (await bl())[1].tipo === 'paragrafo' && (await b.js(`document.activeElement.className`)).includes('campo-testo');
const c1 = cnt();
// variante tastiera: Invio a fine paragrafo crea un paragrafo (conto 1 tasto)
riga('1. Inserire un blocco paragrafo (pronto per scrivere)', `${c1} ${ok1 ? '(cursore gia nel blocco)' : 'KO'}`, '', 'alternativa v2: Invio a fine testo = 1 tasto; "/" in paragrafo vuoto');
// 2) quiz da zero con 3 risposte
b.azzeraConteggio(); const m0 = (await bl()).length;
await b.clicSel('.elenco-blocchi > .unita:nth-child(3) > .tra .piu'); await attesa(250); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(300);
const q = (await bl())[2]; const c2a = cnt();
// riempire le tre risposte con un clic in ciascun campo (+ digitazione non contata) e la domanda
await b.scrivi('Domanda di prova?'); // cursore gia nella domanda
for (let i = 1; i <= 3; i++) { await clicCampo(b, 2, i); await b.scrivi('Risposta ' + i); }
const q2 = (await bl())[2]; const c2b = cnt();
riga('2. Inserire un quiz da zero con 3 risposte', `struttura: ${c2a} (${q.tipo}, ${q.voci?.length} risposte, 1 corretta di default); con domanda e 3 risposte scritte: ${c2b} (${q2.voci.map((v) => v.testo).join('/')})`, 'non disponibile', 'v1: menu "Aggiungi contenuto" offre solo Paragrafo e Titolo');
// 3) aggiungere una voce a una fisarmonica (blocco NON selezionato, come alla prima visita)
const fi = (await bl()).findIndex((x) => x.tipo === 'fisarmonica'); const nv0 = (await bl())[fi].voci.length;
await b.js(`__builder.bu.deseleziona(); document.querySelectorAll('.elenco-blocchi > .unita')[${fi}].scrollIntoView({block:'center'})`); await attesa(400);
b.azzeraConteggio();
const posBtn = () => b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[${fi}].querySelector('.aggiungi-voce'); const r=e.getBoundingClientRect(); return [Math.round(r.x+r.width/2), Math.round(r.y+r.height/2)]})()`);
let pb = await posBtn(); await b.clic(pb[0], pb[1]); await attesa(300);
const dopo1 = (await bl())[fi].voci.length; let extra = '';
if (dopo1 === nv0) { pb = await posBtn(); await b.clic(pb[0], pb[1]); await attesa(300); extra = ' - il PRIMO clic si perde: i comandi si spostano quando il blocco si seleziona (difetto)'; }
const c3a = cnt();
// con il blocco gia selezionato
b.azzeraConteggio(); pb = await posBtn(); await b.clic(pb[0], pb[1]); await attesa(300);
riga('3. Aggiungere una voce a una fisarmonica', `blocco non selezionato: ${c3a}${extra} (voci ${nv0} -> ${(await bl())[fi].voci.length - 1}); blocco gia selezionato: ${cnt()}`, 'non disponibile', 'v1: nessun comando per aggiungere voci');
// 4) spostare un blocco di una posizione
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`); await attesa(200);
b.azzeraConteggio(); const ids0 = (await bl()).map((x) => x.id);
await clicCampo(b, 2, 0); // seleziona il 3o blocco con un clic
await b.clicSel('.barra-blocco [data-azione="giu"]'); await attesa(200);
const ids1 = (await bl()).map((x) => x.id);
riga('4. Spostare un blocco di una posizione', `${cnt()} (${ids1[3] === ids0[2] ? 'spostato' : 'KO'})`, '', 'alternativa v2: Alt+Giu = 1 tasto; trascinamento = 1 gesto');
// 5) duplicare
b.azzeraConteggio(); const d0 = (await bl()).length;
await clicCampo(b, 0, 0); await b.clicSel('.barra-blocco [data-azione="dup"]'); await attesa(200);
riga('5. Duplicare un blocco', `${cnt()} (${d0} -> ${(await bl()).length})`, '', 'alternativa v2: Ctrl+D = 1 tasto');
// 6) eliminare e annullare
b.azzeraConteggio(); const e0 = (await bl()).length;
await clicCampo(b, 1, 0); await b.clicSel('.barra-blocco [data-azione="elimina"]'); await attesa(250);
const e1 = (await bl()).length; await b.clicTesto('button', 'Annulla'); await attesa(250);
riga('6. Eliminare un blocco e annullare', `${cnt()} (${e0} -> ${e1} -> ${(await bl()).length})`, '', 'alternativa v2: Ctrl+Z = 1 tasto per annullare');
// 7) colore principale del tema
b.azzeraConteggio(); const p0 = await b.js(`__builder.bu.leggi().tema.colori.primario`);
await b.clicTesto('button', 'Tema'); await attesa(350); await b.clicTesto('dialog[open] .preset', 'Terracotta'); await attesa(250);
const p1 = await b.js(`__builder.bu.leggi().tema.colori.primario`);
riga('7. Cambiare il colore principale del tema', `con colori pronti: ${cnt()} (${p0} -> ${p1}, effetto subito nel foglio); con colore a scelta: 2 clic + selettore colore del sistema (non misurabile in headless)`, 'non disponibile', 'v1: nessun tema');
await b.tasto('Escape', 0, false); await attesa(300);
// 8) applicare un modello
await b.js(`(()=>{const bu=__builder.bu; for(const x of __builder.stato().blocchi.slice().reverse()) bu.eliminaBlocco(x.id);})()`); await attesa(300);
b.azzeraConteggio();
await b.clicSel('.porta:not(.principale)'); await attesa(300); await b.clicSel('.modello[data-modello="teorica"]'); await attesa(400);
const c8a = cnt(); const t8 = (await tipi(b)).length;
// lezione non vuota: paragrafo vuoto + "/modello"
b.azzeraConteggio();
await b.clicSel('.elenco-blocchi > .unita:nth-child(2) > .tra .piu'); await attesa(250); // '+' dopo il primo blocco
 await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(300);
await b.digita('/'); await attesa(200); b.conta.tasti++; await b.digita('modello'); await b.tasto('Enter'); await attesa(350);
await b.clicSel('.modello[data-modello="verifica"]'); await attesa(300); await b.clicSel('.conferma [data-modo="aggiungi"]'); await attesa(400);
const c8b = cnt();
riga('8. Applicare un modello', `lezione vuota: ${c8a} (${t8} blocchi); lezione con contenuto: ${c8b} (+ 7 caratteri "modello" digitati)`, 'non disponibile', 'v1: nessun modello');
// 9) nuova lezione e rinomina
await b.js(`__builder.bu.importa({versione:2,corso:__builder.bu.leggi().contenuti,tema:__builder.bu.leggi().tema})`); await attesa(200);
b.azzeraConteggio(); const L0 = await b.js(`__builder.bu.leggi().contenuti.capitoli.reduce((a,c)=>a+c.lezioni.length,0)`);
const cc = await b.centroF(null, '.riga-nuova .nav-voce'); await b.clic(cc[0], cc[1]); await attesa(300);
await b.scrivi('Lezione nuova'); // il nome provvisorio e gia selezionato: si scrive sopra
const L1 = await b.js(`__builder.bu.leggi().contenuti.capitoli.reduce((a,c)=>a+c.lezioni.length,0)`);
riga('9. Creare una nuova lezione e rinominarla', `${cnt()} + digitazione (lezioni ${L0} -> ${L1}; titolo "${await b.js('__builder.stato().lezione.titolo')}")`, 'non disponibile', 'v1: nessun comando per aggiungere/rinominare pagine');
b.chiudi();
writeFileSync(new URL('./d-v2.json', import.meta.url), JSON.stringify(out, null, 1));
console.log('--- V2 finito ---', b.log.join('\n'));
