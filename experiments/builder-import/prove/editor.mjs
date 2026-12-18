// Prova reale dell'editor di un corso importato: Chrome headless con eventi veri, ponte e core veri, player in un LMS finto.
//   node editor.mjs <cartella di un corso importato> <lms-finto.html>
// La cartella (per esempio ../locale/corsi/<id>) viene COPIATA: l'originale non si tocca. Screenshot e zip in ../locale/prove/.
// Su schermo solo conteggi e id: mai testi del corso.
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, rmSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename } from 'node:path';
import { avvia, attesa, verifica, riepilogo, selezionaTutto } from '../../ux-builder-v2/prove/collaudo/cdp.mjs';
import { LOCALE, ponte, scatta, leggi, python, corsoZip, differenze, blocchi, apriParti } from './comune.mjs';
import { servi } from './statico.mjs';

const [origine, harness] = process.argv.slice(2);
if (!origine || !harness) throw new Error('uso: node editor.mjs <cartella corso> <lms-finto.html>');
const cid = basename(origine.replace(/\/$/, ''));
const CORSI = `${LOCALE}editor-corsi`;
rmSync(CORSI, { recursive: true, force: true });
cpSync(origine, `${CORSI}/${cid}`, { recursive: true });
const PRIMA = leggi(`${CORSI}/${cid}/corso/course.json`);
const tmp = mkdtempSync(`${tmpdir()}/editor-`);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=640x360', '-frames:v', '1', `${tmp}/nuova.png`]);

