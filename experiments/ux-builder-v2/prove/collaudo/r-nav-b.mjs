// F1 - blocchi: trascinamento (maniglia), drag fantasma, Alt+Su/Alt+Giu da cornice e da dentro un campo (fuoco e cursore invariati)
import { avvia, attesa, verifica, riepilogo } from './r-nav-cdp.mjs';
const b = await avvia({ w: 1366, h: 768 });
await b.vai('');
await b.js(`(()=>{const bu=__builder.bu; for (const t of ['Alfa','Beta','Gamma','Delta']) { const r=bu.inserisciBlocco('paragrafo'); bu.modificaCampo(r.id,'testo',t+' testo lungo'); } bu.deseleziona(); })()`); await attesa(300);
const ordine = () => b.js(`__builder.stato().blocchi.map(x=>x.testo.slice(0,5).trim()).join(' ')`);
const fuoco = () => b.js(`(()=>{const a=document.activeElement; const s=getSelection(); return {tag:a.tagName, cls:a.className.slice(0,25), mio:a===window.__f, off:s.rangeCount?s.anchorOffset:-1, bloccoId:a.closest?.('.blocco')?.dataset.bloccoId===window.__bid}})()`);
// ---- Alt+Su / Alt+Giu da dentro un campo ----
await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi .unita')[2].querySelector('[contenteditable]'); e.focus(); const r=document.createRange(); r.setStart(e.firstChild,3); r.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(r); window.__f=e; window.__bid=e.closest('.blocco').dataset.bloccoId;})()`); await attesa(150);
console.log('prima:', await ordine());
await b.tasto('ArrowUp', 1); await attesa(200);
let f = await fuoco();
verifica('Alt+Su da dentro un campo: il blocco sale', (await ordine()) === 'Alfa Gamma Beta Delta'.replace('Alfa Gamma Beta Delta','Alfa Gamma Beta Delta'), await ordine());
verifica('Alt+Su da dentro un campo: il fuoco resta sullo stesso campo', f.mio, JSON.stringify(f));
verifica('Alt+Su da dentro un campo: il cursore resta a offset 3', f.off === 3, `offset ${f.off}`);
await b.scrivi('X'); await attesa(120);
verifica('si continua a scrivere nello stesso campo dopo Alt+Su', (await b.js(`window.__f.textContent`)).startsWith('GamX') , await b.js(`window.__f.textContent`));
await b.tasto('ArrowUp', 1); await attesa(200); f = await fuoco();
verifica('Alt+Su di nuovo (in cima): fuoco ancora sul campo', f.mio && (await ordine()).startsWith('GamXm'), await ordine());
await b.tasto('ArrowDown', 1); await attesa(200); f = await fuoco();
verifica('Alt+Giu da dentro un campo: fuoco e cursore restano', f.mio && f.off === 4, JSON.stringify(f));
await b.shot('r-nav-altsu-campo.png');
// ---- da cornice ----
await b.js(`(()=>{const bl=document.querySelectorAll('.elenco-blocchi .blocco')[2]; bl.focus(); window.__f=bl; window.__bid=bl.dataset.bloccoId;})()`); await attesa(150);
const pre = await ordine();
await b.tasto('ArrowUp', 1); await attesa(200); f = await fuoco();
verifica('Alt+Su dalla cornice: il blocco sale e il fuoco resta sulla cornice', (await ordine()) !== pre && f.mio, `${pre} -> ${await ordine()} ${JSON.stringify(f)}`);
await b.tasto('ArrowUp', 1); await attesa(200); f = await fuoco();
verifica('Alt+Su dalla cornice di nuovo', f.mio, JSON.stringify(f));
await b.tasto('ArrowDown', 1); await attesa(200); f = await fuoco();
verifica('Alt+Giu dalla cornice: fuoco resta', f.mio, JSON.stringify(f));
verifica('annuncio "Blocco spostato in posizione"', (await b.js(`document.querySelector('.avvisi').textContent`)).includes('Blocco spostato in posizione'));
// pulsante su/giu della barra: il fuoco resta sul pulsante
await b.js(`(()=>{const bl=document.querySelector('.elenco-blocchi .blocco.selezionato'); window.__bid=bl.dataset.bloccoId;})()`);
// ---- trascinamento con la maniglia ----
await b.vai(''); 
await b.js(`(()=>{const bu=__builder.bu; for (const t of ['Alfa','Beta','Gamma','Delta','Epsilon']) { const r=bu.inserisciBlocco('paragrafo'); bu.modificaCampo(r.id,'testo',t+' testo'); } bu.deseleziona(); document.querySelector('.tavolo-scroll').scrollTop=0; })()`); await attesa(300);
const M = async (i) => b.js(`(()=>{const bl=document.querySelectorAll('.elenco-blocchi .blocco')[${i}]; bl.dispatchEvent(new MouseEvent('mouseover',{bubbles:true})); const m=bl.querySelector('.maniglia'); const r=m.getBoundingClientRect(); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
const ord0 = await ordine();
let m0 = await M(0);
const piu = await b.js(`(()=>{const t=document.querySelectorAll('.tra .piu')[3].getBoundingClientRect();return [Math.round(t.x+t.width/2),Math.round(t.y+t.height/2)]})()`);
await b.mouse('mouseMoved', m0[0] + 20, m0[1]); await attesa(100);
await b.trascina(m0, [piu[0], piu[1] + 4], { rilascia: false });
const d = await b.js(`({fantasma:!!document.querySelector('.fantasma-blocco'), tra:document.querySelectorAll('.tra.visibile').length, classe:document.body.classList.contains('trascinando')})`);
verifica('trascinamento blocco: fantasma, linea "Sposta qui", classe', d.fantasma && d.tra === 1 && d.classe, JSON.stringify(d));
await b.shot('r-nav-drag-blocco.png');
await b.mouse('mouseReleased', piu[0], piu[1] + 4); await attesa(250);
verifica('drop: il blocco si sposta', (await ordine()) !== ord0, `${ord0} -> ${await ordine()}`);
verifica('drop: pulito', await b.js(`!document.querySelector('.fantasma-blocco') && !document.body.classList.contains('trascinando') && !document.querySelector('.tra.visibile') && !document.querySelector('.in-trascinamento')`));
await b.tasto('z', 2); await attesa(150);
verifica('Ctrl+Z annulla in un passo', (await ordine()) === ord0, await ordine());
// Esc
m0 = await M(0);
await b.trascina(m0, [piu[0], piu[1] + 4], { rilascia: false }); await b.tasto('Escape'); await attesa(150);
verifica('Esc: nulla cambia, fantasma tolto', (await ordine()) === ord0 && await b.js(`!document.querySelector('.fantasma-blocco')`));
await b.mouse('mouseReleased', piu[0], piu[1]); await attesa(150);
verifica('dopo Esc il rilascio non sposta', (await ordine()) === ord0);
// ---- fantasma: premi sulla maniglia, esci, rilascia fuori, rientra ----
m0 = await M(1);
await b.mouse('mouseMoved', m0[0], m0[1]); await b.mouse('mousePressed', m0[0], m0[1]);
await b.mouse('mouseMoved', m0[0] + 2, m0[1] + 1, { buttons: 1 });
await b.mouse('mouseReleased', 1300, 700); await attesa(120);
await b.mouse('mouseMoved', m0[0] + 100, m0[1] + 120, { buttons: 0 }); await b.mouse('mouseMoved', m0[0] + 100, m0[1] + 160, { buttons: 0 }); await attesa(200);
verifica('drag fantasma blocco: nessun drag al rientro senza tasto', await b.js(`!document.querySelector('.fantasma-blocco') && !document.body.classList.contains('trascinando')`));
await b.mouse('mousePressed', m0[0] + 100, m0[1] + 160); await b.mouse('mouseReleased', m0[0] + 100, m0[1] + 160); await attesa(200);
verifica('drag fantasma blocco: ordine invariato', (await ordine()) === ord0, await ordine());
// buttons=0 a drag avviato
m0 = await M(1);
await b.mouse('mouseMoved', m0[0], m0[1]); await b.mouse('mousePressed', m0[0], m0[1]);
await b.mouse('mouseMoved', m0[0], m0[1] + 60, { buttons: 1 }); await attesa(60);
const vivo = await b.js(`!!document.querySelector('.fantasma-blocco')`);
await b.mouse('mouseMoved', m0[0], m0[1] + 120, { buttons: 0 }); await attesa(100);
const resid = await b.js(`({f:!!document.querySelector('.fantasma-blocco'), i:!!document.querySelector('.in-trascinamento'), t:!!document.querySelector('.tra.visibile')})`);
verifica('drag blocco avviato + pointermove con buttons=0: chiuso e ripulito', vivo && !resid.f && !resid.i && !resid.t, JSON.stringify({ vivo, resid }));
await b.mouse('mouseReleased', m0[0], m0[1] + 120); await attesa(120);
verifica('nessun spostamento', (await ordine()) === ord0);
// nuovo pointerdown a drag vivo
m0 = await M(1); const m1 = await M(2);
await b.mouse('mousePressed', m0[0], m0[1]); await b.mouse('mouseMoved', m0[0], m0[1] + 60, { buttons: 1 }); await attesa(60);
await b.mouse('mousePressed', m1[0], m1[1]); await attesa(60);
verifica('nuovo pointerdown con drag vivo: un solo (nessun) fantasma e classi pulite', await b.js(`document.querySelectorAll('.fantasma-blocco').length===0 && !document.body.classList.contains('trascinando')`));
await b.mouse('mouseReleased', m1[0], m1[1]); await attesa(100);
// autoscroll al bordo
verifica('console pulita', b.log.length === 0, b.log.join(' | ').slice(0, 300));
b.chiudi();
process.exit(riepilogo() ? 0 : 1);
