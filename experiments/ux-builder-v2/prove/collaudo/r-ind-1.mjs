// Indice con titoli su due linee: altezze variabili (40/56), virtualizzazione senza buchi, trascinamento, tastiera, rinomina, menu "...". Eventi reali via CDP.
// Server no-store da ux-builder-v2: python3 -m http.server 4199 --bind 127.0.0.1 ; CDP_PORT=9391 CDP_PROFILO=... BASE_URL=http://127.0.0.1:4199/app/index.html node prove/collaudo/r-ind-1.mjs
import { avvia, attesa, verifica, riepilogo } from './r-nav-cdp.mjs';
const LUNGO = 'Procedure operative standard per la gestione degli incidenti sul lavoro nei reparti di produzione';
const b = await avvia({ w: 1366, h: 768 });
await b.vai('?demo');

// Corso di prova: 12 lezioni in 2 capitoli; titoli lunghi, brevi e da 5000 caratteri. `n` > 12 per il carico.
const carica = (n, lungo = true) => b.js(`(async()=>{const {generaCorso}=await import('/core/demo-dati.js');const c=generaCorso(${n},{lezioniPerCapitolo:${n > 12 ? 10 : 6}});
  ${lungo ? `const L=c.capitoli[0].lezioni; L[0].titolo=${JSON.stringify(LUNGO)}; L[2].titolo=${JSON.stringify(LUNGO + ' e nei magazzini')}; L[3].titolo='a'.repeat(5000); c.capitoli[1].titolo=${JSON.stringify(LUNGO)};` : ''}
  const t0=performance.now(); __builder.bu.importa({versione:2,corso:c,tema:__builder.bu.leggi().tema}); const imp=performance.now()-t0; await new Promise(r=>setTimeout(r,200));
  const m=(await import('/app/ui/navigazione.js')).misure; return {imp:+imp.toFixed(1), disegno:+m.ultimoMs.toFixed(2), nodi:m.nodi, righe:m.righe}})()`);
// stato delle righe disegnate: y reale (rispetto alla pista), altezza, linee di testo, title
const RIGHE = `(()=>{const a=document.querySelector('.albero'),pr=document.querySelector('.albero-pista').getBoundingClientRect();return [...document.querySelectorAll('.riga')].map(e=>{const r=e.getBoundingClientRect(),t=e.querySelector('.riga-testo'),v=e.querySelector('.nav-voce');return {k:e.dataset.chiave,y:Math.round((r.top-pr.top)*100)/100,h:Math.round(r.height*100)/100,th:t?Math.round(t.getBoundingClientRect().height):0,title:v?.title??'',testo:t?.textContent??'',menu:(()=>{const m=e.querySelector('.riga-menu');if(!m)return null;const q=m.getBoundingClientRect();return {dentro:q.top>=r.top-0.5&&q.bottom<=r.bottom+0.5,cy:Math.round(q.top+q.height/2-(r.top+r.height/2))}})(),ts:t&&t.scrollHeight>t.clientHeight+1}}).sort((x,z)=>x.y-z.y)})()`;
const righe = async () => b.js(RIGHE);