let server = await ponte(4621, CORSI);
const b = await avvia({ url: `${server.base}/app/index.html?importato=${cid}` });
async function attendi(espr, ms = 30000) {
  for (const fine = Date.now() + ms; Date.now() < fine; await attesa(150)) { try { if (await b.js(espr)) return true; } catch { /* non pronto */ } }
  throw new Error(`attesa scaduta: ${espr}`);
}
const n = (sel) => b.js(`document.querySelectorAll(${JSON.stringify(sel)}).length`);
async function clic(espr) {
  await attendi(`!!(${espr})`);
  await b.js(`(${espr}).scrollIntoView({block:'center'})`);
  await attesa(200);
  const [x, y] = await b.js(`(()=>{const r=(${espr}).getBoundingClientRect();return [r.x+Math.min(r.width/2,120),r.y+Math.min(r.height/2,14)]})()`);
  await b.clic(x, y);
  await attesa(150);
}
async function scrivi(espr, testo, sostituisci = true) {
  await clic(espr);
  if (sostituisci) await selezionaTutto(b);
  else await b.js(`(()=>{const s=getSelection(); s.selectAllChildren(document.activeElement); s.collapseToEnd()})()`);
  await b.digita(testo);
}
async function carica(selettore, file) {
  await attendi(`!!document.querySelector(${JSON.stringify(selettore)})`);
  const r = await b.cmd('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selettore)})` });
  await b.cmd('DOM.setFileInputFiles', { files: [file], objectId: r.result.result.objectId });
}
const q = (s) => `document.querySelector(${JSON.stringify(s)})`;
const tutti = (s) => `document.querySelectorAll(${JSON.stringify(s)})`;
const pronto = () => attendi(`!!document.querySelector('.foglio.importato .imp-pagina')`);
const stato = () => b.js(`document.querySelector('.imp-salvato').textContent`);
await pronto();

// --- pagina di presentazione: staccata, testi e immagini ---
const voci = await b.js(`[...document.querySelectorAll('.indice .albero > *')].map(e=>e.matches('h2')?e.textContent:e.querySelector('button').textContent)`);
verifica('indice: «Pagina di presentazione» in cima, poi «Corso» e le lezioni', voci[0] === 'Pagina di presentazione' && voci[1] === 'Corso', voci.slice(0, 2));
verifica('presentazione: nessun comando per aggiungere, spostare o eliminare', (await n('.foglio .tra, .foglio .barra-blocco, .foglio .imp-blocco, .foglio .imp-nuova-pagina')) === 0);
await scrivi(q('.imp-presentazione .imp-titolo .campo-testo'), 'Presentazione ritoccata');
await scrivi(q('.imp-presentazione .campo-riga'), 'Parti da qui');
const figure = await n('.imp-presentazione figure');
await carica('.imp-presentazione figure[aria-label="Immagine di copertina"] input', `${tmp}/nuova.png`);
await attendi(`document.querySelector('.imp-presentazione figure img').getAttribute('src').includes('sostituito-')`);
await carica('.imp-presentazione figure[aria-label="Logo"] input', `${tmp}/nuova.png`);
await attendi(`[...document.querySelectorAll('.imp-presentazione figure img')].every(e=>e.getAttribute('src').includes('sostituito-')&&e.naturalWidth===640)`);
verifica('presentazione: copertina e logo sostituiti', figure === 2);
await scatta(b, 'editor-0-presentazione');
await clic(`document.querySelector('.indice h2 + ul .lezione-voce')`);
await pronto();

// --- video coi sottotitoli: si sceglie ---
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=25:duration=3', '-pix_fmt', 'yuv420p', `${tmp}/nuovo.mp4`]);
const conSottotitoli = `[...document.querySelectorAll('figure.imp-media')].find(f=>f.querySelector('.imp-sottotitoli')?.textContent)`;
const video = await b.js(`!!(${conSottotitoli})`);
if (video) {
  await b.js(`(${conSottotitoli}).querySelector('input').classList.add('da-cambiare')`);
  await carica('input.da-cambiare', `${tmp}/nuovo.mp4`);
  await attendi(`!!document.querySelector('dialog[open] .imp-togli-sottotitoli')`);
  await scatta(b, 'editor-0b-sottotitoli');
  const vecchi = await b.js(`document.querySelectorAll('.imp-sottotitoli:not(:empty)').length`);
  await clic(q('.imp-togli-sottotitoli'));
  await attendi(`document.querySelectorAll('.imp-sottotitoli:not(:empty)').length===${vecchi - 1}`);
  verifica('video coi sottotitoli: avvisa, e «Togli» li rimuove', true);
}

// --- quanto è modificabile ---
const conta = { campi: await n('.foglio [contenteditable]'), perde: await n('.imp-perde'), fissi: await n('.imp-fisso'), blocchi: await n('.imp-blocco'), piu: await n('.tra .piu') };
verifica('tutti i testi sono campi (nessuno in sola lettura)', conta.fissi === 0, conta);
verifica('ogni campo ha bordo, cursore di testo e matita', await b.js(`[...document.querySelectorAll('.imp-mod .campo-testo')].every(e=>{const s=getComputedStyle(e);return s.borderTopWidth!=='0px'&&s.cursor==='text'&&!!e.parentElement.querySelector('.imp-matita')})`));
await scatta(b, 'editor-1-aperto');

// --- cinque testi di tipo diverso ---
await scrivi(q('.imp-titolo .campo-testo'), 'Titolo corretto a mano');
await scrivi(q('.imp-voce .imp-riga-elenco .campo-testo'), ' Voce ritoccata.', false);
await scrivi(q('.imp-voce-titolo'), 'Scheda rinominata');
await scrivi(q('.b-quiz-risposta'), ' Risposta ritoccata.', false);
await scrivi(q('.b-quiz-domanda'), ' Domanda ritoccata.', false);
verifica('5 testi di tipo diverso modificati', /non salvate/.test(await stato()), await stato());
// barra di formattazione: grassetto su una selezione
await clic(q('.imp-voce .imp-riga-elenco .campo-testo'));
await selezionaTutto(b);
await attendi(`!!document.querySelector('.barra-formattazione:not([hidden])')`);
await scatta(b, 'editor-2-formattazione');
await clic(q('.barra-formattazione .bf-c'));
verifica('barra di formattazione: corsivo applicato', (await n('.imp-voce .imp-riga-elenco em')) > 0);

// --- aggiungere testo, immagine, domanda ---
const lungo = () => b.js(`__importato.stato().corso.scenes.flatMap(s=>s.slides).length`);
const pagine0 = await lungo(), blocchi0 = await n('.imp-blocco');
await clic(`[...${tutti('.imp-pagina[data-tipo=contenuto] .tra .piu')}].at(-1)`);
await attendi(`!!document.querySelector('dialog[open] .tessera[data-tipo=paragrafo]')`);
const tessere = await b.js(`[...document.querySelectorAll('dialog[open] .tessera')].map(e=>e.dataset.tipo)`);
verifica('stessa libreria del builder, con i soli tipi del corso importato', tessere.length === 12 && tessere.includes('flashcard'), tessere);
await scatta(b, 'editor-3-libreria');
await clic(q('dialog[open] .tessera[data-tipo=paragrafo]'));
await attendi(`document.activeElement?.classList.contains('campo-testo') && document.activeElement.textContent===''`);
await b.digita('Paragrafo aggiunto nel builder.');
verifica('testo aggiunto', (await n('.imp-blocco')) === blocchi0 + 1);

await clic(`${q('.imp-blocco.selezionato')}.closest('.imp-pagina').querySelector('.imp-blocco.selezionato + .tra .piu')`);
await clic(q('dialog[open] .tessera[data-tipo=immagine]'));
await carica('dialog[open] .imp-nuovo-file', `${tmp}/nuova.png`);
await attendi(`${tutti('.imp-blocco[data-tipo=immagine]')}.length && document.querySelector('.imp-blocco.selezionato')?.dataset.tipo==='immagine'`);
const immagine = await b.js(`document.querySelector('.imp-blocco.selezionato').dataset.unita`);
verifica('immagine aggiunta', !!immagine);
await scatta(b, 'editor-4-immagine');

await clic(`[...${tutti('.imp-pagina[data-tipo=contenuto] .tra .piu')}].at(-1)`);
await clic(q('dialog[open] .tessera[data-tipo=quiz]'));
await attendi(`document.querySelector('.imp-blocco.selezionato')?.dataset.tipo==='quiz'`);
const quizId = await b.js(`document.querySelector('.imp-blocco.selezionato').dataset.unita`);
const nuovo = `document.querySelector('[data-unita="${quizId}"]')`;
await scrivi(`${nuovo}.querySelector('.b-quiz-domanda')`, 'Domanda creata nel builder?');
await scrivi(`${nuovo}.querySelectorAll('.b-quiz-risposta')[0]`, 'Si, giusta');
await scrivi(`${nuovo}.querySelectorAll('.b-quiz-risposta')[1]`, 'No, sbagliata');
await clic(`${nuovo}.querySelector('.aggiungi-voce')`);
await attendi(`${nuovo}.querySelectorAll('.b-quiz-risposta').length===3`);
await scrivi(`${nuovo}.querySelectorAll('.b-quiz-risposta')[2]`, 'Forse');
verifica('domanda aggiunta con tre risposte', (await lungo()) > pagine0, { pagine: [pagine0, await lungo()] });
await scatta(b, 'editor-5-domanda');

// --- «/», sposta, duplica, elimina, annulla ---
await clic(`[...${tutti('.imp-pagina[data-tipo=contenuto] .tra .piu')}].at(-1)`);
await clic(q('dialog[open] .tessera[data-tipo=paragrafo]'));
await attendi(`document.activeElement?.classList.contains('campo-testo') && document.activeElement.textContent===''`);
const separatori = await n('.imp-separatore');
await b.digita('/');
await attendi(`!!document.querySelector('.slash-menu')`);
await b.digita('separ');
await b.tasto('Enter');
await attendi(`document.querySelectorAll('.imp-separatore').length===${separatori + 1}`);
verifica('«/» in un paragrafo vuoto inserisce il blocco', true);

const ordine = () => b.js(`[...document.querySelectorAll('.imp-blocco')].map(e=>e.dataset.unita)`);
await clic(`document.querySelector('[data-unita="${immagine}"] .dettaglio-etichetta')`);
let prima = await ordine();
await clic(`document.querySelector('.barra-blocco [aria-label="Sposta il blocco su"]')`);
await attendi(`[...document.querySelectorAll('.imp-blocco')].map(e=>e.dataset.unita).indexOf('${immagine}')<${prima.indexOf(immagine)}`);
verifica('sposta su', true);
await scatta(b, 'editor-6-spostato');
prima = await ordine();
await clic(`document.querySelector('.barra-blocco [aria-label="Duplica il blocco"]')`);
await attendi(`document.querySelectorAll('.imp-blocco').length===${prima.length + 1}`);
await clic(`document.querySelector('.barra-blocco [aria-label="Elimina il blocco"]')`);
await attendi(`document.querySelectorAll('.imp-blocco').length===${prima.length}`);
verifica('duplica ed elimina', true);
await clic(`document.querySelector('[data-unita="${immagine}"] .dettaglio-etichetta')`);
await clic(`document.querySelector('.barra-blocco [aria-label="Elimina il blocco"]')`);
await attendi(`!document.querySelector('[data-unita="${immagine}"]')`);
await b.tasto('z', 4);
await attendi(`!!document.querySelector('[data-unita="${immagine}"]')`);
verifica('Ctrl+Z annulla l\'eliminazione', true);

// --- salva, riavvia, riapri, esporta ---
const toccati = new Set(await b.js(`__importato.stato().modifiche.filter(m=>m.campo?.startsWith('content/')).map(m=>m.id)`));
await b.tasto('s', 4);
await attendi(`document.querySelector('.imp-salvato').textContent==='Salvato'`);
verifica('Salva', true);
const dopoSalva = leggi(`${CORSI}/${cid}/corso/course.json`);
await b.cmd('Page.navigate', { url: 'about:blank' });
await server.spegni();
server = await ponte(4621, CORSI);
await b.cmd('Page.navigate', { url: `${server.base}/app/index.html?importato=${cid}` });
await pronto();
const testoPresentazione = await b.js(`document.querySelector('.foglio').innerText`);
verifica('riaperto: presentazione con titolo e pulsante nuovi', testoPresentazione.includes('Presentazione ritoccata') && testoPresentazione.includes('Parti da qui'));
await clic(`document.querySelector('.indice h2 + ul .lezione-voce')`);
const testo = await b.js(`document.querySelector('.foglio').innerText`);
verifica('riaperto: i testi nuovi ci sono', ['Titolo corretto a mano', 'Voce ritoccata.', 'Scheda rinominata', 'Risposta ritoccata.', 'Domanda ritoccata.', 'Paragrafo aggiunto nel builder.', 'Domanda creata nel builder?'].every((t) => testo.includes(t)));
await clic(q('.imp-esporta'));
await attendi(`!!document.querySelector('#imp-scarica')`, 300000);
const file = await b.js(`document.querySelector('#imp-scarica').getAttribute('download')`);
copyFileSync(`${CORSI}/${cid}/esporta/${file}`, `${LOCALE}E.zip`);
const esportato = corsoZip(`${LOCALE}E.zip`);
// ogni testo non toccato è identico byte per byte
const testi = (c) => { const out = new Map(); (function giro(v) { if (Array.isArray(v)) v.forEach(giro); else if (v && typeof v === 'object') { if (v.id && v.content) out.set(v.id, JSON.stringify(v.content)); Object.values(v).forEach(giro); } })(c.scenes); return out; };
const a = testi(PRIMA), z = testi(esportato);
const cambiati = [...a].filter(([k, v]) => z.has(k) && z.get(k) !== v).map(([k]) => k);
verifica('testi non toccati identici byte per byte', cambiati.length > 0 && cambiati.every((k) => toccati.has(k)), { blocchiDiTesto: a.size, cambiati: cambiati.length, toccati: toccati.size });

// --- chiusura dell'editor, player ---
const errori = b.log.filter((r) => /^(error|ECCEZIONE)/.test(r));
verifica('nessun errore in console (editor)', errori.length === 0, errori.slice(0, 3));
await b.dim(390, 844);
await attesa(500);
verifica('390 px: nessuno scorrimento orizzontale', await b.js(`document.querySelector('.tavolo-scroll').scrollWidth<=document.querySelector('.tavolo-scroll').clientWidth`));
await b.js(`document.querySelector('.imp-riga-elenco').scrollIntoView({block:'center'})`);
await attesa(300);
await scatta(b, 'editor-7-telefono');

const SERVE = `${LOCALE}serve-editor`;
rmSync(SERVE, { recursive: true, force: true });
mkdirSync(`${SERVE}/pkgs/E`, { recursive: true });
python('import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', `${LOCALE}E.zip`, `${SERVE}/pkgs/E`);
copyFileSync(harness, `${SERVE}/lms-finto.html`);
const statico = await servi(SERVE, 4631);
console.log('pacchetto estratto e servito');
await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: 'const D = Date.now.bind(Date); Date.now = () => D() + (window.top.__salto || 0);' }); // la protezione video conta su Date.now
const D = 'document.getElementById("sco").contentDocument';
const forse = (espr, ms = 15000) => attendi(espr, ms).then(() => true, () => false);
const lms = (chiave) => b.js(`window.__calls.filter(c=>c[0]==='LMSSetValue'&&c[1]===${JSON.stringify(chiave)}).map(c=>c[2]).at(-1) ?? null`);
const trova = (t) => `[...${D}.querySelectorAll('.scormcraft-player *')].filter(e=>e.textContent.trim()===${JSON.stringify(t.trim())}).filter(e=>{const r=e.getBoundingClientRect(); if(!r.width||!r.height) return false; if(e.ownerDocument.defaultView.getComputedStyle(e).visibility==='hidden') return false; e.scrollIntoView({block:'nearest'}); const s=e.getBoundingClientRect(); const h=${D}.elementFromPoint(s.x+s.width/2,s.y+s.height/2); return h&&(e.contains(h)||h.contains(e))}).at(-1)`;
async function premi(t) {
  if (!(await forse(`!!(${trova(t)})`))) { await scatta(b, 'editor-player-errore'); throw new Error('non cliccabile un elemento atteso del player'); }
  await attesa(250);
  const [x, y] = await b.js(`(()=>{const r=(${trova(t)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await b.clic(x, y);
  await attesa(250);
}
const avantiBloccato = () => b.js(`(()=>{const e=${D}.querySelector('button[aria-label="Diapositiva successiva"]');return !e||e.disabled||e.getAttribute('aria-disabled')==='true'})()`);
const visibile = (t) => `[...${D}.querySelectorAll('.scormcraft-viewport p, .scormcraft-viewport li')].some(p=>p.textContent.includes(${JSON.stringify(t)})&&p.getBoundingClientRect().height>0)`;

const slides = esportato.scenes.flatMap((s) => s.slides);
const nuovaImmagine = (function cerca(v) { if (Array.isArray(v)) return v.map(cerca).find(Boolean); if (v && typeof v === 'object') return v.id === immagine ? v.src : Object.values(v).map(cerca).find(Boolean); })(esportato.scenes);
const giuste = (s) => s.question.choices.filter((c) => c.correct).map((c) => c.text.it);
const contiene = (s, t) => JSON.stringify(s.blocks ?? []).includes(t);
for (const [nome, w, h] of [['desktop', 1440, 900], ['telefono', 390, 844]]) {
  console.log(`player ${nome}…`);
  await b.dim(w, h);
  await b.cmd('Page.navigate', { url: 'http://127.0.0.1:4631/lms-finto.html?pkg=pkgs/E' });
  const visti = { paragrafo: false, immagine: false, voce: false, domanda: false, bloccata: false };
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    await attendi(`window.__calls.filter(c=>c[1]==='cmi.core.lesson_location').at(-1)?.[2]===${JSON.stringify(s.id)}`);
    await attesa(500);
    if (contiene(s, 'Paragrafo aggiunto nel builder.')) { visti.paragrafo = await forse(visibile('Paragrafo aggiunto nel builder.')); await scatta(b, `editor-player-${nome}-testo`); }
    if (i === 0) {
      visti.presentazione = await forse(`!!(${trova('Parti da qui')})`) && await b.js(`[...${D}.querySelectorAll('.scormcraft-viewport img')].filter(e=>e.naturalWidth===640).length>0`);
      await scatta(b, `editor-player-${nome}-presentazione`);
      await premi('Parti da qui');
      continue;
    }
    if (contiene(s, nuovaImmagine)) {
      visti.immagine = await forse(`[...${D}.querySelectorAll('.scormcraft-viewport img')].some(e=>e.naturalWidth===640&&e.getBoundingClientRect().height>0)`);
      await b.js(`[...${D}.querySelectorAll('.scormcraft-viewport img')].find(e=>e.naturalWidth===640)?.scrollIntoView({block:'center'})`);
      await attesa(300);
      await scatta(b, `editor-player-${nome}-immagine`);
    }
    if (s.layers?.some((l) => l.name === 'Scheda rinominata')) {
      await premi('Scheda rinominata');
      visti.voce = await forse(visibile('Voce ritoccata.'));
      await scatta(b, `editor-player-${nome}-schede`);
    }
    if (blocchi(s).some((x) => x.type === 'video') && await forse(`[...${D}.querySelectorAll('.scormcraft-viewport video')].some(v=>v.duration>0)`)) {
      const durata = await b.js(`(()=>{const v=[...${D}.querySelectorAll('.scormcraft-viewport video')].find(v=>v.duration>0); v.muted=true; return v.duration})()`);
      await attesa(1200);
      await b.js(`window.__salto=(window.__salto||0)+${Math.ceil(durata * 1000) + 5000}`);
      await b.js(`(async()=>{const v=[...${D}.querySelectorAll('.scormcraft-viewport video')].find(v=>v.duration>0); v.currentTime=v.duration-0.3; await v.play()})()`);
      await forse(`[...${D}.querySelectorAll('.scormcraft-viewport video')].some(v=>v.ended)`);
    }
    await apriParti(s, premi);
    if (s.type === 'quiz') {
      const mia = s.id === quizId;
      if (mia) { visti.bloccata = await avantiBloccato(); await scatta(b, `editor-player-${nome}-domanda`); }
      for (const t of giuste(s)) await premi(t);
      await premi('Invia');
      await attesa(800);
      if (mia) visti.domanda = true;
      if (await forse(`!!(${trova('Continua')})`, 2500)) await premi('Continua');
      await attesa(400);
    }
    if (i < slides.length - 1 && (await lms('cmi.core.lesson_location')) === s.id) {
      await attendi(`!(()=>{const e=${D}.querySelector('button[aria-label="Diapositiva successiva"]');return !e||e.disabled||e.getAttribute('aria-disabled')==='true'})()`);
      await premi('Avanti');
    }
  }
  await attesa(1000);
  const punteggio = Number(await lms('cmi.core.score.raw')), esito = await lms('cmi.core.lesson_status');
  verifica(`${nome}: testo, immagine e scheda rinominata si vedono`, visti.paragrafo && visti.immagine && visti.voce, visti);
  verifica(`${nome}: presentazione con pulsante nuovo e immagini, «Parti da qui» porta alla lezione`, visti.presentazione, visti);
  verifica(`${nome}: la domanda nuova ferma Avanti, è valutata e il corso si supera con 100`, visti.domanda && visti.bloccata && punteggio === 100 && esito === 'passed', { punteggio, esito, pagine: slides.length, domande: slides.filter((x) => x.type === 'quiz').length });
}
const erroriPlayer = b.log.filter((r) => /^(error|ECCEZIONE)/.test(r));
verifica('nessun errore in console (player)', erroriPlayer.length === 0, erroriPlayer.slice(0, 3));
const r = riepilogo();
rmSync(tmp, { recursive: true, force: true });
b.chiudi();
statico.close();
await server.spegni();
process.exit(r.ko ? 1 : 0);
