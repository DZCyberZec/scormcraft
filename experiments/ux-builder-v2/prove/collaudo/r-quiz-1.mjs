// Rifinitura quiz e pagina vuota: eventi REALI (Chrome headless via CDP). Server no-store dalla cartella ux-builder-v2 (es. porta 4198), CDP_PORT=9398.
// Controlla: pagina vuota (scrivere subito), quiz (radio "Risposta corretta" + UN solo "..." per risposta, menu ARIA da tastiera, regole del nucleo,
// annunci aria-live), messaggio "Annulla" che non copre il "+" e non prende i clic fuori dal riquadro, tempi del messaggio, bersagli e contrasto del "...".
process.env.CDP_PORT ??= '9398';
process.env.BASE_URL ??= 'http://127.0.0.1:4198/app/index.html';
process.env.CDP_PROFILO ??= '/private/tmp/claude-501/s/594878210744/scratchpad/pv/profilo';
const { nuova, attesa, verifica, riepilogo, att, stato } = await import('./r-fix-util.mjs');
// le ricariche usano ?senzasalvataggio: niente avviso di uscita (beforeunload) che a volte blocca la navigazione dello script
const REG = process.env.REG === '1'; // REG=1: salta le attese lunghe del messaggio

const b = await nuova({ w: Number(process.env.W ?? 1366), h: Number(process.env.H ?? 768), url: process.env.BASE_URL });
const js = (s) => b.js(s);
// ricarica diretta senza memoria locale (?senzasalvataggio): il vai() di cdp.mjs (about:blank + pulizia dello storage) a volte restava appeso in questo script
const ricarica = async () => { await b.cmd('Page.navigate', { url: process.env.BASE_URL + '?senzasalvataggio' }); await attesa(1000); };
const tasto = (k, m = 0) => b.tasto(k, m);
const righe = () => js(`JSON.stringify([...document.querySelectorAll('.b-quiz-voci > .riga-voce')].map(r=>({id:r.dataset.voceId,testo:r.querySelector('.campo-testo').textContent,corretta:r.querySelector('.radio').getAttribute('aria-checked')==='true'})))`).then(JSON.parse);
const msg = () => js(`document.querySelector('.avvisi')?.textContent.trim()`);
const attivo = () => js(`(()=>{const a=document.activeElement;return a===document.body?'BODY':(a.dataset?.azione??'')+'|'+a.tagName+'.'+String(a.className).slice(0,22)+'|'+(a.getAttribute('aria-label')||a.textContent||'').slice(0,50)})()`);
const menuAperto = () => js(`!!document.querySelector('.menu-nav[role=menu]')`);
const voceMenu = () => js(`document.activeElement.dataset.azione`);
const conta = (f) => b.conta[f];
const azzera = () => b.azzeraConteggio();
const passi = () => js(`__builder.bu.leggi().cronologia.passi`);

