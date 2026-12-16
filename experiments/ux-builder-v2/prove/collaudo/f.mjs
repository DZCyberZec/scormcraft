import { avvia, URL_V2, attesa, blocchi, tipi, verifica, riepilogo } from './cdp.mjs';
const b = await avvia({ url: URL_V2 });
await b.clicSel('.vuoto-aggiungi'); await attesa(300); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await attesa(300); await b.scrivi('Testo che non voglio perdere');
await b.clicSel('button[aria-label="Azioni: Nuovo corso"]'); await b.clicTesto('[role=menuitem]', 'Rinomina il corso'); await attesa(200); await b.scrivi('Corso importante'); await b.tasto('Enter');
console.log('prima', (await tipi(b)).join(','), await b.js(`__builder.bu.leggi().contenuti.titolo`));
// testo visibile "salvato"/"salvataggio"/"memoria" nella pagina?
const testoPagina = await b.js(`document.body.innerText`);
verifica('F nessuna dichiarazione "salvato su server" / "salvataggio automatico" nell\'interfaccia', !/salvat|salvataggio|sincronizz|cloud|server/i.test(testoPagina), (testoPagina.match(/.{0,30}(salvat|server|cloud).{0,30}/i) || [''])[0]);
verifica('F l\'interfaccia dichiara che le modifiche NON sono salvate / si perdono ricaricando', /memoria|non (viene|vengono|sono|è) salvat|si perd|ricarica|bozza|demo/i.test(testoPagina), (testoPagina.match(/.{0,40}(memoria|si perd|ricarica|demo).{0,40}/i) || ['(nessuna indicazione nel testo visibile della pagina)'])[0]);
const keys = await b.js(`JSON.stringify({ls:Object.keys(localStorage),ss:Object.keys(sessionStorage),cookie:document.cookie})`);
console.log('storage', keys);
// beforeunload? carico la pagina e verifico un dialogo
await b.cmd('Page.navigate', { url: URL_V2 }); await attesa(1200);
verifica('F dopo il ricaricamento la lezione riparte vuota e il corso ha il nome di partenza (nessuna persistenza)', (await tipi(b)).length === 0 && (await b.js(`__builder.bu.leggi().contenuti.titolo`)) === 'Nuovo corso', `${(await tipi(b)).length} blocchi, corso "${await b.js(`__builder.bu.leggi().contenuti.titolo`)}"`);
// beforeunload prompt: nessun evento di conferma
const hasBU = await b.js(`typeof window.onbeforeunload`);
console.log('onbeforeunload:', hasBU);
const reqs = await b.js(`JSON.stringify(performance.getEntriesByType('resource').map(r=>r.name.replace(location.origin,'')).filter(n=>!n.endsWith('.js')&&!n.endsWith('.css')))`);
console.log('richieste di rete non-statiche:', reqs);
riepilogo(); b.chiudi();
