// Scenario A: lezione completa DA ZERO con eventi reali.
import { avvia, URL_V2, attesa, st, blocchi, tipi, inserisci, clicCampo, selezionaTutto, verifica, riepilogo } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
const corso = () => b.js(`JSON.stringify(__builder.bu.leggi().contenuti.capitoli.map(c=>({t:c.titolo,l:c.lezioni.map(l=>l.titolo+':'+l.blocchi.length)})))`).then(JSON.parse);
const titoloCorso = () => b.js(`__builder.bu.leggi().contenuti.titolo`);
const lez = () => b.js(`__builder.stato().lezione?.titolo`);
const invitoVisibile = () => b.js(`!document.querySelector('.invito').hidden`);

// --- A1 corso, capitolo, lezione, pagina vuota ---
await b.clicSel('.vuoto-aggiungi'); await attesa(250);
await b.clicSel('.tessera[data-tipo="titolo"]'); await attesa(250); await b.scrivi('Provvisorio');
await b.clicSel('button[aria-label="Azioni: Nuovo corso"]');
await b.clicTesto('[role=menuitem]', 'Nuovo corso vuoto'); await attesa(300);
verifica('A1 nuovo corso: corso vuoto (1 capitolo, 1 lezione, 0 blocchi)', JSON.stringify(await corso()) === '[{"t":"Capitolo 1","l":["Lezione 1:0"]}]');
verifica('A1 nuovo corso: invito di pagina vuota visibile', await invitoVisibile());
await b.scrivi('Sicurezza in cantiere'); await b.tasto('Enter');
verifica('A1 rinomina corso in linea', (await titoloCorso()) === 'Sicurezza in cantiere', await titoloCorso());
await b.clicSel('.indice-piede button'); await attesa(300); await b.scrivi('Dispositivi'); await b.tasto('Enter');
verifica('A1 nuovo capitolo con nome', (await corso())[1]?.t === 'Dispositivi', JSON.stringify(await corso()));
// nuova lezione nel capitolo 2 (ultima riga "Nuova lezione")
const nuove = await b.js(`[...document.querySelectorAll('.riga-nuova')].length`);
await b.js(`document.querySelectorAll('.riga-nuova')[1].scrollIntoView()`);
const c = await b.js(`(()=>{const e=document.querySelectorAll('.riga-nuova')[1].querySelector('.nav-voce');const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
await b.clic(c[0], c[1]); await attesa(300);
verifica('A1 nuova lezione: aperta, titolo pagina selezionato per scrivere', (await corso())[1].l.length === 1 && (await b.js(`document.activeElement.className`)).includes('lezione-titolo'), await b.js(`document.activeElement.className`));
await b.scrivi('Il casco'); await attesa(100);
verifica('A1 nuova lezione rinominata dal titolo della pagina', (await lez()) === 'Il casco', await lez());
verifica('A1 pagina vuota', (await tipi(b)).length === 0 && await invitoVisibile());
// rinomina lezione dall'indice con doppio clic
const r = await b.js(`(()=>{const e=document.querySelector('.riga.corrente .nav-voce');const q=e.getBoundingClientRect();return [Math.round(q.x+q.width/2),Math.round(q.y+q.height/2)]})()`);
await b.clic(r[0], r[1], 2); await attesa(200); await selezionaTutto(b); await b.scrivi('Il casco di protezione'); await b.tasto('Enter');
verifica('A1 rinomina lezione (doppio clic nell\'indice)', (await lez()) === 'Il casco di protezione', await lez());
await b.shot('a-01-vuota-lezione-nuova.png');

// --- A2 primo blocco + tutti i 12 tipi ---
await b.clicSel('.vuoto-aggiungi'); await attesa(250);
await b.clicSel('.tessera[data-tipo="titolo"]'); await attesa(250);
await b.scrivi('Perche il casco salva la vita');
const ORDINE = ['paragrafo','immagine','immagine-testo','video','avviso','elenco','schede','fisarmonica','flashcard','quiz','separatore'];
for (const t of ORDINE) { const n = (await tipi(b)).length; await inserisci(b, t, n - 1); }
const t12 = await tipi(b);
verifica('A2 inseriti i 12 tipi dalla libreria (clic su + e tessera)', JSON.stringify(t12) === JSON.stringify(['titolo', ...ORDINE]), t12.join(','));

// --- A3 modificare: riempie ogni campo di testo con un valore riconoscibile (clic reale nel campo + digitazione) ---
let bl = await blocchi(b);
let errori = [];
for (let i = 0; i < bl.length; i++) {
  const n = await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[${i}].querySelectorAll('[contenteditable]').length`);
  for (let k = 0; k < n; k++) {
    await clicCampo(b, i, k);
    await b.scrivi(`T${i}k${k}`);
  }
  const dopo = JSON.stringify((await blocchi(b))[i]);
  for (let k = 0; k < n; k++) if (!dopo.includes(`T${i}k${k}`)) errori.push(`${bl[i].tipo} campo ${k}`);
  if (bl[i].tipo !== 'separatore' && n === 0) errori.push(`${bl[i].tipo}: nessun campo`);
}
verifica('A3 ogni campo di ogni blocco si scrive direttamente nella pagina e arriva nei dati', errori.length === 0, errori.join('; ') || 'tutti');
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`);
await b.shot('a-02-lezione-completa-alto.png');
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=1500`); await attesa(100);
await b.shot('a-03-lezione-completa-meta.png');
// modifica di testo esistente: sostituisce il titolo
await clicCampo(b, 0, 0); await selezionaTutto(b); await b.scrivi('Titolo cambiato');
verifica('A3 sostituzione del testo esistente (Ctrl/Cmd+A + digitazione)', (await blocchi(b))[0].testo === 'Titolo cambiato', (await blocchi(b))[0].testo);