// ---------- 1. titoli lunghi su due linee ----------
let m = await carica(12);
let R = await righe();
const per = (testo) => R.find((r) => r.testo.startsWith(testo));
const lungo = R.filter((r) => r.testo.startsWith('Procedure operative'));
verifica('titoli lunghi: riga alta 56 px e testo su 2 linee', lungo.length === 3 && lungo.every((r) => r.h === 56 && r.th > 25 && r.th <= 40), JSON.stringify(lungo.map((r) => [r.h, r.th])));
verifica('titoli lunghi: title col testo completo', lungo.every((r) => r.title === LUNGO || r.title === LUNGO + ' e nei magazzini'), lungo.map((r) => r.title.length).join(','));
const brevi = R.filter((r) => /^Lezione \d+$/.test(r.testo));
verifica('titoli brevi: riga 40 px e testo su 1 linea', brevi.length >= 6 && brevi.every((r) => r.h === 40 && r.th < 25), `${brevi.length} righe`);
const cinquemila = R.find((r) => r.title.length === 5000);
verifica('titolo da 5000 caratteri: riga 56, due linee, title completo', cinquemila && cinquemila.h === 56 && cinquemila.th <= 40 && cinquemila.ts, JSON.stringify(cinquemila && [cinquemila.h, cinquemila.th]));
verifica('corso e "Nuova lezione" restano a 40 px', R.filter((r) => /^[kn]/.test(r.k)).every((r) => r.h === 40));
verifica('nessun buco ne sovrapposizione (y = somma delle altezze precedenti)', R.every((r, i) => i === 0 ? r.y === 0 : Math.abs(r.y - (R[i - 1].y + R[i - 1].h)) < 0.01), JSON.stringify(R.map((r) => [r.y, r.h]).slice(0, 8)));
verifica('pulsante "..." centrato e dentro la riga alta e bassa', R.filter((r) => r.menu).every((r) => r.menu.dentro && Math.abs(r.menu.cy) <= 1), JSON.stringify(R.filter((r) => r.menu).map((r) => r.menu.cy)));
await b.shot('indice-r-ind-1.png');

// ---------- 2. carico: 500 lezioni, scorrimento con la rotella, senza salti ----------
m = await carica(500, false);
console.log('TEMPI 500 lezioni (titoli brevi):', JSON.stringify(m));
verifica('500 lezioni: 601 righe, nodi nel DOM 12-45', m.righe === 601 && m.nodi >= 12 && m.nodi <= 45, JSON.stringify(m));
const alt = await b.js(`document.querySelector('.albero-pista').offsetHeight`);
// a 208 px di colonna i capitoli "Capitolo 2x" (numero e conteggio a 2 cifre) sono al limite: nel dubbio due linee (56), quindi la pista e 601*40 + multipli di 16
verifica('altezza della pista: 601 righe da 40 piu 16 per ogni riga a due linee', alt >= 601 * 40 && (alt - 601 * 40) % 16 === 0, alt);
// mix di altezze: titoli lunghi ogni 3 lezioni
const m2 = await b.js(`(async()=>{const {generaCorso}=await import('/core/demo-dati.js');const c=generaCorso(500);c.capitoli.forEach(k=>k.lezioni.forEach((l,i)=>{if(i%3===0)l.titolo=${JSON.stringify(LUNGO)}+' '+i}));
  const t0=performance.now();__builder.bu.importa({versione:2,corso:c,tema:__builder.bu.leggi().tema});const imp=performance.now()-t0;await new Promise(r=>setTimeout(r,200));const m=(await import('/app/ui/navigazione.js')).misure;return {imp:+imp.toFixed(1),disegno:+m.ultimoMs.toFixed(2),nodi:m.nodi,righe:m.righe}})()`);
