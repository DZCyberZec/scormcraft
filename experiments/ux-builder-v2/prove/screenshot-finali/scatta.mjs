// Screenshot finali del prototipo. Chrome headless via CDP (libreria ../collaudo/cdp.mjs, sola lettura), eventi REALI di mouse e tastiera.
// Preparazione dichiarata: i blocchi si inseriscono con clic veri sulla libreria e il titolo e il primo paragrafo si scrivono con testo vero;
// i testi di schede, fisarmonica, flashcard e quiz, i 100 titoli dell'indice e il salvataggio del corso da 100 lezioni usano __builder (bu.*) solo per PREPARARE la scena.
// Scena 15 (salvataggio non ripristinabile): la memoria locale viene alterata da codice (busta con "v":2, cioe di un formato piu recente di quello che l editor legge) prima di ricaricare. Scena 16 (due schede): la seconda scheda e una vera scheda dello stesso Chrome
// che modifica il corso tramite __builder; l'avviso nella prima scheda arriva dall'evento `storage` vero.
// Uso (server con Cache-Control: no-store gia acceso su 4195, dalla cartella ux-builder-v2):
//   CDP_PORT=9371 CDP_PROFILO="$TMPDIR/profilo-sf" node prove/screenshot-finali/scatta.mjs [1440x900] [1366x768]
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.env.CDP_PORT ??= '9371';
process.env.CDP_PROFILO ??= '/private/tmp/claude-501/s/594878210744/scratchpad/profilo-sf';
const URL_APP = process.env.BASE_URL ?? 'http://127.0.0.1:4195/app/index.html';
const { avvia, attesa, inserisci, selezionaTutto } = await import('../collaudo/cdp.mjs');
const CHIAVE = 'scormcraft-ux-v2:corso:v1';
const OUT = fileURLToPath(new URL('.', import.meta.url));
const misure = process.argv.slice(2).length ? process.argv.slice(2) : ['1440x900', '1366x768'];

const b = await avvia({ w: 1440, h: 900 });
const foto = async (nome, mis) => { const r = await b.cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${OUT}${nome}-${mis}.png`, Buffer.from(r.result.data, 'base64')); console.log('foto', `${nome}-${mis}.png`); };
const bu = (e) => b.js(`JSON.stringify(__builder.bu.${e})`).then((x) => (x ? JSON.parse(x) : x));
const blocchi = () => b.js(`JSON.stringify(__builder.stato().blocchi)`).then(JSON.parse);
const idDi = async (tipo) => (await blocchi()).find((x) => x.tipo === tipo)?.id;
const clicBlocco = async (i) => { const c = await b.js(`(()=>{const u=document.querySelectorAll('.elenco-blocchi > .unita')[${i}];u.scrollIntoView({block:'center'});const r=u.querySelector('.blocco').getBoundingClientRect();return [Math.round(r.x+r.width-24),Math.round(r.y+8)]})()`); await attesa(250); const c2 = await b.js(`(()=>{const u=document.querySelectorAll('.elenco-blocchi > .unita')[${i}];const r=u.querySelector('.blocco').getBoundingClientRect();return [Math.round(r.x+r.width-24),Math.round(r.y+8)]})()`); await b.clic(c2[0], c2[1], 1, false); await attesa(300); };
const scorriInCima = () => b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`);

// Seconda scheda dello STESSO Chrome (stessa memoria locale): per avere l'evento `storage` vero nella prima.
async function secondaScheda(url) {
  const { result } = await b.cmd('Target.createTarget', { url });
  const lista = await (await fetch(`http://127.0.0.1:${process.env.CDP_PORT}/json`)).json();
  const pag = lista.find((t) => t.id === result.targetId);
  const ws = new WebSocket(pag.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const att = new Map();
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && att.has(d.id)) { att.get(d.id)(d); att.delete(d.id); } });
  const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; att.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cmd('Runtime.enable'); await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
  return {
    js: async (expr) => { const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'errore js'); return r.result.result.value; },
    chiudi: async () => { try { ws.close(); } catch {} await b.cmd('Target.closeTarget', { targetId: result.targetId }); },
  };
}

