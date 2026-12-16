// Schermate "dopo" della rifinitura (pagina vuota, quiz con menu "..." aperto, quiz con fuoco da tastiera) a 1366x768 e 1440x900.
// Chrome headless via CDP, eventi REALI (clic, tasti, testo digitato). Preparazione: nessuna via __builder; tutto con clic e tasti veri.
// Uso (server no-store dalla cartella ux-builder-v2): BASE_URL=http://127.0.0.1:4198/app/index.html CDP_PORT=9399 node prove/prima-dopo/scatta.mjs [1366x768] [1440x900]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.env.CDP_PORT ??= '9399';
process.env.CDP_PROFILO ??= '/private/tmp/claude-501/s/594878210744/scratchpad/pv/profilo-pd';
const URL_APP = process.env.BASE_URL ?? 'http://127.0.0.1:4198/app/index.html';
const { avvia, attesa } = await import('../collaudo/cdp.mjs');
const OUT = fileURLToPath(new URL('.', import.meta.url));
const misure = process.argv.slice(2).length ? process.argv.slice(2) : ['1366x768', '1440x900'];
const b = await avvia({ w: 1440, h: 900 });
const foto = async (nome, mis) => { const r = await b.cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${OUT}${nome}-${mis}.png`, Buffer.from(r.result.data, 'base64')); console.log('foto', `${nome}-${mis}.png`); };
const trig = (i) => `.b-quiz-voci > .riga-voce:nth-child(${i}) .azioni`;

for (const mis of misure) {
  const [w, h] = mis.split('x').map(Number);
  await attesa(900); await b.dim(w, h); await b.vai(URL_APP, 1000); // si aspetta il salvataggio: niente avviso di uscita
  // 1) pagina vuota al primo accesso
  await foto('pagina-vuota-dopo', mis);
  // 2) quiz da zero: libreria con clic veri, testi digitati veri
  await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="quiz"]'); await attesa(400);
  await b.digita('Dove va posizionato il bordo superiore dello schermo?');
  const testi = ['Il bordo superiore dello schermo', 'Sopra la testa', 'Sotto il petto'];
  for (let i = 0; i < 3; i++) { await b.clicSel(`.b-quiz-voci > .riga-voce:nth-child(${i + 1}) .campo-testo`); await b.digita(testi[i]); }
  await b.clicSel('button[aria-label="Proprietà del blocco"]'); await attesa(300); // come nella schermata "prima": pannello Proprieta aperto
  await b.clicSel(`.b-quiz-voci > .riga-voce:nth-child(1) .campo-testo`);
  // 3) una risposta selezionata (la prima, corretta) e menu "..." aperto sulla seconda
  await b.clicSel(trig(2)); await attesa(250);
  await foto('quiz-dopo-menu-aperto', mis);
  await b.tasto('Escape'); await attesa(200);
  // 4) variante: fuoco da tastiera (Tab dal testo della seconda risposta al suo "...")
  await b.clicSel(`.b-quiz-voci > .riga-voce:nth-child(2) .campo-testo`); await b.tasto('Tab'); await attesa(250);
  await foto('quiz-dopo-fuoco-tastiera', mis);
}
b.chiudi(); process.exit(0);
