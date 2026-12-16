// B: formattazione testo, comando "/", trascinamento con indicatore
import { avvia, URL_V2, attesa, st, blocchi, tipi, inserisci, clicCampo, selezionaTutto, verifica, riepilogo } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
const bl = async (i = 0) => (await blocchi(b))[i];
// doppio clic reale su una parola del primo campo di testo del blocco i
async function parola(i, w) {
  const c = await b.js(`(()=>{const u=document.querySelectorAll('.elenco-blocchi > .unita')[${i}]; const e=u.querySelector('[contenteditable]'); const t=e.textContent; const k=t.indexOf(${JSON.stringify(w)}); if(k<0) return null; const tn=[...e.childNodes].map(n=>n.firstChild||n); let acc=0; let nodo=null, off=0; const wk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT); while(wk.nextNode()){const n=wk.currentNode; if(acc+n.length>k+1){nodo=n;off=k+1-acc;break;} acc+=n.length;} const r=document.createRange(); r.setStart(nodo,off); r.setEnd(nodo,off+1); const q=r.getBoundingClientRect(); return [Math.round(q.x+q.width/2),Math.round(q.y+q.height/2)];})()`);
  if (!c) throw new Error('parola non trovata ' + w);
  await b.clic(c[0], c[1], 2);
}
const frm = async () => JSON.stringify((await bl()).testo);
// ---------- FORMATTAZIONE ----------
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(300);
await b.scrivi('Ciao mondo bello');
await parola(0, 'mondo'); await attesa(250);
const visibile = await b.js(`(()=>{const e=document.querySelector('.barra-formattazione'); return !!e && !e.hidden && e.getBoundingClientRect().width>0})()`);
verifica('B formattazione: selezionando una parola (doppio clic) compare la barra flottante', visibile);
await b.shot('b5-formattazione-barra.png');
await b.clicSel('.barra-formattazione .bf-g'); await attesa(200);
verifica('B formattazione: grassetto dalla barra (clic)', (await frm()).includes('"t":"mondo","g":true') || (await frm()).includes('"g":true,"t":"mondo"'), await frm());
await parola(0, 'bello'); await attesa(200);
await b.tasto('i', 2); await attesa(200);
verifica('B formattazione: corsivo con Ctrl+I', (await frm()).includes('"c":true'), await frm());
await parola(0, 'Ciao'); await attesa(200);
await b.clicSel('.barra-formattazione .bf-l'); await attesa(200);
await b.scrivi('https://example.org/corso'); await b.tasto('Enter'); await attesa(250);
verifica('B formattazione: link https dalla barra (Link, indirizzo, Invio)', (await frm()).includes('https://example.org/corso'), await frm());
const dom = await b.js(`(()=>{const e=document.querySelector('.b-paragrafo-testo'); return e.innerHTML})()`);
verifica('B formattazione: nel foglio si vedono <strong>, <em>, <a rel=noopener>', /<strong>mondo<\/strong>/.test(dom) && /<em>bello<\/em>/.test(dom) && /<a [^>]*href="https:\/\/example.org\/corso"[^>]*rel="noopener noreferrer"/.test(dom), dom.slice(0, 300));
await b.shot('b5-formattazione-risultato.png');
await parola(0, 'mondo'); await attesa(200);
await b.tasto('k', 2); await attesa(200);
await b.scrivi('javascript:alert(1)'); await b.tasto('Enter'); await attesa(250);
const err = await b.js(`document.querySelector('.bf-errore')?.hidden===false ? document.querySelector('.bf-errore').textContent : ''`);
verifica('B formattazione: link "javascript:" rifiutato con errore chiaro, nessun link salvato', err !== '' && !(await frm()).includes('javascript'), `errore: "${err}"`);
await b.tasto('Escape'); await attesa(200);
// togli link: selezione su "Ciao"
await parola(0, 'Ciao'); await attesa(200);
await b.clicSel('.barra-formattazione .bf-togli'); await attesa(200);
verifica('B formattazione: "Rimuovi link"', !(await frm()).includes('example.org'), await frm());
// annulla formattazioni (Ctrl+Z) torna al testo semplice
await b.tasto('z', 2); await attesa(200);
verifica('B formattazione: Ctrl+Z annulla l\'ultima formattazione (ridà il link)', (await frm()).includes('example.org'), await frm());