for (const mis of misure) {
  const [W, H] = mis.split('x').map(Number);
  console.log('=== ', mis);
  await b.dim(W, H, 1);
  await b.vai(URL_APP, 1300);
  // 01 pagina vuota, primo accesso
  await foto('01-pagina-vuota', mis);
  // 02 libreria aperta (clic vero su "Parti da zero")
  await b.clicSel('.porta.principale'); await attesa(500);
  await foto('02-libreria-blocchi', mis);
  // costruzione della lezione con clic veri
  await b.clicSel('dialog[open] .tessera[data-tipo="titolo"]'); await attesa(300);
  await b.scrivi('Lavorare bene al videoterminale'); await attesa(200);
  await inserisci(b, 'paragrafo', 0); await b.scrivi('Una postura corretta riduce la fatica e i dolori a collo e schiena. Bastano pochi accorgimenti, da applicare ogni giorno.'); await attesa(200);
  await inserisci(b, 'immagine', 1);
  await inserisci(b, 'video', 2);
  await inserisci(b, 'avviso', 3); await b.scrivi('Ogni due ore fai una pausa di almeno quindici minuti lontano dallo schermo.'); await attesa(200);
  await inserisci(b, 'schede', 4);
  await inserisci(b, 'fisarmonica', 5);
  await inserisci(b, 'flashcard', 6);
  await inserisci(b, 'quiz', 7);
  // testi di esempio per schede, fisarmonica, flashcard, quiz: preparazione via bu.*
  const [ids, ib] = [await blocchi(), 0];
  const voci = async (tipo, righe, campi) => { const id = await idDi(tipo); const v = await b.js(`JSON.stringify(__builder.bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.find(x=>x.id==='${id}').voci.map(x=>x.id))`).then(JSON.parse); for (let i = 0; i < v.length; i++) for (let k = 0; k < campi.length; k++) await b.js(`__builder.bu.modificaVoce('${id}','${v[i]}',${JSON.stringify(campi[k])},${JSON.stringify(righe[i][k])})`); return { id, v }; };
  await voci('schede', [['Schermo', 'Il bordo superiore all\'altezza degli occhi, a circa 60 cm.'], ['Sedia', 'Schiena appoggiata, piedi a terra, ginocchia a 90 gradi.'], ['Tastiera', 'Polsi dritti e avambracci appoggiati al piano.']], ['titolo', 'testo']);
  await voci('fisarmonica', [['Quando fare una pausa?', 'Ogni due ore di lavoro continuo, per almeno quindici minuti.'], ['Servono esercizi?', 'Sì: brevi esercizi di stretching di collo e spalle aiutano.'], ['Chi decide la postazione?', 'Il datore di lavoro la organizza, tu segnali ciò che non va.']], ['titolo', 'testo']);
  await voci('flashcard', [['Altezza dello schermo', 'Bordo superiore all\'altezza degli occhi'], ['Distanza dallo schermo', 'Circa 60 centimetri']], ['fronte', 'retro']);
  const q = await voci('quiz', [['Il bordo superiore dello schermo', ''], ['Sopra la testa', ''], ['Sotto il petto', '']], ['testo']);
  await bu(`modificaCampo('${q.id}','domanda','Dove va posizionato il bordo superiore dello schermo?')`);
  await bu(`modificaCampo('${q.id}','spiegazione','Così il collo resta in posizione neutra.')`);
  await attesa(500);
  // rinomina del corso e della lezione con doppio clic nell'indice e testo vero
  const rinomina = async (sel, nome) => { await b.clicSel(sel, 2, false); await attesa(300); await selezionaTutto(b); await b.scrivi(nome); await b.tasto('Enter', 0, false); await attesa(400); };
  await rinomina('.riga[aria-level="1"] .nav-voce', 'Sicurezza al videoterminale');
  await rinomina('.riga[aria-level="3"] .nav-voce', 'La postazione di lavoro');
  // 03 modifica di un quiz: blocco selezionato + pannello proprieta aperto
  const nb = (await blocchi()).length;
  await clicBlocco(nb - 1);
  await b.clicSel('button[aria-label="Proprietà del blocco"]'); await attesa(500);
  await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[${nb - 1}].scrollIntoView({block:'center'})`); await attesa(300);
  await foto('03-modifica-quiz', mis);
  // 04 modifica di una fisarmonica
  const posFis = (await blocchi()).findIndex((x) => x.tipo === 'fisarmonica');
  await clicBlocco(posFis); await attesa(300);
  await b.js(`document.querySelectorAll('.elenco-blocchi > .unita')[${posFis}].scrollIntoView({block:'center'})`); await attesa(300);
  await foto('04-modifica-fisarmonica', mis);
  // 05 pagina con contenuto e barra del blocco (pannello chiuso, paragrafo selezionato, in cima)
  await b.clicSel('button[aria-label="Proprietà del blocco"]'); await attesa(300);
  await scorriInCima(); await attesa(300);
  await clicBlocco(1); await attesa(300);
  await foto('05-pagina-con-barra-blocco', mis);
  // 06 barra di formattazione: doppio clic su una parola del paragrafo e grassetto con Ctrl+B
  const p = await b.js(`(()=>{const e=document.querySelectorAll('.elenco-blocchi > .unita')[1].querySelector('[contenteditable]');const r=e.getBoundingClientRect();return [Math.round(r.x+110),Math.round(r.y+14)]})()`);
  await b.clic(p[0], p[1], 2, false); await attesa(500);
  await foto('06-barra-formattazione', mis);
  await b.tasto('Escape', 0, false); await attesa(200);
  // 10 trascinamento con indicatore: la maniglia dell'immagine (3o blocco) fino a fra il titolo e il paragrafo
  await b.clic(Math.round(W * 0.21), Math.round(H * 0.7), 1, false); await attesa(200); // clic fuori dal testo: toglie la selezione della prova 06
  await scorriInCima(); await attesa(300);
  await clicBlocco(2); await attesa(200); await scorriInCima(); await attesa(300);
  const m = await b.js(`(()=>{const u=document.querySelectorAll('.elenco-blocchi > .unita');const q=u[2].querySelector('.maniglia').getBoundingClientRect();const t=u[1].getBoundingClientRect();return [Math.round(q.x+q.width/2),Math.round(q.y+q.height/2),Math.round(t.y-6)]})()`);
  await b.muovi(m[0], m[1]);
  await b.cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x: m[0], y: m[1], button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 14; k++) { await b.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: m[0] + 60, y: Math.round(m[1] + (m[2] - m[1]) * k / 14), button: 'left', buttons: 1 }); await attesa(30); }
  await attesa(300);
  await foto('10-trascinamento-indicatore', mis);
  await b.tasto('Escape', 0, false);
  await b.cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x: m[0] + 60, y: m[2], button: 'left', buttons: 0, clickCount: 1 }); await attesa(300);
  await b.js(`document.querySelector('[aria-label="Chiudi il messaggio"]')?.click()`); await attesa(300);
  // 11 anteprima smartphone
  await scorriInCima();
  await b.clicTesto('button', 'Anteprima'); await attesa(500);
  await b.clicTesto('button', 'Smartphone'); await attesa(700);
  await foto('11-anteprima-smartphone', mis);
  await b.clicTesto('button', 'Modifica'); await attesa(500);
  // 07 galleria modelli: lezione nuova vuota -> "Parti da un modello"
  await b.clicSel('[aria-label^="Nuova lezione in"]'); await attesa(600);
  await b.clicTesto('button', 'Parti da un modello'); await attesa(700);
  await foto('07-galleria-modelli', mis);
  await b.tasto('Escape', 0, false); await attesa(400);
  // torna alla prima lezione dall'indice
  await b.clicTesto('.riga', 'La postazione'); await attesa(500);
  await b.js(`document.querySelector('.tavolo-scroll').scrollTop=0`);
  // 08 pannello tema (clic vero su un colore pronto)
  await b.clicSel('button[title^="Tema del corso"]'); await attesa(600);
  await b.clicTesto('dialog[open] button, dialog[open] [role="radio"]', 'Terracotta').catch(() => {}); await attesa(500);
  await foto('08-pannello-tema', mis);
  await b.tasto('Escape', 0, false); await attesa(500);
  // 12 salvataggio ripristinato: attesa del salvataggio (500 ms), poi ricarico SENZA svuotare la memoria
  await attesa(1500);
  await b.cmd('Page.navigate', { url: URL_APP }); await attesa(1100);
  await foto('12-salvataggio-ripristinato', mis);
  await b.js(`document.querySelector('[aria-label="Chiudi il messaggio"]')?.click()`); await attesa(300);
  // 13 zoom 200% con contenuto e 14 cassetto dell'indice
  await b.dim(W, H, 2); await attesa(700);
  await foto('13-zoom-200-pagina', mis);
  await b.clicSel('.btn-indice'); await attesa(600);
  await foto('14-zoom-200-cassetto-indice', mis);
  await b.tasto('Escape', 0, false);
  await b.dim(W, H, 1); await attesa(500);
  await b.js(`document.querySelector('[aria-label="Chiudi il messaggio"]')?.click()`); await attesa(300);
  // 09 indice con 100 lezioni (preparazione: importa un corso generato dal nucleo)
  await b.js(`(async()=>{const {generaCorso}=await import('/core/demo-dati.js');const c=generaCorso(100,{blocchiPerLezione:3,lezioniPerCapitolo:10});__builder.bu.importa({versione:2,corso:c,tema:__builder.bu.leggi().tema});})()`); await attesa(800);
  await b.js(`(()=>{const s=document.querySelector('.indice [role="tree"]')||document.querySelector('.indice-scroll')||document.querySelector('.indice');const e=[...document.querySelectorAll('.indice *')].find(x=>x.scrollHeight>x.clientHeight+50&&getComputedStyle(x).overflowY!=='visible');if(e)e.scrollTop=e.scrollHeight*0.42})()`); await attesa(500);
  await foto('09-indice-100-lezioni', mis);

  // 15 salvataggio non ripristinabile: corso vero salvato, poi la busta in memoria viene portata a v:2 ("versione piu recente"); la ricarica tiene una copia e lo dice
  await b.vai(URL_APP, 1300);
  await b.clicSel('.porta.principale'); await attesa(500);
  await b.clicSel('dialog[open] .tessera[data-tipo="titolo"]'); await attesa(300);
  await b.scrivi('Lavorare bene al videoterminale'); await attesa(1200);
  await b.js(`(()=>{const k=${JSON.stringify(CHIAVE)};const o=JSON.parse(localStorage.getItem(k));o.v=2;localStorage.setItem(k,JSON.stringify(o))})()`);
  await b.cmd('Page.navigate', { url: URL_APP }); await attesa(1300);
  await foto('15-salvataggio-quarantena', mis);
  // 16 due schede: B (scheda vera) modifica e salva; A mostra l'avviso e smette di salvare
  await b.vai(URL_APP, 1300);
  await b.clicSel('.porta.principale'); await attesa(500);
  await b.clicSel('dialog[open] .tessera[data-tipo="titolo"]'); await attesa(300);
  await b.scrivi('Lavorare bene al videoterminale'); await attesa(1200);
  const B = await secondaScheda(URL_APP); await attesa(1200);
  await B.js(`__builder.bu.inserisciBlocco('paragrafo')`); await attesa(1200);
  await B.chiudi(); await b.cmd('Page.bringToFront'); await attesa(700);
  await foto('16-due-schede-avviso', mis);
}
console.log('errori pagina:', JSON.stringify(b.log.filter((l) => /ECCEZIONE|error/.test(l))));
b.chiudi(); process.exit(0);
