// Aggiornamento fedele, nel browser, su un pacchetto inventato: ciò che i test del ponte non vedono (la pagina).
//   node builder-import/prove/fedele.mjs
import { mkdtempSync, rmSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { avvia, attesa, verifica, riepilogo } from '../../ux-builder-v2/prove/collaudo/cdp.mjs';

const QUI = fileURLToPath(new URL('../ponte/', import.meta.url));
const tmp = mkdtempSync(`${tmpdir()}/fedele-`);
execFileSync('python3', ['-c', `import sys; sys.path.insert(0, sys.argv[1]); import test_fedele as t
d = t.corso(); v = d["course"]["lessons"][0]["items"][0]["items"][0]
v["heading"] = '<h2 style="position:fixed;top:0;left:0;width:100%;height:100%">Titolo</h2>'
v["paragraph"] = '<p id="prova">Una frase</p>'
t.crea_pacchetto(t.Path(sys.argv[2]), d)`, QUI, `${tmp}/c.zip`]);
const ponte = spawn('python3', ['-I', `${QUI}ponte.py`, '--porta', '4655'], { env: { ...process.env, CORSI_DIR: `${tmp}/corsi` }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((r) => ponte.stdout.once('data', r));
const b = await avvia({ url: 'http://127.0.0.1:4655/app/fedele.html' });
try {
  const meta = await b.js(`fetch('/api/rise/importa?nome=c.zip',{method:'POST',body:new Blob([Uint8Array.from(atob('${execFileSync('base64', ['-i', `${tmp}/c.zip`]).toString().replace(/\s/g, '')}'),c=>c.charCodeAt(0))])}).then(r=>r.json())`);
  await b.vai('http://127.0.0.1:4655/app/fedele.html');
  await b.js(`(()=>{const s=document.getElementById('corsi');s.value='${meta.id}';s.dispatchEvent(new Event('change'))})()`);
  await attesa(600);
  // le conferme si registrano e rispondono come deciso dalla prova
  await b.js(`window.__c=[];window.__ok=true;window.confirm=(t)=>{__c.push(t);return __ok}`);
  const campo = (etichetta) => `[...document.querySelectorAll('.f-campo')].find(x=>x.querySelector('.f-testo')?.getAttribute('aria-label')===${JSON.stringify(etichetta)})`;
  const scrivi = async (etichetta, html) => b.js(`(()=>{const e=${campo(etichetta)}.querySelector('.f-testo');e.innerHTML=${JSON.stringify(html)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  const testo = (etichetta) => b.js(`${campo(etichetta)}.querySelector('.f-testo').textContent`);
  const premi = async (id) => { await b.js(`document.getElementById('${id}').click()`); await attesa(600); };

  verifica('uno stile del corso non copre la barra', await b.js(`(()=>{const r=document.getElementById('salva').getBoundingClientRect();return document.elementFromPoint(r.x+5,r.y+5)?.closest('header')!==null})()`));

  await scrivi('Risposta 1', 'Prima versione'); await premi('salva');
  await b.js(`${campo('Risposta 1')}.querySelector('button').click()`);
  await scrivi('Risposta 1', 'Seconda versione'); await premi('salva');
  verifica('riscritto dopo «Rimetti come in origine»: resta il testo nuovo', await testo('Risposta 1') === 'Seconda versione', await testo('Risposta 1'));

  await scrivi('Risposta 2', 'Bozza'); await b.js(`__ok=false`); await premi('annulla');
  verifica('«Annulla modifiche» chiede conferma', await testo('Risposta 2') === 'Bozza' && await b.js(`__c.length`) === 1);
  await b.js(`__ok=true`); await premi('annulla');

  await b.js(`__c.length=0;__ok=false;(()=>{const r=document.querySelectorAll('input[type=radio]')[1];r.click()})()`); await premi('salva');
  verifica('corretta cambiata senza commenti: chiede e non salva', await b.js(`__c.length`) === 1 && await b.js(`document.getElementById('salva').disabled`) === false);
  await b.js(`__ok=true`); await premi('salva');
  verifica('confermato: salva', await b.js(`document.getElementById('salva').disabled`) === true);

  // «Rimetti» sulla corretta e poi un altro clic: si salva ciò che si vede
  const radio = () => b.js(`JSON.stringify([...document.querySelectorAll('input[type=radio]')].map(x=>x.checked))`);
  await b.js(`[...document.querySelectorAll('.f-nome')].find(x=>x.textContent.includes('Risposta corretta')).querySelector('button').click()`);
  await b.js(`document.querySelectorAll('input[type=radio]')[0].click();document.querySelectorAll('input[type=radio]')[1].click()`);
  const visto = await radio(); await premi('salva');
  verifica('corretta dopo «Rimetti»: salvato ciò che si vede', await radio() === visto, visto);

  await scrivi('Testo', 'Una <b>frase</b>'); await premi('salva');
  verifica('grassetto nuovo salvato come <strong>', await b.js(`${campo('Testo')}.querySelector('.f-testo').innerHTML.includes('<strong>frase</strong>')`));

  await premi('anteprima');
  verifica('un id del corso non rompe l\'anteprima', await b.js(`document.querySelector('dialog').open && document.getElementById('errore').hidden`));
  await b.js(`document.querySelector('dialog').close()`);

  await scrivi('Risposta 1', ''); await premi('salva');
  verifica('campo rifiutato: messaggio e campo evidenziato', await b.js(`!document.getElementById('errore').hidden && !!${campo('Risposta 1')}.classList.contains('f-sbagliato')`));
  verifica('nessuna eccezione nella pagina', !b.log.some((l) => l.startsWith('ECCEZIONE')), b.log.join(' | ').slice(0, 300));
} finally {
  b.chiudi(); ponte.kill(); rmSync(tmp, { recursive: true, force: true });
}
process.exit(riepilogo().ko ? 1 : 0);
