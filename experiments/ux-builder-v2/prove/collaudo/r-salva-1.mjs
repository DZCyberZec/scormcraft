// Salvataggio locale: autosave, ripristino, indicatore, finestra (Ricomincia + Annulla), esporta, apri copia (valido, corrotto, ostile).
import { writeFileSync, readFileSync, readdirSync, mkdirSync, rmSync } from 'node:fs';
import { avvia, attesa, verifica, riepilogo, URL_APP, SCRATCH } from './r-salva-cdp.mjs';
const b = await avvia();
const bar = () => b.js(`(()=>{const e=document.querySelector('.salvataggio');return e?{testo:e.textContent.trim(),stato:e.dataset.stato,nome:e.getAttribute('aria-label'),titolo:e.title}:null})()`);
const msg = () => b.js(`document.querySelector('.avvisi')?.textContent.trim()`);
const chiave = () => b.js(`localStorage.getItem('scormcraft-ux-v2:corso:v1')`);
const testoBlocco = () => b.js(`JSON.stringify(__builder.stato().blocchi.map(x=>x.testo))`);
try {
  await b.vai(URL_APP);
  let s = await bar();
  verifica('indicatore presente e a riposo', s?.stato === 'idle', s);
  verifica('nessun salvataggio prima di una modifica', (await chiave()) === null);
  verifica('beforeunload NON blocca senza modifiche', await b.js(`(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented})()`) === false);

  // scrivo davvero in un paragrafo con clic + testo
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(200);
  await b.clicSel('.blocco [contenteditable]'); await b.scrivi('Ciao mondo');
  await attesa(120);
  s = await bar(); verifica('subito dopo la modifica: "Non ancora salvato"', s.stato === 'pendente' && /Non ancora salvato/.test(s.testo), s);
  await attesa(700);
  s = await bar(); verifica('dopo 500 ms: "Salvato alle HH:MM"', s.stato === 'salvato' && /^Salvato alle \d\d:\d\d$/.test(s.testo), s);
  const k = await chiave(); verifica('localStorage contiene il testo digitato', !!k && k.includes('Ciao mondo'), k?.length);
  await b.shot('r-salva-01-salvato.png');

  // ricarico: ripristino + messaggio
  await b.vai(URL_APP, 1200);
  verifica('dopo il ricaricamento il testo c\'e', (await testoBlocco()).includes('Ciao mondo'), await testoBlocco());
  verifica('messaggio di ripristino', (await msg()).includes('Ho ripristinato il tuo lavoro salvato in questo browser'), await msg());
  s = await bar(); verifica('indicatore dopo ripristino = salvato (non sporco)', s.stato === 'salvato', s);
  const k2 = await chiave(); await attesa(900);
  verifica('il ripristino non riscrive lo stesso stato', (await chiave()) === k2);
  await b.shot('r-salva-02-ripristinato.png');

  // finestra
  await b.clicSel('.salvataggio'); await attesa(200);
  verifica('finestra Salvataggio aperta con dichiarazione "non server / non SCORM"', await b.js(`(()=>{const d=document.querySelector('dialog[open]');return !!d&&/Non è un salvataggio su un server e non è un pacchetto SCORM/.test(d.textContent)})()`));
  verifica('stato nella finestra', await b.js(`/Salvato in questo browser alle \\d\\d:\\d\\d/.test(document.querySelector('.salva-stato').textContent)`));
  await b.shot('r-salva-03-finestra.png');

  // Ricomincia: conferma non bloccante, fuoco su Annulla
  await b.clicSel('dialog button', 'Ricomincia da capo'); await attesa(150);
  verifica('conferma visibile, fuoco su "Annulla" (non su Si)', await b.js(`!document.querySelector('.salva-conferma').hidden && document.activeElement.textContent==='Annulla'`));
  await b.shot('r-salva-04-conferma.png');
  await b.clicSel('.salva-conferma button', 'Annulla'); await attesa(150);
  verifica('Annulla nella conferma: nasconde e riporta il fuoco a "Ricomincia da capo"', await b.js(`document.querySelector('.salva-conferma').hidden && document.activeElement.textContent==='Ricomincia da capo'`));
  verifica('testo ancora presente', (await testoBlocco()).includes('Ciao mondo'));
  await b.clicSel('dialog button', 'Ricomincia da capo'); await attesa(100);
  await b.clicSel('.salva-conferma button', 'Sì, ricomincia'); await attesa(300);
  verifica('dopo "Si": finestra chiusa, corso vuoto, messaggio con Annulla', await b.js(`!document.querySelector('dialog[open]') && __builder.stato().blocchi.length===0 && !!document.querySelector('.avvisi button.btn')`), await msg());
  await b.shot('r-salva-05-ricominciato.png');
  await b.clicSel('.avvisi button', 'Annulla'); await attesa(300);
  verifica('"Annulla" rimette il lavoro di prima', (await testoBlocco()).includes('Ciao mondo'), await testoBlocco());
  // annulla dopo una modifica: rifiutato, non perde il lavoro nuovo
  await b.clicSel('.salvataggio'); await b.clicSel('dialog button', 'Ricomincia da capo'); await b.clicSel('.salva-conferma button', 'Sì, ricomincia'); await attesa(200);
  await b.js(`__builder.bu.inserisciBlocco('titolo')`); await attesa(100);
  verifica('Annulla dopo altre modifiche: il messaggio si chiude da solo e il lavoro nuovo resta', await b.js(`!document.querySelector('.avvisi button.btn') && __builder.stato().blocchi.length===1`));
  await attesa(700);

  // esporta
  const dl = SCRATCH + 'download'; rmSync(dl, { recursive: true, force: true }); mkdirSync(dl, { recursive: true });
  await b.cmd('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
  await b.js(`__builder.bu.rinominaCorso('Sicurezza è già qui')`); await attesa(100);
  await b.clicSel('.salvataggio'); await b.clicSel('dialog button', 'Esporta copia'); await attesa(1200);
  const files = readdirSync(dl);
  verifica('file scaricato con nome da titolo+data', files.length === 1 && /^sicurezza-e-gia-qui-\d{4}-\d\d-\d\d\.json$/.test(files[0]), files);
  const esportato = JSON.parse(readFileSync(`${dl}/${files[0]}`, 'utf8'));
  verifica('contenuto = esporta() del nucleo', esportato.versione === 2 && esportato.corso.titolo === 'Sicurezza è già qui' && !!esportato.tema);
  verifica('messaggio di conferma download nella finestra', await b.js(`/Ho scaricato/.test(document.querySelector('.salva-esito').textContent)`));
  await b.shot('r-salva-06-esportato.png');

  // apri copia: valida (titolo cambiato), corrotta, ostile
  const prova = (nome, contenuto) => { writeFileSync(`${SCRATCH}${nome}`, contenuto); return `${SCRATCH}${nome}`; };
  const apri = async (path) => { const { root } = (await b.cmd('DOM.getDocument', { depth: 1 })).result; const n = (await b.cmd('DOM.querySelector', { nodeId: root.nodeId, selector: 'dialog[open] input[type=file]' })).result.nodeId; await b.cmd('DOM.setFileInputFiles', { files: [path], nodeId: n }); await attesa(500); };
  const titolo = () => b.js(`__builder.bu.leggi().contenuti.titolo`);
  const stessa = (x) => b.js(`JSON.stringify(__builder.bu.esporta())`).then((j) => j === x);
  const valida = structuredClone(esportato); valida.corso.titolo = 'Corso aperto da file';
  const rifai = async () => { await b.js(`document.querySelector('dialog[open]')?.close()`); await b.clicSel('.salvataggio'); };

  const fotoPrima = await b.js(`JSON.stringify(__builder.bu.esporta())`);
  await apri(prova('corrotto.json', '{"versione":2,"corso":{"id":'));
  verifica('file corrotto: errore chiaro, stato invariato, finestra aperta', /Non ho aperto il file: non è un file JSON valido/.test(await b.js(`document.querySelector('.salva-esito').textContent`)) && (await stessa(fotoPrima)) && await b.js(`!!document.querySelector('dialog[open]')`));
  await b.shot('r-salva-07-file-corrotto.png');
  await apri(prova('ostile.json', JSON.stringify({ versione: 2, corso: { id: 'k', titolo: 'Ostile', capitoli: [{ id: 'c', titolo: 'C', lezioni: [{ id: 'l', titolo: 'L', blocchi: [{ id: 'b', tipo: 'paragrafo', testo: 'x', voci: 'xx', javascript: 'alert(1)' }] }] }] } }).replace('"versione"', '"__proto__":{"polluted":1},"versione"')));
  verifica('file ostile (campi non dichiarati/__proto__): stato invariato o importato pulito, nessun inquinamento', (await b.js(`({}).polluted===undefined && Object.prototype.polluted===undefined`)) && (await b.js(`JSON.stringify(__builder.bu.esporta()).includes('"voci":"xx"')`)) === false, await b.js(`document.querySelector('.salva-esito')?.textContent`));
  await apri(prova('vuoto.json', ''));
  verifica('file vuoto: errore', /vuoto/.test(await b.js(`document.querySelector('.salva-esito')?.textContent ?? ''`)), await b.js(`document.querySelector('.salva-esito')?.textContent`));
  await apri(prova('array.json', '[1,2,3]'));
  verifica('file che non e un corso (array): errore', /non contiene un corso/.test(await b.js(`document.querySelector('.salva-esito')?.textContent ?? ''`)));
  await apri(prova('grande.json', 'x'.repeat(8_100_000)));
  verifica('file troppo grande: errore', /troppo grande/.test(await b.js(`document.querySelector('.salva-esito')?.textContent ?? ''`)));
  if (!(await b.js(`!!document.querySelector('dialog[open]')`))) await b.clicSel('.salvataggio');
  await apri(prova('valida.json', JSON.stringify(valida)));
  verifica('copia valida: aperta, finestra chiusa, messaggio con Annulla', (await titolo()) === 'Corso aperto da file' && await b.js(`!document.querySelector('dialog[open]') && /Ho aperto la copia/.test(document.querySelector('.avvisi').textContent)`), await msg());
  await b.shot('r-salva-08-copia-aperta.png');
  await b.clicSel('.avvisi button', 'Annulla'); await attesa(200);
  verifica('Annulla rimette il corso di prima', (await titolo()) === 'Sicurezza è già qui', await titolo());
  await attesa(700);
  verifica('autosave aggiornato dopo apertura/annulla', (await chiave()).includes('Sicurezza è già qui'));
  verifica('console senza eccezioni', b.log.length === 0, b.log);
} catch (e) { verifica('script senza errori', false, e.stack); }
riepilogo(); b.chiudi();
