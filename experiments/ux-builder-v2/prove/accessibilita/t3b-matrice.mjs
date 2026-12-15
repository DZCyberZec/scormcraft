// Matrice di contrasto: lezione completa (4 toni di avviso, tutte le interazioni, quiz sbagliato/giusto) x 4 preset x varianti di tema.
import { avvia, BASE, pausa } from './cdp.mjs';
import { CONTRASTI } from './contrasti.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = []; const log = (s) => { out.push(s); console.log(s); };
await b.vai(BASE);
await b.js(`(() => { const bu = __builder.bu;
  const add = (t, o = {}) => { const r = bu.inserisciBlocco(t); for (const [k, v] of Object.entries(o)) { const x = bu.modificaCampo(r.id, k, v); if (!x.ok) throw new Error(t + ' ' + k + ' ' + x.errore); } return r.id; };
  add('titolo', { testo: 'Titolo di sezione' }); add('paragrafo', { testo: 'Un paragrafo con un collegamento.' });
  for (const v of ['info', 'suggerimento', 'attenzione', 'importante']) add('avviso', { variante: v, titolo: 'Avviso ' + v, testo: 'Testo dell\\'avviso ' + v });
  add('immagine', { alt: 'x', didascalia: 'Didascalia dell\\'immagine' }); add('video', { titolo: 'Titolo del video', didascalia: 'Didascalia video' });
  add('elenco'); add('schede'); add('fisarmonica'); add('flashcard'); add('quiz', { domanda: 'Qual e la risposta giusta?' }); add('separatore');
  const l = __builder.stato().blocchi; const q = l.find((x) => x.tipo === 'quiz'); const e = __builder.stato().blocchi.find((x) => x.tipo === 'elenco');
  for (const b2 of __builder.stato().blocchi.filter((x) => x.voci)) b2.voci.forEach((v, i) => { for (const c of Object.keys(v).filter((k) => typeof v[k] === 'string' && k !== 'id')) { if (c === 'corretta') continue; bu.modificaVoce(b2.id, v.id, c, c + ' ' + (i + 1) + ' testo di esempio'); } });
  return l.length; })()`);
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
const COMBO = [];
for (const p of ['oceano', 'foresta', 'terracotta', 'notte']) COMBO.push([p, { }]);
COMBO.push(['oceano', { 'pulsanti.stile': 'contorno', 'interazioni.schede': 'pillole', 'interazioni.fisarmonica': 'riquadri' }]);
COMBO.push(['notte', { 'pulsanti.stile': 'contorno', 'interazioni.schede': 'riquadri', 'interazioni.fisarmonica': 'riquadri' }]);
COMBO.push(['terracotta', { 'pulsanti.stile': 'contorno', 'interazioni.schede': 'pillole' }]);
COMBO.push(['foresta', { 'pulsanti.stile': 'contorno', 'interazioni.schede': 'riquadri', 'interazioni.fisarmonica': 'riquadri' }]);
const visti = new Map(); let n = 0;
const registra = (nome, r) => { n++; for (const t of r.testo) { const k = 'T|' + t.el + '|' + t.fg + '|' + t.bg; const v = visti.get(k) ?? { ...t, dove: [] }; v.dove.push(nome); visti.set(k, v); }
  for (const c of r.controlli) { if (c.tipo.startsWith('campo-nella')) continue; const k = 'C|' + c.el + '|' + JSON.stringify([c.bordo, c.rapporto]); const v = visti.get(k) ?? { ...c, dove: [] }; v.dove.push(nome); visti.set(k, v); } };
for (const [preset, extra] of COMBO) {
  await b.js(`__builder.bu.applicaPreset('${preset}')`); for (const [k, v] of Object.entries(extra)) await b.js(`__builder.bu.modificaTema('${k}', '${v}')`);
  await b.js("__builder.bu.impostaUi('modalita','modifica'); __builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
  const nome = preset + (Object.keys(extra).length ? ' + ' + Object.values(extra).join('/') : '');
  registra(nome + ' (a riposo)', await b.js(CONTRASTI('.anteprima-pagina')));
  // quiz sbagliato -> giusto, carta girata, fisarmonica aperta, scheda 2
  await b.js("document.querySelectorAll('.quiz-scelta')[1].click()"); await pausa(150);
  registra(nome + ' (quiz sbagliato)', await b.js(CONTRASTI('.anteprima-pagina')));
  await b.js("document.querySelectorAll('.quiz-scelta')[0].click(); document.querySelector('.carta').click(); document.querySelector('.fisa-testa').click(); document.querySelectorAll('.scheda-tab')[1].click()"); await pausa(250);
  registra(nome + ' (quiz giusto, carta girata, fisarmonica aperta)', await b.js(CONTRASTI('.anteprima-pagina')));
  // foglio in modifica con gli stessi stili
  await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(400);
  registra(nome + ' (foglio in modifica)', await b.js(CONTRASTI('.foglio.in-modifica')));
  await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(300);
}
log(`Combinazioni controllate: ${n} (preset x varianti x stati). Violazioni distinte (testo/componenti), senza falsi positivi noti:`);
for (const v of visti.values()) {
  if (v.el === 'span.b-video-nome' || v.el.startsWith('button.radio') || v.el.startsWith('button.piu') || v.el === 'button.b-video-gioca') continue; // verificati a parte (sfondo sfumato, pseudo-elementi)
  log(`${v.r ? 'TESTO ' + v.r + ':1 (min ' + v.minimo + ')' : 'COMPONENTE ' + v.tipo + ' ' + JSON.stringify({ bordo: v.bordo, ic: v.rapporto })} ${v.el} "${v.testo ?? v.nota ?? ''}" ${v.fg ? v.fg + ' su ' + v.bg : ''} | in: ${[...new Set(v.dove)].slice(0, 4).join('; ')}${v.dove.length > 4 ? ' (+' + (new Set(v.dove).size - 4) + ')' : ''}`);
}
writeFileSync('risultati-matrice-contrasti.txt', out.join('\n')); console.log(b.log); b.chiudi();
