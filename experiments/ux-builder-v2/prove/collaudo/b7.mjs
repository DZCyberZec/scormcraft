// B: tema globale: ogni opzione ha effetto reale su foglio, anteprima e foglio campione (stili calcolati, clic reali sui controlli)
import { avvia, URL_V2, attesa, blocchi, tipi, verifica, riepilogo } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ url: URL_V2 });
// fixture (impostazione dei dati: non e cio che si collauda qui)
await b.js(`(()=>{const bu=__builder.bu;
 const add=(t,f,voci)=>{const r=bu.inserisciBlocco(t); for(const [k,v] of Object.entries(f||{})) bu.modificaCampo(r.id,k,v); if(voci){ const bb=__builder.stato().blocchi.at(-1); voci.forEach((vv,i)=>{const vid=bb.voci[i]?.id ?? bu.aggiungiVoce(r.id).id; for(const [k,v] of Object.entries(vv)) bu.modificaVoce(r.id,vid,k,v);});} return r.id;};
 add('titolo',{testo:'Titolo di prova',livello:1});
 add('paragrafo',{testo:[{t:'Un paragrafo con un '},{t:'collegamento',link:'https://example.org'},{t:' e testo.'}]});
 add('immagine',{alt:'Immagine',didascalia:'Didascalia'});
 add('avviso',{variante:'suggerimento',titolo:'Avviso',testo:'Testo avviso'});
 add('schede',{},[{titolo:'Uno',testo:'a'},{titolo:'Due',testo:'b'},{titolo:'Tre',testo:'c'}]);
 add('fisarmonica',{},[{titolo:'Sez 1',testo:'a'},{titolo:'Sez 2',testo:'b'},{titolo:'Sez 3',testo:'c'}]);
 add('flashcard',{},[{fronte:'Fronte',retro:'Retro'},{fronte:'F2',retro:'R2'}]);
 add('quiz',{domanda:'Domanda?'},[{testo:'A'},{testo:'B'},{testo:'C'}]);
 add('immagine-testo',{alt:'x',titolo:'IT',testo:'testo'}); add('elenco',{},[{testo:'x'},{testo:'y'},{testo:'z'}]); add('separatore');
 add('video',{url:'x',titolo:'V'});
 })()`); await attesa(400);
