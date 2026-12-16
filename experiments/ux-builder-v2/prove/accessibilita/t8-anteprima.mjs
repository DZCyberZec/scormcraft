// Anteprima del corsista con tastiera reale: schede (tablist + frecce), fisarmonica (aria-expanded), flashcard (tasto), quiz (radiogroup + esito annunciato).
import { avvia, BASE, pausa } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ w: 1440, h: 900 });
const out = []; const log = (s) => { out.push(s); console.log(s); };
await b.vai(BASE + '?demo'); await pausa(500);
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(500);
const att = () => b.att();
const f = (sel) => b.js(`document.querySelector(${JSON.stringify(sel)}).focus()`);
// ---- intestazioni
log('Intestazioni in anteprima: ' + await b.js("[...document.querySelectorAll('.anteprima-pagina h1,.anteprima-pagina h2,.anteprima-pagina h3,.anteprima-pagina h4')].map(h=>h.tagName+':'+h.textContent.trim().slice(0,28)).join(' | ')"));
// ---- schede
log('\n[Schede]');
log('  tablist: ' + await b.js("(()=>{const t=document.querySelector('[role=tablist]');return 'aria-label='+t.getAttribute('aria-label')+' labelledby='+t.getAttribute('aria-labelledby')+' orientation='+t.getAttribute('aria-orientation')})()") + ' (nome accessibile del tablist: vuoto -> vedi difetto)');
await f('[role=tab][aria-selected=true]'); log('  fuoco sulla scheda selezionata: ' + await att() + '; tabindex=' + await b.js("[...document.querySelectorAll('[role=tab]')].map(t=>t.tabIndex).join(',')"));
await b.tasto('ArrowRight'); log('  ArrowRight -> ' + await att() + '; selezionata=' + await b.js("document.querySelector('[role=tab][aria-selected=true]').textContent") + '; pannello visibile=' + await b.js("[...document.querySelectorAll('[role=tabpanel]')].filter(p=>!p.hidden).map(p=>p.getAttribute('aria-labelledby')===document.activeElement.id).join()"));
await b.tasto('End'); log('  End -> ' + await att()); await b.tasto('Home'); log('  Home -> ' + await att()); await b.tasto('ArrowLeft'); log('  ArrowLeft da prima -> ' + await att() + ' (avvolge)');
await b.tasto('Tab'); log('  Tab dalla scheda -> ' + await att() + ' (pannello focalizzabile: tabindex=0)');
// ---- fisarmonica
log('\n[Fisarmonica]');
await f('.fisa-testa'); const st = () => b.js("[...document.querySelectorAll('.fisa-testa')].map(t=>t.getAttribute('aria-expanded')+(t.getAttribute('aria-controls')?'':'!noctl')).join(',')");
log('  stato iniziale: ' + await st()); await b.tasto('Enter'); log('  Invio -> ' + await st() + '; fuoco=' + await att()); await b.tasto(' '); log('  Spazio -> ' + await st());
await b.tasto('ArrowDown'); log('  ArrowDown -> ' + await att() + ' (nessuna navigazione con frecce: opzionale per APG)');
log('  regioni: ' + await b.js("[...document.querySelectorAll('.fisa-corpo')].map(c=>c.getAttribute('role')+' hidden='+c.hidden+' name='+c.getAttribute('aria-labelledby')).join(' | ')"));
// ---- flashcard
log('\n[Flashcard]');
await f('.carta'); const nomeC = async () => { const n = (await b.ax('.carta')).filter((x) => x.ruolo === 'button'); return n[0]?.nome + ' ' + JSON.stringify(n[0]?.stati); };
log('  prima: ' + await nomeC()); await b.tasto('Enter'); log('  Invio -> ' + await nomeC() + '; fuoco=' + await att());
await b.tasto(' '); log('  Spazio -> ' + await nomeC());
log('  contenuti nascosti dall\'AX: fronte aria-hidden=' + await b.js("document.querySelector('.carta .carta-fronte').getAttribute('aria-hidden')") + ' retro aria-hidden=' + await b.js("document.querySelector('.carta .carta-retro').getAttribute('aria-hidden')"));
// dopo il giro, la carta annuncia il retro? albero AX
await b.tasto('Enter'); const axc = (await b.axAlbero('.carta')); log('  AX carta girata: ' + axc.join(' | '));
// ---- quiz
log('\n[Quiz]');
log('  radiogroup: ' + JSON.stringify((await b.ax('.quiz-scelte')).slice(0, 1).map((n) => [n.ruolo, n.nome])) + ' radio: ' + JSON.stringify((await b.ax('.quiz-scelte')).filter((n) => n.ruolo === 'radio').map((n) => [n.nome, n.stati.checked])));
await f('.quiz-scelta'); log('  tabindex dei radio: ' + await b.js("[...document.querySelectorAll('.quiz-scelta')].map(r=>r.tabIndex).join(',')") + ' -> ogni radio e una sosta di Tab (APG vorrebbe roving + frecce)');
await b.tasto('ArrowDown'); log('  ArrowDown sul radio -> ' + await att());
await b.tasto('Tab'); log('  Tab -> ' + await att());
await f('.quiz-scelta:nth-child(2)');
await b.js("window.__live=[];new MutationObserver(()=>window.__live.push(document.querySelector('.quiz-esito').textContent)).observe(document.querySelector('.quiz-esito'),{childList:true,subtree:true,characterData:true})");
const nomi = await b.js("[...document.querySelectorAll('.quiz-scelta')].map(x=>x.textContent.trim().slice(0,22)).join(' | ')"); log('  scelte: ' + nomi);
// scegli una sbagliata
const idxSbagliata = await b.js("[...document.querySelectorAll('.quiz-scelta')].findIndex(x=>!x.textContent.includes('Alla reception'))");
await f(`.quiz-scelta:nth-child(${idxSbagliata + 1})`); await b.tasto('Enter'); await pausa(200);
log('  risposta SBAGLIATA con Invio -> esito (regione role=status): "' + await b.js("document.querySelector('.quiz-esito').textContent") + '"; aria-checked=' + await b.js("document.querySelector('.quiz-scelta[aria-checked=true]').textContent.trim()") + '; verdetto nel nome: ' + (await b.ax('.quiz-scelte')).filter((n) => n.ruolo === 'radio').map((n) => n.nome + '[' + n.stati.checked + ']').join(' | '));
log('  fuoco = ' + await att() + '; "Riprova" visibile=' + await b.js("!document.querySelector('.btn-tema.piccolo').hidden"));
const idxGiusta = await b.js("[...document.querySelectorAll('.quiz-scelta')].findIndex(x=>x.textContent.includes('Alla reception'))");
await f(`.quiz-scelta:nth-child(${idxGiusta + 1})`); await b.tasto(' '); await pausa(200);
log('  risposta GIUSTA con Spazio -> esito: "' + await b.js("document.querySelector('.quiz-esito').textContent") + '"');
log('  radio aria-disabled=' + await b.js("[...document.querySelectorAll('.quiz-scelta')].map(x=>x.getAttribute('aria-disabled')).join(',')") + ' (restano focalizzabili e cliccabili: ok)');
log('  annunci registrati nella regione: ' + JSON.stringify(await b.js('window.__live')));
await b.tasto('Tab'); log('  dopo la risposta, Tab porta a: ' + await att());
// riprova
await f('.btn-tema.piccolo'); await b.tasto('Enter'); await pausa(200); log('  "Riprova" azzera: ' + await b.js("[...document.querySelectorAll('.quiz-scelta')].map(x=>x.getAttribute('aria-checked')).join()") + '; fuoco=' + await att());
// ---- video
log('\n[Video]'); await f('.b-video-gioca'); await b.tasto('Enter'); log('  pulsante riproduci: ' + JSON.stringify((await b.ax('.b-video')).filter((n) => n.ruolo === 'button').map((n) => [n.nome, n.stati.pressed])) + ' (aria-pressed + etichetta che cambia: doppia segnalazione)');
// ---- landmark in anteprima
log('\nLandmark: ' + (await b.ax()).filter((n) => ['banner', 'main', 'navigation', 'complementary', 'region', 'article', 'contentinfo', 'search'].includes(n.ruolo) && !n.ignorato).map((n) => n.ruolo + ':"' + n.nome + '"').join(' | '));
writeFileSync('risultati-anteprima.txt', out.join('\n')); console.log(b.log); b.chiudi();