// --- A4 riordina, duplica, elimina, annulla / ripristina ---
const barra = (az) => `.barra-blocco [data-azione="${az}"]`;
await clicCampo(b, 1, 0); // seleziona paragrafo (indice 1)
let prima = await tipi(b);
await b.clicSel(barra('giu')); await attesa(150);
let dopoG = await tipi(b);
verifica('A4 sposta giu (barra del blocco)', dopoG[1] === 'immagine' && dopoG[2] === 'paragrafo', dopoG.slice(0,4).join(','));
await b.clicSel(barra('su')); await attesa(150);
verifica('A4 sposta su', JSON.stringify(await tipi(b)) === JSON.stringify(prima));
await b.clicSel(barra('dup')); await attesa(200);
let d = await blocchi(b);
verifica('A4 duplica: copia subito dopo, stesso contenuto, id diverso', d.length === 13 && d[2].tipo === 'paragrafo' && d[2].testo === d[1].testo && d[2].id !== d[1].id, `${d[1].testo}|${d[2].testo}`);
await b.clicSel(barra('elimina')); await attesa(200);
verifica('A4 elimina (barra del blocco)', (await tipi(b)).length === 12);
await b.tasto('z', 2); await attesa(150); // Ctrl+Z
verifica('A4 annulla con Ctrl+Z ripristina il blocco eliminato', (await tipi(b)).length === 13);
await b.tasto('z', 2 | 8); await attesa(150); // Ctrl+Maiusc+Z
verifica('A4 ripristina con Ctrl+Maiusc+Z (ri-elimina)', (await tipi(b)).length === 12);
await b.clicSel('button[aria-label="Annulla"]'); await attesa(150);
verifica('A4 annulla dal pulsante della barra alta', (await tipi(b)).length === 13);
await b.clicSel('button[aria-label="Ripristina"]'); await attesa(150);
verifica('A4 ripristina dal pulsante della barra alta', (await tipi(b)).length === 12);
// elimina e usa "Annulla" del messaggio
await clicCampo(b, 4, 0); await b.clicSel(barra('elimina')); await attesa(200);
const nPrima = (await tipi(b)).length;
await b.clicTesto('.avvisi button, [role=status] button, button', 'Annulla'); await attesa(200);
verifica('A4 messaggio "Annulla" dopo eliminazione', (await tipi(b)).length === nPrima + 1, `${nPrima}->${(await tipi(b)).length}`);
await b.shot('a-04-dopo-operazioni.png');

// --- A5 eliminare TUTTI i blocchi e reinserire ---
let giri = 0;
while ((await tipi(b)).length > 0 && giri++ < 30) {
  const sel = (await st(b)).sel.bloccoId;
  if (!sel) { await clicCampo(b, 0, 0).catch(async () => { await b.clicSel('.elenco-blocchi > .unita .blocco'); }); }
  await b.clicSel(barra('elimina'));
}
verifica('A5 eliminati tutti i blocchi uno a uno (clic su elimina)', (await tipi(b)).length === 0, `giri ${giri}`);
verifica('A5 pagina vuota: invito di nuovo visibile', await invitoVisibile());
await b.shot('a-05-tutto-eliminato.png');
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(250); // chip rapido "Paragrafo"
verifica('A5 reinserimento dopo svuotamento (chip rapido)', JSON.stringify(await tipi(b)) === '["paragrafo"]', (await tipi(b)).join(','));
await b.scrivi('Ripartiamo');
await inserisci(b, 'quiz', 0);
verifica('A5 reinserimento dalla libreria dopo svuotamento', JSON.stringify(await tipi(b)) === '["paragrafo","quiz"]', (await tipi(b)).join(','));
// annulla l'intera cronologia di eliminazioni: Ctrl+Z ripetuto riporta i 12 blocchi?
console.log(b.log.join('\n') || '(console pulita)');
riepilogo();
b.chiudi();