const N = await b.js(`__builder.stato().blocchi.length`);
verifica('B tema: lezione di prova con 12 blocchi (preparazione)', N === 12, N);
const PROPS = ['color','backgroundColor','fontFamily','fontSize','fontWeight','lineHeight','paddingTop','paddingLeft','marginTop','marginBottom','rowGap','borderRadius','borderTopColor','borderTopWidth','borderBottomWidth','boxShadow','aspectRatio','transitionDuration','textDecorationLine','backgroundImage'];
const SNAP = `(root)=>{const out={}; const r=document.querySelector(root); if(!r) return null; const els=[r,...r.querySelectorAll('*')]; els.forEach((e,i)=>{ const cs=getComputedStyle(e); const k=i+':'+e.tagName+'.'+(e.className&&e.className.baseVal===undefined?String(e.className).split(' ')[0]:''); ${JSON.stringify(PROPS)}.forEach(p=>{ out[k+'|'+p]=cs[p]; }); }); return out;}`;
const snap = (root) => b.js(`JSON.stringify((${SNAP})(${JSON.stringify(root)}))`).then(JSON.parse);
const diff = (a, z) => { if (!a || !z) return null; const o = []; for (const k of Object.keys(a)) if (a[k] !== z[k]) o.push(k); return o; };
const apri = async () => { await b.clicTesto('button', 'Tema'); await attesa(300); };
const chiudi = async () => { await b.tasto('Escape', 0, false); await attesa(250); };
const roots = { foglio: '.area-modifica .foglio', campione: 'dialog[open] .campione', anteprima: '.area-anteprima .foglio' };
const OPZ = [
  ['colori.primario', 'colore', '#ff0066'], ['colori.sfondo', 'colore', '#fff7d6'], ['colori.testo', 'colore', '#220044'], ['colori.accento', 'colore', '#aa0000'],
  ['tipografia.famiglia', 'scelta'], ['tipografia.scala', 'scelta'], ['spaziatura', 'scelta'],
  ['pulsanti.raggio', 'intero'], ['pulsanti.stile', 'scelta'],
  ['interazioni.schede', 'scelta'], ['interazioni.fisarmonica', 'scelta'], ['interazioni.animazioni', 'scelta'],
  ['immagini.raggio', 'intero'], ['immagini.ombra', 'scelta'], ['immagini.proporzione', 'scelta'], ['preset', 'preset'],
];
const risultati = [];
async function cambia(percorso, tipo, valore) {
  const id = '#tema-' + percorso.replace('.', '-');
  if (tipo === 'colore') { // il selettore colore nativo non si pilota in headless: valore + evento input (come fa il browser alla scelta)
    await b.js(`(()=>{const e=document.querySelector(${JSON.stringify(id)}); e.value=${JSON.stringify(valore)}; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  } else if (tipo === 'intero') {
    const cur = await b.js(`document.querySelector(${JSON.stringify(id)}).value`);
    const [x, y, w] = await b.js(`(()=>{const e=document.querySelector(${JSON.stringify(id)}); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return [r.x,r.y+r.height/2,r.width]})()`);
    await b.clic(Math.round(x + w * (Number(cur) > 20 ? 0.04 : 0.96)), Math.round(y), 1, false);
  } else if (tipo === 'scelta') {
    const sel = `dialog[open] .scelte[aria-label="${await b.js(`document.querySelector('dialog[open] [id^=tema-]')?'':''`) }"]`;
    const c = await b.js(`(()=>{const g=[...document.querySelectorAll('dialog[open] .scelte')].find(x=>x.getAttribute('aria-label')===${JSON.stringify(valore)}); if(!g) return null; const bt=[...g.querySelectorAll('button')].find(x=>x.getAttribute('aria-checked')!=='true'); bt.scrollIntoView({block:'center'}); const r=bt.getBoundingClientRect(); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2), bt.textContent]})()`);
    await b.clic(c[0], c[1], 1, false); return c[2];
  } else if (tipo === 'preset') {
    await b.js(`(()=>{const d=document.querySelector('dialog[open]'); for(const e of [d,...d.querySelectorAll('*')]) if(e.scrollTop>0) e.scrollTop=0;})()`); await attesa(300);
    await b.clicTesto('dialog[open] .preset', 'Notte');
  }
}
const ETICHETTE = { 'tipografia.famiglia': 'Carattere', 'tipografia.scala': 'Dimensione del testo', spaziatura: 'Spaziatura', 'pulsanti.stile': 'Stile dei pulsanti', 'interazioni.schede': 'Aspetto delle schede', 'interazioni.fisarmonica': 'Aspetto della fisarmonica', 'interazioni.animazioni': 'Animazioni', 'immagini.ombra': 'Ombra delle immagini', 'immagini.proporzione': 'Proporzioni delle immagini' };
async function passata(nome, soloRoots) {
  await apri();
  await b.shot(`b7-tema-dialogo-${nome}.png`);
  for (const [percorso, tipo, val] of OPZ) {
    const prima = {}; for (const r of soloRoots) prima[r] = await snap(roots[r]);
    const valoreTema0 = await b.js(`JSON.stringify(__builder.bu.leggi().tema)`);
    const arg = tipo === 'scelta' ? ETICHETTE[percorso] : val;
    const scelto = await cambia(percorso, tipo, arg); await attesa(200);
    const valoreTema1 = await b.js(`JSON.stringify(__builder.bu.leggi().tema)`);
    const dopo = {}; for (const r of soloRoots) dopo[r] = await snap(roots[r]);
    const eff = {}; for (const r of soloRoots) { const d = diff(prima[r], dopo[r]); eff[r] = d === null ? 'n/d' : d.length; }
    const campiTema = valoreTema0 !== valoreTema1;
    risultati.push({ passata: nome, opzione: percorso, scelto, tema: campiTema ? 'cambiato' : 'INVARIATO', ...eff, esempio: soloRoots.map((r) => (diff(prima[r], dopo[r]) || []).slice(0, 2).join(' ; ')).join(' || ') });
    console.log(JSON.stringify(risultati.at(-1)));
  }
  await b.shot(`b7-tema-dialogo-fine-${nome}.png`);
  // ripristina predefiniti (clic reale)
  await b.clicTesto('dialog[open] button', 'Ripristina predefiniti'); await attesa(300);
  await chiudi();
}
await passata('modifica', ['foglio', 'campione']);
await b.shot('b7-foglio-dopo-ripristino.png');
await b.clicTesto('button', 'Anteprima'); await attesa(400);
await passata('anteprima', ['anteprima', 'campione']);
writeFileSync(new URL('./b7-risultati.json', import.meta.url), JSON.stringify(risultati, null, 1));
console.log(b.log.join('\n') || '(console pulita)');
b.chiudi();