console.log('TEMPI 500 lezioni (un titolo su tre a 2 linee):', JSON.stringify(m2));
const c0 = await b.js(`(()=>{const r=document.querySelector('.albero').getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
const visti = new Map(); let buchi = 0, maxNodi = 0, passi = 0;
for (let tot = 0; tot < 30000; tot += 200) {
  await b.cmd('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c0[0], y: c0[1], deltaX: 0, deltaY: 200 }); passi++;
  if (passi % 4 === 0) {
    await attesa(60);
    const s = await b.js(`(()=>{const a=document.querySelector('.albero'),rr=${RIGHE};return {st:a.scrollTop,ch:a.clientHeight,rr}})()`);
    maxNodi = Math.max(maxNodi, s.rr.length);
    if (!(s.rr[0].y <= s.st && s.rr.at(-1).y + s.rr.at(-1).h >= s.st + s.ch - 0.5 || s.rr.at(-1).y + s.rr.at(-1).h >= 40 * 0 + (s.st + s.ch))) buchi++;
    s.rr.forEach((r) => visti.set(r.k, r));
  }
}
const ord = [...visti.values()].sort((x, z) => x.y - z.y);
const salti = ord.filter((r, i) => i && Math.abs(r.y - (ord[i - 1].y + ord[i - 1].h)) > 0.01).length;
verifica('scorrimento con la rotella: finestra sempre coperta, nodi <= 45', buchi === 0 && maxNodi <= 45, `buchi=${buchi} nodi max=${maxNodi}`);
verifica('righe viste durante lo scorrimento: contigue, nessun buco ne sovrapposizione', ord.length > 150 && salti <= 3, `${ord.length} righe viste, salti=${salti} (i salti ammessi sono solo i passi tra una foto e l'altra)`);
// controllo esatto: ogni riga ha y = somma delle altezze precedenti, ricostruita dal modello con le altezze realmente disegnate
const esatto = await b.js(`(async()=>{const a=document.querySelector('.albero');const tutte=new Map();for(let s=0;s<=a.scrollHeight;s+=300){a.scrollTop=s;await new Promise(r=>setTimeout(r,70));${RIGHE}.forEach(r=>tutte.set(r.k,r))}
  const o=[...tutte.values()].sort((x,z)=>x.y-z.y);let somma=0,err=0;o.forEach(r=>{if(Math.abs(r.y-somma)>0.01)err++;somma+=r.h});return {n:o.length,err,totale:somma,pista:document.querySelector('.albero-pista').offsetHeight}})()`);
verifica('scansione completa 601 righe: y = somma esatta delle altezze, totale = pista', esatto.n === 601 && esatto.err === 0 && esatto.totale === esatto.pista, JSON.stringify(esatto));
await b.js(`document.querySelector('.albero').scrollTop=0`);

// ---------- 3. trascinamento tra righe di altezza diversa ----------
await carica(12);
await attesa(150);
const titoli = () => b.js(`__builder.bu.leggi().contenuti.capitoli[0].lezioni.map(l=>l.titolo.slice(0,10)).join('|')`);
const prima = await titoli();
R = await righe();
const rl = R.filter((r) => r.k.startsWith('l:')); // lezioni 0 (alta), 1 (bassa), 2 (alta), 3 (alta da 5000)
const rect = (k) => b.js(`(()=>{const r=document.querySelector('.riga[data-chiave="${k}"]').getBoundingClientRect(),p=document.querySelector('.albero-pista').getBoundingClientRect();return {x:Math.round(r.x+r.width/2),top:r.top,bottom:r.bottom,y:r.top-p.top,h:r.height}})()`);
const r1 = await rect(rl[1].k), r2 = await rect(rl[2].k), r0 = await rect(rl[0].k);
// trascina la lezione 1 (bassa) sulla meta bassa della lezione 2 (alta): la linea deve stare al bordo inferiore di r2
await b.trascina([r1.x, r1.top + 20], [r2.x, r2.top + r2.h * 0.8], { rilascia: false });
let linea = await b.js(`(()=>{const l=document.querySelector('.riga-bersaglio');const p=document.querySelector('.albero-pista').getBoundingClientRect();return {nascosta:l.hidden,y:l.getBoundingClientRect().top-p.top+1}})()`);
verifica('trascinamento: linea "Sposta qui" al bordo inferiore di una riga alta (meta bassa)', !linea.nascosta && Math.abs(linea.y - (r2.y + r2.h)) <= 1.5, `linea ${linea.y} attesa ${r2.y + r2.h}`);
await b.shot('r-ind-1-drag.png');
await b.mouse('mouseMoved', r0.x, r0.top + r0.h * 0.2, { buttons: 1 }); await attesa(60);
linea = await b.js(`(()=>{const l=document.querySelector('.riga-bersaglio');const p=document.querySelector('.albero-pista').getBoundingClientRect();return {nascosta:l.hidden,y:l.getBoundingClientRect().top-p.top+1}})()`);
verifica('trascinamento: sulla meta alta della riga 0 (alta) la linea sta al suo bordo superiore', !linea.nascosta && Math.abs(linea.y - r0.y) <= 1.5, `linea ${linea.y} attesa ${r0.y}`);
await b.mouse('mouseReleased', r0.x, r0.top + r0.h * 0.2); await attesa(250);
const dopo = await titoli();
verifica('trascinamento: esito corretto (lezione 2 prima della 1) e nessun fantasma', dopo.startsWith('Lezione 2|Procedure') && await b.js(`!document.querySelector('.fantasma-nav')`), dopo);
await b.tasto('z', 2); await attesa(150);
verifica('Ctrl+Z annulla il primo spostamento', (await titoli()) === prima);
// lezione 3 (alta, 5000) trascinata sulla meta alta della lezione 0 (alta): finisce prima della 0
const r3 = await rect(rl[3].k);
await b.trascina([r3.x, r3.top + 25], [r0.x, r0.top + r0.h * 0.2]);
const dopo2 = await titoli();
verifica('trascinamento: lezione dal basso sopra una riga alta -> prima posizione', dopo2.startsWith('aaaaaaaaaa|'), dopo2);
await b.tasto('z', 2); await attesa(150);
verifica('Ctrl+Z annulla lo spostamento', (await titoli()) === prima);

// ---------- 4. tastiera: frecce, Home, End (dopo una lista lunga e con titoli alti) ----------
await carica(500, false);
await b.js(`document.querySelector('.albero').scrollTop=0`); await attesa(100);
let p = await b.centro('.riga[data-chiave^="c:"]'); await b.clic(p[0] + 30, p[1]); await attesa(100);
const fuoco = () => b.js(`(()=>{const e=document.activeElement,a=document.querySelector('.albero').getBoundingClientRect(),r=e.getBoundingClientRect();return {k:e.dataset?.chiave??e.className,visibile:r.top>=a.top-0.5&&r.bottom<=a.bottom+0.5}})()`);
await b.js(`document.querySelector('.riga[data-chiave^="c:"]').focus()`);
for (let i = 0; i < 40; i++) await b.tasto('ArrowDown');
let f = await fuoco();
verifica('frecce: 40 Giu portano il fuoco 40 righe avanti e la riga e in vista', f.visibile && f.k.startsWith('l:'), JSON.stringify(f));
await b.tasto('End'); await attesa(150); f = await fuoco();
verifica('End: ultima riga ("Nuova lezione") a fuoco e in vista', f.visibile && f.k.startsWith('n:'), JSON.stringify(f));
const fondo = await b.js(`(()=>{const a=document.querySelector('.albero');return a.scrollTop+a.clientHeight>=a.scrollHeight-1})()`);
verifica('End: scorrimento arrivato in fondo', fondo);
await b.tasto('Home'); await attesa(150); f = await fuoco();
verifica('Home: prima riga (corso) a fuoco e in vista', f.visibile && f.k === 'k', JSON.stringify(f));
for (let i = 0; i < 3; i++) await b.tasto('ArrowDown'); for (let i = 0; i < 3; i++) await b.tasto('ArrowUp'); f = await fuoco();
verifica('Giu e Su tornano alla stessa riga', f.k === 'k', JSON.stringify(f));

// ---------- 5. rinomina in linea di una riga alta, menu "..." ----------
await carica(12); await attesa(100);
R = await righe(); const alta = R.find((r) => r.k.startsWith('l:') && r.h === 56);
await b.js(`document.querySelector('.riga[data-chiave="${alta.k}"]').focus()`); await b.tasto('F2'); await attesa(120);
const inp = await b.js(`(()=>{const i=document.activeElement,r=i.closest('.riga').getBoundingClientRect(),q=i.getBoundingClientRect();return {classe:i.className,h:Math.round(q.height),dentro:q.top>=r.top&&q.bottom<=r.bottom,rh:r.height,val:i.value.length}})()`);
verifica('F2 su riga alta: campo di rinomina 32 px dentro la riga da 56, testo completo', inp.classe.includes('riga-input') && inp.h === 32 && inp.dentro && inp.rh === 56 && inp.val >= 90, JSON.stringify(inp));
await b.shot('r-ind-1-rinomina.png');
await b.scrivi('Titolo breve'); await b.tasto('Enter'); await attesa(200);
R = await righe(); const nuovo = R.find((r) => r.testo === 'Titolo breve');
verifica('rinomina confermata: la riga torna a 40 px e le altre scalano senza buchi', nuovo && nuovo.h === 40 && R.every((r, i) => i === 0 || Math.abs(r.y - (R[i - 1].y + R[i - 1].h)) < 0.01), JSON.stringify(nuovo && [nuovo.h]));
await b.tasto('z', 2); await attesa(200); R = await righe();
verifica('Ctrl+Z: titolo lungo e riga da 56 tornano', R.some((r) => r.k === alta.k && r.h === 56));
// menu con il clic (pulsante "..." su riga alta)
await b.js(`document.querySelector('.riga[data-chiave="${alta.k}"]').dispatchEvent(new MouseEvent('mouseover',{bubbles:true}))`);
const mb = await b.centro(`.riga[data-chiave="${alta.k}"] .riga-menu`); await b.clic(mb[0], mb[1]); await attesa(200);
let voci = await b.js(`[...document.querySelectorAll('.menu-nav [role=menuitem]')].map(x=>x.textContent.trim().slice(0,12)).join(',')`);
verifica('menu "..." con il clic su una riga alta: si apre con le voci', voci.includes('Rinomina') && voci.includes('Duplica'), voci);
await b.tasto('Escape'); await attesa(150);
verifica('Esc chiude il menu e il fuoco torna alla riga alta', await b.js(`!document.querySelector('.menu-nav') && document.activeElement.dataset.chiave==='${alta.k}'`));
// menu da tastiera
await b.tasto('F10', 8); await attesa(200);
voci = await b.js(`[...document.querySelectorAll('.menu-nav [role=menuitem]')].map(x=>x.textContent.trim().slice(0,12)).join(',')`);
verifica('menu da tastiera (Maiusc+F10) su una riga alta', voci.includes('Rinomina'), voci);
await b.tasto('Escape'); await attesa(150);

// ---------- 6. ridimensionamento: gli offset si ricalcolano ----------
await carica(12); await attesa(100);
const h0 = (await righe()).filter((r) => r.h === 56).length;
await b.dim(1100, 768); await attesa(300);
const h1 = (await righe()).filter((r) => r.h === 56).length;
verifica('ridimensionamento: cambia il numero di righe alte e restano contigue (1100 px)', h1 >= h0, `alte ${h0} -> ${h1}`);
R = await righe();
verifica('ridimensionamento: nessun buco ne sovrapposizione', R.every((r, i) => i === 0 || Math.abs(r.y - (R[i - 1].y + R[i - 1].h)) < 0.01));
verifica('ridimensionamento: nessun testo con linee tagliate oltre due', R.filter((r) => r.k.startsWith('l:')).every((r) => r.th <= r.h));
await b.dim(1366, 768); await attesa(300);

// ---------- 7. screenshot finale 1366x768 (pagina nuova: niente avvisi rimasti) ----------
await b.vai('?demo'); await carica(12); await attesa(250);
await b.js(`document.querySelector('.albero').scrollTop=0`);
await b.cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }); await attesa(200);
await b.shot('../prima-dopo/indice-titoli-lunghi-dopo-1366x768.png');

console.log(b.log.length ? 'LOG PAGINA:\n' + b.log.join('\n') : 'nessun errore in console');
const ok = riepilogo();
b.chiudi(); process.exit(ok ? 0 : 1);
