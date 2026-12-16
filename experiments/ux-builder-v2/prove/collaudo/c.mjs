// Scenario C: uso COMPLETO DA TASTIERA, pagina vuota -> lezione con 5 blocchi (titolo, paragrafo, immagine, fisarmonica, quiz). Nessun mouse.
import { avvia, URL_V2, attesa, blocchi, tipi, verifica, riepilogo } from './cdp.mjs';
import { writeFileSync } from 'node:fs';
const b = await avvia({ url: URL_V2 });
const desc = () => b.js(`(()=>{const e=document.activeElement; if(!e||e===document.body) return 'BODY (fuoco perso)'; return e.tagName+' "'+(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,32)+'"'})()`);
const reg = []; let azioni = 0, caratteri = 0, tab = 0;
const k = async (key, mod = 0, nota = '') => { if (key === 'a' && (mod & 2)) { await b.cmd('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4, commands: ['selectAll'] }); await b.cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65, modifiers: 4 }); await attesa(60); } else await b.tasto(key, mod, false); azioni++; if (key === 'Tab') tab++; const d = await desc(); reg.push(`${String(azioni).padStart(3)}. ${mod & 2 ? 'Ctrl+' : ''}${mod & 1 ? 'Alt+' : ''}${mod & 8 ? 'Maiusc+' : ''}${key}  ->  ${d}${nota ? '   // ' + nota : ''}`); };
const t = async (testo) => { await b.digita(testo); caratteri += testo.length; reg.push(`     [digita "${testo}"]`); };
const tab_n = async (n) => { for (let i = 0; i < n; i++) await k('Tab'); };
const focus = async (parte, nome) => { const d = await desc(); if (!d.includes(parte)) { reg.push(`     !!! ATTESO fuoco su ${nome}, trovato ${d}`); stuck.push(`${nome}: ${d}`); } };
const stuck = [];
reg.push('     [pagina caricata] fuoco iniziale: ' + await desc());
await focus('Titolo della lezione', 'titolo della lezione (il fuoco parte li, 0 clic)');
await k('Tab', 0, 'al paragrafo da scrivere'); await k('Tab', 0, 'ad "Aggiungi blocco"');
await focus('Aggiungi blocco', 'Aggiungi blocco');
// 1 TITOLO
await k('Enter', 0, 'apre la libreria'); await t('titolo'); await k('Enter', 0, 'inserisce Titolo'); await focus('Titolo', 'campo del titolo'); await t('Sicurezza in cantiere');
// 2 PARAGRAFO
await k('/', 2, 'libreria dopo il blocco'); await t('paragrafo'); await k('Enter'); await focus('Paragrafo', 'campo paragrafo'); await t('Il casco protegge la testa.');
// 3 IMMAGINE
await k('/', 2); await t('immagine'); await k('Enter'); await t('Un casco giallo'); await k('Tab', 0, 'dalla didascalia'); await t('Casco giallo su tavolo');
const iAlt = (await blocchi(b)).at(-1); verifica('C immagine: didascalia e descrizione scritte da tastiera', iAlt.tipo === 'immagine' && iAlt.didascalia === 'Un casco giallo' && iAlt.alt === 'Casco giallo su tavolo', JSON.stringify([iAlt.didascalia, iAlt.alt]));
// 4 FISARMONICA
await k('/', 2); await t('fisarmonica'); await k('Enter'); reg.push('     (il titolo della sezione 1 e "Sezione 1": si sostituisce con Ctrl+A)');
await k('a', 2, 'seleziona tutto'); await t('Quando'); await k('Tab', 0, 'al testo'); await t('Sempre in cantiere.');
let f = (await blocchi(b)).at(-1);
verifica('C fisarmonica: titolo e testo della prima sezione scritti da tastiera', f.tipo === 'fisarmonica' && f.voci[0].titolo === 'Quando' && f.voci[0].testo === 'Sempre in cantiere.', JSON.stringify(f.voci[0]));
// aggiungere una 4a sezione: dal testo della sezione 1 fino a "Aggiungi una sezione"
let n0 = tab; let guard = 0;
while (guard++ < 40) { await k('Tab'); const d = await desc(); if (d.includes('Aggiungi una sezione')) break; }
reg.push(`     (Tab dal testo della sezione 1 a "Aggiungi una sezione": ${tab - n0})`);
await k('Enter', 0, 'aggiunge la sezione 4'); await k('a', 2); await t('Dove'); await k('Tab'); await t('Ovunque.');
f = (await blocchi(b)).at(-1);
verifica('C fisarmonica: aggiunta di una sezione da tastiera (4 sezioni)', f.voci.length === 4 && f.voci[3].titolo === 'Dove' && f.voci[3].testo === 'Ovunque.', JSON.stringify(f.voci.map((v) => v.titolo)));
// 5 QUIZ
await k('/', 2, 'dal campo della sezione 4'); await t('quiz'); await k('Enter'); await focus('Domanda', 'domanda del quiz'); await t('Quando si indossa il casco?');
// I radio del quiz sono un gruppo ARIA: una sola sosta con Tab (quella scelta), poi le frecce (D4 di ACCESSIBILITA.md).
await k('Tab', 0, 'radio 1 (unica sosta del gruppo)'); await k('Tab', 0, 'testo risposta 1'); await t('Sempre');
await k('Tab', 8, 'indietro al gruppo dei radio'); await k('ArrowDown', 0, 'freccia: radio 2'); await k(' ', 0, 'segna la risposta 2 corretta');
await k('Tab', 0, 'testo risposta 2'); await t('Solo in quota');
await tab_n(2); await t('Mai'); // il "..." della risposta 2 e il testo della risposta 3 (il radio 3 non e una sosta)
await tab_n(2, '"..." della risposta 3, Aggiungi risposta');
await k('Enter', 0, 'aggiunge risposta 4'); await t('Quando fa freddo');
const q = (await blocchi(b)).at(-1);
verifica('C quiz: domanda, 4 risposte scritte, la 2a corretta, tutto da tastiera', q.tipo === 'quiz' && q.voci.length === 4 && q.voci.map((v) => v.testo).join('|') === 'Sempre|Solo in quota|Mai|Quando fa freddo' && q.voci[1].corretta && q.voci.filter((v) => v.corretta).length === 1, JSON.stringify(q.voci.map((v) => [v.testo, v.corretta])));
const T = await tipi(b);
verifica('C lezione con 5 blocchi (titolo, paragrafo, immagine, fisarmonica, quiz) costruita senza mouse', JSON.stringify(T) === '["titolo","paragrafo","immagine","fisarmonica","quiz"]', T.join(','));
const costruzione = { azioni, caratteri, tab };
reg.push(`     === FINE COSTRUZIONE: ${azioni} azioni (di cui ${tab} Tab) + ${caratteri} caratteri digitati ===`);
// operazioni da tastiera sul blocco: Esc (dal campo alla cornice), Home, Giu, Ctrl+D, Alt+Su, Canc, Ctrl+Z
await k('Escape', 0, 'dal campo alla cornice del blocco'); await focus('Blocco', 'cornice blocco');
await k('Home', 0, 'primo blocco'); const prim = (await b.js(`__builder.stato().selezione.bloccoId`));
verifica('C tastiera sulla cornice: Home porta al primo blocco', prim === (await blocchi(b))[0].id, await desc());
await k('ArrowDown', 0, 'blocco 2'); verifica('C tastiera sulla cornice: Giu porta al blocco successivo', (await b.js(`__builder.stato().selezione.bloccoId`)) === (await blocchi(b))[1].id);
await k('d', 2, 'duplica'); verifica('C tastiera: Ctrl+D duplica il blocco selezionato (5 -> 6)', (await tipi(b)).length === 6, (await tipi(b)).join(','));
const prima = (await blocchi(b)).map((x) => x.id).join();
await k('ArrowDown', 1, 'Alt+Giu'); verifica('C tastiera: Alt+Giu sposta il blocco e il fuoco resta sulla cornice', (await blocchi(b)).map((x) => x.id).join() !== prima && (await desc()).includes('Blocco'), await desc());
await k('Delete', 0, 'elimina il blocco'); verifica('C tastiera: Canc sulla cornice elimina il blocco (6 -> 5)', (await tipi(b)).length === 5, (await tipi(b)).join(','));
await k('z', 2, 'annulla'); verifica('C tastiera: Ctrl+Z annulla (5 -> 6)', (await tipi(b)).length === 6, (await tipi(b)).join(','));
await k('z', 2 | 8, 'ripristina'); verifica('C tastiera: Ctrl+Maiusc+Z ripristina (6 -> 5)', (await tipi(b)).length === 5);
await k('Escape', 0, 'ritorna alla cornice'); await k('Home'); await k('ArrowDown'); await k('ArrowDown'); // blocco 3
const prima2 = (await blocchi(b)).map((x) => x.id).join();
await k('ArrowUp', 1, 'Alt+Su'); const fuocoSu = await desc();
verifica('C tastiera: Alt+Su sposta il blocco E il fuoco resta sul blocco spostato', (await blocchi(b)).map((x) => x.id).join() !== prima2 && fuocoSu.includes('Blocco'), `fuoco dopo Alt+Su: ${fuocoSu}`);
if (!fuocoSu.includes('Blocco')) { reg.push('     !!! FUOCO PERSO dopo Alt+Su: si recupera con Tab? provo'); await k('Tab', 8, 'Maiusc+Tab per ritrovare il blocco'); }

// secondo Esc: nessun blocco selezionato. Poi le frecce?
await k('Escape', 0, 'seconda Esc'); const dF = await desc();
const selDopo = await b.js(`__builder.stato().selezione.bloccoId`);
const nBlocchi = (await tipi(b)).length;
await k('ArrowDown', 0, 'Giu dopo la seconda Esc'); await k('Delete', 0, 'Canc dopo la seconda Esc'); await k('Enter', 0, 'Invio dopo la seconda Esc');
const dopoF = await desc();
verifica('C tastiera: dopo la 2a Esc il fuoco resta su un elemento utilizzabile (non perso)', !dopoF.includes('BODY'), `selezione=${selDopo}; fuoco prima/dopo: ${dF} / ${dopoF}; blocchi ${nBlocchi}->${(await tipi(b)).length}`);
// raggiungere "Tema" e "Anteprima" da tastiera da dentro la pagina: quanti Shift+Tab?
let st2 = 0; await b.tasto('Tab', 0, false); 
while (!(await desc()).includes('Tema') && st2++ < 200) await b.tasto('Tab', 8, false);
reg.push(`     (Shift+Tab dal corpo della lezione al pulsante "Tema": ${st2} tasti; fuoco ${await desc()})`);
const tabPerTema = st2;
verifica('C tastiera: il pulsante Tema e raggiungibile con Shift+Tab (conteggio indicato)', (await desc()).includes('Tema'), `${tabPerTema} Shift+Tab da un blocco della lezione di 5 blocchi`);
await b.tasto('Enter', 0, false); await attesa(300);
verifica('C tastiera: Invio su "Tema" apre la finestra e il fuoco entra nella finestra', await b.js(`!!document.querySelector('dialog[open]') && document.querySelector('dialog[open]').contains(document.activeElement)`));
await b.tasto('Escape', 0, false); await attesa(300);
reg.push('     (dopo Esc dalla finestra Tema il fuoco e su: ' + await desc() + ')');
const focoDopoTema = await desc();
verifica('C tastiera: chiudendo la finestra Tema il fuoco torna al pulsante Tema', focoDopoTema.includes('Tema'), focoDopoTema);
// riepilogo
const tot = { costruzione, totaleConOperazioni: { azioni, caratteri, tab }, stuck };
console.log(reg.join('\n'));
console.log('\nRIEPILOGO C:', JSON.stringify(tot));
writeFileSync(new URL('./c-registro.txt', import.meta.url), reg.join('\n') + '\n\n' + JSON.stringify(tot) + '\n');
console.log(b.log.join('\n') || '(console pulita)');
riepilogo(); b.chiudi();
