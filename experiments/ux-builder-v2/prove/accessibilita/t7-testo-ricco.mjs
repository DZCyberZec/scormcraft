// Testo ricco: formattazione da tastiera, annuncio (strong/em/a nell'albero AX), barra di formattazione, link; comando slash.
import { avvia, BASE, pausa } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia();
const out = []; const log = (s) => { out.push(s); console.log(s); };
await b.vai(BASE); await b.clicTesto('.vuoto-aggiungi', 'Aggiungi blocco'); await pausa(300); await b.clicSel('dialog[open] .tessera[data-tipo="paragrafo"]'); await pausa(400);
await b.scrivi('Parola chiave importante e un sito'); await pausa(200);
const selTesto = (sotto) => b.js(`(()=>{const el=document.querySelector('.b-paragrafo-testo');el.focus();const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const nodi=[];let n;while(n=w.nextNode())nodi.push(n);const i=el.textContent.indexOf(${JSON.stringify(sotto)});const j=i+${sotto.length};let acc=0,s,e;for(const t of nodi){const l=t.data.length;if(!s&&i>=acc&&i<acc+l)s=[t,i-acc];if(!e&&j>acc&&j<=acc+l)e=[t,j-acc];acc+=l}const r=document.createRange();r.setStart(...s);r.setEnd(...e);const se=getSelection();se.removeAllRanges();se.addRange(r);document.dispatchEvent(new Event('selectionchange'))})()`);
await selTesto('Parola'); await pausa(400);
const barra = () => b.js("(()=>{const x=document.querySelector('.barra-formattazione');return x.hidden?null:{ruolo:x.getAttribute('role'),nome:x.getAttribute('aria-label'),bottoni:[...x.querySelectorAll('button')].filter(e=>!e.closest('[hidden]')&&!e.hidden).map(e=>e.getAttribute('aria-label')+'['+e.getAttribute('aria-pressed')+']'+(e.getAttribute('aria-keyshortcuts')?' ks='+e.getAttribute('aria-keyshortcuts'):''))}})()");
log('Barra dopo la selezione (annuncio): ' + JSON.stringify(await barra()));
await b.tasto('b', { mod: 2 }); await pausa(300);
log('Ctrl+B: DOM = ' + await b.js("document.querySelector('.b-paragrafo-testo').innerHTML"));
log('  barra: ' + JSON.stringify(await barra()));
// albero AX del campo
let ax = await b.axAlbero('.b-paragrafo-testo'); log('  AX del campo: ' + ax.join(' | '));
// corsivo su "chiave"
await selTesto('chiave'); await b.tasto('i', { mod: 2 }); await pausa(300);
log('Ctrl+I: DOM = ' + await b.js("document.querySelector('.b-paragrafo-testo').innerHTML"));
// Tab nella barra
await selTesto('Parola'); await pausa(300); await b.tasto('Tab'); await pausa(200);
log('Tab dal testo: fuoco = ' + await b.att());
await b.tasto('ArrowRight'); log('  ArrowRight nella barra: ' + await b.att());
await b.tasto('Escape'); await pausa(200); log('  Esc: fuoco = ' + await b.att() + '; selezione = "' + await b.js('getSelection().toString()') + '"');
// link: Ctrl+K (conflitto con "Vai a una lezione"?)
await selTesto('un sito'); await pausa(400);
await b.tasto('k', { mod: 2 }); await pausa(400);
log('Ctrl+K con testo selezionato: finestra "Vai a una lezione" aperta=' + await b.js("!!document.querySelector('dialog[open]')") + '; fuoco = ' + await b.att());
await b.scrivi('javascript:alert(1)'); await b.tasto('Enter'); await pausa(300);
log('  indirizzo non valido: errore = ' + await b.js("(()=>{const e=document.getElementById('bf-errore');return e.hidden?'(nessuno)':e.getAttribute('role')+': '+e.textContent})()") + '; campo aria-invalid=' + await b.js("document.querySelector('.bf-campo').getAttribute('aria-invalid')") + '; aria-describedby=' + await b.js("document.querySelector('.bf-campo').getAttribute('aria-describedby')"));
await b.js("document.querySelector('.bf-campo').select()"); await b.scrivi('https://www.esempio.it'); await b.tasto('Enter'); await pausa(400);
log('  indirizzo valido: DOM = ' + await b.js("document.querySelector('.b-paragrafo-testo').innerHTML"));
log('  fuoco = ' + await b.att());
ax = await b.axAlbero('.b-paragrafo-testo'); log('  AX del campo: ' + ax.join(' | '));
const linkAx = (await b.ax('.b-paragrafo-testo')).filter((n) => n.ruolo === 'link'); log('  link AX: ' + JSON.stringify(linkAx.map((n) => ({ nome: n.nome, ruolo: n.ruolo }))));
// anteprima
await b.js("__builder.bu.impostaUi('modalita','anteprima')"); await pausa(400);
log('Anteprima: ' + await b.js("document.querySelector('.anteprima-pagina .p-paragrafo').innerHTML"));
const axp = (await b.ax('.anteprima-pagina .p-paragrafo')).filter((n) => ['link', 'strong', 'emphasis'].includes(n.ruolo)); log('  AX anteprima: ' + JSON.stringify(axp.map((n) => [n.ruolo, n.nome])));
log('  link: rel/target = ' + await b.js("(()=>{const a=document.querySelector('.anteprima-pagina .p-paragrafo a');return a?a.getAttribute('href')+' rel='+a.rel+' target='+a.target:'nessun link'})()"));
// slash
await b.js("__builder.bu.impostaUi('modalita','modifica')"); await pausa(300);
await b.js("__builder.bu.inserisciBlocco('paragrafo')"); await pausa(300);
await b.js("[...document.querySelectorAll('.b-paragrafo-testo')].at(-1).focus()"); await b.scrivi('/'); await pausa(300);
log('Slash: campo ruolo=' + await b.js("document.activeElement.getAttribute('role')") + ' aria-expanded=' + await b.js("document.activeElement.getAttribute('aria-expanded')") + ' aria-controls=' + await b.js("document.activeElement.getAttribute('aria-controls')") + ' aria-haspopup=' + await b.js("document.activeElement.getAttribute('aria-haspopup')") + ' activedescendant=' + await b.js("document.activeElement.getAttribute('aria-activedescendant')"));
log('  menu: ' + await b.js("(()=>{const m=document.querySelector('.slash-menu');return m?m.getAttribute('role')+' '+m.getAttribute('aria-label')+' voci='+m.querySelectorAll('[role=option]').length+' sel='+m.querySelectorAll('[aria-selected=true]').length:'assente'})()"));
await b.tasto('ArrowDown'); log('  ArrowDown: activedescendant=' + await b.js("document.activeElement.getAttribute('aria-activedescendant')") + ' opzione selezionata=' + await b.js("document.querySelector('.slash-menu [aria-selected=true]')?.textContent.slice(0,30)"));
const axs = await b.axAlbero('.slash-menu'); log('  AX menu (prime righe): ' + axs.slice(0, 5).join(' | '));
await b.tasto('Escape'); await pausa(200); log('  Esc: menu=' + await b.js("!!document.querySelector('.slash-menu')") + ' fuoco=' + await b.att());
writeFileSync('risultati-testo-ricco.txt', out.join('\n')); console.log(b.log); b.chiudi();
