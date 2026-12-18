// Parità builder/corso importato: pannello proprietà, tema, lezioni, modelli, riordini e anteprima col player vero.
//   node parita.mjs <cartella di un corso importato>      (07; il secondo corso, F4, lo importa da sé)
// Chrome headless con clic e tasti veri (eccezioni, contate a fine giro: scelta del colore e trascinamento).
// I corsi sono COPIE in PARITA_DIR (predefinita ../locale/prove/parita): a video solo conteggi e nomi delle prove.
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { avvia, attesa, verifica, riepilogo } from '../../ux-builder-v2/prove/collaudo/cdp.mjs';
import { LOCALE, SPIKE, ponte, python, f4, corsoZip, vociZip, sha, differenze, blocchi } from './comune.mjs';
import { radice } from '../../ux-builder-v2/core/importato.js';

const [origine] = process.argv.slice(2);
if (!origine) throw new Error('uso: node parita.mjs <cartella corso importato>');
const D = `${process.env.PARITA_DIR ?? `${LOCALE}parita`}/`;
const CORSI = `${D}corsi`;
rmSync(D, { recursive: true, force: true });
mkdirSync(CORSI, { recursive: true });
const cid = basename(origine.replace(/\/$/, ''));
cpSync(origine, `${CORSI}/${cid}`, { recursive: true });
const VTT = `${D}prova.vtt`;
writeFileSync(VTT, 'WEBVTT\n\n00:00.000 --> 00:02.000\nsottotitolo di prova\n');

