import { nuova, attesa, verifica, riepilogo, URL_V2, stato, att } from './r-fix-util.mjs';
const b = await nuova({ w: 1440, h: 900 });
await b.vai(URL_V2 + '?senzasalvataggio', 1000);
const bu = (e) => b.js(`JSON.stringify(__builder.bu.${e})`).then((x) => (x ? JSON.parse(x) : x));
// --- D9 e Tema a 683x384 (200%) e 341x192 (400%)
for (const [w, h, nome] of [[683, 384, '200'], [341, 192, '400']]) {
  await b.dim(w, h, 1); await attesa(300);
  await b.tasto('t', 3, false); await attesa(500);
  const m = await b.js(`(()=>{const d=document.querySelector('dialog[open]');const bar=d.querySelector('.tema-barra');const cs=getComputedStyle(bar);return {dh:d.clientHeight,dsh:d.scrollHeight,pos:cs.position,barH:Math.round(bar.getBoundingClientRect().height),over:getComputedStyle(d).overflowY,vh:innerHeight, scrollOrizz:d.scrollWidth>d.clientWidth+1}})()`);
  await b.foto(`6-tema-${nome}`);
  verifica(`Tema ${w}x${h}: barra non fissa e la finestra scorre per intero`, m.pos === 'static' && m.over === 'auto' && m.dsh > m.dh, JSON.stringify(m));
  // scorro la finestra con la rotella e verifico che si vedono le sezioni
  await b.tasto('Escape', 0, false); await attesa(300);
  // libreria
  await b.js(`document.querySelector('.porta.principale').focus()`); await b.tasto('Enter', 0, false); await attesa(500);
  const l = await b.js(`(()=>{const d=document.querySelector('dialog[open]');const c=d.querySelector('.lib-contenuto');const cr=c.getBoundingClientRect();return {dh:d.clientHeight,dsh:d.scrollHeight,contenutoH:Math.round(cr.height),over:getComputedStyle(d).overflowY,cOver:getComputedStyle(c).overflowY, vh:innerHeight}})()`);
  await b.foto(`6-libreria-${nome}`);
  verifica(`Libreria ${w}x${h}: scorre la finestra intera (il contenuto non e un riquadro da 16 px)`, l.over === 'auto' && l.cOver === 'visible' && l.contenutoH > 150, JSON.stringify(l));
  await b.tasto('Escape', 0, false); await attesa(300);
  // schermata iniziale: scorrimento orizzontale
  const sh = await b.js(`(()=>{const s=document.querySelector('.tavolo-scroll');return [s.scrollWidth,s.clientWidth, document.documentElement.scrollWidth, innerWidth]})()`);
  verifica(`schermata iniziale ${w}px: nessuno scorrimento orizzontale`, sh[0] <= sh[1] + 1, JSON.stringify(sh));
}
await b.dim(320, 256, 1); await attesa(300);
const sh = await b.js(`(()=>{const s=document.querySelector('.tavolo-scroll');return [s.scrollWidth,s.clientWidth]})()`);
verifica('schermata iniziale 320px: nessuno scorrimento orizzontale', sh[0] <= sh[1] + 1, JSON.stringify(sh)); await b.foto('6-vuota-320');
// forced colors
await b.dim(1440, 900, 1); await attesa(200);
await b.cmd('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] }); await attesa(300);
await bu("inserisciBlocco('quiz')"); await attesa(300);
const id = (await stato(b))[0].id;
await b.js(`document.querySelector('.blocco[data-blocco-id="${id}"]').focus()`);
await b.js(`__builder.bu.impostaUi('pannelloProprieta',true)`); await attesa(300);
const sw = await b.js(`(()=>{const i=document.querySelector('.interruttore');const g=()=>{const k=i.querySelector('.int-binario'),p=k.querySelector('i');return [getComputedStyle(k).backgroundColor,getComputedStyle(p).backgroundColor,getComputedStyle(p).left].join('|')};const spento=g();i.click();return new Promise(r=>setTimeout(()=>r([spento,g(),i.getAttribute('aria-checked')]),300))})()`);
verifica('forced-colors: interruttore acceso e spento si distinguono', sw[0] !== sw[1], JSON.stringify(sw));
await b.foto('6-forced-pannello');
await b.cmd('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'none' }] });
console.log(riepilogo());
b.chiudi();
