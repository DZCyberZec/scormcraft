// Salvataggio locale: ?demo e ?senzasalvataggio non leggono ne scrivono; barra a 1100 e 700 px.
import { avvia, attesa, verifica, riepilogo, URL_APP } from './r-salva-cdp.mjs';
const b = await avvia();
const chiave = () => b.js(`localStorage.getItem('scormcraft-ux-v2:corso:v1')`);
try {
  await b.vai(URL_APP); await b.js(`__builder.bu.inserisciBlocco('titolo')`); await attesa(900);
  verifica('lavoro vero salvato', !!(await chiave()));
  const k = await chiave();
  for (const q of ['?demo', '?senzasalvataggio']) {
    await b.vai(URL_APP + q, 1200);
    await b.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(900);
    verifica(`${q}: non ripristina (corso diverso dal salvato) e non sovrascrive`, (await chiave()) === k && !(await b.js(`document.querySelector('.avvisi')?.textContent.includes('ripristinato')`)));
    verifica(`${q}: indicatore onesto`, await b.js(`document.querySelector('.salvataggio').dataset.stato`) === 'spento');
  }
  await b.shot('r-salva-14-demo.png');
  for (const w of [1100, 700]) { await b.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: 700, deviceScaleFactor: 1, mobile: false }); await b.vai(URL_APP, 1000); await b.shot(`r-salva-15-${w}.png`);
    verifica(`${w}px: nessuno scorrimento orizzontale`, await b.js(`document.documentElement.scrollWidth<=innerWidth`)); }
} catch (e) { verifica('script senza errori', false, e.stack); }
riepilogo(); b.chiudi();
