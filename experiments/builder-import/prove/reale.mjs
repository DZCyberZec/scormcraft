// Prova reale sul pacchetto F4 (riservato): interfaccia in Chrome headless con eventi veri, ponte e core veri.
//   node reale.mjs      (binario e player come li compila ../avvia.sh; CDP_PORT, CDP_PROFILO come in cdp.mjs)
// Lascia in ../locale/prove/: A.zip (export senza modifiche), C.zip (dopo due modifiche), V.zip (video sostituito), schermate.
import { execFileSync } from 'node:child_process';
import { copyFileSync, readdirSync, rmSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { avvia, attesa, verifica, riepilogo } from '../../ux-builder-v2/prove/collaudo/cdp.mjs';
import { LOCALE, BIN, PLAYER, f4, ponte, scatta, leggi, sha, vociZip, corsoZip, differenze, scrivi, python, blocchi } from './comune.mjs';

const CORSI = `${LOCALE}corsi`;
rmSync(CORSI, { recursive: true, force: true });
let server = await ponte(4620, CORSI);
const b = await avvia({ url: `${server.base}/app/index.html` });
// Chrome headless su macOS può non avere accesso a ~/Documents: il file scelto nella finestra è una copia temporanea.
const sorgente = `${mkdtempSync(`${tmpdir()}/f4-`)}/pacchetto.zip`;
copyFileSync(f4(), sorgente);

async function attendi(espressione, ms = 60000) {
  for (const fine = Date.now() + ms; Date.now() < fine;) {
    try { if (await b.js(espressione)) return true; } catch { /* pagina in caricamento */ }
    await attesa(200);
  }
  throw new Error(`attesa scaduta: ${espressione}`);
}
async function carica(selettore, file) {
  const r = await b.cmd('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selettore)})` });
  await b.cmd('DOM.setFileInputFiles', { files: [file], objectId: r.result.result.objectId });
}
// Clic vero al centro del primo elemento visibile trovato da un'espressione.
async function clic(espressione) {
  await b.js(`(${espressione}).scrollIntoView({block:'center'})`);
  await attesa(150);
  const [x, y] = await b.js(`(()=>{const r=(${espressione}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await b.clic(x, y);
}
const stato = () => b.js(`document.querySelector('.imp-salvato').textContent`);
async function esporta(cid, nome) {
  await clic(`document.querySelector('.imp-esporta')`);
  await attendi(`!!document.querySelector('#imp-scarica')`, 300000);
  const file = await b.js(`document.querySelector('#imp-scarica').getAttribute('download')`);
  copyFileSync(`${CORSI}/${cid}/esporta/${file}`, LOCALE + nome);
  await b.tasto('Escape');
  return LOCALE + nome;
}

// --- ingresso normale: builder, «Importa corso», zip ---
await clic(`document.querySelector('.imp-apri')`);
await attendi(`!!document.querySelector('#imp-file')`);
await carica('#imp-file', sorgente);
await attendi(`!!document.querySelector('.foglio.importato .imp-pagina')`, 300000);
const cid = await b.js(`new URLSearchParams(location.search).get('importato')`);
const dir = `${CORSI}/${cid}/corso`;
const origine = leggi(`${dir}/origine.json`);
const corsoIniziale = leggi(`${dir}/course.json`);
verifica('ingresso dal builder e importazione', !!cid);
verifica('lingua italiana', corsoIniziale.metadata.language === 'it');
await scatta(b, 'ui-0-presentazione');
const lezione = `document.querySelector('.indice h2 + ul .lezione-voce')`;
await clic(lezione);
await scatta(b, 'ui-1-importato');

// tipi e titoli completi
const tipi = await b.js(`JSON.stringify([...document.querySelectorAll('.imp-voci > .quiz-tag')].map(e=>e.textContent.split(' · ')[0]))`).then(JSON.parse);
// Le flashcard non sono più pagine a voci: carte sulla pagina, con il retro (nascosto nel player) scrivibile qui.
verifica('interazioni col tipo Rise', ['Fisarmonica', 'Schede'].every((t) => tipi.includes(t)) && origine.some((o) => o.type.startsWith('interactive/flashcard')), tipi);
const slides = corsoIniziale.scenes.flatMap((s) => s.slides);
const attesi = slides.flatMap((s) => (s.layers ?? []).map((l) => l.name));
const visti = await b.js(`JSON.stringify([...document.querySelectorAll('.imp-voce-titolo')].map(e=>e.textContent))`).then(JSON.parse);
verifica('titoli completi delle voci', JSON.stringify(visti) === JSON.stringify(attesi), `${visti.length} voci, ${attesi.filter((t) => t.length > 28).length} oltre 28 caratteri`);
const sola = await b.js(`document.querySelectorAll('.imp-fisso').length`);
verifica('ogni testo è un campo con segnale di modifica; comandi per aggiungere blocchi presenti', sola === 0 && await b.js(`!!document.querySelector('.tra .piu') && !!document.querySelector('.aggiungi-voce') && [...document.querySelectorAll('.imp-mod .campo-testo')].every(e=>getComputedStyle(e).cursor==='text')`), `${await b.js(`document.querySelectorAll('.foglio [contenteditable]').length`)} campi, ${sola} in sola lettura`);
await attendi(`[...document.querySelectorAll('video')].every(v=>v.readyState>0)`);
verifica('video riproducibili nel builder', await b.js(`[...document.querySelectorAll('video')].every(v=>v.duration>0)`), await b.js(`document.querySelectorAll('video').length`));
verifica('nessun testo segnaposto delle carte', await b.js(`!/(front|back) of card/i.test(document.querySelector('.foglio').innerText)`));

// --- A: esportazione senza modifiche ---
const A = await esporta(cid, 'A.zip');
const vA = vociZip(A);
const cA = corsoZip(A);
verifica('A: scormcraft/course.json = corso importato (cambia solo il percorso dei file)', differenze(corsoIniziale, cA).every(([, x, y]) => typeof x === 'string' && y === `scormcraft/${x}`));
const media = readdirSync(`${dir}/media`);
verifica('A: file identici a quelli importati', media.every((n) => vA[`scormcraft/media/${n}`] === sha(readFileSync(`${dir}/media/${n}`))), `${media.length} file`);
const daRise = new Set(Object.values(vociZip(sorgente)));
const nonDaRise = media.filter((n) => !daRise.has(vA[`scormcraft/media/${n}`]));
verifica('A: video, immagini e allegato byte per byte dal pacchetto Rise', media.filter((n) => /\.(mp4|jpe?g|png|pdf)$/.test(n) && !nonDaRise.includes(n)).length === media.filter((n) => /\.(mp4|jpe?g|png|pdf)$/.test(n)).length, { nonTrovati: nonDaRise.length });
const viaCli = `${LOCALE}cli.zip`;
rmSync(viaCli, { force: true });
python('import json,subprocess,sys,os; r=[{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"course_export","arguments":{"path":sys.argv[2],"format":"scorm12","output":sys.argv[3]}}}]; subprocess.run([sys.argv[1],"mcp"],input=json.dumps(r[0])+"\\n",text=True,check=True,capture_output=True,env={**os.environ,"SCORMCRAFT_PLAYER_DIR":sys.argv[4]})', BIN, dir, viaCli, PLAYER);
verifica('A: identico byte per byte all\'export diretto della CLI', sha(readFileSync(A)) === sha(readFileSync(viaCli)));

// --- due modifiche dall'interfaccia ---
const fisarmonica = `[...document.querySelectorAll('.imp-voci')].find(s=>s.querySelector('.quiz-tag').textContent.startsWith('Fisarmonica'))`;
const campoVoce = `${fisarmonica}.querySelectorAll('.imp-voce')[1].querySelector('.imp-testo .campo-testo')`;
await clic(campoVoce);
await b.js(`(()=>{const s=getSelection(); s.selectAllChildren(document.activeElement); s.collapseToEnd()})()`);
await b.digita(' Testo corretto.');
const quiz = `document.querySelectorAll('.b-quiz')[0]`;
const vecchia = await b.js(`[...${quiz}.querySelectorAll('.radio')].findIndex(r=>r.getAttribute('aria-checked')==='true')`);
const nuova = vecchia === 0 ? 1 : 0;
await clic(`${quiz}.querySelectorAll('.radio')[${nuova}]`);
verifica('stato "non salvato" visibile', /non salvate?$/.test(await stato()), await stato());

// tastiera: frecce nel gruppo, Spazio sceglie, Ctrl+Z annulla
await b.tasto('ArrowDown');
await b.tasto(' ');
const dopoSpazio = await b.js(`[...${quiz}.querySelectorAll('.radio')].findIndex(r=>r.getAttribute('aria-checked')==='true')`);
await b.tasto('z', 4);
const dopoAnnulla = await b.js(`[...${quiz}.querySelectorAll('.radio')].findIndex(r=>r.getAttribute('aria-checked')==='true')`);
verifica('quiz da tastiera (frecce, Spazio) e Ctrl+Z', dopoSpazio !== nuova && dopoAnnulla === nuova, { vecchia, nuova, dopoSpazio, dopoAnnulla });
const patch = await b.js(`JSON.stringify(__importato.stato().modifiche.map(m=>m.campo))`).then(JSON.parse);
verifica('solo le patch attese', JSON.stringify([...patch].sort()) === JSON.stringify(['content/it', 'correct', 'correct']), patch);
await scatta(b, 'ui-2-modifiche');
await b.tasto('s', 4);
await attendi(`document.querySelector('.imp-salvato').textContent==='Salvato'`);
verifica('Salva (Cmd+S)', true);

// --- chiudi, riavvia il ponte, riapri ---
await b.cmd('Page.navigate', { url: 'about:blank' });
await server.spegni();
server = await ponte(4620, CORSI);
await b.cmd('Page.navigate', { url: `${server.base}/app/index.html?importato=${cid}` });
await attendi(`!!document.querySelector('.foglio.importato .imp-pagina')`);
await clic(lezione);
verifica('riaperto: testo corretto presente', await b.js(`${campoVoce}.textContent.endsWith(' Testo corretto.')`));
verifica('riaperto: risposta corretta nuova', (await b.js(`[...${quiz}.querySelectorAll('.radio')].findIndex(r=>r.getAttribute('aria-checked')==='true')`)) === nuova);
await scatta(b, 'ui-3-riaperto');
const C = await esporta(cid, 'C.zip');
const diff = differenze(cA, corsoZip(C));
verifica('C: nel pacchetto cambiano solo il testo della voce e la risposta corretta', diff.length === 3 && diff.filter(([p]) => p.endsWith('/content/it')).length === 1 && diff.filter(([p]) => p.endsWith('/correct')).length === 2, diff.map(([p]) => p.replace(/\d+/g, (n) => n)));
const vC = vociZip(C);
const vociCambiate = [...new Set([...Object.keys(vA), ...Object.keys(vC)])].filter((n) => vA[n] !== vC[n]);
verifica('C: nello zip cambia solo scormcraft/course.json', JSON.stringify(vociCambiate) === '["scormcraft/course.json"]', vociCambiate);
scrivi('diff-C.json', JSON.stringify(diff, null, 2));
const conserva = (c) => JSON.stringify({ n: c.navigation, k: c.completion, s: c.scoring, v: c.scenes.flatMap((x) => x.slides).map((s) => [s.triggers, s.question?.points, s.question?.maxAttempts, blocchi(s).filter((x) => x.type === 'video')]) });
verifica('C: video (file e impostazioni), punti, tentativi, navigazione, completamento conservati', conserva(cA) === conserva(corsoZip(C)));

// --- riepilogo ---
await clic(`document.querySelector('.imp-riepilogo')`);
await attendi(`!!document.querySelector('dialog[open] .imp-tabella')`);
verifica('riepilogo: una riga per blocco originale', (await b.js(`document.querySelectorAll('.imp-tabella tbody tr').length`)) === origine.filter((o) => !o.rule).length, `${origine.filter((o) => !o.rule).length} blocchi`); // le voci `rule` sono regole del corso, non blocchi
await scatta(b, 'ui-4-riepilogo');
scrivi('riepilogo.json', JSON.stringify(origine.map((o) => [o.lesson, o.block, o.type, o.outcome]), null, 1));
await b.tasto('Escape');

// --- schermo da telefono ---
await b.dim(390, 844);
await attesa(400);
verifica('390 px: Salva, Esporta, Riepilogo e Importa dentro lo schermo', await b.js(`[...document.querySelectorAll('.barra .btn')].every(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=390&&(x.innerText.trim()||x.querySelector('svg'))})`));
verifica('390 px: nessuno scorrimento orizzontale', await b.js(`document.documentElement.scrollWidth<=390 && document.querySelector('.tavolo-scroll').scrollWidth<=document.querySelector('.tavolo-scroll').clientWidth`));
await scatta(b, 'ui-5-telefono');
await b.dim(1440, 900);

// --- sostituzione di un video (dopo C, sullo stesso corso) ---
const nuovoVideo = `${dirname(sorgente)}/sintetico.mp4`;
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=25:duration=3', '-pix_fmt', 'yuv420p', nuovoVideo]);
await carica('.imp-video ~ .imp-sostituisci input', nuovoVideo);
await attendi(`!!document.querySelector('dialog[open] .imp-togli-sottotitoli')`);
await clic(`document.querySelector('.imp-togli-sottotitoli')`);
await attendi(`document.querySelector('video').duration>2.9 && document.querySelector('video').duration<3.1`);
await clic(`document.querySelector('.imp-salva')`);
await attendi(`document.querySelector('.imp-salvato').textContent==='Salvato'`);
const V = await esporta(cid, 'V.zip');
const diffV = differenze(corsoZip(C), corsoZip(V));
const vV = vociZip(V);
verifica('video sostituito: cambiano solo src e sottotitoli, stesso blocco', diffV.length === 2 && diffV.some(([p]) => p.endsWith('/src')) && diffV.some(([p]) => p.endsWith('/captions')), diffV.map(([p]) => p));
verifica('video sostituito: nel pacchetto c\'è il file nuovo', Object.entries(vV).some(([n, h]) => n.endsWith('.mp4') && h === sha(readFileSync(nuovoVideo))));

const errori = b.log.filter((r) => /^(error|ECCEZIONE)/.test(r));
verifica('nessun errore in console', errori.length === 0, errori.slice(0, 3));
const r = riepilogo();
rmSync(dirname(sorgente), { recursive: true, force: true });
b.chiudi();
await server.spegni();
process.exit(r.ko ? 1 : 0);
