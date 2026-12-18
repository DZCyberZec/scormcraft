// Player reale del pacchetto esportato (C.zip di reale.mjs) dentro l'LMS finto, a desktop e telefono.
//   node player.mjs <lms-finto.html>     (experiments/schema-lezione/harness/lms-finto.html del ramo spike/schema-lezione)
// Si percorre tutto il corso: i video si portano in fondo e l'orologio della pagina si sposta avanti della loro durata
// (la protezione video conta il tempo), nessun'altra scorciatoia.
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { avvia, attesa, verifica, riepilogo } from '../../ux-builder-v2/prove/collaudo/cdp.mjs';
import { LOCALE, scatta, python, corsoZip, differenze, blocchi, apriParti } from './comune.mjs';
import { servi } from './statico.mjs';

const harness = process.argv[2];
if (!harness) throw new Error('uso: node player.mjs <lms-finto.html>');
const SERVE = `${LOCALE}serve`;
rmSync(SERVE, { recursive: true, force: true });
mkdirSync(`${SERVE}/pkgs/C`, { recursive: true });
python('import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])', `${LOCALE}C.zip`, `${SERVE}/pkgs/C`);
copyFileSync(harness, `${SERVE}/lms-finto.html`);

const prima = corsoZip(`${LOCALE}A.zip`), dopo = corsoZip(`${LOCALE}C.zip`);
const slides = dopo.scenes.flatMap((s) => s.slides);
const primoQuiz = slides.findIndex((s) => s.type === 'quiz');
const giuste = (s) => s.question.choices.filter((c) => c.correct).map((c) => c.text.it);
const vecchie = giuste(prima.scenes.flatMap((s) => s.slides)[primoQuiz]);
const modificata = differenze(prima, dopo).find(([p]) => p.endsWith('/content/it'))[0].split('/');
// La scena 0 è la presentazione: l'indice della pagina conta anche le scene precedenti.
const [iVoce, iLayer] = [dopo.scenes.slice(0, Number(modificata[2])).flatMap((s) => s.slides).length + Number(modificata[4]), Number(modificata[6])];
const vociSlide = slides[iVoce];

const server = await servi(SERVE, 4630);
const b = await avvia({});
await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: 'const D = Date.now.bind(Date); Date.now = () => D() + (window.top.__salto || 0);' }); // la protezione video conta su Date.now
const D = 'document.getElementById("sco").contentDocument';