// ---------- COMANDO "/" ----------
await b.js(`(()=>{const bu=__builder.bu; for(const x of __builder.stato().blocchi.slice().reverse()) bu.eliminaBlocco(x.id);})()`); await attesa(150);
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(300);
await b.digita('/');
await attesa(250);
const menuAperto = await b.js(`!!document.querySelector('.slash-menu')`);
verifica('B slash: "/" in un paragrafo vuoto apre il menu', menuAperto);
const nVoci = await b.js(`document.querySelectorAll('.slash-voce').length`);
verifica('B slash: 13 voci (12 blocchi + Modello)', nVoci === 13, nVoci);
await b.shot('b5-slash-menu.png');
await b.digita('qui'); await attesa(200);
const filtrate = await b.js(`[...document.querySelectorAll('.slash-voce b')].map(x=>x.textContent)`);
verifica('B slash: scrivendo "qui" il menu si filtra (Quiz)', filtrate.includes('Quiz') && filtrate.length < 4, filtrate.join(','));
await b.tasto('Enter'); await attesa(350);
verifica('B slash: Invio sostituisce il paragrafo vuoto con il Quiz', JSON.stringify(await tipi(b)) === '["quiz"]', (await tipi(b)).join(','));
const attivo = await b.js(`document.activeElement.className`);
verifica('B slash: il cursore va nel quiz appena creato', attivo.includes('campo-testo'), attivo);
await b.clicSel('.avvisi button, [role=status] button, button[class*=annulla]', 1, false).catch(() => {});
await b.clicTesto('button', 'Annulla'); await attesa(250);
verifica('B slash: "Annulla" del messaggio torna al paragrafo con "/qui"? (2 passi insieme)', JSON.stringify(await tipi(b)) === '["paragrafo"]', `${(await tipi(b)).join(',')} testo=${JSON.stringify((await bl()).testo)}`);
// "/" dentro un testo non vuoto
await clicCampo(b, 0, 0); await selezionaTutto(b); await b.scrivi('a'); await b.digita('/'); await attesa(200);
verifica('B slash: in un testo non vuoto "/" e un carattere normale (nessun menu)', !(await b.js(`!!document.querySelector('.slash-menu')`)) && (await bl()).testo.endsWith('/'), JSON.stringify((await bl()).testo));
// Esc lascia "/"
await selezionaTutto(b); await b.tasto('Backspace', 0, false); await attesa(150);
await b.digita('/'); await attesa(200); await b.tasto('Escape'); await attesa(200);
verifica('B slash: Esc chiude il menu e lascia "/"', !(await b.js(`!!document.querySelector('.slash-menu')`)) && (await bl()).testo === '/', JSON.stringify((await bl()).testo));
// Modello
await selezionaTutto(b); await b.tasto('Backspace', 0, false); await attesa(150);
await b.digita('/modello'); await attesa(250); await b.tasto('Enter'); await attesa(350);
verifica('B slash: "/modello" + Invio apre la galleria dei modelli', await b.js(`!!document.querySelector('dialog[open] .modello')`));
await b.tasto('Escape'); await attesa(200);

