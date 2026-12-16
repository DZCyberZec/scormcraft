import { avvia, URL_V2, attesa } from './cdp.mjs';
for (const [w,h,z] of [[1366,768,2],[1440,900,2],[1366,768,1.5]]) {
  const b = await avvia({ url: URL_V2, w, h, zoom: z });
  const info = async () => b.js(`(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('Aggiungi blocco')); const r=e.getBoundingClientRect(); const cx=Math.round(r.x+r.width/2), cy=Math.round(r.y+r.height/2); const top=document.elementFromPoint(cx,Math.min(cy,innerHeight-1)); return {vh:innerHeight, y:Math.round(r.y), h:Math.round(r.height), visibileInteramente: r.top>=0 && r.bottom<=innerHeight, centroVisibile: cy>=0&&cy<innerHeight, cliccabile: e.contains(top)}})()`);
  const prima = await info();
  await b.muovi(Math.round(w/z/2), Math.round(h/z/2)); 
  for (let i=0;i<6;i++) { await b.cmd('Input.dispatchMouseEvent',{type:'mouseWheel',x:Math.round(w/z/2),y:Math.round(h/z/2),deltaX:0,deltaY:200}); await attesa(150); }
  const dopo = await info();
  console.log(w+'x'+h+'@'+z*100+'%', 'prima', JSON.stringify(prima), 'dopo scroll', JSON.stringify(dopo));
  // clic reale dopo lo scorrimento
  if (dopo.cliccabile) { await b.clicTesto('button','Aggiungi blocco'); await attesa(400); console.log('  clic -> libreria aperta:', await b.js(`!!document.querySelector('dialog[open]')`)); }
  b.chiudi();
}