const server = await ponte(Number(process.env.PARITA_PORTA ?? 4640), CORSI);
const b = await avvia({ url: 'about:blank' });
let sintetici = 0;
const shot = async (nome) => writeFileSync(`${D}${nome}.png`, Buffer.from((await b.cmd('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
const J = JSON.stringify;
async function attendi(espr, ms = 30000) {
  for (const fine = Date.now() + ms; Date.now() < fine; await attesa(150)) { try { if (await b.js(espr)) return true; } catch { /* non pronto */ } }
  throw new Error(`attesa scaduta: ${espr}`);
}
const q = (s) => `document.querySelector(${J(s)})`;
const corso = () => b.js('window.__importato.stato().corso');
const modifiche = () => b.js('window.__importato.stato().modifiche.length');
const slides = (c) => c.scenes.flatMap((s) => s.slides);
const slide = (c, id) => slides(c).find((s) => s.id === id);
function giro(v, out = []) {
  if (Array.isArray(v)) v.forEach((x) => giro(x, out));
  else if (v && typeof v === 'object') { out.push(v); Object.values(v).forEach((x) => giro(x, out)); }
  return out;
}
const blocco = (c, id) => giro(c.scenes).find((d) => d.id === id && d.position);
const lezioni = (c) => c.scenes.filter((s) => !s.id.startsWith('presentation-'));

async function clic(espr) {
  await attendi(`!!(${espr})`);
  await b.js(`(${espr}).scrollIntoView({block:'center'})`);
  await attesa(120);
  const [x, y] = await b.js(`(()=>{const r=(${espr}).getBoundingClientRect();return [r.x+Math.min(r.width/2,100),r.y+Math.min(r.height/2,14)]})()`);
  await b.clic(x, y);
}
// Aspetta che le richieste al ponte partite da un'azione siano finite e la pagina ridisegnata.
// La pausa da sola non basta a macchina carica (ogni operazione avvia il core): si aspetta che le richieste finiscano.
await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: '{ const f = window.fetch; window.__inVolo = 0; window.fetch = (...a) => { window.__inVolo++; return f(...a).finally(() => setTimeout(() => window.__inVolo--, 150)); }; }' });
async function quieto(ms = 500) {
  await attesa(ms);
  for (const fine = Date.now() + 60000; Date.now() < fine && await b.js('window.__inVolo > 0'); ) await attesa(150);
}
const pp = (sez, p, el = 'input') => q(`.imp-pannello [data-sezione="${sez}"] [data-p="${p}"] ${el}`);
async function scriviIn(espr, testo) {
  await clic(espr);
  await b.js(`(${espr}).select()`);
  if (testo === '') await b.tasto('Backspace'); else await b.cmd('Input.insertText', { text: testo });
  await b.tasto('Tab');
  await quieto();
}
async function scegli(espr, valore) {
  await attendi(`!!(${espr})`);
  await b.js(`(${espr}).scrollIntoView({block:'center'}); (${espr}).focus()`);
  const testo = await b.js(`[...(${espr}).options].find((o) => o.value === ${J(valore)})?.textContent`);
  if (testo === undefined) throw new Error(`scelta assente: ${valore}`);
  await attesa(1100); // la ricerca per iniziale dei menu si azzera dopo un secondo
  await b.digita(testo.slice(0, 12));
  await quieto();
  if (await b.js(`(${espr})?.value === ${J(valore)}`)) return;
  sintetici++;
  console.log(`menu non cambiato scrivendo: ${espr} -> ${valore}`);
  await b.js(`(()=>{const e=${espr};e.value=${J(valore)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await quieto();
}
async function colore(espr, valore) { // il selettore di colore nativo non si guida: valore ed evento
  await attendi(`!!(${espr})`);
  sintetici++;
  await b.js(`(()=>{const e=${espr};e.value=${J(valore)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await quieto();
}
async function file(espr, percorso) {
  await attendi(`!!(${espr})`);
  const r = await b.cmd('Runtime.evaluate', { expression: espr });
  await b.cmd('DOM.setFileInputFiles', { files: [percorso], objectId: r.result.result.objectId });
  await quieto(900);
}
const segmento = (sez, p, testo) => `[...document.querySelectorAll('.imp-pannello [data-sezione="${sez}"] [data-p="${p}"] button')].find((x) => x.textContent === ${J(testo)})`;
const interruttore = (sez, p) => pp(sez, p, '.interruttore');
async function sezione(nome) {
  await attendi(`!!${q(`.imp-pannello [data-sezione="${nome}"]`)}`);
  if (!(await b.js(`${q(`.imp-pannello [data-sezione="${nome}"]`)}.open`))) { await clic(q(`.imp-pannello [data-sezione="${nome}"] > summary`)); await quieto(200); }
}
async function scegliBlocco(uid) {
  const el = q(`.imp-blocco[data-unita="${uid}"]`);
  await attendi(`!!${el}`);
  await b.js(`${el}.scrollIntoView({block:'center'}); ${el}.focus()`);
  await quieto(150);
}
async function vaiLezione(id) { await clic(q(`.lezione-voce[data-lezione="${id}"]`)); await quieto(300); }
async function voceMenu(pulsante, azione) {
  await clic(pulsante);
  await clic(q(`.menu [data-azione="${azione}"]`));
  await quieto(700);
}
async function apri(id) {
  await b.cmd('Page.navigate', { url: `${server.base}/app/index.html?importato=${id}` });
  await attesa(500);
  await attendi('!!window.__importato?.stato().corso && !!document.querySelector(".imp-blocco, .imp-presentazione")');
}
async function salva() {
  await clic(q('.imp-salva'));
  await attendi('window.__importato.stato().modifiche.length === 0');
}
const api = async (percorso, corpo) => (await fetch(server.base + percorso, corpo && { method: 'POST', headers: { Origin: server.base }, body: corpo })).json();

// --- il player vero, aperto sulla pagina `pagina` del corso salvato (stessi file e stessa sandbox dell'iframe) ---
async function player(id, pagina = '', libera = false) {
  const c = await api(`/api/corsi/${id}`);
  const r = await api(`/api/corsi/${id}/prova`, J({ revisione: c.revisione, modifiche: [], pagina, libera }));
  await b.cmd('Page.navigate', { url: server.base + r.url });
  await attesa(300);
  await attendi(`!!document.querySelector('.scormcraft-stage, .scormcraft-viewport.reflow')`);
  await attesa(1500);
  return server.base + r.url;
}
const stile = (sel, prop, i = 0) => b.js(`(()=>{const e=document.querySelectorAll(${J(sel)})[${i}];return e?getComputedStyle(e)[${J(prop)}]:null})()`);
const conta = (sel) => b.js(`document.querySelectorAll(${J(sel)}).length`);
const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

try {
  // ============ corso 07 ============
  await apri(cid);
  let c = await corso();
  const inizio = J(c);
  const lez = lezioni(c)[0];
  await shot('01-builder');
  verifica('il pannello Proprietà è aperto e visibile', await b.js(`!${q('.imp-pannello')}.hidden && ${q('.imp-pannello')}.getBoundingClientRect().width > 200`));
  verifica('il pulsante Anteprima è visibile', await b.js(`${q('.segmento[data-modo="anteprima"]')}.getBoundingClientRect().right <= innerWidth`));

  // --- corso ---
  await sezione('corso');
  await scriviIn(pp('corso', 'titolo'), 'Titolo di prova parita');
  await scegli(pp('corso', 'navigazione', 'select'), 'locked');
  await clic(interruttore('corso', 'indietro')); await quieto();
  await scegli(pp('corso', 'video', 'select'), 'off');
  await scriviIn(pp('corso', 'punteggio'), '60');
  await scegli(pp('corso', 'completamento', 'select'), 'viste');
  await scriviIn(pp('corso', 'percentuale'), '50');
  c = await corso();
  const titoli = c.metadata.title[c.metadata.language];
  verifica('corso: titolo, navigazione, indietro, video, punteggio, completamento', titoli === 'Titolo di prova parita' && c.navigation.mode === 'locked' && c.navigation.allowBack === false
    && c.navigation.videoGuard === 'off' && c.scoring.passingScore === 60 && c.completion.courseRules[0].minimum === 50, J([titoli === 'Titolo di prova parita', c.navigation, c.scoring.passingScore, c.completion.courseRules]));
  verifica('tentativi spenti dove si passa solo rispondendo bene', await b.js(`${pp('corso', 'tentativi')}.disabled`));
  await shot('02-proprieta-corso');

  // --- lezioni ---
  const nLez = lezioni(c).length;
  await clic(q('.imp-nuova-lezione')); await quieto(900);
  c = await corso();
  const nuova = lezioni(c)[1];
  verifica('nuova lezione', lezioni(c).length === nLez + 1);
  await b.js(`${q(`.lezione-voce[data-lezione="${nuova.id}"]`)}.focus()`);
  await b.tasto('F2'); await quieto(300);
  verifica('F2 porta a rinominare la lezione', await b.js('document.activeElement.classList.contains("lezione-titolo")'));
  await b.js('getSelection().selectAllChildren(document.activeElement)');
  await b.cmd('Input.insertText', { text: 'Lezione rinominata' }); await quieto(300);
  await voceMenu(q(`.lezione-voce[data-lezione="${nuova.id}"] + button`), 'duplica');
  c = await corso();
  verifica('rinomina e duplica lezione', lezioni(c).length === nLez + 2 && lezioni(c)[1].name === 'Lezione rinominata' && lezioni(c)[2].name.startsWith('Lezione rinominata ('));
  const copia = lezioni(c)[2].id;
  await b.js(`${q(`.lezione-voce[data-lezione="${copia}"]`)}.focus()`);
  await b.tasto('ArrowUp', 1); await quieto(900);
  c = await corso();
  verifica('Alt+Su sposta la lezione', lezioni(c)[1].id === copia);
  await voceMenu(q(`.lezione-voce[data-lezione="${copia}"] + button`), 'elimina');
  c = await corso();
  verifica('elimina lezione', lezioni(c).length === nLez + 1);
  await scriviIn(q('.imp-cerca'), 'rinominata'); // Tab esce dal campo: il filtro resta
  verifica('cerca una lezione', await b.js('[...document.querySelectorAll(".imp-lezioni > li")].filter((x) => !x.hidden).length === 1'));
  await scriviIn(q('.imp-cerca'), '');
  await voceMenu(q(`.lezione-voce[data-lezione="${nuova.id}"] + button`), 'elimina');

  // --- modelli: aggiungono in pagine nuove i blocchi su cui provare il resto ---
  await vaiLezione(lez.id);
  const prima = slides(await corso()).length;
  for (const m of ['introduzione', 'teorica', 'verifica']) {
    await clic(q('.imp-usa-modello'));
    await clic(q(`.dialogo-modelli [data-modello="${m}"]`));
    await quieto(2500);
  }
  c = await corso();
  verifica('tre modelli aggiunti come pagine nuove', slides(c).length > prima + 3, `${prima} -> ${slides(c).length}`);
  await shot('04-modelli');

  const nuove = slides(c).filter((s) => !slide(JSON.parse(inizio), s.id));
  // i blocchi in cima a una pagina: una pagina a flusso li tiene nel suo unico contenitore a colonna
  const trovaBlocco = (tipo, extra = () => true) => { for (const s of nuove.filter((x) => x.type === 'content' && !x.layers?.length)) for (const x of radice(s)) if (x.type === tipo && extra(x)) return [s.id, x.id]; return []; };
  const haTesto = (x, re) => x.type === 'text' && re.test(J(x.content));
  const [pTitolo, titolo] = trovaBlocco('text', (x) => x.style?.fontSize >= 32);
  const [pElenco, elenco] = trovaBlocco('text', (x) => haTesto(x, /<ul>/));
  const [pIT, immagineTesto] = trovaBlocco('container', (x) => x.layout === 'row' && x.children.some((y) => y.type === 'image') && x.children.length === 2);
  const [pAvviso, avviso] = trovaBlocco('container', (x) => x.border?.width === 2);
  const paginaSchede = nuove.find((s) => s.layers?.length);
  const domanda = nuove.find((s) => s.type === 'quiz');
  verifica('i modelli danno titolo, immagine e testo, avviso, schede e domanda', titolo && immagineTesto && avviso && paginaSchede && domanda, J([!!titolo, !!elenco, !!immagineTesto, !!avviso, !!paginaSchede, !!domanda]));

  // --- blocchi ---
  await scegliBlocco(titolo); await sezione('blocco');
  await clic(segmento('blocco', 'livello', 'Piccolo')); await quieto(700);
  verifica('titolo: grandezza', blocco(await corso(), titolo).style.fontSize === 32);

  await scegliBlocco(immagineTesto); await sezione('blocco');
  const eraDestra = blocco(await corso(), immagineTesto).children[1].type === 'image';
  await clic(segmento('blocco', 'posizione', eraDestra ? 'A sinistra' : 'A destra')); await quieto(700);
  await scriviIn(pp('blocco', 'alt', 'textarea'), 'Testo alternativo di prova');
  verifica('immagine e testo sta nella cornice e il «+» non copre i campi', await b.js(`(()=>{const e=document.querySelector('.imp-blocco[data-unita="${immagineTesto}"]'), r=e.getBoundingClientRect();
    const dentro=[...e.querySelectorAll('img, textarea, input, .imp-mod')].every((x)=>{const q=x.getBoundingClientRect();return q.right<=r.right+1&&q.left>=r.left-1&&q.bottom<=r.bottom+1});
    const piu=[...document.querySelectorAll('.tra .piu')].map((x)=>x.getBoundingClientRect());
    return dentro && [...e.querySelectorAll('textarea, input, [contenteditable]')].map((x)=>x.getBoundingClientRect()).every((q)=>piu.every((z)=>z.right<=q.left||z.left>=q.right||z.bottom<=q.top||z.top>=q.bottom))})()`));
  c = await corso();
  verifica('immagine e testo: lato e testo alternativo', (blocco(c, immagineTesto).children[1].type === 'image') !== eraDestra && J(blocco(c, immagineTesto)).includes('Testo alternativo di prova'));

  await scegliBlocco(avviso); await sezione('blocco');
  await scegli(pp('blocco', 'variante', 'select'), 'importante');
  c = await corso();
  verifica('avviso: variante', blocco(c, avviso).border.color === c.theme.colors.error);
  const riquadro = `document.querySelector('.imp-blocco[data-unita="${avviso}"] .imp-avviso-blocco')`;
  verifica('il tipo di avviso si vede nel foglio', await b.js(`${riquadro}.textContent.includes('Importante') && getComputedStyle(${riquadro}).borderTopColor === '${rgb(c.theme.colors.error)}'`));

  if (elenco) {
    await scegliBlocco(elenco); await sezione('blocco');
    await clic(segmento('blocco', 'elenco', 'Numerato')); await quieto(700);
    verifica('elenco numerato', /<ol>/.test(J(blocco(await corso(), elenco).content)));
    const voce = q(`.imp-blocco[data-unita="${elenco}"] .imp-riga-elenco .imp-azioni-riga`);
    const testo = J(blocco(await corso(), elenco).content);
    await voceMenu(voce, 'giu');
    verifica('voce di elenco spostata', J(blocco(await corso(), elenco).content) !== testo);
  }

  // blocchi presi dalla libreria, in una pagina nuova: immagine e separatore
  const ultima = lezioni(await corso()).find((l) => l.id === lez.id).slides.at(-1).id;
  await clic(q('.imp-fine .imp-nuova-pagina')); await quieto(900);
  c = await corso();
  const vuota = lezioni(c).find((l) => l.id === lez.id).slides.at(-1);
  verifica('«Nuova pagina in fondo» dopo una pagina qualsiasi', vuota.id !== ultima && radice(vuota).length === 0);
  const png = `${D}foto.png`;
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=800x450', '-frames:v', '1', png]);
  await clic(q(`.imp-pagina[data-pagina="${vuota.id}"] .imp-vuota .btn`));
  await clic(q('.tessera[data-tipo="immagine"]'));
  await file(q('.dialogo .imp-nuovo-file'), png);
  await attendi(`document.querySelectorAll('.imp-pagina[data-pagina="${vuota.id}"] .imp-blocco').length === 1`);
  const immagine = radice(slide(await corso(), vuota.id))[0].id;
  await clic(q(`.imp-pagina[data-pagina="${vuota.id}"] .tra:last-child .piu`));
  await clic(q('.tessera[data-tipo="separatore"]')); await quieto(900);
  const separatore = radice(slide(await corso(), vuota.id))[1].id;

  await scegliBlocco(immagine); await sezione('blocco');
  await clic(segmento('blocco', 'dimensione', 'Piccola')); await quieto(700);
  await clic(segmento('blocco', 'allinea', 'Sinistra')); await quieto(700);
  await clic(segmento('blocco', 'ritaglio', 'Riempi il riquadro')); await quieto(700);
  await scriviIn(pp('blocco', 'alt', 'textarea'), 'Descrizione di prova');
  c = await corso();
  const img = blocco(c, immagine);
  verifica('immagine: dimensione, allineamento, ritaglio, testo alternativo', img.size.width === 360 && img.position.x === 80 && img.fit === 'cover' && J(img.alt).includes('Descrizione di prova'), J([img.size, img.position, img.fit]));
  await shot('05-proprieta-blocco');

  // --- tema ---
  await clic(q('.imp-apri-tema'));
  const tema = (p, el) => q(`.imp-tema [data-p="${p}"] ${el}`);
  await colore(tema('primary', 'input'), '#8a1c4a');
  await scegli(tema('heading', 'select'), 'Georgia');
  await clic(`[...document.querySelectorAll('.imp-tema [data-p="angoli"] button')][2]`); await quieto(700);
  await clic(`[...document.querySelectorAll('.imp-tema [data-p="ombra"] button')][1]`); await quieto(700);
  await clic(`[...document.querySelectorAll('.imp-tema [data-p="pulsanti"] button')][1]`); await quieto(700);
  verifica('tema: si vede la scelta attuale, una sola', (await conta('.imp-tema [data-p="pulsanti"] [aria-checked="true"]')) === 1 && (await b.js(`document.querySelector('.imp-tema [data-p="pulsanti"] [aria-checked="true"]').textContent`)) === 'A contorno' && (await conta('.imp-tema [data-p="preset"] [aria-checked="true"]')) === 0);
  await clic(`document.querySelector('.imp-tema [data-p="preset"] button')`); await quieto(900);
  verifica('tema pronto scelto: uno solo attivo', (await conta('.imp-tema [data-p="preset"] [aria-checked="true"]')) === 1);
  await b.tasto('Escape'); await quieto(200);
  await clic(q('.barra [aria-label^="Annulla"]')); await quieto(900);
  await clic(q('.imp-apri-tema'));
  await shot('03-tema');
  await b.tasto('Escape');
  c = await corso();
  const immaginiConAngoli = giro(c.scenes).filter((d) => d.type === 'image' && d.border?.radius === 24).length;
  verifica('tema: angoli sulle immagini', immaginiConAngoli > 0, `${immaginiConAngoli}`);
  verifica('tema: colore, carattere e pulsanti scritti nel corso', c.theme.colors.primary === '#8a1c4a' && c.theme.fonts.heading === 'Georgia' && J(c.scenes).includes('#8a1c4a') && !J(c.scenes).includes('#285f9f'));

  // tastiera e trascinamento
  await scegliBlocco(immagine);
  await b.tasto('d', 2); await quieto(900);
  verifica('Ctrl+D duplica il blocco', radice(slide(await corso(), vuota.id)).length === 3);
  await b.js('document.querySelector(".imp-blocco.selezionato").focus()');
  await b.tasto('Delete'); await quieto(900);
  verifica('Canc sulla cornice elimina il blocco', radice(slide(await corso(), vuota.id)).length === 2);
  await scegliBlocco(separatore); await sezione('blocco');
  sintetici++;
  await b.js(`(()=>{const d=new DataTransfer(), m=document.querySelector('.imp-maniglia'), z=document.querySelector('.imp-pagina[data-pagina="${vuota.id}"] .tra[data-dopo=""]');
    m.dispatchEvent(new DragEvent('dragstart',{dataTransfer:d,bubbles:true})); z.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))})()`);
  await quieto(900);
  verifica('trascinare un blocco su un «+»', radice(slide(await corso(), vuota.id))[0].id === separatore);
  await clic(segmento('blocco', 'separatore', 'Spazio')); await quieto(700);
  verifica('separatore: spazio', blocco(await corso(), separatore).opacity === 0);

  // trasforma in
  const paragrafo = nuove.flatMap((s) => radice(s).map((x) => [s.id, x])).find(([, x]) => x.type === 'text' && x.style?.fontSize < 32 && !/<[uo]l>/.test(J(x.content)));
  if (paragrafo) {
    await scegliBlocco(paragrafo[1].id);
    await voceMenu(q('.barra-blocco .imp-trasforma'), 'avviso');
    verifica('trasforma un paragrafo in avviso', blocco(await corso(), paragrafo[1].id).type === 'container');
  }

  // --- schede: ordine delle voci ---
  const nomiVoci = slide(await corso(), paginaSchede.id).layers.map((l) => l.name);
  await voceMenu(q(`.imp-pagina[data-pagina="${paginaSchede.id}"] .imp-voce .imp-azioni-riga`), 'giu');
  c = await corso();
  verifica('voce spostata dal menu', slide(c, paginaSchede.id).layers[1].name === nomiVoci[0]);
  verifica('nessuno «0» vagante nel foglio e nel pannello', await b.js(`![...document.querySelectorAll('.imp-blocco *, .imp-voci, .pannello-corpo section, .pannello-corpo details')].some((e)=>[...e.childNodes].some((n)=>n.nodeType===3&&n.textContent==='0'))`));
  await scegliBlocco(paginaSchede.id); await sezione('pagina');
  await clic(interruttore('pagina', 'aperta')); await quieto(700);
  verifica('schede: prima voce chiusa all\'inizio', slide(await corso(), paginaSchede.id).layers[0].visible === false);

  // --- domanda ---
  await scegliBlocco(domanda.id); await sezione('pagina');
  await scriviIn(pp('pagina', 'punti'), '25');
  await scriviIn(pp('pagina', 'giusto', 'textarea'), 'Commento giusto di prova');
  await scriviIn(pp('pagina', 'sbagliato', 'textarea'), 'Commento sbagliato di prova');
  const risposte = slide(await corso(), domanda.id).question.choices.map((x) => x.id);
  await voceMenu(q(`.imp-pagina[data-pagina="${domanda.id}"] .b-quiz .riga-voce .imp-azioni-riga`), 'giu');
  c = await corso();
  const dq = slide(c, domanda.id).question;
  verifica('domanda: punti, commenti, ordine delle risposte', dq.points === 25 && J(dq.feedback).includes('Commento giusto') && dq.choices[1].id === risposte[0]);
  await voceMenu(`document.querySelectorAll('.imp-pagina[data-pagina="${domanda.id}"] .b-quiz .riga-voce .imp-azioni-riga')[0]`, 'duplica');
  verifica('risposta duplicata', slide(await corso(), domanda.id).question.choices.length === risposte.length + 1);

  // --- pagina ---
  await scriviIn(pp('pagina', 'nome'), 'Pagina della domanda');
  await colore(pp('pagina', 'sfondo'), '#fff3cd');
  await scegliBlocco(separatore); await sezione('pagina');
  await scriviIn(pp('pagina', 'nome'), 'Pagina nascosta di prova');
  await clic(interruttore('pagina', 'menu')); await quieto(700);
  c = await corso();
  verifica('lo sfondo della pagina si vede nel foglio', await b.js(`getComputedStyle(document.querySelector('.imp-pagina[data-pagina="${domanda.id}"] .imp-sfondo')).backgroundColor === '${rgb('#fff3cd')}'`));
  verifica('pagina: nome, sfondo, fuori dal menu', slide(c, domanda.id).name === 'Pagina della domanda' && slide(c, domanda.id).background.color === '#fff3cd' && slide(c, vuota.id).showInMenu === false);

  // --- annulla e ripristina ---
  await clic(q('.barra [aria-label^="Annulla"]')); await quieto(900);
  verifica('annulla', slide(await corso(), vuota.id).showInMenu !== false);
  await clic(q('.barra [aria-label^="Ripristina"]')); await quieto(900);
  verifica('ripristina', slide(await corso(), vuota.id).showInMenu === false);

  // --- carte, pulsante di invio, scorciatoie ---
  await b.js(`document.querySelector('.imp-fine').scrollIntoView({block:'center'})`);
  await clic(q('.imp-fine .imp-nuova-pagina')); await quieto(900);
  const perCarte = lezioni(await corso()).find((l) => l.id === lez.id).slides.at(-1).id;
  await clic(q(`.imp-pagina[data-pagina="${perCarte}"] .imp-vuota .btn`));
  await clic(q('.tessera[data-tipo="flashcard"]')); await quieto(1500);
  c = await corso();
  const carte = lezioni(c).find((l) => l.id === lez.id).slides.find((s) => !slide(JSON.parse(inizio), s.id) && J(s).includes('Gira carta'));
  verifica('flashcard dalla libreria', Boolean(carte));
  verifica('le facce delle carte hanno il loro nome', await b.js(`['Fronte','Retro'].every((n)=>document.querySelectorAll('.imp-pagina[data-pagina="${carte.id}"] .imp-faccia[aria-label="'+n+'"]').length === 2)`));
  await clic(q('.imp-riepilogo'));
  verifica('riepilogo senza frasi superate', await b.js('(()=>{const t=document.querySelector("dialog[open]").textContent;return !/pagine fisse|Punti e tentativi si cambiano in Studio|Punti, tentativi/.test(t)})()'));
  await b.tasto('Escape'); await quieto(200);
  const conInvio = slides(c).find((s) => s.type === 'quiz' && giro(s.blocks ?? []).some((x) => x.action?.type === 'submit'));
  if (conInvio) {
    await scegliBlocco(conInvio.id); await sezione('pagina');
    await clic(segmento('pagina', 'stile', 'Contorno')); await quieto(900);
    await scegli(pp('pagina', 'icona', 'select'), 'download');
    const bottoneInvio = giro(slide(await corso(), conInvio.id).blocks).find((x) => x.action?.type === 'submit');
    verifica('pulsante di invio: stile e icona', bottoneInvio.fill === '#ffffff' && bottoneInvio.icon === 'download');
  }
  await b.tasto('t', 3); await quieto(300);
  verifica('Ctrl+Alt+T apre il tema', await b.js('!!document.querySelector("dialog[open] .imp-tema")'));
  await b.tasto('Escape'); await quieto(200);
  await scegliBlocco(separatore);
  await b.tasto('/', 2); await quieto(300);
  verifica('Ctrl+/ apre la libreria', await b.js('!!document.querySelector("dialog[open] .tessera")'));
  await b.tasto('Escape'); await quieto(200);
  await scegliBlocco(separatore);
  await b.tasto('k', 2); await quieto(300);
  verifica('Ctrl+K va alla ricerca delle lezioni', await b.js('document.activeElement.classList.contains("imp-cerca")'));
  await clic(q('.imp-scorciatoie'));
  verifica('finestra delle scorciatoie', await b.js('!!document.querySelector("dialog[open].dialogo-scorciatoie")'));
  await b.tasto('Escape'); await quieto(200);

  // --- anteprima con modifiche non salvate ---
  const suDisco = readFileSync(`${CORSI}/${cid}/corso/course.json`);
  verifica('ci sono modifiche non salvate', (await modifiche()) > 0, `${await modifiche()}`);
  await b.tasto('p', 3); await quieto(5000); // Ctrl+Alt+P
  const url = await b.js(`${q('.imp-schermo iframe')}?.src`);
  verifica('Ctrl+Alt+P apre l\'anteprima in un iframe sandbox', url && (await b.js(`${q('.imp-schermo iframe')}.getAttribute('sandbox') === 'allow-scripts allow-popups'`)));
  const inProva = await (await fetch(new URL('scormcraft/course.json', url))).json();
  verifica('l\'anteprima ha le modifiche non salvate', inProva.metadata.title[inProva.metadata.language] === 'Titolo di prova parita' && inProva.theme.colors.primary === '#8a1c4a');
  verifica('il corso su disco non è stato toccato', sha(suDisco) === sha(readFileSync(`${CORSI}/${cid}/corso/course.json`)));
  await shot('06-anteprima-computer');
  await clic(q('[data-dispositivo="smartphone"]')); await quieto(1500);
  verifica('anteprima smartphone', await b.js(`${q('.imp-schermo iframe')}.getBoundingClientRect().width <= 402`));
  await shot('07-anteprima-smartphone');
  await clic(q('#imp-libera')); await quieto(4000);
  verifica('navigazione libera segnalata', await b.js(`!${q('.imp-libera-avviso')}.hidden`));
  const libero = await (await fetch(new URL('scormcraft/course.json', await b.js(`${q('.imp-schermo iframe')}.src`)))).json();
  verifica('navigazione libera solo nell\'anteprima', libero.navigation.mode === 'free' && (await corso()).navigation.mode === 'locked');
  await clic(q('[data-dispositivo="computer"]'));
  await clic(q('.segmento[data-modo="modifica"]'));
  await scegliBlocco(domanda.id);
  await clic(q('.segmento[data-modo="anteprima"]')); await quieto(500);
  await clic(q('[data-partenza="pagina"]')); await quieto(5000);
  verifica('da questa pagina', (await (await fetch(await b.js(`${q('.imp-schermo iframe')}.src`))).text()).match(new RegExp(`"cmi.core.lesson_location": ?"${domanda.id}"`)) !== null);
  await shot('08-anteprima-da-questa-pagina');
  await clic(q('.segmento[data-modo="modifica"]'));

  // --- salva, riapri, esporta ---
  const daSalvare = await corso();
  await salva();
  await apri(cid);
  c = await corso();
  verifica('riaperto: il corso è quello salvato', J(c) === J(daSalvare));
  const quante = lezioni(c).length;
  await clic(q('.imp-nuova-lezione')); await quieto(900);
  await salva();
  await clic(q('.imp-esporta'));
  await attendi('!!document.querySelector("dialog[open] .imp-togli-vuote")');
  verifica('prima di esportare avvisa delle pagine vuote', await b.js('document.querySelector("dialog[open]").textContent.includes("lezione 2, pagina 1") && !document.querySelector("#imp-scarica")'));
  await shot('14-pagine-vuote');
  await clic(q('.imp-togli-vuote'));
  await attendi('!!document.querySelector("#imp-scarica")', 120000);
  verifica('toglie le pagine vuote e poi esporta', lezioni(await corso()).length === quante, `${quante} -> ${lezioni(await corso()).length}`);
  const zip = `${CORSI}/${cid}/esporta/${await b.js('document.querySelector("#imp-scarica").getAttribute("download")')}`;
  await b.tasto('Escape');
  const esportato = corsoZip(zip);

  // --- il player applica davvero le impostazioni ---
  let base = await player(cid);
  const anteprimaJson = await (await fetch(new URL('scormcraft/course.json', base))).json();
  const scarti = differenze(anteprimaJson, esportato);
  // il core, esportando, aggiunge o toglie solo i valori predefiniti: dove ci sono tutti e due, sono uguali
  verifica('anteprima ed esportazione hanno gli stessi valori', scarti.every(([, x, y]) => x === undefined || y === undefined), J(scarti.slice(0, 6).map(([dove, x, y]) => [dove, typeof x, typeof y])));
  const nelloZip = vociZip(zip), indice = await (await fetch(base)).text();
  const js = [...indice.matchAll(/\.\/(assets\/[\w.-]+\.(?:js|wasm))/g)].map((m) => m[1]);
  const uguali = await Promise.all(js.map(async (n) => nelloZip[n] === sha(Buffer.from(await (await fetch(new URL(n, base))).arrayBuffer()))));
  verifica('anteprima ed esportazione usano gli stessi file del player', js.length > 1 && uguali.every(Boolean), `${js.length} file`);
  verifica('player: titolo del corso', await b.js('document.querySelector(".scormcraft-title").textContent.includes("Titolo di prova parita")'));
  verifica('player: navigazione bloccata nel menu', (await conta('.scormcraft-outline-item.locked')) > 5, `${await conta('.scormcraft-outline-item.locked')}`);
  verifica('player: pagina fuori dal menu', !(await b.js(`document.querySelector('.scormcraft-outline').textContent.includes(${J('Pagina nascosta di prova')})`)));
  verifica('player: pagina col nome nuovo nel menu', await b.js('document.querySelector(".scormcraft-outline").textContent.includes("Pagina della domanda")'));

  await player(cid, pTitolo);
  verifica('player: grandezza del titolo', (await b.js(`[...document.querySelectorAll('.scormcraft-stage .scormcraft-block-text > div')].some((x) => getComputedStyle(x).fontSize === '32px')`)));
  verifica('player: carattere dei titoli', (await b.js(`[...document.querySelectorAll('.scormcraft-stage .scormcraft-block-text, .scormcraft-stage .scormcraft-block-text *')].some((x) => getComputedStyle(x).fontFamily.includes('Georgia'))`)));
  await player(cid);
  verifica('player: «Indietro» sulla prima pagina si vede spento', (await b.js('document.querySelector(".scormcraft-back")?.getAttribute("aria-disabled") ')) === 'true');
  const qui = () => b.js('document.querySelector("[data-slide-id]").dataset.slideId');
  const primaPagina = await qui();
  await clic('document.querySelector(".scormcraft-next")'); await quieto(1200);
  const secondaPagina = await qui();
  await clic('document.querySelector(".scormcraft-back")'); await quieto(1200);
  verifica('player: indietro non ammesso', secondaPagina !== primaPagina && (await qui()) === secondaPagina, J([primaPagina !== secondaPagina]));

  await player(cid, vuota.id);
  const misure = await b.js(`(()=>{const s=document.querySelector('.scormcraft-stage').getBoundingClientRect(), e=document.querySelector('.scormcraft-stage .scormcraft-block-image'), r=e.getBoundingClientRect(), i=e.querySelector('img')??e;
    return { w: r.width/s.width*1280, x: (r.x-s.x)/s.width*1280, fit: getComputedStyle(i).objectFit, alt: i.getAttribute('alt'), ombra: [e, i, ...e.querySelectorAll('*')].some((n) => getComputedStyle(n).boxShadow !== 'none' || getComputedStyle(n).filter !== 'none'), raggio: [e, i].some((n) => getComputedStyle(n).borderRadius.startsWith('24')),
      separatore: [...document.querySelectorAll('.scormcraft-stage .scormcraft-block-shape, .scormcraft-stage [class*=scormcraft-block-shape]')].map((n) => getComputedStyle(n).opacity) }})()`);
  verifica('player: dimensione, allineamento e ritaglio dell\'immagine', Math.abs(misure.w - 360) < 3 && Math.abs(misure.x - 80) < 3 && misure.fit === 'cover', J(misure));
  verifica('player: testo alternativo', misure.alt === 'Descrizione di prova', J(misure.alt));
  verifica('player: angoli e ombra delle immagini dal tema', misure.raggio && misure.ombra, J([misure.raggio, misure.ombra]));
  verifica('player: separatore diventato spazio', misure.separatore.includes('0'), J(misure.separatore));

  await player(cid, pIT);
  verifica('player: immagine dall\'altro lato', await b.js(`(()=>{const i=document.querySelector('.scormcraft-stage img'), t=[...document.querySelectorAll('.scormcraft-stage .scormcraft-block-text')].at(-1);return (i.getBoundingClientRect().x > t.getBoundingClientRect().x) === ${!eraDestra}})()`));
  await player(cid, pAvviso);
  verifica('player: colore dell\'avviso', await b.js(`[...document.querySelectorAll('.scormcraft-stage *')].some((x) => getComputedStyle(x).borderTopColor === '${rgb(c.theme.colors.error)}' && getComputedStyle(x).borderTopWidth !== '0px')`));
  if (elenco) { await player(cid, pElenco); verifica('player: elenco numerato', (await conta('.scormcraft-stage ol li')) > 0); }
  await player(cid, paginaSchede.id);
  const nascosta = slide(c, paginaSchede.id).layers[0];
  const corpoVoce = giro(nascosta.blocks).filter((x) => x.type === 'text').at(-1).content[c.metadata.language].replace(/<[^>]+>/g, '');
  verifica('player: la prima voce parte chiusa', !(await b.js(`document.querySelector('.scormcraft-stage').innerText.includes(${J(corpoVoce)})`)));
  await shot('09-player-schede');

  await player(cid, carte.id);
  const visibile = () => b.js(`document.querySelector('.scormcraft-stage').innerText.includes('Retro 1')`);
  const coperta = await visibile();
  await clic(`[...document.querySelectorAll('.scormcraft-stage button')].find((x) => x.textContent.includes('Gira carta 1'))`); await quieto(800);
  verifica('player: la carta si gira', !coperta && (await visibile()));
  if (conInvio) {
    await player(cid, conInvio.id);
    const invio = await b.js(`(()=>{const x=[...document.querySelectorAll('.scormcraft-stage button')].at(-1), giro=[x, x.parentElement, x.closest('.scormcraft-block')].filter(Boolean).map((e)=>getComputedStyle(e));
      return { icona: !!x.querySelector('svg'), sfondo: giro.map((s)=>s.backgroundColor), bordo: giro.map((s)=>s.borderTopWidth + ' ' + s.borderTopColor) }})()`);
    verifica('player: pulsante a contorno con icona', invio.icona && invio.sfondo.includes('rgb(255, 255, 255)') && invio.bordo.includes(`2px ${rgb('#8a1c4a')}`), J(invio));
    await shot('13-player-pulsante');
    await b.cmd('Emulation.setDeviceMetricsOverride', { width: 402, height: 856, deviceScaleFactor: 1, mobile: true });
    await player(cid, conInvio.id);
    const tel = await b.js(`(()=>{const s=getComputedStyle(document.querySelector('.scormcraft-question-footer button'));return [s.backgroundColor, s.borderTopWidth, s.borderTopColor]})()`);
    verifica('telefono: il pulsante della domanda tiene lo stile', tel[0] === 'rgb(255, 255, 255)' && tel[1] === '2px' && tel[2] === rgb('#8a1c4a'), J(tel));
    await b.cmd('Emulation.clearDeviceMetricsOverride');
  }

  await player(cid, domanda.id);
  verifica('player: sfondo della pagina', await b.js(`[...document.querySelectorAll('.scormcraft-stage, .scormcraft-stage *')].some((x) => getComputedStyle(x).backgroundColor === '${rgb('#fff3cd')}')`));
  verifica('player: colore principale sul pulsante Avanti o sul testo', await b.js(`[...document.querySelectorAll('.scormcraft-player *')].some((x) => [getComputedStyle(x).color, getComputedStyle(x).backgroundColor].includes('${rgb('#8a1c4a')}'))`));
  const giusta = slide(c, domanda.id).question.choices.findIndex((x) => x.correct);
  await clic(`document.querySelectorAll('.scormcraft-question label.scormcraft-choice input')[${giusta}]`);
  await clic('document.querySelector(".scormcraft-question-footer button, .scormcraft-submit")');
  await quieto(1500);
  verifica('player: commento alla risposta giusta', await b.js('document.body.innerText.includes("Commento giusto di prova")'));
  const lms = await b.js('window.__lms');
  verifica('player: i punti della domanda arrivano al registro', Number(lms['cmi.core.score.raw']) > 0, J(Object.fromEntries(Object.entries(lms).filter(([k]) => k !== 'cmi.suspend_data'))));
  await shot('10-player-domanda');

  // ============ F4: video, sottotitoli, tentativi, protezione ============
  const importato = await api('/api/importa?nome=f4', readFileSync(f4()));
  const id4 = importato.id;
  await apri(id4);
  c = await corso();
  const conVideo = lezioni(c).flatMap((l) => l.slides.map((s) => [l.id, s, blocchi(s).find((x) => x.type === 'video')])).find((x) => x[2]);
  const [lv, sv, video] = conVideo;
  await vaiLezione(lv);
  await scegliBlocco(video.id); await sezione('blocco');
  await clic(segmento('blocco', 'dimensione', 'Media')); await quieto(900);
  await clic(segmento('blocco', 'allinea', 'Destra')); await quieto(900);
  const aveva = blocco(await corso(), video.id).captions;
  if (aveva) { await clic(`[...document.querySelectorAll('.imp-pannello [data-p="sottotitoli"] button')].find((x) => x.textContent === 'Togli i sottotitoli')`); await quieto(900); }
  verifica('video: sottotitoli tolti', blocco(await corso(), video.id).captions === undefined);
  await file(q('.imp-pannello .imp-vtt'), VTT);
  c = await corso();
  const v2 = blocco(c, video.id);
  verifica('video: dimensione, allineamento, sottotitoli nuovi', v2.size.width <= 641 && v2.position.x + v2.size.width === 1200 && /sostituito-.*\.vtt/.test(J(v2.captions)), J([v2.size, v2.position.x, Object.keys(v2.captions ?? {})]));
  const dove = () => b.js(`document.querySelector('[data-slide-id]').dataset.slideId`);
  async function avantiPassa(nav, guardia) {
    await apri(id4);
    await sezione('corso');
    if (nav) await scegli(pp('corso', 'navigazione', 'select'), nav);
    if (guardia) await scegli(pp('corso', 'video', 'select'), guardia);
    if (await modifiche()) await salva();
    await player(id4, sv.id);
    await clic('document.querySelector(".scormcraft-next")'); await quieto(1200);
    return (await dove()) !== sv.id;
  }
  await salva();
  verifica('player: di partenza «Avanti» aspetta il video', !(await avantiPassa()));
  verifica('player: protezione «Nessuna» lascia passare', await avantiPassa(null, 'off'));
  verifica('player: riaccesa la protezione, aspetta di nuovo', !(await avantiPassa(null, 'always')));
  verifica('player: navigazione libera lascia passare', await avantiPassa('free'));
  verifica('player: tornando bloccata, aspetta di nuovo', !(await avantiPassa('linear')));
  await apri(id4);
  await vaiLezione(lv);
  await sezione('corso');
  await scegli(pp('corso', 'video', 'select'), 'always');
  await clic(interruttore('corso', 'indice')); await quieto();
  await scegli(pp('corso', 'lingua', 'select'), 'en');
  c = await corso();
  verifica('corso F4: protezione video, navigazione, menu, lingua', c.navigation.videoGuard === 'always' && c.navigation.mode === 'linear' && c.navigation.showMenu === false && c.metadata.language === 'en');
  await shot('11-f4-video');
  await salva();
  await apri(id4);
  verifica('F4 riaperto com\'era salvato', J(await corso()) === J(c));
  await clic(q('.imp-esporta'));
  await attendi('!!document.querySelector("#imp-scarica")', 120000);
  const zip4 = `${CORSI}/${id4}/esporta/${await b.js('document.querySelector("#imp-scarica").getAttribute("download")')}`;
  base = await player(id4, sv.id);
  verifica('F4: anteprima ed esportazione hanno gli stessi valori', differenze(await (await fetch(new URL('scormcraft/course.json', base))).json(), corsoZip(zip4)).every(([, x, y]) => x === undefined || y === undefined));
  verifica('player: menu assente', (await conta('.scormcraft-outline')) === 0 && (await conta('.scormcraft-top [aria-label="Menu"]')) === 0);
  verifica('player: lingua inglese', await b.js('document.querySelector(".scormcraft-next").textContent.includes("Next")'));
  verifica('player: sottotitoli nel video', await b.js('[...document.querySelectorAll(".scormcraft-stage track")].some((t) => t.src.includes("sostituito-"))'));
  // l'anteprima è in sandbox (origine "null"): la traccia deve anche caricarsi, non solo esserci
  await b.js('document.querySelectorAll(".scormcraft-stage track").forEach((t) => { t.track.mode = "showing"; })');
  await quieto(1500);
  verifica('player in sandbox: i sottotitoli si caricano', await b.js('[...document.querySelectorAll(".scormcraft-stage track")].some((t) => t.track.cues?.length > 0)'),
    J(await b.js('[...document.querySelectorAll(".scormcraft-stage track")].map((t) => [t.readyState, t.track.cues?.length ?? null])')));
  const posto = await b.js(`(()=>{const s=document.querySelector('.scormcraft-stage').getBoundingClientRect(), r=document.querySelector('.scormcraft-stage .scormcraft-block-video').getBoundingClientRect();return [r.width/s.width*1280,(r.right-s.x)/s.width*1280]})()`);
  verifica('player: dimensione e allineamento del video', Math.abs(posto[0] - v2.size.width) < 3 && Math.abs(posto[1] - 1200) < 3, J(posto));
  await clic('document.querySelector(".scormcraft-next")'); await quieto(1200);
  verifica('player: protezione video, «Avanti» non passa', (await b.js(`document.querySelector('[data-slide-id]').dataset.slideId`)) === sv.id);
  await shot('12-player-video');

  // ============ corso sintetico, senza blocchi alla navigazione: tentativi, punteggio minimo, completamento ============
  const sint = `${D}sintetico.zip`;
  python('import sys; sys.path.insert(0, sys.argv[1]); import test_ponte; open(sys.argv[2], "wb").write(test_ponte.pacchetto())', `${SPIKE}ponte`, sint);
  const id5 = (await api('/api/importa?nome=sintetico', readFileSync(sint))).id;
  async function rispondiMale(punteggio) {
    await apri(id5);
    await sezione('corso');
    await scriviIn(pp('corso', 'punteggio'), punteggio);
    await scriviIn(pp('corso', 'tentativi'), punteggio === '50' ? '1' : '0');
    if (punteggio === '50') {
      await scegli(pp('corso', 'completamento', 'select'), 'viste');
      await scriviIn(pp('corso', 'percentuale'), '1');
    }
    await salva();
    const s = slides((await api(`/api/corsi/${id5}`)).corso).find((x) => x.type === 'quiz');
    await player(id5, s.id);
    await clic(`document.querySelectorAll('.scormcraft-stage input, .scormcraft-question input')[${s.question.choices.findIndex((x) => !x.correct)}]`);
    await clic('[...document.querySelectorAll(".scormcraft-player button")].find((x) => x.textContent.trim() === "Invia")'); await quieto(1500);
    return b.js('window.__lms["cmi.core.lesson_status"]');
  }
  const alto = await rispondiMale('50');
  // finiti i tentativi il player scopre la risposta giusta; con 0 (illimitati) non la scopre
  const scoperta = () => b.js('document.querySelectorAll(".scormcraft-stage input, .scormcraft-question input")[0].parentElement.classList.contains("right")');
  const conUno = await scoperta();
  const zero = await rispondiMale('0');
  verifica('player: un solo tentativo', conUno && !(await scoperta()), J([conUno]));
  verifica('player: punteggio minimo e completamento decidono l\'esito', alto === 'failed' && zero === 'passed', J([alto, zero]));

  // una pagina piena non si spezza: il blocco entra lì e la pagina scorre anche nel player
  const sc5 = await api(`/api/corsi/${id5}`);
  const piena = lezioni(sc5.corso)[0].slides.find((x) => x.type === 'content' && !x.layers?.length && !x.backgroundStack && x.blocks[0]?.layout === 'column');
  const aggiunte = Array.from({ length: 6 }, (_, i) => ({ op: 'inserisci', pagina: piena.id, dopo: piena.id, tipo: 'avviso', seme: `semescorri${i}` }));
  const scritto = await api(`/api/corsi/${id5}/modifiche`, J({ revisione: sc5.revisione, modifiche: aggiunte }));
  await player(id5, piena.id);
  const scorre = await b.js(`(()=>{const e=[...document.querySelectorAll('.scormcraft-stage *')].find((x)=>x.scrollHeight>x.clientHeight+20&&/auto|scroll/.test(getComputedStyle(x).overflowY));if(!e)return null;e.scrollTop=e.scrollHeight;return e.scrollTop>0})()`);
  verifica('player: la pagina piena scorre e resta una', scorre === true && slides(scritto.corso).length === slides(sc5.corso).length, J([scorre, slides(sc5.corso).length, slides(scritto.corso).length]));
  verifica('player: la barra di scorrimento non copre i riquadri', await b.js(`(()=>{const e=[...document.querySelectorAll('.scormcraft-stage *')].find((x)=>x.scrollHeight>x.clientHeight+20&&/auto|scroll/.test(getComputedStyle(x).overflowY));const libero=e.getBoundingClientRect().left+e.clientWidth*e.getBoundingClientRect().width/e.offsetWidth;return [...e.querySelectorAll('.scormcraft-block')].every((x)=>x.getBoundingClientRect().right<=libero+1)})()`));
  await shot('15-pagina-che-scorre');

  const errori = b.log.filter((x) => /ECCEZIONE|^error/.test(x));
  verifica('nessun errore in console', errori.length === 0, errori.slice(0, 3).join(' | ').slice(0, 600));
} catch (e) {
  await shot('errore');
  verifica('prova interrotta', false, e.message.slice(0, 500));
} finally {
  console.log(`eventi sintetici (colore, trascinamento, menu a tendina non pilotabili): ${sintetici}`);
  await b.chiudi();
  await server.spegni();
}
process.exitCode = riepilogo().ko ? 1 : 0;
