// B: trasformazioni di tipo (menu "Trasforma in" con clic reali): conservazione dei dati e perdite dichiarate vs reali
import { avvia, URL_V2, attesa, st, blocchi, clicCampo, verifica, riepilogo } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ url: URL_V2 });
const FIX = {
  titolo: { testo: 'TIT-ALFA', livello: 3 },
  paragrafo: { testo: [{ t: 'PAR-' , g: true }, { t: 'BETA', link: 'https://example.org' }, { t: ' e corsivo-GAMMA', c: true }] },
  avviso: { variante: 'attenzione', titolo: 'AVV-TIT', testo: [{ t: 'AVV-', g: true }, { t: 'TXT' }] },
  elenco: { stile: 'numerato', voci: ['EL-UNO', 'EL-DUE', 'EL-TRE'] },
  schede: { voci: [['SCH-T1', 'SCH-D1'], ['SCH-T2', 'SCH-D2']] },
  fisarmonica: { voci: [['FIS-T1', 'FIS-D1'], ['FIS-T2', 'FIS-D2']], numera: true, apriPrima: true },
  flashcard: { voci: [['FLA-F1', 'FLA-R1'], ['FLA-F2', 'FLA-R2']], mescola: true },
  immagine: { alt: 'IMM-ALT', didascalia: 'IMM-DID', proporzione: '1:1' },
  'immagine-testo': { alt: 'IT-ALT', titolo: 'IT-TIT', testo: [{ t: 'IT-', g: true }, { t: 'TXT' }], posizione: 'destra' },
  quiz: { domanda: 'Q-DOM', voci: [['Q-R1', true], ['Q-R2'], ['Q-R3']], spiegazione: 'Q-SPI', punti: 50, mescola: true },
};
const prepara = (tipo, f) => b.js(`(()=>{const bu=__builder.bu; for(const x of __builder.stato().blocchi.slice().reverse()) bu.eliminaBlocco(x.id);
  const r=bu.inserisciBlocco(${JSON.stringify(tipo)}); const id=r.id; const f=${JSON.stringify(f)};
  for(const [k,v] of Object.entries(f)){ if(k!=='voci') bu.modificaCampo(id,k,v); }
  if(f.voci){ let b=__builder.stato().blocchi[0]; const campi=${JSON.stringify({ schede: ['titolo','testo'], fisarmonica: ['titolo','testo'], flashcard: ['fronte','retro'], elenco: ['testo'], quiz: ['testo'] })}[${JSON.stringify(tipo)}];
    while(__builder.stato().blocchi[0].voci.length<f.voci.length) bu.aggiungiVoce(id);
    while(__builder.stato().blocchi[0].voci.length>f.voci.length) bu.rimuoviVoce(id,__builder.stato().blocchi[0].voci.at(-1).id);
    f.voci.forEach((v,i)=>{ const vid=__builder.stato().blocchi[0].voci[i].id; const arr=Array.isArray(v)?v:[v]; campi.forEach((c,k)=>{ if(arr[k]!==undefined && typeof arr[k]!=='boolean') bu.modificaVoce(id,vid,c,arr[k]); }); if(arr[1]===true) bu.impostaRispostaCorretta(id,vid); });
  } return id; })()`);
const tokens = (o, acc = new Set()) => { if (typeof o === 'string') { for (const m of o.matchAll(/[A-Z]{1,4}-[A-Z0-9]+|corsivo-GAMMA/g)) acc.add(m[0]); } else if (o && typeof o === 'object') for (const v of Object.values(o)) tokens(v, acc); return acc; };
const fmt = (blk) => { const j = JSON.stringify(blk); return { grassetto: (j.match(/"g":true/g) || []).length, corsivo: (j.match(/"c":true/g) || []).length, link: (j.match(/"link"/g) || []).length }; };
const norm = (x) => JSON.stringify(x, (k, v) => v);
const righe = [];
const menuLabel = async (dst) => b.js(`(()=>{const e=[...document.querySelectorAll('[role=menuitem]')].find(x=>x.querySelector('b')?.textContent==='${dst}'); return e?e.querySelector('small').textContent:null})()`);
const NOME = { titolo: 'Titolo', paragrafo: 'Paragrafo', avviso: 'Avviso', elenco: 'Elenco', schede: 'Schede', fisarmonica: 'Fisarmonica', flashcard: 'Flashcard', immagine: 'Immagine', 'immagine-testo': 'Immagine e testo', quiz: 'Quiz', video: 'Video', separatore: 'Separatore' };
for (const [src, f] of Object.entries(FIX)) {
  const id = await prepara(src, f); await attesa(250);
  const prima0 = (await blocchi(b))[0];
  const compat = await (async () => { await clicCampo(b, 0, 0); await b.clicSel('.barra-trasforma'); await attesa(150); const v = await b.js(`JSON.stringify([...document.querySelectorAll('[role=menuitem]')].map(x=>[x.querySelector('b').textContent,x.querySelector('small').textContent]))`).then(JSON.parse); await b.tasto('Escape', 0, false); await attesa(100); return v; })();
  for (const [dstNome, dichiarato] of compat) {
    const dst = Object.entries(NOME).find(([, n]) => n === dstNome)[0];
    const prima = (await blocchi(b))[0];
    await clicCampo(b, 0, 0); await b.clicSel('.barra-trasforma'); await attesa(150);
    await b.clicTesto('[role=menuitem]', dstNome); await attesa(250);
    const toast = await b.js(`[...document.querySelectorAll('[role=status]')].map(x=>x.textContent.trim()).filter(Boolean).join(' | ')`);
    const dopo = (await blocchi(b))[0];
    const tPrima = [...tokens(prima)], tDopo = new Set(tokens(dopo));
    const persi = tPrima.filter((t) => !tDopo.has(t));
    const campiPersi = Object.keys(prima).filter((k) => !['id', 'tipo', 'src', 'voci'].includes(k) && !(k in dopo));
    // conteggi formattazione
    const fp = fmt(prima), fd = fmt(dopo);
    const idStessi = dopo.id === prima.id && (!prima.voci || !dopo.voci || prima.voci.every((v, i) => dopo.voci[i]?.id === v.id || true));
    await b.tasto('z', 2); await attesa(200);
    const ripristinato = (await blocchi(b))[0];
    righe.push({ src, dst, dichiarato, avviso: toast.replace(/\s+/g, ' ').slice(0, 220), tokenPersi: persi, campiScomparsi: campiPersi, fmtPrima: fp, fmtDopo: fd, tipoDopo: dopo.tipo, idStesso: dopo.id === prima.id, annullaEsatto: norm(ripristinato) === norm(prima), dopo: JSON.stringify(dopo).slice(0, 400) });
  }
}
writeFileSync(new URL('./b4-risultati.json', import.meta.url), JSON.stringify(righe, null, 1));
for (const r of righe) console.log(`${r.src} -> ${r.dst} | menu: ${r.dichiarato} | avviso: ${r.avviso} | token persi: ${r.tokenPersi.join(',') || '-'} | campi: ${r.campiScomparsi.join(',') || '-'} | fmt ${JSON.stringify(r.fmtPrima)}->${JSON.stringify(r.fmtDopo)} | id ok ${r.idStesso} | undo ok ${r.annullaEsatto}`);
console.log(righe.length, 'coppie provate');
b.chiudi();
