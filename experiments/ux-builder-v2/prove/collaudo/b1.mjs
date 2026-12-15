// B: 30 blocchi (tempo di inserimento e scorrimento)
import { avvia, URL_V2, attesa, st, blocchi, tipi, inserisci, clicCampo, selezionaTutto, verifica, riepilogo, sonde, leggiSonde, misuraScorrimento } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
await sonde(b);
await b.clicSel('.porta.principale'); await attesa(250);
const ORD = ['titolo','paragrafo','avviso','elenco','immagine','immagine-testo','video','schede','fisarmonica','flashcard','quiz','separatore'];
await b.clicSel(`.tessera[data-tipo="titolo"]`); await attesa(250);
for (let i = 1; i < 30; i++) { const t = ORD[i % 12]; const n = (await tipi(b)).length; await inserisci(b, t, n - 1); }
const p = await leggiSonde(b);
const ins = p.ins.slice().sort((a, z) => a - z);
const t30 = (await tipi(b)).length;
verifica('B 30 blocchi inseriti con clic reali (+ e tessera)', t30 === 30, t30);
console.log('latenze inserimento ms (pointerdown tessera -> 2 frame):', JSON.stringify(p.ins));
verifica('B 30 blocchi: inserimento <= 300 ms al blocco (max)', Math.max(...p.ins) <= 300, `max ${Math.max(...p.ins)} ms, mediana ${ins[Math.floor(ins.length/2)]} ms, ultimo ${p.ins.at(-1)} ms`);
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`); await attesa(200);
const sc = await misuraScorrimento(b);
console.log('scorrimento', JSON.stringify(sc));
verifica('B 30 blocchi: scorrimento (frame medio <= 20 ms, nessun frame > 100 ms)', sc.medio <= 20 && sc.max <= 100 && sc.scrollTopMax > 1000, sc);
const alt = await b.js(`document.querySelector('.tavolo-scroll').scrollHeight`);
console.log('altezza foglio', alt);
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`);
await b.shot('b1-30blocchi-alto.png');
await b.js(`document.querySelector('.tavolo-scroll').scrollTop=${alt}`); await attesa(200);
await b.shot('b1-30blocchi-fondo.png');
// digitazione sull'ultimo blocco
await clicCampo(b, 29 > 0 ? 29 : 0, 0).catch(()=>{});
await b.js(`window.__p.dig=[]`);
for (let i = 0; i < 20; i++) await b.digita('x');
const d = (await leggiSonde(b)).dig;
verifica('B 30 blocchi: latenza di digitazione (mediana <= 50 ms)', d.sort((a,z)=>a-z)[Math.floor(d.length/2)] <= 50, `mediana ${d.sort((a,z)=>a-z)[Math.floor(d.length/2)]} ms, max ${Math.max(...d)}`);
// annulla 30 volte? Ctrl+Z ripetuto: tempo totale
const t0 = Date.now(); for (let i = 0; i < 10; i++) await b.tasto('z', 2); console.log('10 Ctrl+Z ms', Date.now() - t0);
console.log(b.log.join('\n') || '(console pulita)');
riepilogo(); b.chiudi();
