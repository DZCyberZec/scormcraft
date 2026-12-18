// Percorso solo da tastiera sul corso importato (fixture sintetica, serve ffmpeg): importa, trova la lezione, apri la
// domanda, correggi la risposta, salva, anteprima, esporta. Tasti veri (CDP), a 1366x768 e con zoom al 200%.
//   node tastiera.mjs            TASTIERA_PORTA (4673), CDP_PORT, CDP_PROFILO
// A ogni Tab controlla nome accessibile (albero di accessibilità di Chrome) e fuoco visibile.
// Non è un uso reale: la finestra nativa di scelta file non si guida (il file si assegna al campo col fuoco), il player
// nell'iframe non si percorre, e Safari e VoiceOver non sono provati.
import { mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { avvia, attesa, verifica, riepilogo } from '../../ux-builder-v2/prove/collaudo/cdp.mjs';
import { SPIKE, ponte } from './comune.mjs';

const D = mkdtempSync(`${tmpdir()}/tastiera-`);
execFileSync('python3', ['-I', `${SPIKE}fixtures/rise_demo.py`, `${D}/demo.zip`]);
const server = await ponte(Number(process.env.TASTIERA_PORTA ?? 4673), `${D}/corsi`);
const b = await avvia({ url: 'about:blank', w: 1366, h: 768 });
const J = JSON.stringify;
const META = 4, ALT = 1, SHIFT = 8;
async function attendi(espr, ms = 30000) {
  for (const fine = Date.now() + ms; Date.now() < fine; await attesa(150)) { try { if (await b.js(espr)) return true; } catch { /* non pronto */ } }
  throw new Error(`attesa scaduta: ${espr}`);
}
const attivo = (sel) => b.js(`!!document.activeElement?.matches(${J(sel)})`);
const corso = () => b.js('window.__importato.stato().corso');

// Che cosa ha il fuoco: nome che sentirebbe un lettore di schermo, se il fuoco si vede e se l'elemento è a schermo.
async function fuoco() {
  const r = await b.cmd('Runtime.evaluate', { expression: 'document.activeElement' });
  const albero = await b.cmd('Accessibility.getPartialAXTree', { objectId: r.result.result.objectId, fetchRelatives: false });
  const nodo = albero.result.nodes[0];
  const vista = await b.js(`(()=>{const e=document.activeElement;if(!e||e===document.body)return {chi:'body'};
    const s=getComputedStyle(e), r=e.getBoundingClientRect();
    const x=Math.min(Math.max(r.x+r.width/2,0),innerWidth-1), y=Math.min(Math.max(r.y+Math.min(r.height/2,12),0),innerHeight-1), sopra=document.elementFromPoint(x,y);
    return {chi:(e.tagName+'.'+String(e.className)).slice(0,60), segno:(s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0)||s.boxShadow!=='none'||e.tagName==='IFRAME',
      aSchermo:r.width>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth, coperto:!!sopra&&sopra!==e&&!e.contains(sopra)&&!sopra.contains(e)}})()`);
  return { ...vista, nome: nodo?.name?.value ?? '', ruolo: nodo?.role?.value ?? '' };
}
const difetti = new Map();
let tab = 0;
// Tab (o Maiusc+Tab) finché il fuoco è su `sel`; ogni fermata viene controllata.
async function tabFino(sel, { indietro = false, max = 250 } = {}) {
  for (let i = 0; i < max; i++) {
    if (await attivo(sel)) return fuoco();
    await b.tasto('Tab', indietro ? SHIFT : 0); tab++;
    const f = await fuoco();
    if (f.chi === 'body') continue;
    const guai = [!f.nome.trim() && 'senza nome', !f.segno && 'fuoco non visibile', !f.aSchermo && 'fuori schermo'].filter(Boolean);
    if (guai.length) difetti.set(`${f.chi} ${guai.join(', ')}`, f.nome);
  }
  throw new Error(`col tasto Tab non si arriva a ${sel}`);
}

async function percorso(zoom) {
  const dove = zoom === 1 ? '1366x768' : 'zoom 200%';
  const ok = (nome, cond, extra = '') => verifica(`${dove}: ${nome}`, cond, extra);
  tab = 0; difetti.clear();
  await b.dim(1366, 768, zoom);
  await b.cmd('Page.navigate', { url: `${server.base}/app/index.html` });
  await attendi('!!document.querySelector("button.imp-apri")'); await attesa(500);

  // --- importa ---
  await tabFino('button.imp-apri');
  await b.tasto('Enter'); await attesa(400);
  ok('«Importa corso» si apre con Invio e il fuoco va al campo del file', await attivo('dialog[open] #imp-file'), J(await fuoco()));
  await b.tasto('Escape'); await attesa(400);
  ok('Esc chiude e il fuoco torna al pulsante', await attivo('button.imp-apri'), J(await fuoco()));
  await b.tasto('Enter'); await attesa(400);
  const campo = await b.cmd('Runtime.evaluate', { expression: 'document.activeElement' });
  await b.cmd('DOM.setFileInputFiles', { files: [`${D}/demo.zip`], objectId: campo.result.result.objectId });
  await attendi('!!window.__importato?.stato().corso && !!document.querySelector(".imp-blocco, .imp-presentazione")', 120000); await attesa(600);

  // --- trova la lezione ---
  const c = await corso();
  const lezioni = c.scenes.filter((s) => !s.id.startsWith('presentation-'));
  const domanda = lezioni[0].slides.find((s) => s.type === 'quiz');
  const voce = `.lezione-voce[data-lezione="${lezioni[0].id}"]`;
  // Sugli schermi stretti l'indice si chiude: lo si riapre dal suo pulsante.
  const apriIndice = async () => {
    if (await b.js(`(()=>{const r=document.querySelector(${J(voce)})?.getBoundingClientRect();return !!r&&r.width>0&&r.right>0&&r.left<innerWidth&&document.querySelector(${J(voce)}).checkVisibility({visibilityProperty:true})})()`)) return;
    await tabFino('[aria-label="Indice del corso"]', { indietro: true });
    await b.tasto('Enter'); await attesa(500);
  };
  await apriIndice();
  await tabFino(voce);
  await tabFino(`${voce} + button`);
  await b.tasto('Enter'); await attesa(300);
  ok('menu della lezione: si apre con Invio, fuoco su una voce con nome', await attivo('.menu [role^="menuitem"], .menu button') && (await fuoco()).nome !== '', J(await fuoco()));
  const prima = (await fuoco()).nome;
  await b.tasto('ArrowDown');
  ok('menu della lezione: le frecce cambiano voce', (await fuoco()).nome !== prima);
  await b.tasto('Escape'); await attesa(300);
  ok('menu della lezione: Esc chiude e il fuoco torna al pulsante', await attivo(`${voce} + button`), J(await fuoco()));
  await b.tasto('Enter'); await attesa(300);
  await b.tasto('Enter'); await attesa(500); // la prima voce: «Rinomina»
  const campoNome = await fuoco();
  ok('menu della lezione: Invio sceglie la voce e il fuoco va su un campo con nome', campoNome.chi !== 'body' && campoNome.nome !== '' && !(await attivo(`${voce} + button`)), J(campoNome));
  await b.tasto('Escape'); await attesa(400);
  ok('annullata la rinomina il fuoco resta nella pagina', (await fuoco()).chi !== 'body', J(await fuoco()));
  await apriIndice();
  await tabFino(voce);
  await b.tasto('Enter'); await attesa(600);
  ok('Invio sulla lezione porta il fuoco sul primo testo della lezione', await attivo('.foglio [contenteditable]'), J(await fuoco()));

  // --- apri la domanda e correggi la risposta ---
  const risposte = `.imp-pagina[data-pagina="${domanda.id}"] .b-quiz .radio`;
  const giuste = async () => (await corso()).scenes.flatMap((s) => s.slides).find((s) => s.id === domanda.id).question.choices.map((x) => Boolean(x.correct));
  const era = await giuste(), nuova = era.indexOf(false);
  await tabFino(risposte);
  // gruppo radio: un solo arresto di Tab, poi le frecce
  const indice = () => b.js(`[...document.querySelectorAll(${J(risposte)})].indexOf(document.activeElement)`);
  for (let i = 0; i < era.length && (await indice()) !== nuova; i++) await b.tasto('ArrowDown');
  await b.tasto(' '); await attesa(300);
  ok('la risposta corretta si cambia da tastiera', (await giuste())[nuova] === true, J([nuova, await giuste(), await fuoco()]));

  // --- alternativa al trascinamento: Alt+frecce sul blocco scelto ---
  const ordine = () => b.js(`[...document.querySelectorAll('.imp-blocco')].map((x)=>x.dataset.unita).join()`);
  const scorciatoie = await b.js(`(()=>{document.querySelector('.imp-scorciatoie').click();const t=document.querySelector('dialog[open]')?.textContent??'';document.querySelector('dialog[open]')?.close();return t})()`);
  await attesa(300);
  const spostabile = await b.js(`[...document.querySelectorAll('.imp-pagina')].map((p)=>[...p.querySelectorAll('.imp-blocco')]).find((x)=>x.length>1)?.[0]?.dataset.unita ?? ''`);
  // i blocchi non sono arresti di Tab: basta il fuoco su un loro campo o comando
  await tabFino(`.imp-blocco[data-unita="${spostabile}"] *`, { indietro: true });
  const o0 = await ordine();
  await b.tasto('ArrowDown', ALT); await attesa(2500);
  if ((await b.js('!!document.querySelector("dialog[open] .imp-salva-continua")'))) { await tabFino('.imp-salva-continua'); await b.tasto('Enter'); await attesa(3000); }
  ok('un blocco si sposta senza trascinare (Alt+freccia), come dicono le scorciatoie', (await ordine()) !== o0 && /Alt/.test(scorciatoie), J([(await ordine()) !== o0]));

  // --- salva ---
  await tabFino('button.imp-salva', { indietro: true });
  await b.tasto('Enter');
  await attendi('window.__importato.stato().modifiche.length === 0 && document.querySelector(".imp-salvato").textContent === "Salvato"');
  ok('«Salva» da tastiera', true);

  // --- anteprima ---
  await tabFino('.segmento[data-modo="modifica"]', { indietro: true });
  await b.tasto('ArrowRight'); await attesa(300);
  await attendi('!!document.querySelector(".imp-schermo iframe")', 60000); await attesa(1500);
  ok('«Anteprima» si apre da tastiera e il player si carica', await b.js('!document.querySelector(".imp-prova").hidden'));
  await tabFino('.imp-schermo iframe');
  ok('col tasto Tab si entra nel player', await attivo('iframe'));

  // --- esporta (si torna alla barra con Maiusc+Tab) ---
  await b.tasto('Tab', SHIFT);
  await tabFino('button.imp-esporta', { indietro: true });
  await b.tasto('Enter');
  await attendi('!!document.querySelector("dialog[open] #imp-scarica, dialog[open] .imp-esporta-scelte")', 120000); await attesa(300);
  ok('«Esporta»: il fuoco va sul file da scaricare, che ha un nome', await attivo('#imp-scarica') && /Scarica/.test((await fuoco()).nome), J(await fuoco()));
  await b.tasto('Escape'); await attesa(400);
  ok('chiusa la finestra, il fuoco torna a «Esporta»', await attivo('button.imp-esporta'), J(await fuoco()));

  ok(`ogni fermata di Tab ha un nome e si vede (${tab} pressioni)`, difetti.size === 0, J([...difetti].slice(0, 12)));
  ok('la pagina non scorre in orizzontale', await b.js('document.documentElement.scrollWidth <= innerWidth + 1'));
}

try {
  for (const zoom of [1, 2]) {
    try { await percorso(zoom); } catch (e) { verifica(`zoom ${zoom}: percorso interrotto`, false, `${e.message.slice(0, 200)} fuoco=${J(await fuoco())}`); }
    await b.tasto('Escape');
  }
  const errori = b.log.filter((x) => x.startsWith('ECCEZIONE') || x.startsWith('error'));
  verifica('nessuna eccezione in console', errori.length === 0, errori.slice(0, 3).join(' | '));
} finally {
  riepilogo();
  b.chiudi();
  await server.spegni();
}
