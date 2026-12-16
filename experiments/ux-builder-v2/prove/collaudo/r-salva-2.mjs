// Salvataggio locale quando la memoria non funziona: quota piena, localStorage che lancia; beforeunload; viewport 341x192.
import { avvia, attesa, verifica, riepilogo, URL_APP } from './r-salva-cdp.mjs';
const b = await avvia();
const bar = () => b.js(`(()=>{const e=document.querySelector('.salvataggio');return {testo:e.textContent.trim(),stato:e.dataset.stato}})()`);
const msg = () => b.js(`document.querySelector('.avvisi')?.textContent.trim()`);
const prima = (src) => b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: src });
const beforeunload = () => b.js(`(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented})()`);
try {
  // 1) quota piena
  await prima(`Storage.prototype.setItem = function(){ throw new DOMException('piena','QuotaExceededError'); };`);
  await b.vai(URL_APP);
  await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(150);
  await b.clicSel('.blocco [contenteditable]'); await b.scrivi('Lavoro importante');
  await attesa(900);
  let s = await bar();
  verifica('quota piena: indicatore "Non salvato" (errore)', s.stato === 'errore' && /Non salvato/.test(s.testo), s);
  verifica('quota piena: messaggio d\'errore con il motivo', /Salvataggio non riuscito: lo spazio del browser è pieno/.test(await msg()), await msg());
  verifica('quota piena: beforeunload ATTIVO (modifiche non salvate)', await beforeunload() === true);
  await b.shot('r-salva-09-quota-piena.png');
  await b.clicSel('.salvataggio'); await attesa(150);
  verifica('quota piena: la finestra lo dice con la frase intera', await b.js(`/Salvataggio non riuscito: lo spazio del browser è pieno\\./.test(document.querySelector('.salva-stato').textContent)`));
  await b.shot('r-salva-10-quota-finestra.png');
  await b.js(`document.querySelector('dialog[open]').close()`);

  // 2) localStorage non accessibile (SecurityError)
  await prima(`Object.defineProperty(window,'localStorage',{get(){ throw new DOMException('negato','SecurityError'); }});`);
  await b.vai(URL_APP);
  s = await bar();
  verifica('localStorage bloccato: errore subito al caricamento', s.stato === 'errore', s);
  verifica('localStorage bloccato: messaggio chiaro', /Salvataggio non disponibile: il browser non permette di salvare qui/.test(await msg()), await msg());
  verifica('localStorage bloccato, nessuna modifica: beforeunload NON blocca (niente da perdere)', await beforeunload() === false);
  await b.js(`__builder.bu.inserisciBlocco('titolo')`); await attesa(900);
  verifica('localStorage bloccato, dopo una modifica: beforeunload attivo', await beforeunload() === true);
  await b.shot('r-salva-11-bloccato.png');
  verifica('nessuna eccezione non gestita', b.log.length === 0, b.log);

  // 3) beforeunload vero (dialogo del browser) con modifica non salvabile
  let dialogo = null; b.accettaDialoghi = false;
  b.eventi.length = 0;
  await b.js(`document.body.focus()`); await b.clic(700, 500); // gesto utente (serve al browser per mostrare l'avviso)
  const nav = b.cmd('Page.navigate', { url: URL_APP + '?x=1' });
  for (let i = 0; i < 20 && !dialogo; i++) { await attesa(100); dialogo = b.eventi.find((e) => e.method === 'Page.javascriptDialogOpening'); }
  verifica('avviso beforeunload del browser comparso con modifiche non salvate', dialogo?.params.type === 'beforeunload', dialogo?.params);
  if (dialogo) { await b.cmd('Page.handleJavaScriptDialog', { accept: false }); await nav; }

  // 4) schermo piccolo (400%): indicatore e finestra
  await b.cmd('Emulation.setDeviceMetricsOverride', { width: 341, height: 192, deviceScaleFactor: 1, mobile: false });
  await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: '' });
  await b.cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier: '1' }).catch(() => {});
  await b.shot('r-salva-12-341x192.png');
  await b.clicSel('.salvataggio').catch(() => {});
  await attesa(200);
  const dim = await b.js(`(()=>{const d=document.querySelector('dialog[open]');if(!d)return null;const c=d.querySelector('.salvataggio-corpo');return {dialogo:d.getBoundingClientRect().height,scorre:d.scrollHeight>d.clientHeight||c.scrollHeight>c.clientHeight,orizzontale:document.documentElement.scrollWidth>innerWidth}})()`);
  verifica('341x192: finestra usabile, contenuto scorrevole, nessuno scorrimento orizzontale', !!dim && dim.scorre && !dim.orizzontale, dim);
  await b.shot('r-salva-13-341x192-finestra.png');
} catch (e) { verifica('script senza errori', false, e.stack); }
riepilogo(); b.chiudi();
