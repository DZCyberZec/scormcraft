// E: risoluzioni x zoom: screenshot (pagina vuota, con contenuto, libreria, tema) + misure di overflow e comandi coperti/fuori schermo
import { avvia, URL_V2, attesa } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const RIS = [[1366, 768], [1440, 900], [1920, 1080]];
const ZOOM = [1, 1.25, 1.5, 2];
const b = await avvia({ url: URL_V2 });
const risultati = [];
const MISURE = `(()=>{
  const vp={w:innerWidth,h:innerHeight};
  const se=document.scrollingElement;
  const out={vp, docScrollW:se.scrollWidth, docClientW:se.clientWidth, docScrollH:se.scrollHeight, docClientH:se.clientHeight};
  const bar=document.querySelector('.barra'); out.barraOverflow=bar.scrollWidth>bar.clientWidth+1;
  const q=(s)=>document.querySelector(s);
  const ts=q('.tavolo-scroll'); out.tavoloOverflowX=ts.scrollWidth>ts.clientWidth+1;
  const d=document.querySelector('dialog[open]'); if(d){ out.dialogoOverflowX=d.scrollWidth>d.clientWidth+1; const r=d.getBoundingClientRect(); out.dialogoFuori={sopra:Math.round(r.top)<0, sotto:Math.round(r.bottom)>innerHeight, sx:Math.round(r.left)<0, dx:Math.round(r.right)>innerWidth}; out.dialogoRect=[Math.round(r.width),Math.round(r.height)]; }
  // controlli chiave: esistono, visibili, dentro il viewport, non coperti
  const chiavi={ 'Annulla':'button[aria-label="Annulla"]','Ripristina':'button[aria-label="Ripristina"]','Tema':'.barra .btn.fantasma','Modifica':'.segmento[data-modo="modifica"]','Anteprima':'.segmento[data-modo="anteprima"]','Proprieta':'button[aria-label="Proprietà del blocco"]','Indice (cassetto)':'.btn-indice','Nuovo capitolo':'.indice-piede button','Barra blocco: sposta su':'.barra-blocco [data-azione="su"]','Barra blocco: elimina':'.barra-blocco [data-azione="elimina"]','Barra blocco: Trasforma in':'.barra-trasforma','Libreria: chiudi':'dialog[open] .dialogo-chiudi, dialog[open] button[aria-label="Chiudi"]','Libreria: ricerca':'dialog[open] .campo-ricerca','Libreria: prima tessera':'dialog[open] .tessera','Parti da zero':'.porta.principale' };
  const stato={};
  for(const [nome,sel] of Object.entries(chiavi)){
    const e=[...document.querySelectorAll(sel)].find(x=>x.getClientRects().length>0);
    if(!e){ stato[nome]='non visibile'; continue; }
    const r=e.getBoundingClientRect(); const x=Math.round(r.x+r.width/2), y=Math.round(r.y+r.height/2);
    if(x<0||y<0||x>innerWidth||y>innerHeight){ stato[nome]='FUORI SCHERMO ('+x+','+y+')'; continue; }
    const t=document.elementFromPoint(x,y);
    stato[nome]=(t===e||e.contains(t)||t?.contains(e))?'ok':'COPERTO da '+t?.tagName+'.'+String(t?.className).slice(0,30);
  }
  out.controlli=stato;
  // target piccoli (< 24 px) tra i pulsanti visibili
  out.piccoli=[...document.querySelectorAll('button,[role=button],input,[contenteditable]')].filter(x=>x.getClientRects().length&&!x.closest('[hidden]')).map(x=>[x,x.getBoundingClientRect()]).filter(([x,r])=>r.width>0&&(r.height<24||r.width<24)&&r.height<40&&!x.matches('[contenteditable]')&&!x.closest('dialog:not([open])')).slice(0,6).map(([x,r])=>(x.getAttribute('aria-label')||x.textContent).trim().slice(0,20)+' '+Math.round(r.width)+'x'+Math.round(r.height));
  return out; })()`;
async function prepara(vuoto) {
  await b.vai(URL_V2, 700);
  if (!vuoto) {
    await b.js(`(()=>{const bu=__builder.bu; bu.applicaModello(__builder.stato().lezione.id,'teorica',{modo:'sostituisci'}); bu.rinominaLezione(__builder.stato().lezione.id,'Perche il casco salva la vita');})()`); await attesa(400);
  }
}
for (const [w, h] of RIS) for (const z of ZOOM) {
  await b.dim(w, h, z); await attesa(300);
  const nome = `e-${w}x${h}-z${Math.round(z * 100)}`;
  const r = { combo: `${w}x${h} @${Math.round(z * 100)}%`, css: `${Math.round(w / z)}x${Math.round(h / z)}` };
  // 1 vuota
  await prepara(true); r.vuota = await b.js(MISURE); await b.shot(`${nome}-1-vuota.png`);
  // 2 con contenuto, con un blocco selezionato (clic reale sul 4o blocco)
  await prepara(false);
  await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[3].scrollIntoView({block:'center'})`); await attesa(400);
  const c = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[3].querySelector('[contenteditable]'); const r=e.getBoundingClientRect(); return [Math.round(r.x+20),Math.round(r.y+8)]})()`);
  await b.clic(c[0], c[1], 1, false); await attesa(300);
  r.contenuto = await b.js(MISURE); await b.shot(`${nome}-2-contenuto.png`);
  // 3 libreria aperta dal "+" dopo il blocco selezionato
  await b.clicSel('.tra .piu[tabindex="0"]', 1, false).catch(async () => { await b.clicSel('.elenco-blocchi > .unita:nth-child(5) > .tra .piu', 1, false); }); await attesa(400);
  r.libreria = await b.js(MISURE); await b.shot(`${nome}-3-libreria.png`);
  await b.tasto('Escape', 0, false); await attesa(300);
  // 4 tema
  await b.clicTesto('button', 'Tema'); await attesa(400);
  r.tema = await b.js(MISURE); await b.shot(`${nome}-4-tema.png`);
  await b.tasto('Escape', 0, false); await attesa(300);
  risultati.push(r); console.log(r.combo, 'doc overflow:', ['vuota', 'contenuto', 'libreria', 'tema'].map((k) => `${k}:${r[k].docScrollW}/${r[k].docClientW}`).join(' '));
}
writeFileSync(new URL('./e-risultati.json', import.meta.url), JSON.stringify(risultati, null, 1));
b.chiudi();
