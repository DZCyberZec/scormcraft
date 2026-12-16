// Pannello proprieta (ogni controllo ha effetto), controlli disabilitati, durata dei messaggi, interazioni dell'anteprima
import { avvia, URL_V2, attesa, blocchi, tipi, clicCampo, selezionaTutto, verifica, riepilogo } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
const TIPI_ELENCO = ['titolo','paragrafo','avviso','elenco','immagine','immagine-testo','video','schede','fisarmonica','flashcard','quiz','separatore'];
await b.js(`(()=>{const bu=__builder.bu; for(const t of ${JSON.stringify(TIPI_ELENCO)}) bu.inserisciBlocco(t);})()`); await attesa(400);
await b.clicSel('button[aria-label="Proprietà del blocco"]'); await attesa(400);
const righe = [];
for (let i = 0; i < TIPI_ELENCO.length; i++) {
  const tipo = TIPI_ELENCO[i];
  await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[${i}].scrollIntoView({block:'center'})`); await attesa(300);
  const c = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[${i}].querySelector('.blocco'); const r=e.getBoundingClientRect(); return [Math.round(r.right-60),Math.round(r.y+r.height/2)]})()`);
  await b.clic(c[0], c[1]); await attesa(350);
  const n = await b.js(`document.querySelectorAll('.pannello .campo-pannello').length`);
  const titoloPannello = await b.js(`document.querySelector('#pannello-titolo')?.textContent`);
  if (n === 0) { righe.push({ tipo, controlli: 0, nota: await b.js(`document.querySelector('.pannello-corpo .nota')?.textContent?.slice(0,80)`) }); continue; }
  for (let k = 0; k < n; k++) {
    const info = await b.js(`(()=>{const e=document.querySelectorAll('.pannello .campo-pannello')[${k}]; const sw=e.querySelector('[role=switch]'); const rg=e.querySelector('[role=radiogroup]'); const num=e.querySelector('input[type=number]'); const sel=e.querySelector('select'); const tx=e.querySelector('input[type=text]'); return {tipo: sw?'interruttore':rg?'scelta':num?'numero':sel?'menu':tx?'testo':'?', nome:(e.querySelector('label,.etichetta-campo,.int-testo')?.textContent||'').trim().slice(0,40)}})()`);
    const prima = JSON.stringify((await blocchi(b))[i]);
    const sel = `.pannello .campo-pannello:nth-child(${k + 1})`;
    const css = (x) => `.pannello .pannello-corpo > .campo-pannello:nth-of-type(${k + 1}) ${x}`;
    const el = await b.js(`(()=>{const e=document.querySelectorAll('.pannello .campo-pannello')[${k}]; e.scrollIntoView({block:'center'}); return true})()`); await attesa(150);
    const pt = (q) => b.js(`(()=>{const e=document.querySelectorAll('.pannello .campo-pannello')[${k}].querySelector(${JSON.stringify(q)}); if(!e) return null; const r=e.getBoundingClientRect(); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`);
    try {
      if (info.tipo === 'interruttore') { const p = await pt('[role=switch]'); await b.clic(p[0], p[1], 1, false); }
      else if (info.tipo === 'scelta') { const p = await b.js(`(()=>{const g=document.querySelectorAll('.pannello .campo-pannello')[${k}].querySelector('[role=radiogroup]'); const bt=[...g.querySelectorAll('button')].find(x=>x.getAttribute('aria-checked')!=='true'); const r=bt.getBoundingClientRect(); return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]})()`); await b.clic(p[0], p[1], 1, false); }
      else if (info.tipo === 'numero') { const p = await pt('input'); await b.clic(p[0], p[1], 3, false); await b.scrivi('37'); await b.tasto('Tab', 0, false); }
      else if (info.tipo === 'menu') { const p = await pt('select'); await b.clic(p[0], p[1], 1, false); await attesa(150); await b.tasto('ArrowDown', 0, false); await b.tasto('Enter', 0, false); }
      else if (info.tipo === 'testo') { const p = await pt('input'); await b.clic(p[0], p[1], 1, false); await selezionaTutto(b); await b.scrivi('https://esempio.it/x'); await b.tasto('Tab', 0, false); }
    } catch (e) { righe.push({ tipo, nome: info.nome, errore: String(e).slice(0, 80) }); continue; }
    await attesa(200);
    const dopo = JSON.stringify((await blocchi(b))[i]);
    righe.push({ tipo, nome: info.nome, controllo: info.tipo, effetto: prima !== dopo ? 'cambia i dati' : 'NESSUN EFFETTO sui dati' });
    // riporta il fuoco/selezione sul blocco
    await b.js(`__builder.bu.seleziona(__builder.stato().blocchi[${i}].id)`); await attesa(150);
  }
}
for (const r of righe) console.log(JSON.stringify(r));
const senza = righe.filter((r) => r.effetto && r.effetto.startsWith('NESSUN') || r.errore);
verifica('Pannello proprieta: ogni controllo (interruttori, scelte, numeri, testi) cambia i dati del blocco', senza.length === 0, senza.length ? JSON.stringify(senza) : `${righe.filter((r) => r.effetto).length} controlli provati`);
await b.shot('g-pannello.png');
// controlli disabilitati / aria-disabled
const dis = await b.js(`JSON.stringify([...document.querySelectorAll('[disabled],[aria-disabled="true"]')].filter(x=>x.getClientRects().length).map(x=>(x.getAttribute('aria-label')||x.textContent).trim().slice(0,30)))`);
console.log('controlli disabilitati visibili (con blocchi e pannello):', dis);
// messaggio: auto-chiusura
await b.js(`__builder.bu.seleziona(__builder.stato().blocchi[0].id)`);
await clicCampo(b, 0, 0); await b.clicSel('.barra-blocco [data-azione="elimina"]'); await attesa(300);
const toast0 = await b.js(`[...document.querySelectorAll('[role=status]')].map(x=>x.textContent.trim()).filter(Boolean).join('|')`);
let durata = 0; for (; durata < 15000; durata += 500) { await attesa(500); const t = await b.js(`[...document.querySelectorAll('[role=status]')].some(x=>x.textContent.includes('Annulla'))&&!!document.querySelector('.avviso, .toast, [class*=avvis]')`); const vis = await b.js(`(()=>{const e=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Annulla'&&x.closest('[role=status],[class*=avvis],[class*=toast]')); return !!e&&e.getClientRects().length>0})()`); if (!vis) break; }
console.log('messaggio "Blocco eliminato / Annulla" visibile per ~', durata, 'ms');
verifica('Messaggi: il messaggio con "Annulla" resta visibile abbastanza (>= 5 s) e poi sparisce', durata >= 5000 && durata < 15000, `${durata} ms`);
console.log(b.log.join('\n') || '(console pulita)');
riepilogo(); b.chiudi();