async function attendi(espr, ms = 20000) {
  for (const fine = Date.now() + ms; Date.now() < fine; await attesa(150)) { try { if (await b.js(espr)) return true; } catch { /* non pronto */ } }
  return false;
}
const lms = (chiave) => b.js(`window.__calls.filter(c=>c[0]==='LMSSetValue'&&c[1]===${JSON.stringify(chiave)}).map(c=>c[2]).at(-1) ?? null`);
// L'elemento visibile e non coperto con quel testo (pulsanti, risposte) dentro il player.
const trova = (testo) => `[...${D}.querySelectorAll('.scormcraft-player *')].filter(e=>e.textContent.trim()===${JSON.stringify(testo.trim())}).filter(e=>{const r=e.getBoundingClientRect(); if(!r.width||!r.height) return false; const s=e.ownerDocument.defaultView.getComputedStyle(e); if(s.visibility==='hidden') return false; e.scrollIntoView({block:'nearest'}); const q=e.getBoundingClientRect(); const h=${D}.elementFromPoint(q.x+q.width/2,q.y+q.height/2); return h&&(e.contains(h)||h.contains(e))}).at(-1)`;
async function premi(testo) {
  if (!(await attendi(`!!(${trova(testo)})`)) && (await scatta(b, 'player-errore'), true)) throw new Error(`non cliccabile un elemento atteso (${testo === 'Avanti' || testo === 'Invia' ? testo : 'testo del corso'})`);
  await attesa(250);
  const [x, y] = await b.js(`(()=>{const r=(${trova(testo)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await b.clic(x, y);
  await attesa(250);
}
const avantiBloccato = () => b.js(`(()=>{const e=${D}.querySelector('button[aria-label="Diapositiva successiva"]');return !e||e.disabled||e.getAttribute('aria-disabled')==='true'})()`);

async function video() {
  if (!(await attendi(`[...${D}.querySelectorAll('.scormcraft-viewport video')].some(v=>v.duration>0)`))) throw new Error('video senza durata');
  const durata = await b.js(`(()=>{const v=[...${D}.querySelectorAll('.scormcraft-viewport video')].find(v=>v.duration>0); v.muted=true; return v.duration})()`);
  await attesa(1200);
  const bloccato = await avantiBloccato();
  await b.js(`window.__salto=(window.__salto||0)+${Math.ceil(durata * 1000) + 5000}`);
  await b.js(`(async()=>{const v=[...${D}.querySelectorAll('.scormcraft-viewport video')].find(v=>v.duration>0); v.currentTime=v.duration-0.3; await v.play()})()`);
  await attendi(`[...${D}.querySelectorAll('.scormcraft-viewport video')].some(v=>v.ended)`);
  return bloccato;
}

async function percorri(nome, w, h, risposteAlPrimo) {
  await b.dim(w, h);
  await b.cmd('Page.navigate', { url: 'about:blank' });
  await b.cmd('Page.navigate', { url: 'http://127.0.0.1:4630/lms-finto.html?pkg=pkgs/C' });
  const esito = { punti: [], videoBloccati: 0, video: 0 };
  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    if (!(await attendi(`window.__calls.some(c=>c[1]==='cmi.core.lesson_location') && window.__calls.filter(c=>c[1]==='cmi.core.lesson_location').at(-1)[2]===${JSON.stringify(s.id)}`))) throw new Error(`${nome}: non arrivo alla pagina ${i + 1}`);
    await attesa(400);
    if (blocchi(s).some((x) => x.type === 'video')) { esito.video++; if (await video()) esito.videoBloccati++; }
    if (i === iVoce) {
      const layer = vociSlide.layers[iLayer];
      // La fisarmonica scrive il titolo intero; le schede lo tagliano a 28 caratteri.
      const corto = layer.name.length <= 28 ? layer.name : `${[...layer.name].slice(0, 27).join('').trimEnd()}…`;
      await premi((await attendi(`!!(${trova(layer.name)})`, 3000)) ? layer.name : corto);
      esito.voceVisibile = await attendi(`[...${D}.querySelectorAll('.scormcraft-viewport p')].some(p=>p.textContent.endsWith(' Testo corretto.') && p.getBoundingClientRect().height>0)`);
      await b.js(`[...${D}.querySelectorAll('.scormcraft-viewport p')].find(p=>p.textContent.endsWith(' Testo corretto.') && p.getBoundingClientRect().height>0)?.scrollIntoView({block:'center'})`);
      await attesa(300);
      await scatta(b, `player-${nome}-voce`);
    }
    await apriParti(s, premi);
    if (s.type === 'quiz') {
      for (const t of i === primoQuiz ? risposteAlPrimo : giuste(s)) await premi(t);
      await premi('Invia');
      await attesa(800);
      esito.punti.push(Number(await lms('cmi.core.score.raw')));
      if (i === primoQuiz) await scatta(b, `player-${nome}-quiz`);
      if (await attendi(`!!(${trova('Continua')})`, 3000)) await premi('Continua'); // la finestra con l'esito della risposta
      await attesa(500);
      if ((await lms('cmi.core.lesson_location')) === s.id && (await avantiBloccato())) { esito.fermoA = i + 1; break; }
    }
    // «Continua» dell'esito può già aver portato alla pagina dopo.
    if (i < slides.length - 1 && (await lms('cmi.core.lesson_location')) === s.id) {
      if (!(await attendi(`!(()=>{const e=${D}.querySelector('button[aria-label="Diapositiva successiva"]');return !e||e.disabled||e.getAttribute('aria-disabled')==='true'})()`))) throw new Error(`${nome}: Avanti bloccato a pagina ${i + 1}`);
      await premi('Avanti');
    }
  }
  await attesa(1000);
  Object.assign(esito, { punteggio: Number(await lms('cmi.core.score.raw')), stato: await lms('cmi.core.lesson_status') });
  return esito;
}

for (const [nome, w, h] of [['desktop', 1440, 900], ['telefono', 390, 844]]) {
  const vecchia = await percorri(`${nome}-vecchia`, w, h, vecchie);
  verifica(`${nome}: la risposta vecchia non dà punti e ferma il corsista`, vecchia.punteggio === 0 && vecchia.fermoA === primoQuiz + 1, vecchia);
  const nuova = await percorri(`${nome}-nuova`, w, h, giuste(slides[primoQuiz]));
  verifica(`${nome}: la voce corretta si vede`, nuova.voceVisibile === true);
  verifica(`${nome}: la nuova risposta dà punti, a fine corso punteggio pieno e corso superato`, nuova.punti[0] > 0 && nuova.punteggio === 100 && ['passed', 'completed'].includes(nuova.stato), nuova);
  verifica(`${nome}: Avanti bloccato finché il video non è visto`, nuova.video > 0 && nuova.videoBloccati === nuova.video, `${nuova.videoBloccati}/${nuova.video}`);
}
const errori = b.log.filter((r) => /^(error|ECCEZIONE)/.test(r));
verifica('nessun errore in console', errori.length === 0, errori.slice(0, 3));
const r = riepilogo();
b.chiudi();
server.close();
process.exit(r.ko ? 1 : 0);
