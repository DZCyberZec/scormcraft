// B: corso con 100 lezioni, titolo 5000 caratteri, paragrafo 200000 caratteri, ultimo blocco
import { avvia, URL_V2, attesa, st, blocchi, tipi, inserisci, clicCampo, selezionaTutto, verifica, riepilogo, sonde, leggiSonde, misuraScorrimento } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
await sonde(b);
const nLez = () => b.js(`__builder.bu.leggi().contenuti.capitoli.reduce((a,c)=>a+c.lezioni.length,0)`);
// --- 100 lezioni con clic reali su "Nuova lezione" ---
const lat = [];
for (let i = 1; i < 100; i++) {
  const c = await b.js(`(()=>{const a=document.querySelector('.albero'); const e=document.querySelector('.riga-nuova .nav-voce'); if(!e){ a.scrollTop=a.scrollHeight; return null;} e.scrollIntoView({block:'nearest'}); const r=e.getBoundingClientRect(); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
  if (!c) { await attesa(60); i--; continue; }
  const t0 = Date.now();
  await b.clic(c[0], c[1]);
  const n = await nLez();
  lat.push(Date.now() - t0);
  if (n !== i + 1) { console.log('anomalia al giro', i, 'n=', n); break; }
}
verifica('B 100 lezioni create con clic reali su "Nuova lezione"', (await nLez()) === 100, await nLez());
console.log('tempo per clic (incl. 140 ms di attesa fissa) min/med/max', Math.min(...lat), lat.sort((a,z)=>a-z)[50], Math.max(...lat));
const nodi = await b.js(`document.querySelectorAll('.albero .riga').length`);
verifica('B 100 lezioni: indice virtualizzato (nodi disegnati << 100)', nodi < 60, `${nodi} righe nel DOM`);
await b.js(`document.querySelector('.albero').scrollTop=0`); await attesa(100);
const sa = await misuraScorrimento(b, '.albero', 40, 120);
console.log('scorrimento indice', JSON.stringify(sa));
verifica('B 100 lezioni: scorrimento indice fluido (medio <= 20 ms, max <= 100 ms)', sa.medio <= 20 && sa.max <= 100 && sa.scrollTopMax > 500, sa);
await b.shot('b2-100-lezioni.png');
// ricerca nell'indice
await b.clicSel('.indice-cerca'); await b.scrivi('Lezione 77'); await attesa(300);
const trovate = await b.js(`[...document.querySelectorAll('.albero .riga-lez')].map(x=>x.textContent.trim())`);
verifica('B 100 lezioni: ricerca nell\'indice ("Lezione 77")', trovate.length >= 1 && trovate.some((t) => t.includes('77')), trovate.join('|'));
await b.clicTesto('.albero .riga-lez', '77'); await attesa(300);
verifica('B 100 lezioni: apertura lezione 77 dal risultato', (await b.js(`__builder.stato().lezione.titolo`)) === 'Lezione 77', await b.js(`__builder.stato().lezione.titolo`));
await b.shot('b2-ricerca-77.png');
await b.clicSel('.indice-cerca', 1, false); await selezionaTutto(b); await b.tasto('Backspace', 0, false); await attesa(200);
// Ctrl+K "Vai a una lezione"
await b.tasto('k', 2); await attesa(250); await b.scrivi('Lezione 100'); await attesa(200); await b.tasto('Enter'); await attesa(400);
verifica('B 100 lezioni: Ctrl+K "Vai a una lezione" -> Lezione 100', (await b.js(`__builder.stato().lezione.titolo`)) === 'Lezione 100', await b.js(`__builder.stato().lezione.titolo`));

// --- titolo lezione da 5000 caratteri (digitato nel campo reale) ---
const L = 'Titolo lunghissimo ' + 'abcdefghij'.repeat(498) + 'FINE'; // 19 + 4980 + 4 = 5003
await b.clicSel('.lezione-titolo'); await selezionaTutto(b);
const t0 = Date.now(); await b.scrivi(L); const dt = Date.now() - t0;
const salvato = await b.js(`__builder.stato().lezione.titolo.length`);
verifica('B titolo di 5000+ caratteri accettato e salvato per intero nel campo titolo lezione', salvato === L.length, `${salvato} car., ${dt} ms`);
const lay = await b.js(`JSON.stringify({sw:document.scrollingElement.scrollWidth,cw:document.scrollingElement.clientWidth, titoloH:document.querySelector('.lezione-titolo').getBoundingClientRect().height, titoloW:document.querySelector('.lezione-titolo').getBoundingClientRect().width, foglioW:document.querySelector('.foglio').getBoundingClientRect().width, barraOver:document.querySelector('.barra').scrollWidth>document.querySelector('.barra').clientWidth, rigaW:document.querySelector('.riga.corrente')?.getBoundingClientRect().width, indiceW:document.querySelector('.indice').getBoundingClientRect().width, bri:document.querySelector('.briciole').getBoundingClientRect().width})`).then(JSON.parse);
console.log('layout titolo 5000', JSON.stringify(lay));
verifica('B titolo 5000: nessuno scorrimento orizzontale della pagina, barra e indice intatti', lay.sw <= lay.cw && !lay.barraOver && lay.rigaW <= lay.indiceW, lay);
await b.shot('b2-titolo-5000-lezione.png');
// titolo di un blocco titolo
await b.clicSel('.vuoto-aggiungi'); await attesa(250); await b.clicSel('.tessera[data-tipo="titolo"]'); await attesa(250);
await b.scrivi(L);
const lay2 = await b.js(`JSON.stringify({sw:document.scrollingElement.scrollWidth,cw:document.scrollingElement.clientWidth, h:document.querySelector('.b-titolo').getBoundingClientRect().height, w:document.querySelector('.b-titolo').getBoundingClientRect().width, foglioW:document.querySelector('.foglio').getBoundingClientRect().width, tw: document.querySelector('.tavolo-scroll').scrollWidth, tc: document.querySelector('.tavolo-scroll').clientWidth})`).then(JSON.parse);
console.log('layout blocco titolo 5000', JSON.stringify(lay2));
verifica('B blocco titolo da 5000 caratteri: va a capo dentro il foglio, nessun overflow orizzontale', lay2.sw <= lay2.cw && lay2.tw <= lay2.tc && lay2.w <= lay2.foglioW, lay2);
await b.shot('b2-titolo-5000-blocco.png');

// --- paragrafo enorme: 200000 caratteri ---
await inserisci(b, 'paragrafo', 0);
const P = ('Lorem ipsum dolor sit amet consectetur. ').repeat(5000).slice(0, 200000);
await b.js(`window.__p.dig=[]`);
const tp0 = Date.now(); await b.scrivi(P); const tp = Date.now() - tp0;
const nn = await b.js(`__builder.stato().blocchi[1].testo.length`);
verifica('B paragrafo da 200000 caratteri: inserito e salvato per intero', nn === 200000, `${nn} car.`);
console.log('tempo inserimento 200000 caratteri (insertText + 70ms attesa):', tp, 'ms; latenza input 2 frame:', JSON.stringify((await leggiSonde(b)).dig));
const l1 = (await leggiSonde(b)).dig.at(-1);
verifica('B paragrafo 200000: inserimento completato entro 3 s', tp <= 3000, `${tp} ms (latenza input->frame ${l1} ms)`);
// digitazione successiva
await b.js(`window.__p.dig=[]`);
for (let i = 0; i < 5; i++) await b.digita('y');
const dd = (await leggiSonde(b)).dig; console.log('digitazione dopo 200k', JSON.stringify(dd));
verifica('B paragrafo 200000: digitare un carattere successivo risponde entro 500 ms', Math.max(...dd) <= 500, `latenze ${dd.join(',')} ms`);
const sp = await misuraScorrimento(b, '.tavolo-scroll', 40, 400);
console.log('scorrimento con 200k', JSON.stringify(sp));
verifica('B paragrafo 200000: scorrimento reale senza blocchi (max frame <= 200 ms)', sp.max <= 200, sp);
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`); await attesa(200);
await b.shot('b2-paragrafo-200000.png');
const ov = await b.js(`JSON.stringify({sw:document.scrollingElement.scrollWidth,cw:document.scrollingElement.clientWidth,h:document.querySelector('.tavolo-scroll').scrollHeight})`);
console.log('overflow', ov);
// Anteprima con 200k
const ta0 = Date.now(); await b.clicTesto('button', 'Anteprima'); await attesa(300); const ta = Date.now() - ta0;
console.log('passaggio all\'anteprima con 200k car. ms:', ta);
await b.shot('b2-paragrafo-200000-anteprima.png');
await b.clicTesto('button', 'Modifica'); await attesa(300);

// --- eliminazione dell'ultimo blocco, da tastiera (Canc sulla cornice) e dalla barra ---
await b.js(`(()=>{const bu=__builder.bu; for(const x of __builder.stato().blocchi.slice().reverse()) bu.eliminaBlocco(x.id);})()`);
await attesa(200);
verifica('B pagina svuotata dallo stato (preparazione)', (await tipi(b)).length === 0);
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(250); await b.scrivi('Unico blocco');
await b.tasto('Escape'); await attesa(100); // dal campo alla cornice
const f1 = await b.js(`document.activeElement.className`);
await b.tasto('Delete'); await attesa(250);
verifica('B ultimo blocco eliminato con Esc + Canc: pagina vuota, fuoco su "Usa un modello" o invito', (await tipi(b)).length === 0 && (await b.js(`!document.querySelector('.invito').hidden`)), `fuoco prima: ${f1}, dopo: ${await b.js(`document.activeElement.className+'|'+document.activeElement.textContent.slice(0,30)`)}`);
await b.clicTesto('button', 'Annulla'); await attesa(200);
verifica('B ultimo blocco: messaggio "Annulla" lo riporta', (await tipi(b)).length === 1 && (await blocchi(b))[0].testo === 'Unico blocco');
console.log(b.log.join('\n') || '(console pulita)');
riepilogo(); b.chiudi();
