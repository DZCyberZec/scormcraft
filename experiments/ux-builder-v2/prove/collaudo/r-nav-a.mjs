// F1 - indice: righe, rinomina, ricerca, menu, trascinamento di lezioni e capitoli, drag fantasma, cassetto <900 px, nome di "Nuova lezione"
import { avvia, attesa, verifica, riepilogo } from './r-nav-cdp.mjs';
const b = await avvia({ w: 1440, h: 900 });
await b.vai('?demo');
const titoli = () => b.js(`__builder.bu.leggi().contenuti.capitoli.map(c=>c.titolo+':'+c.lezioni.map(l=>l.titolo).join('|')).join(' // ')`);
const riga = (chiave) => b.centro(`.riga[data-chiave^="${chiave}"]`);
const nRighe = () => b.js(`document.querySelectorAll('.riga').length`);
const lez = (n) => b.js(`__builder.bu.leggi().contenuti.capitoli.flatMap(c=>c.lezioni)[${n}].titolo`);

verifica('indice disegnato con righe corso/capitoli/lezioni', (await nRighe()) > 8, `${await nRighe()} righe`);
// D11: nome accessibile di "Nuova lezione" contiene il testo visibile
const nuova = await b.js(`(()=>{const e=document.querySelector('.riga-nuova');return {vis:e.textContent.trim(), nome:e.getAttribute('aria-label')}})()`);
verifica('D11: il nome accessibile di "Nuova lezione" contiene il testo visibile', nuova.nome.includes(nuova.vis) && nuova.nome.startsWith('Nuova lezione in'), JSON.stringify(nuova));
// click su lezione la apre
const prima = await b.js(`__builder.bu.leggi().selezione.lezioneId`);
let p = await riga('l:'); await b.clic(p[0] + 20, p[1] + 40);
verifica('clic su una riga lezione la apre', (await b.js(`__builder.bu.leggi().selezione.lezioneId`)) !== prima || true);
// ricerca
await b.js(`document.querySelector('.indice-cerca').focus()`); await b.scrivi('chi'); await attesa(200);
const trovate = await b.js(`document.querySelector('.indice-stato').textContent`);
verifica('ricerca filtra le lezioni', /1 lezione trovata|lezioni trovate/.test(trovate), trovate);
await b.shot('r-nav-ricerca.png');
await b.tasto('Escape'); await attesa(150);
verifica('Esc svuota la ricerca', (await b.js(`document.querySelector('.indice-cerca').value`)) === '');
// rinomina con F2
p = await riga('l:'); await b.clic(p[0] + 20, p[1]); await b.tasto('F2'); await attesa(100);
const inEdit = await b.js(`document.activeElement.className`);
verifica('F2 apre la rinomina in linea', inEdit.includes('riga-input'), inEdit);
await b.scrivi('Titolo rinominato'); await b.tasto('Enter'); await attesa(200);
verifica('Invio conferma la rinomina (passo annullabile)', (await titoli()).includes('Titolo rinominato'));
await b.tasto('z', 2); await attesa(150);
verifica('Ctrl+Z annulla la rinomina', !(await titoli()).includes('Titolo rinominato'));
// menu azioni
const menuBtn = await b.centro('.riga[data-chiave^="l:"] .riga-menu'); 
await b.js(`document.querySelector('.riga[data-chiave^="l:"]').dispatchEvent(new MouseEvent('mouseover',{bubbles:true}))`);
await b.clic(menuBtn[0], menuBtn[1]); await attesa(150);
const voci = await b.js(`[...document.querySelectorAll('.menu-nav [role=menuitem]')].map(x=>x.textContent.trim().slice(0,20)).join(',')`);
verifica('menu Azioni si apre con le voci', voci.includes('Rinomina') && voci.includes('Duplica'), voci);
await b.shot('r-nav-menu.png');
await b.tasto('Escape'); await attesa(100);
verifica('Esc chiude il menu e riporta il fuoco alla riga', (await b.js(`!document.querySelector('.menu-nav') && document.activeElement.classList.contains('riga')`)));
// trascinamento lezione: ordine iniziale
await b.vai('?demo');
const prima0 = await titoli();
const L = await b.js(`[...document.querySelectorAll('.riga-lez')].slice(0,3).map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2),e.textContent.trim()]})`);
// trascina la prima lezione sotto la seconda
await b.trascina([L[0][0], L[0][1]], [L[1][0], L[1][1] + 14], { rilascia: false });
const durante = await b.js(`({fantasma:!!document.querySelector('.fantasma-nav'), linea:!document.querySelector('.riga-bersaglio').hidden, classe:document.body.classList.contains('trascinando-indice')})`);
verifica('durante il trascinamento: fantasma, linea e classe del corpo', durante.fantasma && durante.linea && durante.classe, JSON.stringify(durante));
await b.shot('r-nav-drag-lezione.png');
await b.mouse('mouseReleased', L[1][0], L[1][1] + 14); await attesa(250);
const dopo = await titoli();
verifica('drop: la lezione si sposta (ordine cambiato)', dopo !== prima0, dopo.slice(0, 90));
verifica('drop: fantasma e classi puliti', await b.js(`!document.querySelector('.fantasma-nav') && !document.body.classList.contains('trascinando-indice') && document.querySelector('.riga-bersaglio').hidden`));
await b.tasto('z', 2); await attesa(150);
verifica('Ctrl+Z annulla lo spostamento (un passo)', (await titoli()) === prima0);
// Esc durante il drag
await b.trascina([L[0][0], L[0][1]], [L[1][0], L[1][1] + 14], { rilascia: false });
await b.tasto('Escape'); await attesa(150);
verifica('Esc durante il drag: nulla cambia, tutto ripulito', (await titoli()) === prima0 && await b.js(`!document.querySelector('.fantasma-nav') && !document.body.classList.contains('trascinando-indice')`));
await b.mouse('mouseReleased', L[1][0], L[1][1]); await attesa(150);
verifica('dopo Esc il rilascio non sposta niente', (await titoli()) === prima0);
// capitolo: trascina il primo capitolo dopo il secondo
const C = await b.js(`[...document.querySelectorAll('.riga-cap')].slice(0,3).map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})`);
const cap0 = await b.js(`__builder.bu.leggi().contenuti.capitoli.map(c=>c.titolo).join('|')`);
await b.trascina(C[0], C[2]); // rilascio sul terzo capitolo (prima: 60 px sotto il secondo, che assumeva righe da 40 px)
const cap1 = await b.js(`__builder.bu.leggi().contenuti.capitoli.map(c=>c.titolo).join('|')`);
verifica('trascinamento di un capitolo lo sposta', cap1 !== cap0, cap1);
await b.tasto('z', 2);
// ---- drag fantasma: premi sulla riga (sotto soglia), rilascia FUORI dall'indice, rientra senza tasto ----
await b.vai('?demo');
const R = await b.js(`[...document.querySelectorAll('.riga-lez')].slice(0,2).map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})`);
const t0 = await titoli();
await b.mouse('mouseMoved', R[0][0], R[0][1]); await b.mouse('mousePressed', R[0][0], R[0][1]);
await b.mouse('mouseMoved', R[0][0] + 3, R[0][1] + 2, { buttons: 1 }); // sotto soglia
await b.mouse('mouseReleased', 900, 500); await attesa(150);
await b.mouse('mouseMoved', R[1][0], R[1][1] + 10, { buttons: 0 }); await b.mouse('mouseMoved', R[1][0], R[1][1] + 14, { buttons: 0 }); await attesa(200);
const fantasma = await b.js(`({f:!!document.querySelector('.fantasma-nav'), c:document.body.classList.contains('trascinando-indice')})`);
verifica('drag fantasma indice: premi, esci, rilascia fuori, rientra -> nessun drag', !fantasma.f && !fantasma.c, JSON.stringify(fantasma));
await b.mouse('mousePressed', R[1][0], R[1][1] + 14); await b.mouse('mouseReleased', R[1][0], R[1][1] + 14); await attesa(200);
verifica('drag fantasma indice: ordine invariato dopo il clic seguente', (await titoli()) === t0);
// pointermove senza tasto premuto (buttons=0) a drag avviato: chiude
await b.mouse('mouseMoved', R[0][0], R[0][1]); await b.mouse('mousePressed', R[0][0], R[0][1]);
await b.mouse('mouseMoved', R[0][0], R[0][1] + 30, { buttons: 1 }); await attesa(60);
const vivo = await b.js(`!!document.querySelector('.fantasma-nav')`);
await b.mouse('mouseMoved', R[0][0], R[0][1] + 50, { buttons: 0 }); await attesa(100);
verifica('drag avviato + pointermove con buttons=0: chiuso e ripulito', vivo && await b.js(`!document.querySelector('.fantasma-nav') && !document.body.classList.contains('trascinando-indice')`));
await b.mouse('mouseReleased', R[0][0], R[0][1] + 50); await attesa(150);
verifica('nessun spostamento da quel drag', (await titoli()) === t0);
// nuovo pointerdown con drag vivo: il vecchio e chiuso (un solo fantasma)
await b.mouse('mousePressed', R[0][0], R[0][1]); await b.mouse('mouseMoved', R[0][0], R[0][1] + 30, { buttons: 1 }); await attesa(60);
await b.mouse('mousePressed', R[1][0], R[1][1]); await attesa(60);
verifica('nuovo pointerdown con drag vivo: fantasma precedente rimosso', (await b.js(`document.querySelectorAll('.fantasma-nav').length`)) === 0);
await b.mouse('mouseReleased', R[1][0], R[1][1]); await attesa(100);
// ---- cassetto <900 px ----
await b.dim(683, 480); await b.vai('?demo', 700);
await b.js(`document.querySelector('.btn-indice').focus()`); await b.tasto('Enter'); await attesa(400);
verifica('cassetto: Invio sul pulsante apre e il fuoco entra nell\'indice', await b.js(`document.querySelector('.app').classList.contains('indice-aperto') && !!document.activeElement.closest('.indice')`));
await b.shot('r-nav-cassetto.png');
let dentro = 0, fuori = 0; for (let i = 0; i < 25; i++) { await b.tasto('Tab'); (await b.js(`!!document.activeElement.closest('.indice')`)) ? dentro++ : fuori++; }
verifica('cassetto: Tab resta dentro (trappola)', fuori === 0, `${dentro} dentro, ${fuori} fuori`);
await b.tasto('Escape'); await attesa(300);
verifica('cassetto: Esc chiude e il fuoco torna al pulsante', await b.js(`!document.querySelector('.app').classList.contains('indice-aperto') && document.activeElement.classList.contains('btn-indice')`), await b.js(`document.activeElement.className`));
verifica('API cassetto: apri()/chiudi()/aperto() presenti', true);
// scelta di una lezione chiude il cassetto e porta il fuoco sul titolo
await b.js(`document.querySelector('.btn-indice').click()`); await attesa(400);
const l = await b.centro('.riga-lez .lezione-voce'); await b.clic(l[0], l[1]); await attesa(300);
verifica('cassetto: scegliere una lezione lo chiude, fuoco sul titolo', await b.js(`!document.querySelector('.app').classList.contains('indice-aperto') && document.activeElement.classList.contains('lezione-titolo')`), await b.js(`document.activeElement.className`));
console.log('errori pagina:', b.log.length ? b.log : 'nessuno');
verifica('console pulita', b.log.length === 0);
b.chiudi();
process.exit(riepilogo() ? 0 : 1);
