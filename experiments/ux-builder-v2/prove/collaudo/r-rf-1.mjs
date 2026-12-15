// Revisione finale, punti 1 (salvataggio non ripristinabile), 2 (due schede) e 7 (annulla azzerato dichiarato): Chrome headless, eventi reali.
import { mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { nuova, attesa, verifica, riepilogo, URL_V2, CHIAVE, TENUTA } from './r-rf-util.mjs';
const SCRATCH = '/private/tmp/claude-501/s/594878210744/scratchpad/rc/';
const DOWN = SCRATCH + 'download/';
const b = await nuova({ w: 1280, h: 800 });
const msg = () => b.js(`document.querySelector('.avvisi')?.textContent.trim()`);
const bar = () => b.js(`(()=>{const e=document.querySelector('.salvataggio');return {stato:e.dataset.stato,testo:e.textContent.trim()}})()`);
const chiave = (k = CHIAVE) => b.js(`localStorage.getItem(${JSON.stringify(k)})`);
const ricarica = async (ms = 1200) => { await b.cmd('Page.navigate', { url: URL_V2 }); await attesa(ms); }; // senza svuotare la memoria
const busta = (copia, v = 1) => JSON.stringify({ formato: 'scormcraft-ux-v2-salvataggio', v, salvatoIl: 1700000000000, copia });
try {
  rmSync(DOWN, { recursive: true, force: true }); mkdirSync(DOWN, { recursive: true });
  await b.cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DOWN, eventsEnabled: false });

  // ---------- punto 1: i tre casi ----------
  const casi = [
    ['JSON rovinato', '{"formato":"scormcraft-ux-v2-salvataggio","v":1,"copia":{"versione":2,"cors'],
    ['versione piu recente', busta({ versione: 2, corso: {} }, 2)],
    ['corso non valido', busta({ versione: 2, corso: { chiave: 'estranea', capitoli: 'no' } })],
  ];
  let n = 0;
  for (const [nome, grezzo] of casi) {
    n++;
    await b.vai(URL_V2, 900);
    await b.js(`localStorage.setItem(${JSON.stringify(CHIAVE)}, ${JSON.stringify(grezzo)})`);
    await ricarica();
    const m = await msg();
    verifica(`[${nome}] messaggio: non ripristinato + copia tenuta + Scarica la copia`, /Non sono riuscito a ripristinare il lavoro salvato/.test(m) && /ne ho tenuto una copia, puoi scaricarla/.test(m) && /Scarica la copia/.test(m), m);
    verifica(`[${nome}] la copia grezza e sotto la chiave di quarantena, identica`, (await chiave(TENUTA)) === grezzo);
    await b.foto(`${n}-messaggio`);
    // la prima modifica: il salvataggio parte, ma la copia tenuta resta intatta
    await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(900);
    const nuovo = await chiave();
    verifica(`[${nome}] dopo la prima modifica il salvataggio e ripartito (stato valido)`, nuovo !== grezzo && nuovo?.includes('"v":1') && (await bar()).stato === 'salvato', await bar());
    verifica(`[${nome}] la copia tenuta e ancora quella di prima`, (await chiave(TENUTA)) === grezzo);
    // download del messaggio (il messaggio dura 20 s: lo ritrovo ricaricando di nuovo)
    await ricarica();
    verifica(`[${nome}] il corso ripristinato ora e valido (nessun messaggio di errore)`, /Ho ripristinato/.test(await msg()), await msg());
    await b.clicSel('.salvataggio'); await attesa(300);
    const dentro = await b.js(`[...document.querySelectorAll('dialog[open] button')].map(x=>x.textContent.trim())`);
    verifica(`[${nome}] la finestra Salvataggio ha "Scarica la copia"`, dentro.includes('Scarica la copia'), dentro);
    if (n === 1) await b.foto('1-finestra');
    rmSync(DOWN, { recursive: true, force: true }); mkdirSync(DOWN, { recursive: true });
    await b.clicTesto('dialog[open] button', 'Scarica la copia'); await attesa(800);
    const files = readdirSync(DOWN).filter((f) => !f.endsWith('.crdownload'));
    verifica(`[${nome}] il pulsante scarica un file .json con il testo grezzo`, files.length === 1 && /^corso-non-ripristinato-\d{4}-\d\d-\d\d\.json$/.test(files[0]) && readFileSync(DOWN + files[0], 'utf8') === grezzo, files);
    await b.tasto('Escape', 0, false); await attesa(200);
  }
  // Il pulsante del messaggio (non solo quello della finestra)
  await b.vai(URL_V2, 900);
  await b.js(`localStorage.setItem(${JSON.stringify(CHIAVE)}, '{rotto')`); await ricarica();
  rmSync(DOWN, { recursive: true, force: true }); mkdirSync(DOWN, { recursive: true });
  await b.clicTesto('.avvisi button', 'Scarica la copia'); await attesa(800);
  const f2 = readdirSync(DOWN).filter((f) => !f.endsWith('.crdownload'));
  verifica('il pulsante "Scarica la copia" del messaggio scarica il file', f2.length === 1 && readFileSync(DOWN + f2[0], 'utf8') === '{rotto', f2);
  // memoria piena: la copia non si puo tenere -> il salvataggio automatico resta fermo e il salvato non si tocca
  await b.vai(URL_V2, 900);
  await b.js(`localStorage.setItem(${JSON.stringify(CHIAVE)}, '{rotto')`);
  await b.js(`(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.endsWith('-non-ripristinato'))throw Object.assign(new Error('piena'),{name:'QuotaExceededError'});return o.call(this,k,v)};})()`);
  // la patch vale solo per questo documento: la ricarico dopo averla messa in un bootstrap
  const { result: boot } = await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(k).endsWith('-non-ripristinato'))throw Object.assign(new Error('piena'),{name:'QuotaExceededError'});return o.call(this,k,v)};})()` });
  await ricarica();
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(900);
  verifica('copia non tenibile: il salvataggio automatico resta fermo e il salvato non cambia', (await chiave()) === '{rotto' && (await bar()).stato === 'errore', await bar());
  verifica('copia non tenibile: il messaggio lo dice', /non riesco a tenerne una copia/.test(await b.js(`document.body.textContent`)));
  await b.foto('1-copia-non-tenibile');
  await b.cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier: boot.identifier });

  // ---------- punto 2: due schede ----------
  await b.vai(URL_V2, 900);
  await b.js(`__builder.bu.inserisciBlocco('avviso')`); await attesa(900); // A salva
  const B = await b.secondaScheda(URL_V2); await attesa(1200);
  verifica('B ha ripristinato il lavoro di A', (await B.js(`__builder.stato().blocchi.length`)) === 1);
  await B.js(`__builder.bu.inserisciBlocco('quiz')`); await attesa(1500); // B salva (evento storage verso A)
  const dopoB = await chiave();
  verifica('B ha salvato quiz', dopoB.includes('"quiz"') || dopoB.includes('quiz'));
  await attesa(300);
  let s = await bar(); const m2 = await msg();
  verifica('A: indicatore "Salvataggio fermo"', s.stato === 'errore' && /Salvataggio fermo/.test(s.testo), s);
  verifica('A: avviso non bloccante "modificato in un\'altra scheda" con Ricarica', /modificato in un'altra scheda/.test(m2) && /Ricarica/.test(m2), m2);
  verifica('A: nessun dialogo modale aperto (non bloccante)', (await b.js(`!document.querySelector('dialog[open]')`)));
  await b.foto('2-avviso-altra-scheda');
  await b.js(`__builder.bu.inserisciBlocco('separatore')`); await attesa(1200);
  verifica('A modifica ma NON scrive: in memoria resta il lavoro di B', (await chiave()) === dopoB && !(await chiave()).includes('separatore'));
  // beforeunload di A: avvisa ma non scrive
  verifica('A: beforeunload avvisa (modifiche non salvate) e non scrive', await b.js(`(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented})()`) && (await chiave()) === dopoB);
  // finestra: scelte esplicite
  await b.clicSel('.salvataggio'); await attesa(300);
  const dlg = await b.js(`(()=>{const d=document.querySelector('dialog[open]');return {btn:[...d.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>x.textContent.trim()),testo:d.querySelector('.salva-stato').textContent}})()`);
  verifica('finestra: Ricarica e "Continua qui e sovrascrivi" visibili', dlg.btn.includes('Ricarica') && dlg.btn.includes('Continua qui e sovrascrivi'), dlg);
  await b.foto('2-finestra-conflitto');
  await b.clicTesto('dialog[open] button', 'Continua qui e sovrascrivi'); await attesa(700);
  const ora = await chiave();
  verifica('Continua qui: A scrive il suo lavoro (separatore, senza quiz)', ora.includes('separatore') && !ora.includes('"quiz"'), ora.length);
  s = await bar(); verifica('A: di nuovo "Salvato alle"', s.stato === 'salvato', s);
  await attesa(500);
  verifica('B ora e quella ferma (evento storage di ritorno)', (await B.js(`document.querySelector('.salvataggio').dataset.stato`)) === 'errore' && /Salvataggio fermo/.test(await B.js(`document.querySelector('.salvataggio').textContent`)));
  // Ricarica da A dopo una nuova scrittura di B
  await B.js(`document.querySelector('.salvataggio').click()`); await attesa(300);
  await B.js(`[...document.querySelectorAll('dialog[open] button')].find(x=>x.textContent.trim()==='Continua qui e sovrascrivi').click()`); await attesa(300);
  await B.js(`__builder.bu.inserisciBlocco('video')`); await attesa(1500); // B scrive, A riceve
  verifica('A fermo di nuovo', (await bar()).stato === 'errore');
  await b.clicTesto('.avvisi button', 'Ricarica'); await attesa(1500);
  const blocchiA = await b.js(`JSON.stringify(__builder.stato().blocchi.map(x=>x.tipo))`);
  verifica('Ricarica: A mostra il lavoro di B (con il video)', blocchiA.includes('video'), blocchiA);
  verifica('A dopo la ricarica non e fermo', (await bar()).stato !== 'errore', await bar());
  await B.chiudi();

  // ---------- punto 7: annulla azzerato, dichiarato ----------
  await b.vai(URL_V2, 900);
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(300);
  await b.clicSel('.salvataggio'); await attesa(300);
  await b.clicTesto('dialog[open] button', 'Ricomincia da capo'); await attesa(200);
  const conf = await b.js(`document.querySelector('.salva-conferma:not([hidden]) p').textContent`);
  verifica('conferma di "Ricomincia": dice che si perdono i passi di annulla', /passi di annulla \(Ctrl\+Z\)/.test(conf), conf);
  verifica('la finestra dichiara anche Apri copia', /«Apri copia» e «Ricomincia da capo» sostituiscono il corso e azzerano i passi di annulla/.test(await b.js(`document.querySelector('dialog[open]').textContent`)));
  await b.foto('7-conferma');
  await b.clicTesto('.salva-conferma button', 'Sì, ricomincia'); await attesa(300);
  verifica('messaggio dopo Ricomincia: dichiara i passi persi', /passi di annulla \(Ctrl\+Z\) di prima non ci sono più/.test(await msg()), await msg());
  verifica('la cronologia e davvero azzerata (nulla da annullare)', await b.js(`!__builder.bu.leggi().cronologia.puoAnnullare`));
  // Apri copia con file vero
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(300);
  writeFileSync(SCRATCH + 'copia.json', await b.js(`JSON.stringify(__builder.bu.esporta())`));
  await b.clicSel('.salvataggio'); await attesa(300);
  const { result: doc } = await b.cmd('DOM.getDocument', { depth: 0 });
  const { result: q } = await b.cmd('DOM.querySelector', { nodeId: doc.root.nodeId, selector: 'dialog[open] input[type=file]' });
  await b.cmd('DOM.setFileInputFiles', { nodeId: q.nodeId, files: [SCRATCH + 'copia.json'] }); await attesa(600);
  verifica('messaggio dopo Apri copia: dichiara i passi persi', /Ho aperto la copia «copia\.json»\. I passi di annulla \(Ctrl\+Z\) di prima non ci sono più/.test(await msg()), await msg());
  await b.foto('7-apri-copia');
  console.log(b.log.filter((x) => /ECCEZIONE|error/i.test(x)));
} finally { b.chiudi(); }
const r = riepilogo(); process.exit(r.ko ? 1 : 0);
