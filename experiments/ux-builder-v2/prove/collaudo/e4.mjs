import { avvia, URL_V2, attesa, verifica } from './cdp.mjs';
const b = await avvia({ url: URL_V2 + '?demo' });
await b.clicTesto('button', 'Tema'); await attesa(400);
const t0 = await b.js(`JSON.stringify(__builder.bu.leggi().tema.preset)`);
const info = await b.js(`JSON.stringify([...document.querySelectorAll('dialog[open] .preset')].map(x=>{const r=x.getBoundingClientRect();return [x.textContent.trim().slice(0,20), Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}))`);
console.log(t0, info);
for (const nome of ['Notte', 'Terracotta', 'Foresta', 'Oceano']) {
  await b.clicTesto('dialog[open] .preset', nome); await attesa(250);
  console.log(nome, await b.js(`JSON.stringify(__builder.bu.leggi().tema.preset)`), await b.js(`document.querySelector('dialog[open] .campione').style.getPropertyValue('--tema-sfondo')`));
}
await b.shot('e4-preset.png');
b.chiudi();