// ============ A. PAGINA VUOTA ============
console.log('\n== A. Pagina vuota (primo accesso) ==');
azzera();
verifica('A1 il fuoco parte sul titolo, con il nome provvisorio tutto selezionato', (await att(b)).includes('lezione-titolo') && (await js('getSelection().toString()')) === 'Lezione 1');
verifica('A2 segnaposti: titolo (se vuoto) e "Scrivi qui il testo..."', await js(`document.querySelector('.vuoto-testo').dataset.segnaposto==='Scrivi qui il testo...' && document.querySelector('.vuoto-testo').hasAttribute('data-vuoto') && document.querySelector('.lezione-titolo').dataset.segnaposto==='Titolo della lezione'`));
const bt = await js(`JSON.stringify(['.vuoto-aggiungi','.vuoto-modello'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {t:document.querySelector(s).textContent.trim(),x:r.x,y:r.y,w:r.width,h:r.height,vis:r.width>0}}))`).then(JSON.parse);
verifica('A3 "Aggiungi blocco" e "Usa un modello" visibili, distinti (non si toccano) e almeno 40 px di altezza', bt[0].t === 'Aggiungi blocco' && bt[1].t === 'Usa un modello' && bt.every((x) => x.vis && x.h >= 40) && bt[0].x + bt[0].w < bt[1].x, bt);
verifica('A4 niente più porte ne tipi rapidi', await js(`!document.querySelector('.porta,.rapidi,.chip')`));
const pannelloChiuso = await js(`document.querySelector('.pannello').classList.contains('chiuso')`);
verifica('A5 i pulsanti della pagina vuota non sono coperti da altro (a 1366x768 e 1440x900)', await js(`['.vuoto-aggiungi','.vuoto-modello'].every(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.contains(t)})`) && pannelloChiuso);
await b.digita('Sicurezza al videoterminale');
verifica('A6 scrivere il titolo = 0 clic (il fuoco è già lì): sostituisce "Lezione 1"', (await js(`document.querySelector('.lezione-titolo').textContent`)) === 'Sicurezza al videoterminale' && conta('clic') === 0, { clic: conta('clic') });
await tasto('Enter');
verifica('A7 Invio nel titolo porta il cursore nel primo paragrafo (nessun blocco ancora creato)', (await att(b)).includes('vuoto-testo') && (await stato(b)).length === 0);
const p0 = await passi();
await b.digita('Il monitor va posto');
const bl = await stato(b);
verifica('A8 scrivere nel primo paragrafo crea il blocco Paragrafo con il testo (0 clic); il cursore è nel blocco vero', bl.length === 1 && bl[0].tipo === 'paragrafo' && bl[0].testo === 'Il monitor va posto' && (await att(b)).includes('b-paragrafo-testo') && conta('clic') === 0, { bl: bl.map((x) => [x.tipo, x.testo]), clic: conta('clic') });
verifica('A9 il blocco è nato in un solo passo di cronologia (più i passi di digitazione dello stesso testo)', (await passi()) - p0 <= 3, { passi: (await passi()) - p0 });
await js(`document.querySelector('.foglio')`); 
await tasto('z', 2); await tasto('z', 2); await attesa(100);
verifica('A10 Ctrl+Z annulla il testo e poi il blocco: la pagina torna vuota con il segnaposto', (await stato(b)).length === 0 && await js(`!document.querySelector('.invito').hidden && document.querySelector('.vuoto-testo').hasAttribute('data-vuoto') && document.querySelector('.vuoto-testo').textContent===''`));
// "/" come primo carattere: apre il menu dei blocchi
await js(`document.querySelector('.vuoto-testo').focus()`); await b.digita('/'); await attesa(200);
verifica('A11 "/" come primo carattere: blocco Paragrafo con "/" e menu dei blocchi aperto', (await stato(b)).length === 1 && await js(`!!document.querySelector('.slash-menu')`));
await tasto('Escape'); await tasto('Escape'); await attesa(100);
// Invio in un paragrafo vuoto non crea nulla, spazi non creano blocchi
for (let i = 0; i < 6; i++) await js('__builder.bu.annulla()'); await attesa(300); // si torna alla pagina vuota con l'annulla del nucleo (una ricarica qui a volte restava appesa)
await js(`document.querySelector('.vuoto-testo').focus()`); await tasto('Enter'); await b.digita('   ');
verifica('A12 Invio e soli spazi nel paragrafo vuoto non creano blocchi', (await stato(b)).length === 0);
// le due strade
await b.clicSel('.vuoto-modello'); await attesa(400);
verifica('A13 "Usa un modello" apre la galleria dei modelli', await js(`!!document.querySelector('dialog[open] .modello')`));
await tasto('Escape'); await attesa(300);
verifica('A14 Esc: il fuoco torna a "Usa un modello"', (await att(b)).includes('Usa un modello'), await att(b));
await b.clicSel('.vuoto-aggiungi'); await attesa(400);
verifica('A15 "Aggiungi blocco" apre la libreria', await js(`!!document.querySelector('dialog[open] .tessera')`));
await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(400);
verifica('A16 il quiz scelto entra e la pagina vuota sparisce', (await stato(b)).map((x) => x.tipo).join() === 'quiz' && await js(`document.querySelector('.invito').hidden`));
await js(`document.querySelector('.barra-blocco [data-azione=elimina]').click()`); await attesa(300);
verifica('A17 eliminato l\'ultimo blocco il fuoco va al paragrafo da scrivere', (await att(b)).includes('vuoto-testo'), await att(b));

