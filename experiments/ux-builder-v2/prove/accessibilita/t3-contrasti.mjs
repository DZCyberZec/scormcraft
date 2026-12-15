import { avvia, BASE, pausa } from './cdp.mjs';
import { CONTRASTI } from './contrasti.mjs';
import { tutti12 } from './setup.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = []; const log = (s) => { out.push(s); console.log(s); };
const fmt = (r) => { const l = [`  testo controllato: ${r.testoTot}, sotto soglia: ${r.testo.length}; componenti: ${r.controlliTot}, sotto soglia: ${r.controlli.length}`];
  for (const t of r.testo) l.push(`   TESTO ${t.r}:1 (min ${t.minimo}) ${t.el} "${t.testo}" ${t.fg} su ${t.bg} ${t.px}px/${t.peso}${t.disabilitato ? ' [INATTIVO]' : ''}${t.immagine ? ' [sfondo sfumato: da verificare]' : ''}`);
  for (const c of r.controlli) l.push(`   COMPONENTE ${c.tipo} ${c.el} ${JSON.stringify({ bordo: c.bordo, riemp: c.riempimento, ic: c.rapporto })} ${c.nota}`); return l.join('\n'); };
const stato = async (nome, sel = 'body') => { log(`\n--- ${nome} ---`); log(fmt(await b.js(CONTRASTI(sel)))); };
await b.vai(BASE); await stato('S1 pagina vuota');
await b.clicTesto('button', 'Parti da un modello'); await pausa(400); await stato('S2 galleria modelli', 'dialog'); await b.tasto('Escape'); await pausa(200);
await b.clicTesto('button', 'Scorciatoie da tastiera'); await pausa(400); await stato('S3 scorciatoie', 'dialog'); await b.tasto('Escape'); await pausa(200);
await b.clicTesto('button', 'Parti da zero'); await pausa(400); await stato('S4 libreria', 'dialog'); await b.tasto('Escape'); await pausa(200);
await tutti12(b); await b.js("__builder.bu.impostaUi('pannelloProprieta', true)"); await pausa(300);
const qid = await b.js("__builder.stato().blocchi.find(x=>x.tipo==='quiz').id"); await b.js(`__builder.bu.seleziona('${qid}')`); await pausa(300);
await stato('S5 12 blocchi + pannello (quiz selezionato)');
await b.js("document.querySelector('.b-paragrafo-testo').focus()"); await b.scrivi('Testo di prova per selezione'); await b.js("(()=>{const el=document.querySelector('.b-paragrafo-testo');const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);document.dispatchEvent(new Event('selectionchange'))})()"); await pausa(400);
await stato('S6 barra di formattazione visibile', '.barra-formattazione');
await b.clicTesto('.barra button', 'Tema'); await pausa(500);
for (const p of ['Oceano', 'Foresta', 'Terracotta', 'Notte']) { await b.clicTesto('button', p); await pausa(300); await stato(`S7 tema ${p} (finestra Tema, foglio campione incluso)`, 'dialog'); }
await b.tasto('Escape'); await pausa(200);
// tema sul foglio in modifica e in anteprima, per preset
await b.vai(BASE + '?demo'); await pausa(500);
for (const p of ['oceano', 'foresta', 'terracotta', 'notte']) {
  await b.js(`__builder.bu.applicaPreset('${p}')`); await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(400);
  await stato(`S8 foglio in MODIFICA, preset ${p}`, '.foglio.in-modifica');
  await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
  await stato(`S9 ANTEPRIMA, preset ${p}`, '.anteprima-pagina');
}
// anteprima: stati interattivi (quiz sbagliato/giusto, flashcard girata, tab, fisarmonica)
await b.js("__builder.bu.applicaPreset('oceano')"); await b.js("__builder.bu.impostaUi('modalita','modifica')"); await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
await b.clicTesto('.quiz-scelta', 'In mensa'); await pausa(200); await b.clicTesto('.quiz-scelta', 'Alla reception'); await pausa(200);
await b.clicTesto('.carta', 'Chi e il tuo referente'); await b.clicTesto('.fisa-testa', 'Dove si pranza'); await pausa(300);
await stato('S10 anteprima Oceano dopo interazioni (quiz giusto, carta girata, fisarmonica aperta)', '.anteprima-pagina');
// indice con stati: lezione corrente, riga con menu, ricerca
await stato('S11 indice (corrente, hover escluso)', '.indice');
writeFileSync('risultati-contrasti.txt', out.join('\n')); console.log(b.log); b.chiudi();
