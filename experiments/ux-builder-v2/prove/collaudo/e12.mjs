// Il primo clic su "Aggiungi ..." in un blocco NON selezionato viene perso?
import { avvia, URL_V2, attesa, blocchi } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ url: URL_V2 + '?demo' });
const res = [];
for (const tipo of ['schede', 'fisarmonica', 'flashcard', 'quiz', 'elenco']) {
  const i = (await blocchi(b)).findIndex((x) => x.tipo === tipo);
  if (i < 0) { res.push({ tipo, nota: 'assente nella demo' }); continue; }
  // deseleziona e porta il blocco in vista
  await b.js(`__builder.bu.deseleziona(); document.querySelectorAll('.elenco-blocchi > .unita')[${i}].scrollIntoView({block:'center'});`); await attesa(400);
  const pos = () => b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[${i}].querySelector('.aggiungi-voce'); const r=e.getBoundingClientRect(); return [Math.round(r.x+r.width/2), Math.round(r.y+r.height/2)]})()`);
  const n0 = (await blocchi(b))[i].voci.length;
  const p0 = await pos();
  await b.clic(p0[0], p0[1]); await attesa(300);
  const n1 = (await blocchi(b))[i].voci.length; const p1 = await pos();
  let n2 = n1;
  if (n1 === n0) { await b.clic(p1[0], p1[1]); await attesa(300); n2 = (await blocchi(b))[i].voci.length; }
  res.push({ tipo, vociPrima: n0, dopoPrimoClic: n1, dopoSecondoClic: n2, yBottonePrima: p0[1], yBottoneDopoSelezione: p1[1], spostamentoPx: p1[1] - p0[1] });
  console.log(JSON.stringify(res.at(-1)));
}
await b.shot('e12.png');
writeFileSync(new URL('./e12-risultati.json', import.meta.url), JSON.stringify(res, null, 1));
b.chiudi();