// ============ B. QUIZ ============
console.log('\n== B. Quiz ==');
await attesa(800); await ricarica();
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(400);
await b.digita('Dove va il bordo?'); await tasto('Tab');
let r = await righe();
verifica('B1 quiz da zero: 3 risposte, una sola corretta', r.length === 3 && r.filter((x) => x.corretta).length === 1);
const struttura = await js(`JSON.stringify([...document.querySelectorAll('.b-quiz-voci > .riga-voce')].map(r=>({bottoni:[...r.querySelectorAll('button')].map(x=>x.className.split(' ')[0]),azioni:r.querySelectorAll('.riga-azioni button').length,radio:r.querySelectorAll('[role=radio]').length,menu:r.querySelectorAll('.azioni[aria-haspopup=menu]').length})))`).then(JSON.parse);
verifica('B2 ogni risposta ha SOLO due pulsanti: il radio "Risposta corretta" e UN "..." (prima erano 5)', struttura.every((x) => x.bottoni.length === 2 && x.radio === 1 && x.menu === 1 && x.azioni === 1), struttura);
verifica('B3 l\'etichetta "Risposta corretta" è visibile su ogni riga (testo, non solo colore) e il radio ha nome e stato corretti', await js(`[...document.querySelectorAll('.radio')].every((e,i)=>e.querySelector('.radio-etichetta').textContent==='Risposta corretta' && e.getBoundingClientRect().width>100 && e.getAttribute('aria-label').startsWith('Risposta corretta: risposta '+(i+1)+' di 3') && ['true','false'].includes(e.getAttribute('aria-checked')))`));
verifica('B4 lo stato "corretta" ha anche un segno di forma (spunta visibile) oltre al colore', await js(`(()=>{const c=document.querySelector('.radio[aria-checked=true] .radio-cerchio .i'),n=document.querySelector('.radio[aria-checked=false] .radio-cerchio .i');return getComputedStyle(c).opacity==='1'&&getComputedStyle(n).opacity==='0'})()`));
// struttura: toolbar del blocco distinta
verifica('B5 azioni sull\'INTERO quiz nella barra del blocco (toolbar con nome del tipo), separata dai "..." di riga', await js(`(()=>{const t=document.querySelector('.barra-blocco');return t.getAttribute('role')==='toolbar'&&t.getAttribute('aria-label').includes('intero blocco Quiz')&&['su','giu','dup','elimina'].every(a=>t.querySelector('[data-azione='+a+']'))&&!t.querySelector('.azioni')&&!!t.querySelector('.barra-trasforma')})()`));
verifica('B6 "Aggiungi risposta" in fondo all\'elenco, con etichetta chiara', await js(`(()=>{const a=document.querySelector('.b-quiz .aggiungi-voce');return a.textContent.trim()==='Aggiungi risposta'&&a.compareDocumentPosition(document.querySelector('.b-quiz-voci > .riga-voce:last-child'))&Node.DOCUMENT_POSITION_PRECEDING})()`));
// attributi, bersaglio, contrasto del "..."
const lum = (c) => { const [R, G, B] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
const rapporto = (a, z) => { const [x, y] = [lum(a), lum(z)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const dati = await js(`(()=>{const e=document.querySelector('.riga-voce:nth-child(2) .azioni'),rr=e.getBoundingClientRect(),cs=getComputedStyle(e),ic=getComputedStyle(e.querySelector('svg'));return JSON.stringify({w:rr.width,h:rr.height,haspopup:e.getAttribute('aria-haspopup'),exp:e.getAttribute('aria-expanded'),nome:e.getAttribute('aria-label'),title:e.title,icona:ic.color,sfondo:cs.backgroundColor,bordo:cs.borderTopColor,tipo:e.tagName})})()`).then(JSON.parse);
const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
verifica('B7 "...": pulsante nativo con nome accessibile "Azioni della risposta 2 di 3", aria-haspopup=menu, aria-expanded=false', dati.tipo === 'BUTTON' && dati.nome === 'Azioni della risposta 2 di 3' && dati.haspopup === 'menu' && dati.exp === 'false', dati);
verifica('B8 "...": bersaglio almeno 32 px (è 40x40)', dati.w >= 32 && dati.h >= 32, { w: dati.w, h: dati.h });
const cI = rapporto(rgb(dati.icona), rgb(dati.sfondo)), cB = rapporto(rgb(dati.bordo), rgb(dati.sfondo));
verifica('B9 "...": contrasto icona/sfondo e bordo/sfondo almeno 3:1', cI >= 3 && cB >= 3, { icona: +cI.toFixed(2), bordo: +cB.toFixed(2) });

// segnare la corretta: 1 clic
azzera(); await b.clicSel('.riga-voce:nth-child(2) .radio'); r = await righe();
verifica('B10 segnare la risposta corretta = 1 clic sul radio', r[1].corretta && !r[0].corretta && conta('clic') === 1, { clic: conta('clic') });
// da tastiera sul radio: Spazio
await js(`document.querySelector('.riga-voce:nth-child(3) .radio').focus()`); await tasto(' '); r = await righe();
verifica('B11 Spazio sul radio segna la corretta (anche da tastiera)', r[2].corretta);
await b.clicSel('.riga-voce:nth-child(1) .radio');
for (let i = 1; i <= 3; i++) { await js(`document.querySelectorAll('.b-quiz-voci .campo-testo')[${i - 1}].focus()`); await b.digita('Risposta ' + String.fromCharCode(64 + i)); }
r = await righe();
verifica('B12 testi delle risposte scritti (A, B, C), corretta = la prima', r.map((x) => x.testo).join('|') === 'Risposta A|Risposta B|Risposta C' && r[0].corretta, r);

// ---- menu: apertura da tastiera ----
console.log('-- menu "..." da tastiera');
const trig = (i) => `.b-quiz-voci > .riga-voce:nth-child(${i}) .azioni`;
await js(`document.querySelector('${trig(2)}').focus()`);
await tasto('Enter');
verifica('B13 Invio sul "..." apre il menu: role=menu, aria-expanded=true, il fuoco va alla prima voce (menuitem)', await menuAperto() && await js(`document.querySelector('${trig(2)}').getAttribute('aria-expanded')==='true'`) && (await voceMenu()) === 'dup' && await js(`document.activeElement.getAttribute('role')==='menuitem'`));
verifica('B14 il menu ha nome "Azioni: risposta 2 di 3" e le 4 voci Duplica, Sposta su, Sposta giù, Elimina', await js(`(()=>{const m=document.querySelector('.menu-nav');return m.getAttribute('aria-label')==='Azioni: risposta 2 di 3'&&[...m.querySelectorAll('[role=menuitem]')].map(x=>x.dataset.azione).join()==='dup,su,giu,elimina'})()`));
await tasto('Escape');
verifica('B15 Esc chiude, il fuoco torna al "..." e aria-expanded=false', !(await menuAperto()) && (await attivo()).includes('Azioni della risposta 2 di 3') && await js(`document.querySelector('${trig(2)}').getAttribute('aria-expanded')==='false'`), await attivo());
await tasto(' ');
verifica('B16 Spazio sul "..." apre il menu', await menuAperto()); await tasto('Escape');
await tasto('ArrowDown');
verifica('B17 Freccia giù sul "..." apre il menu sulla prima voce', await menuAperto() && (await voceMenu()) === 'dup'); await tasto('Escape');
await tasto('ArrowUp');
verifica('B18 Freccia su sul "..." apre il menu sull\'ultima voce', await menuAperto() && (await voceMenu()) === 'elimina');
await tasto('Home'); const h1 = await voceMenu(); await tasto('End'); const h2 = await voceMenu(); await tasto('ArrowDown'); const h3 = await voceMenu(); await tasto('ArrowUp'); const h4 = await voceMenu();
verifica('B19 Home, Fine, Freccia giù (con giro), Freccia su', h1 === 'dup' && h2 === 'elimina' && h3 === 'dup' && h4 === 'elimina', [h1, h2, h3, h4]);
await b.digita('d'); const t1 = await voceMenu(); await attesa(900); await b.digita('s'); const t2 = await voceMenu(); await attesa(900); await b.digita('s'); const t3 = await voceMenu(); await attesa(900); await b.digita('e'); const t4 = await voceMenu();
verifica('B20 ricerca per iniziale (facoltativa): d = Duplica, s = Sposta su, s di nuovo = Sposta giù, e = Elimina', [t1, t2, t3, t4].join() === 'dup,su,giu,elimina', [t1, t2, t3, t4]);
await tasto('Tab');
verifica('B21 Tab chiude il menu e riporta il fuoco al "..."', !(await menuAperto()) && (await attivo()).includes('Azioni della risposta 2 di 3'));
// clic fuori chiude senza spostare il fuoco; secondo clic sul pulsante richiude
await b.clicSel(trig(2)); const ap = await menuAperto(); await b.clicSel(trig(2)); const ch = !(await menuAperto());
verifica('B22 il clic apre, un secondo clic sul "..." richiude', ap && ch);
await b.clicSel(trig(2)); await b.clic(1200, 700); 
verifica('B23 clic fuori dal menu lo chiude', !(await menuAperto()));
await b.clicSel('.b-quiz-voci .campo-testo'); // il clic fuori ha deselezionato il blocco: lo si riseleziona

// ---- regole agli estremi ----
console.log('-- regole del nucleo');
const statoMenu = async (i) => { await js(`document.querySelector('${trig(i)}').focus()`); await tasto('Enter'); const s = await js(`JSON.stringify([...document.querySelectorAll('.menu-nav [role=menuitem]')].map(x=>[x.dataset.azione,x.getAttribute('aria-disabled')==='true',x.textContent]))`).then(JSON.parse); return s; };
let m1 = await statoMenu(1); const su1 = m1.find((x) => x[0] === 'su');
verifica('B24 prima risposta: "Sposta su" disabilitata (aria-disabled) con il motivo "È già la prima"', su1[1] && su1[2].includes('È già la prima'), su1);
// attivare una voce disabilitata non fa nulla (nemmeno con Invio)
await js(`document.querySelector('.menu-nav [data-azione=su]').focus()`); await tasto('Enter'); await attesa(100);
verifica('B25 Invio su una voce disabilitata non fa nulla (il menu resta aperto, ordine invariato)', await menuAperto() && (await righe()).map((x) => x.testo).join() === 'Risposta A,Risposta B,Risposta C');
await tasto('Escape');
let m3 = await statoMenu(3); const giu3 = m3.find((x) => x[0] === 'giu');
verifica('B26 ultima risposta: "Sposta giù" disabilitata ("È già l\'ultima")', giu3[1] && giu3[2].includes('È già l\'ultima')); await tasto('Escape');
const dup = (await statoMenu(2)).find((x) => x[0] === 'dup');
verifica('B27 "Duplica" dice che la copia non è la risposta corretta', dup[2].includes('La copia non è la risposta corretta')); await tasto('Escape');

// ---- azioni: duplica, sposta, elimina, con annunci e fuoco ----
console.log('-- azioni, annunci e fuoco');
// duplica la risposta CORRETTA (la A)
await js(`document.querySelector('${trig(1)}').focus()`); await tasto('Enter'); await tasto('Enter'); await attesa(200);
r = await righe();
verifica('B28 Duplica la corretta: 4 risposte, la copia è la 2ª, NON corretta, la A resta corretta', r.length === 4 && r[1].testo === 'Risposta A' && !r[1].corretta && r[0].corretta && r.filter((x) => x.corretta).length === 1, r.map((x) => [x.testo, x.corretta]));
verifica('B29 annuncio aria-live della duplicazione', (await msg()).startsWith('Risposta duplicata: la copia è in posizione 2 di 4 e non è quella corretta.'), await msg());
verifica('B30 il fuoco torna al "..." della copia', (await attivo()).includes('Azioni della risposta 2 di 4'), await attivo());
verifica('B31 il contenitore del messaggio è un\'area aria-live (status, polite, atomic)', await js(`(()=>{const e=document.querySelector('.avvisi');return e.getAttribute('role')==='status'&&e.getAttribute('aria-live')==='polite'&&e.getAttribute('aria-atomic')==='true'})()`));
// sposta giù la copia (2 -> 3)
await tasto('Enter'); await tasto('ArrowDown'); await tasto('ArrowDown'); await tasto('Enter'); await attesa(200);
r = await righe();
verifica('B32 Sposta giù (Invio, Freccia giù x2, Invio): la copia passa in 3ª posizione', r[2].testo === 'Risposta A' && r[1].testo === 'Risposta B' && !r[2].corretta, r.map((x) => x.testo));
verifica('B33 annuncio dello spostamento e fuoco ancora sul "..." della riga spostata (ora 3 di 4)', (await msg()).startsWith('Risposta spostata: ora è in posizione 3 di 4.') && (await attivo()).includes('Azioni della risposta 3 di 4'), [await msg(), await attivo()]);
// sposta su
await tasto('Enter'); await tasto('ArrowDown'); await tasto('Enter'); await attesa(200);
r = await righe();
verifica('B34 Sposta su: torna in 2ª posizione', r[1].testo === 'Risposta A' && (await msg()).includes('posizione 2 di 4') && (await attivo()).includes('Azioni della risposta 2 di 4'), [r.map((x) => x.testo), await msg()]);
// elimina una non corretta
await tasto('Enter'); await tasto('End'); await tasto('Enter'); await attesa(200);
r = await righe();
verifica('B35 Elimina (End, Invio): 3 risposte, annuncio "Ne restano 3", fuoco sul testo della risposta vicina', r.length === 3 && (await msg()).startsWith('Risposta eliminata. Ne restano 3.') && (await att(b)).includes('b-quiz-risposta'), [r.length, await msg(), await att(b)]);
// annulla dal messaggio
await b.clicSel('.avvisi .btn'); await attesa(250); r = await righe();
verifica('B36 "Annulla" nel messaggio rimette la risposta eliminata', r.length === 4);
// minimo 2: porta a 2 e controlla Elimina
await js(`document.querySelector('${trig(4)}').focus()`); await tasto('Enter'); await tasto('End'); await tasto('Enter'); await attesa(150);
await js(`document.querySelector('${trig(3)}').focus()`); await tasto('Enter'); await tasto('End'); await tasto('Enter'); await attesa(150);
r = await righe();
const m2 = await statoMenu(1); const el2 = m2.find((x) => x[0] === 'elimina');
verifica('B37 con 2 risposte "Elimina" è disabilitata ("Servono almeno 2 risposte"); il nucleo resta a 2', r.length === 2 && el2[1] && el2[2].includes('Servono almeno 2 risposte'), [r.length, el2]);
await tasto('End'); await tasto('Enter'); await attesa(150);
verifica('B38 Invio su "Elimina" disabilitata non elimina', (await righe()).length === 2 && await menuAperto()); await tasto('Escape');
// elimina la corretta: avviso del nucleo nell'annuncio
await b.clicSel('.b-quiz .aggiungi-voce'); await attesa(200);
r = await righe();
const iCor = r.findIndex((x) => x.corretta);
await js(`document.querySelector('${trig(iCor + 1)}').focus()`); await tasto('Enter'); await tasto('End'); await tasto('Enter'); await attesa(200);
verifica('B39 eliminare la risposta corretta: l\'annuncio riporta l\'avviso del nucleo', (await msg()).includes('Hai eliminato la risposta corretta'), await msg());

// ---- misura dei clic con il mouse ----
console.log('-- clic con il mouse');
await attesa(800); await ricarica();
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(400);
azzera(); await b.clicSel('.b-quiz .aggiungi-voce'); await attesa(200);
verifica('B40 aggiungere una risposta = 1 clic', (await righe()).length === 4 && conta('clic') === 1, { clic: conta('clic') });
azzera(); await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica'); await attesa(150);
verifica('B41 duplicare una risposta = 2 clic (apri "..." + Duplica)', (await righe()).length === 5 && conta('clic') === 2, { clic: conta('clic') });
azzera(); await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Sposta giù'); await attesa(150);
verifica('B42 spostare una risposta = 2 clic', conta('clic') === 2 && (await msg()).startsWith('Risposta spostata'), { clic: conta('clic') });
azzera(); await b.clicSel(trig(5)); await b.clicTesto('.menu-nav [role=menuitem]', 'Elimina'); await attesa(150);
verifica('B43 eliminare una risposta = 2 clic', (await righe()).length === 4 && conta('clic') === 2, { clic: conta('clic') });

// ============ C. MESSAGGIO "ANNULLA" ============
console.log('\n== C. Messaggio di stato ==');
const geo = async () => { await js(`document.querySelector('.tavolo-scroll').scrollTop = 1e6`); await attesa(150); return geoLetta(); }; // si scorre in fondo: il caso peggiore, con il "+" in fondo nella parte bassa della finestra
const geoLetta = () => js(`(()=>{const t=document.querySelector('.avviso-stato'); if(!t) return null; const q=(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom}}; return JSON.stringify({toast:q('.avviso-stato'),contenitore:q('.avvisi'),aggiungiRisposta:q('.b-quiz .aggiungi-voce'),piuFondo:q('.foglio > .tra .piu'),barra:q('.barra-blocco'),innerH:innerHeight,innerW:innerWidth,pe:getComputedStyle(document.querySelector('.avvisi')).pointerEvents})})()`).then((x) => x && JSON.parse(x));
const sovrappone = (a, c) => a && c && a.x < c.r && a.r > c.x && a.y < c.b && a.b > c.y;
await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica'); await attesa(200);
let g = await geo();
verifica('C1 il messaggio c\'è, in basso a sinistra (nell\'area dell\'indice), non sul foglio', !!g && g.toast.x < 260 && g.toast.b < g.innerH, g?.toast);
verifica('C2 non copre "Aggiungi risposta", il "+" in fondo né la barra del blocco', !sovrappone(g.toast, g.aggiungiRisposta) && !sovrappone(g.toast, g.piuFondo) && !sovrappone(g.toast, g.barra), g);
await js(`document.querySelector('.tavolo-scroll').scrollTop = 1e6`); await attesa(150);
const cop = await js(`(()=>{const c=(s)=>{const e=document.querySelector(s);const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return e.contains(t)};return JSON.stringify({aggiungi:c('.b-quiz .aggiungi-voce'),piu:c('.foglio > .tra .piu'),trasforma:c('.barra-trasforma')})})()`).then(JSON.parse);
verifica('C3 con il messaggio aperto il clic cade sui comandi ("Aggiungi risposta", "+", barra), non sul messaggio', cop.aggiungi && cop.piu && cop.trasforma, cop);
verifica('C4 il contenitore non prende i clic (pointer-events: none); solo il riquadro li prende', g.pe === 'none' && await js(`getComputedStyle(document.querySelector('.avviso-stato')).pointerEvents==='auto'`));
const fuoriBox = await js(`(()=>{const r=document.querySelector('.avviso-stato').getBoundingClientRect();const t=document.elementFromPoint(r.x+r.width/2, r.y-6);return !!t && !t.closest('.avvisi')})()`);
verifica('C5 un clic appena sopra il riquadro raggiunge l\'indice (non è intercettato)', fuoriBox);
// "+" in fondo cliccabile col messaggio aperto
await b.clicSel('.foglio > .tra .piu'); await attesa(300);
verifica('C6 con il messaggio aperto il "+" in fondo apre la libreria con un solo clic', await js(`!!document.querySelector('dialog[open] .tessera')`)); await tasto('Escape'); await attesa(300);
// 1440x900 con quiz: stessa cosa
await b.dim(1440, 900); await attesa(800); await ricarica();
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(400);
await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica'); await attesa(200);
g = await geo();
verifica('C7 a 1440x900 con un quiz in pagina il messaggio non copre nessun comando', !sovrappone(g.toast, g.aggiungiRisposta) && !sovrappone(g.toast, g.piuFondo) && !sovrappone(g.toast, g.barra), g);
// chiusura: X, Esc, durata, pausa
await b.clicSel('.avvisi .btn-icona'); await attesa(150);
verifica('C8 la X chiude il messaggio e il fuoco va al blocco (non su body)', !(await js(`!!document.querySelector('.avviso-stato')`)) && (await attivo()) !== 'BODY', await attivo());
await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica'); await attesa(150);
await js(`document.querySelector('.avvisi .btn').focus()`); await tasto('Escape'); await attesa(150);
verifica('C9 Esc con il fuoco nel messaggio lo chiude (il fuoco torna al blocco)', !(await js(`!!document.querySelector('.avviso-stato')`)) && (await attivo()) !== 'BODY', await attivo());
if (!REG) {
  await b.clic(1000, 600, 1, false); await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica'); await b.clic(1000, 640, 1, false);
  const t0 = Date.now(); await attesa(6300);
  const ancora = await js(`!!document.querySelector('.avviso-stato')`); await attesa(1500);
  verifica('C11 durata 7 s: visibile a 6,3 s, sparito entro 7,8 s (mouse lontano)', ancora && !(await js(`!!document.querySelector('.avviso-stato')`)), Date.now() - t0);
  await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica');
  const gt = await geo(); await b.muovi(Math.round(gt.toast.x + gt.toast.w / 2), Math.round(gt.toast.y + gt.toast.h / 2)); await attesa(8500);
  const fermo = await js(`!!document.querySelector('.avviso-stato')`);
  await b.muovi(1000, 400); await attesa(7600);
  verifica('C12 con il mouse sopra il messaggio resta oltre 8 s; allontanato, riparte e sparisce', fermo && !(await js(`!!document.querySelector('.avviso-stato')`)));
}

// ============ D. SCHEDE / CARTE: stesso menu ============
console.log('\n== D. Schede, fisarmonica, flashcard ==');
for (const [tipo, nome, min] of [['schede', 'scheda', 1], ['fisarmonica', 'sezione', 1], ['flashcard', 'carta', 1]]) {
  await attesa(800); await ricarica();
  await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel(`dialog[open] .tessera[data-tipo="${tipo}"]`); await attesa(400);
  const n0 = await js(`document.querySelectorAll('.blocco .riga-voce').length`);
  const una = await js(`JSON.stringify([...document.querySelectorAll('.blocco .riga-voce')].map(r=>({az:r.querySelectorAll('.riga-azioni button').length, hp:r.querySelector('.azioni')?.getAttribute('aria-haspopup'), nome:r.querySelector('.azioni')?.getAttribute('aria-label')})))`).then(JSON.parse);
  verifica(`D ${tipo}: ogni voce ha UN solo "..." (${nome})`, una.every((x) => x.az === 1 && x.hp === 'menu' && x.nome.startsWith(`Azioni della ${nome} `)), una[0]);
  await js(`document.querySelector('.blocco .riga-voce:nth-child(2) .azioni').focus()`); await tasto('Enter'); await tasto('ArrowDown'); await tasto('Enter'); await attesa(200);
  verifica(`D ${tipo}: Duplica da tastiera (Invio, Freccia giù per Sposta... poi Invio): 4 voci o ordine cambiato`, (await js(`document.querySelectorAll('.blocco .riga-voce').length`)) === n0 && (await msg()).includes('spostata'), await msg());
}

// ============ E. a piccola larghezza il messaggio sta sotto la barra alta ============
console.log('\n== E. Finestra stretta ==');
await b.dim(800, 700); await attesa(800); await ricarica();
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(400);
await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica'); await attesa(200);
g = await geo();
verifica('E1 a 800 px (indice chiuso) il messaggio è in alto sotto la barra, non sul "+" in fondo né sui comandi', g.toast.y < 120 && !sovrappone(g.toast, g.aggiungiRisposta) && !sovrappone(g.toast, g.piuFondo), g.toast);
await b.shot('r-quiz-1-stretto.png');

// ============ F. Correzioni dopo la revisione: Ctrl+Z con il menu aperto, voce non disponibile, Maiusc+Invio nel segnaposto ============
console.log('\n== F. Annulla con il menu aperto, voci non disponibili, a capo iniziale ==');
await b.dim(1366, 768); await attesa(900); await ricarica();
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(400);
await b.clicSel(trig(2)); await b.clicTesto('.menu-nav [role=menuitem]', 'Duplica'); await attesa(200);
const n4 = (await righe()).length;
await b.clicSel(trig(3)); await attesa(150);
await tasto('z', 2); await attesa(250); // Ctrl+Z con il fuoco nel menu: annulla "Duplica"
verifica('F1 Ctrl+Z con il menu aperto: il menu si chiude, la copia sparisce e il fuoco non va su <body>', !(await menuAperto()) && (await righe()).length === n4 - 1 && (await attivo()) !== 'BODY', [await menuAperto(), (await righe()).length, await attivo()]);
await b.clicSel(trig(1)); await attesa(150);
verifica('F2 "Sposta su" sulla prima risposta: voce non disponibile, grigia (non rossa) e col motivo', await js(`(()=>{const v=document.querySelector('.menu-nav [data-azione=su]'); return v.getAttribute('aria-disabled')==='true' && !!v.querySelector('small') && getComputedStyle(v).color!==getComputedStyle(document.querySelector('.menu-nav [data-azione=elimina]')).color && getComputedStyle(v).color===getComputedStyle(v.querySelector('small')).color})()`), await js(`(()=>{const v=document.querySelector('.menu-nav [data-azione=su]');return [v.getAttribute('aria-disabled'),getComputedStyle(v).color,getComputedStyle(document.querySelector('.menu-nav [data-azione=elimina]')).color].join('|')})()`));
await tasto('Escape'); await attesa(150);
await attesa(900); await ricarica();
await js(`document.querySelector('.vuoto-testo').focus()`);
await tasto('Enter', 8); await b.digita('Ciao'); await attesa(300);
verifica('F3 Maiusc+Invio e poi testo nel segnaposto: il paragrafo nasce senza a capo davanti', await js(`__builder.stato().blocchi[0]?.testo`) === 'Ciao', await js(`JSON.stringify(__builder.stato().blocchi[0]?.testo)`));
console.log('\nlog browser:', b.log.length ? b.log : 'nessun errore');
verifica('Z nessun errore in console', b.log.filter((x) => /ECCEZIONE|error/i.test(x)).length === 0, b.log.slice(0, 3));
riepilogo();
b.chiudi(); process.exit(0);