// ---------- TRASCINAMENTO ----------
await b.js(`(()=>{const bu=__builder.bu; for(const x of __builder.stato().blocchi.slice().reverse()) bu.eliminaBlocco(x.id); for(const [t,v] of [['titolo','UNO'],['paragrafo','DUE'],['avviso','TRE'],['elenco','QUATTRO'],['paragrafo','CINQUE']]){const r=bu.inserisciBlocco(t); bu.modificaCampo(r.id,'testo',v);} })()`); await attesa(300);
const ID0 = (await blocchi(b)).map((x) => x.id);
const ordine = async () => (await blocchi(b)).map((x) => 'ABCDE'[ID0.indexOf(x.id)]).join('');
console.log('ordine iniziale', await ordine());
async function trascina(daI, aY, { rilascia = true, tasto = null, passi = 14 } = {}) {
  await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[${daI}].scrollIntoView({block:'center'})`);
  const u = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[${daI}]; const q=e.querySelector('.blocco').getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y+16)]})()`);
  await b.muovi(u[0] + 600, u[1]); await b.muovi(u[0] + 5, u[1]); await attesa(120);
  const m = await b.js(`(()=>{const q=document.querySelectorAll('.elenco-blocchi > .unita')[${daI}].querySelector('.maniglia').getBoundingClientRect(); return [Math.round(q.x+q.width/2), Math.round(q.y+q.height/2), Math.round(q.width), Math.round(q.height)]})()`);
  await b.cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x: m[0], y: m[1], button: 'left', buttons: 1, clickCount: 1 });
  b.conta.clic++;
  for (let k = 1; k <= passi; k++) { await b.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: m[0] + 20, y: Math.round(m[1] + (aY - m[1]) * k / passi), button: 'left', buttons: 1 }); await attesa(25); }
  await attesa(150);
  const ind = await b.js(`JSON.stringify({visibile:[...document.querySelectorAll('.tra.visibile')].map(x=>({t:x.textContent.trim(),h:Math.round(x.getBoundingClientRect().height),w:Math.round(x.getBoundingClientRect().width)})), etichetta:getComputedStyle(document.querySelector('.tra.visibile')||document.body,'::after').content, fantasma:!!document.querySelector('.fantasma-blocco'), classe:document.body.classList.contains('trascinando')})`).then(JSON.parse);
  if (tasto) await b.tasto(tasto, 0, false);
  if (rilascia) await b.cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: m[0] + 20, y: aY, button: 'left', buttons: 0, clickCount: 1 });
  await attesa(250);
  return { ind, m };
}
// sposta il blocco 1 (UNO) tra QUATTRO e CINQUE
const yTra = async (i) => b.js(`(()=>{const q=document.querySelectorAll('.elenco-blocchi > .unita')[${i}].getBoundingClientRect(); return Math.round(q.top+q.height/2)})()`);
let y = await yTra(4); // meta del 5o blocco: sotto il 4o
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`);
let r = await trascina(0, y + 60);

await b.shot('b5-drag-fine.png');
console.log('indicatore:', JSON.stringify(r.ind), 'maniglia', r.m);
verifica('B drag: mentre si trascina compaiono linea "Sposta qui" e fantasma', r.ind.visibile.length === 1 && r.ind.etichetta.includes('Sposta qui') && r.ind.fantasma && r.ind.classe, JSON.stringify(r.ind));

verifica('B drag: rilasciando il blocco si sposta nella posizione indicata', (await ordine()) === 'BCDEA', await ordine());
await b.tasto('z', 2); await attesa(200);
verifica('B drag: Ctrl+Z annulla lo spostamento (un solo passo)', (await ordine()) === 'ABCDE', await ordine());
// Esc durante il trascinamento
r = await trascina(2, 520, { rilascia: false, tasto: 'Escape' });
await b.cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 400, y: 520, button: 'left', buttons: 0, clickCount: 1 }); await attesa(200);
verifica('B drag: Esc durante il trascinamento annulla senza cambiare nulla', (await ordine()) === 'ABCDE' && !(await b.js(`!!document.querySelector('.fantasma-blocco')`)), await ordine());
// trascina l'ultimo in cima: tiene il puntatore sul bordo alto del foglio (scorrimento automatico)
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=document.querySelector('.tavolo-scroll').scrollHeight`); await attesa(200);
{
  const u = await b.js(`(()=>{const e=[...document.querySelectorAll('.elenco-blocchi > .unita')].at(-1); const q=e.querySelector('.blocco').getBoundingClientRect(); return [Math.round(q.x), Math.round(q.y+16)]})()`);
  await b.muovi(u[0] + 5, u[1]); await attesa(100);
  const m = await b.js(`(()=>{const q=[...document.querySelectorAll('.elenco-blocchi > .unita')].at(-1).querySelector('.maniglia').getBoundingClientRect(); return [Math.round(q.x+q.width/2), Math.round(q.y+q.height/2)]})()`);
  await b.cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x: m[0], y: m[1], button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 10; k++) { await b.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: m[0] + 20, y: Math.round(m[1] + (62 - m[1]) * k / 10), button: 'left', buttons: 1 }); await attesa(25); }
  const t0 = Date.now(); let top = 1e9;
  while (Date.now() - t0 < 6000) { top = await b.js(`document.querySelector('.tavolo-scroll').scrollTop`); if (top < 30) break; await attesa(100); }
  await attesa(200);
  const ms = Date.now() - t0;
  await b.shot('b5-drag-autoscroll.png');
  await b.cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: m[0] + 20, y: 62, button: 'left', buttons: 0, clickCount: 1 }); await attesa(300);
  verifica('B drag: scorrimento automatico al bordo alto, poi ultimo blocco in prima posizione', top < 30 && (await ordine()).startsWith('E'), `scrollTop ${top} dopo ${ms} ms; ordine ${await ordine()}`);
}
console.log(b.log.join('\n') || '(console pulita)');
riepilogo(); b.chiudi();
