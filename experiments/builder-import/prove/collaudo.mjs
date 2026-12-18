// Collaudo sulla fixture sintetica (../fixtures/rise_demo.py, serve ffmpeg): eliminazione con collegamenti, «Annulla»
// dopo «Salva», due schede, anteprima con le mancanze, testo vero su «Avanti», regole applicate. Eventi veri (CDP).
//   node collaudo.mjs            COLLAUDO_PORTA (4671), CDP_PORT, CDP_PROFILO; PONTE=<ponte.py> per un altro ramo
// «L'altra scheda» sono richieste al ponte fatte da qui: per il ponte è la stessa cosa. La modifica saltata
// dell'anteprima si provoca aggiungendo alla richiesta un campo che non combacia (dal builder non si riesce a produrla).
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { avvia, attesa, verifica, riepilogo } from '../../ux-builder-v2/prove/collaudo/cdp.mjs';
import { SPIKE, ponte, python } from './comune.mjs';

const D = mkdtempSync(`${tmpdir()}/collaudo-`);
execFileSync('python3', ['-I', `${SPIKE}fixtures/rise_demo.py`, `${D}/demo.zip`]);
const server = await ponte(Number(process.env.COLLAUDO_PORTA ?? 4671), `${D}/corsi`);
const b = await avvia({ url: 'about:blank', w: 1366, h: 768 });
const J = JSON.stringify;
const api = async (percorso, corpo) => (await fetch(server.base + percorso, corpo === undefined ? undefined : { method: 'POST', headers: { Origin: server.base }, body: corpo })).json();
async function attendi(espr, ms = 15000) {
  for (const fine = Date.now() + ms; Date.now() < fine; await attesa(150)) { try { if (await b.js(espr)) return true; } catch { /* non pronto */ } }
  throw new Error(`attesa scaduta: ${espr}`);
}
const q = (s) => `document.querySelector(${J(s)})`;
async function clic(espr) {
  await attendi(`!!(${espr})`);
  await b.js(`(${espr}).scrollIntoView({block:'center'})`);
  await attesa(120);
  const [x, y] = await b.js(`(()=>{const r=(${espr}).getBoundingClientRect();return [r.x+Math.min(r.width/2,60),r.y+Math.min(r.height/2,14)]})()`);
  await b.clic(x, y);
  await attesa(400);
}
const con = (sel, testo) => `[...document.querySelectorAll(${J(sel)})].find((x) => x.textContent.includes(${J(testo)}))`;
const stato = () => b.js('document.querySelector(".imp-salvato").textContent');
const corso = () => b.js('window.__importato.stato().corso');
const lezioni = (c) => c.scenes.filter((s) => !s.id.startsWith('presentation-'));
const slides = (c) => c.scenes.flatMap((s) => s.slides);
const dialogo = () => b.js('document.querySelector("dialog[open]")?.textContent ?? ""');
// Un menu a tendina chiuso si cambia scrivendo l'inizio della voce (la ricerca si azzera dopo un secondo).
async function digitaScelta(testo) { await attesa(1100); await b.digita(testo); await attesa(400); }
async function apri(id) {
  // Niente passaggio da about:blank: in Chrome headless la seconda navigazione a volte non parte mai.
  await b.js('window.__vecchia = true');
  await b.cmd('Page.navigate', { url: `${server.base}/app/index.html?importato=${id}` });
  await attendi('!window.__vecchia && !!window.__importato?.stato().corso && !!document.querySelector(".imp-blocco, .imp-presentazione")');
  await attesa(300);
}
async function salva() {
  await clic(q('.imp-salva'));
  await attendi('window.__importato.stato().modifiche.length === 0 && document.querySelector(".imp-salvato").textContent === "Salvato"');
}
const annulla = async () => { await clic(q('.barra [aria-label^="Annulla"]')); await attesa(500); };
const vaiLezione = (id) => clic(q(`.lezione-voce[data-lezione="${id}"]`));
const azioneLezione = async (id, azione) => { await clic(q(`.lezione-voce[data-lezione="${id}"] + button`)); await clic(q(`.menu [data-azione="${azione}"]`)); await attesa(900); };
const giuste = (c, sid) => slides(c).find((s) => s.id === sid).question.choices.map((x) => Boolean(x.correct));
const sul = async (id) => (await api(`/api/corsi/${id}`));
// Un salvataggio fatto da un'altra scheda.
async function altraScheda(id, titolo) {
  const c = await sul(id), l = c.corso.metadata.language;
  return api(`/api/corsi/${id}/modifiche`, J({ revisione: c.revisione, modifiche: [{ op: 'proprieta', id: 'corso', nome: 'titolo', valore: titolo, seme: 'altrascheda00001' }] }));
}
async function prova(nome, f) {
  if (process.env.SOLO && !new RegExp(process.env.SOLO).test(nome)) return; // per riprovare una sola parte
  console.log(`-- ${nome}`);
  // Un comando CDP senza risposta non ha scadenza: dopo tre minuti si chiude tutto, senza lasciare ponte e Chrome accesi.
  const guardia = setTimeout(async () => { verifica(`${nome}: senza risposta`, false); b.chiudi(); await server.spegni(); process.exit(1); }, 180000);
  try { await f(); } catch (e) { verifica(`${nome}: interrotta`, false, e.message.slice(0, 300)); await b.tasto('Escape'); await b.tasto('Escape'); }
  clearTimeout(guardia);
}

const { id } = await api('/api/importa?nome=demo&lingua=it', readFileSync(`${D}/demo.zip`));
const PAUSA = 'trigger-00000000-0000-4000-8000-000000000009';
// La fixture non produce salti fra pagine: se ne aggiungono due (come li scriverebbe Studio) verso la prima lezione.
{
  const file = `${D}/corsi/${id}/corso/course.json`, c = JSON.parse(readFileSync(file, 'utf8'));
  const [una, due] = lezioni(c);
  const ripasso = due.slides.at(-1), testi = (function giu(bs) { return bs.flatMap((x) => [x, ...giu(x.children ?? x.innerBlocks ?? [])]); })(ripasso.blocks).filter((x) => x.type === 'text');
  const regola = (t) => ({ name: 'Collaudo', conditions: [], once: false, enabled: true, ...t });
  ripasso.triggers = [una.slides[0].id, una.slides.at(-1).id].map((verso, i) => regola({ id: `trigger-00000000-0000-4000-8000-00000000000${i + 1}`, event: { type: 'click', targetId: testi[i % testi.length].id }, actions: [{ type: 'goToSlide', slideId: verso }] }));
  // e un pulsante che mette in pausa il video della stessa pagina
  const pagina = una.slides.find((s) => J(s).includes('"type":"audio"'));
  const tutti = (function giu(bs) { return bs.flatMap((x) => [x, ...giu(x.children ?? x.innerBlocks ?? [])]); })(pagina.blocks);
  pagina.triggers.push(regola({ id: PAUSA, event: { type: 'click', targetId: tutti.find((x) => x.type === 'text').id }, actions: [{ type: 'pauseMedia', objectId: tutti.find((x) => x.type === 'video').id }] }));
  writeFileSync(file, J(c));
}
const prima = (await sul(id)).corso;
const [una, due] = lezioni(prima);
const domanda = una.slides.find((s) => s.type === 'quiz').id;
const videoPagina = una.slides.find((s) => J(s).includes('"type":"audio"')).id;
const comandato = prima.scenes.flatMap((s) => s.slides).find((s) => s.id === videoPagina).triggers.find((t) => t.id === PAUSA).actions[0].objectId;

try {
  await prova('eliminazione', async () => {
    await apri(id);
    const prime = J(await corso());
    const altre = lezioni(await corso()).filter((l) => l.id !== una.id).flatMap((l) => l.slides.map((s) => s.id));
    await azioneLezione(una.id, 'elimina');
    const t = await dialogo();
    verifica('eliminare una lezione con collegamenti entranti apre un dialogo coi nomi di lezione, pagina e oggetto', t.includes(due.name) && t.includes(due.slides.at(-1).name) && t.includes(una.slides[0].name) && /il testo «/.test(t), t.slice(0, 200));
    verifica('il dialogo offre una destinazione fra le pagine che restano', await b.js(`(()=>{const v=[...document.querySelectorAll('#imp-destinazione option')].map((o)=>o.value);return v.length===${altre.length} && v.every((x)=>${J(altre)}.includes(x))})()`));
    await clic(q('.imp-non-eliminare'));
    verifica('«Annulla»: non cambia niente', J(await corso()) === prime && (await stato()) === 'Salvato');
    await azioneLezione(una.id, 'elimina');
    await b.js(`(()=>{const e=document.querySelector('#imp-destinazione'); e.focus()})()`);
    await digitaScelta('Pagina 2');
    const scelta = await b.js('document.querySelector("#imp-destinazione").value');
    await clic(q('.imp-cambia-destinazione')); await attesa(900);
    const c = await corso();
    verifica('scelta la destinazione: la lezione sparisce e i collegamenti la seguono', lezioni(c).length === lezioni(prima).length - 1 && slides(c).find((s) => s.id === due.slides.at(-1).id).triggers.every((x) => x.actions[0].slideId === scelta), J([lezioni(c).length, scelta]));
    await annulla();
    verifica('«Annulla» la rimette', J(await corso()) === prime);
  });

  await prova('comandi', async () => {
    await apri(id);
    await vaiLezione(una.id);
    const prime = J(await corso());
    await b.js(`document.querySelector('.imp-blocco[data-unita="${comandato}"]').focus()`);
    await b.tasto('Delete'); await attesa(900);
    const t = await dialogo();
    verifica('eliminare un blocco comandato: il dialogo dice chi fa cosa e offre di togliere il comando', /mette in pausa/.test(t) && !(await b.js('!!document.querySelector("#imp-destinazione")')) && (await b.js('!!document.querySelector(".imp-togli-comandi")')), t.slice(0, 200));
    await clic(q('.imp-togli-comandi')); await attesa(900);
    const c = J(await corso());
    verifica('tolti i comandi, il blocco sparisce', !c.includes(comandato));
    await annulla();
    verifica('«Annulla» rimette blocco e comando', J(await corso()) === prime);
  });

  await prova('annulla dopo salva', async () => {
    await apri(id);
    await vaiLezione(una.id);
    const era = giuste(await corso(), domanda), altra = era.indexOf(false);
    await clic(`document.querySelectorAll('.imp-pagina[data-pagina="${domanda}"] .b-quiz .radio')[${altra}]`);
    await salva();
    verifica('cambia risposta corretta e salva', giuste((await sul(id)).corso, domanda)[altra] === true);
    await annulla();
    verifica('dopo Salva, «Annulla» riporta la risposta di prima', J(giuste(await corso(), domanda)) === J(era));
    verifica('e dice che va salvato di nuovo', /premi Salva/.test(await stato()), await stato());
    await salva();
    await apri(id);
    verifica('salvato e riaperto: la risposta è quella di prima', J(giuste(await corso(), domanda)) === J(era));

    // dopo un'eliminazione
    await vaiLezione(una.id);
    const quante = lezioni(await corso())[0].slides.length, intero = J(lezioni(await corso())[0]);
    await b.js(`document.querySelector('.imp-blocco[data-unita="${videoPagina}"], .imp-pagina[data-pagina="${videoPagina}"] .imp-blocco').focus()`);
    await b.tasto('Delete'); await attesa(900);
    await salva();
    await annulla();
    verifica('eliminato e salvato: «Annulla» rimette il blocco', J(lezioni(await corso())[0]) === intero, J([quante, lezioni(await corso())[0].slides.length]));
    await salva();
    await apri(id);
    verifica('salvato e riaperto: il blocco c\'è', J(lezioni(await corso())[0]) === intero);
  });

  await prova('recupero dopo chiusura', async () => {
    await apri(id);
    await vaiLezione(una.id);
    const era = giuste(await corso(), domanda), altra = era.indexOf(false);
    await clic(`document.querySelectorAll('.imp-pagina[data-pagina="${domanda}"] .b-quiz .radio')[${altra}]`);
    await salva();
    await apri(id); // come dopo aver chiuso il browser: la cronologia è vuota
    await clic(q('.imp-versioni'));
    await clic(q('.imp-rimetti')); await attesa(900);
    verifica('«Salvataggi precedenti» rimette la versione di prima', J(giuste((await sul(id)).corso, domanda)) === J(era) && J(giuste(await corso(), domanda)) === J(era));
  });

  await prova('due schede', async () => {
    await apri(id);
    await vaiLezione(una.id);
    const era = giuste(await corso(), domanda), altra = era.indexOf(false);
    await clic(`document.querySelectorAll('.imp-pagina[data-pagina="${domanda}"] .b-quiz .radio')[${altra}]`);
    await salva();
    await annulla();
    await altraScheda(id, 'Salvato dall altra scheda');
    await clic(q('.imp-salva')); await attesa(1500);
    const c = (await sul(id)).corso;
    verifica('due schede: annulla-e-salva non cancella il lavoro dell\'altra', c.metadata.title.it === 'Salvato dall altra scheda' && giuste(c, domanda)[altra] === true, J([c.metadata.title.it]));
    verifica('due schede: lo dice', /cambiato altrove/.test(await dialogo()), (await dialogo()).slice(0, 200));
    await b.tasto('Escape'); await attesa(200);
    await altraScheda(id, 'Ancora l altra scheda');
    await clic(q('.imp-esporta')); await attesa(4000);
    verifica('esporta si ferma se il disco non è la revisione che si vede', /cambiato altrove/.test(await dialogo()) && !(await b.js('!!document.querySelector("#imp-scarica")')), (await dialogo()).slice(0, 200));
    await b.tasto('Escape');
  });

  await prova('anteprima', async () => {
    await apri(id);
    await vaiLezione(una.id);
    await clic(`document.querySelector('.imp-pagina[data-pagina="${domanda}"] .aggiungi-voce')`); await attesa(900);
    await vaiLezione(due.id);
    await clic(q('.segmento[data-modo="anteprima"]')); await attesa(2500);
    const t = await b.js('document.querySelector(".imp-resoconto")?.textContent ?? ""');
    verifica('anteprima: dice cosa va corretto e dove', /Da correggere/.test(t) && /Lezione 1, pagina/.test(t), t.slice(0, 200));
    await clic(q('#imp-libera')); await attesa(2500);
    verifica('navigazione libera segnalata anche sul riquadro', await b.js(`!${q('.imp-libera-avviso')}.hidden && /PROVA/.test(${q('.imp-libera-avviso')}.textContent) && !!${q('.imp-schermo.libera iframe')}`), await b.js(`JSON.stringify([${q('.imp-libera-avviso')}.hidden, ${q('#imp-libera')}.checked, !!${q('.imp-schermo iframe')}, ${q('.imp-stato-anteprima')}.textContent])`));
    await clic(q('#imp-libera')); await attesa(2000);
    await clic(q('.imp-resoconto .imp-vai'));
    verifica('«Vai al blocco» torna in modifica sulla pagina giusta, col fuoco dentro', await b.js(`${q('.imp-prova')}.hidden && !!document.activeElement.closest('.imp-pagina[data-pagina="${domanda}"]')`), await b.js('document.activeElement.outerHTML.slice(0,120)'));
    await annulla();
    // una modifica che il ponte salta
    const bersaglio = lezioni(await corso())[1].slides[0].id;
    await b.js(`window.__f = window.fetch; window.fetch = (u, o) => { if (String(u).endsWith('/prova')) { const c = JSON.parse(o.body); c.modifiche.push({ id: ${J(bersaglio)}, campo: 'name', prima: 'non è così', dopo: 'x' }); o = { ...o, body: JSON.stringify(c) }; } return window.__f(u, o); }`);
    await clic(q('.segmento[data-modo="anteprima"]')); await attesa(2500);
    const s = await b.js('document.querySelector(".imp-saltate")?.textContent ?? ""');
    verifica('anteprima: le modifiche saltate si vedono, con il salto al punto', /1 modifica non è in anteprima/.test(s) && /Lezione 2, pagina 1/.test(s), s);
    await clic(q('.imp-saltate .imp-vai'));
    verifica('il salto porta nella lezione giusta', await b.js(`!!document.activeElement.closest('.imp-pagina[data-pagina="${bersaglio}"]')`));
  });

  await prova('avanti', async () => {
    await apri(id);
    await vaiLezione(una.id);
    const note = () => b.js(`[...document.querySelectorAll('.imp-pagina[data-pagina="${videoPagina}"] .imp-avanti')].map((x) => x.textContent)`);
    let n = await note();
    verifica('video e audio insieme: dicono che «Avanti» resta bloccato, per tutta la durata del video', n.length === 2 && n.every((x) => /resta bloccato/.test(x) && /resto che la pagina chiede/.test(x)) && /intera durata/.test(n.join(' ')), J(n));
    await clic(q('.imp-pannello [data-sezione="corso"] > summary'));
    await b.js(`${q('.imp-pannello [data-p="video"] select')}.focus()`);
    await digitaScelta('Spenta'); await attesa(600);
    n = await note();
    verifica('protezione spenta: il video non si aspetta più, l\'audio sì, e lo dicono', /non aspetta questo video/.test(n[0]) && /resta bloccato finché questo audio/.test(n[1]), J(n));
    const aiuto = () => b.js(`${q('.imp-pannello [data-p="video"]')}.textContent`);
    verifica('il pannello dice cosa aspetta oggi il corso', /Oggi «Avanti» resta bloccato per: .*audio in 1 pagina/.test(await aiuto()), await aiuto());
    await salva();
    const c = await sul(id), r = await api(`/api/corsi/${id}/prova`, J({ revisione: c.revisione, modifiche: [], pagina: videoPagina }));
    await b.cmd('Page.navigate', { url: server.base + r.url });
    await attendi(`!!document.querySelector('.scormcraft-stage')`); await attesa(1500);
    const pagina = () => b.js(`document.querySelector('[data-slide-id]').dataset.slideId`);
    const qui = await pagina();
    await clic('document.querySelector(".scormcraft-next")'); await attesa(900);
    verifica('nel player: senza l\'audio «Avanti» non passa', qui === videoPagina && (await pagina()) === videoPagina);
    await attendi('[...document.querySelectorAll(".scormcraft-stage audio")].some((a) => a.duration > 0)');
    await b.js('(async () => { const a = document.querySelector(".scormcraft-stage audio"); a.muted = true; a.currentTime = a.duration - 0.2; await a.play(); })()');
    await attendi('document.querySelector(".scormcraft-stage audio").ended'); await attesa(700);
    await clic('document.querySelector(".scormcraft-next")'); await attesa(900);
    verifica('nel player: finito l\'audio si va avanti, senza aspettare il video', (await pagina()) !== videoPagina);
  });

  await prova('regole', async () => {
    await apri(id);
    await clic(q('.imp-riepilogo'));
    const t = await dialogo();
    verifica('riepilogo: le regole di punteggio e completamento, con l\'effetto e dove si cambiano', /Regole applicate/.test(t) && /Rise registrava/.test(t) && /Adesso: punteggio minimo 70%/.test(t) && /Punteggio minimo/.test(t), t.slice(0, 120));
    verifica('riepilogo: le regole non sono contate fra i blocchi', await b.js(`![...document.querySelectorAll('.imp-tabella td')].some((x) => x.textContent.startsWith('rule/'))`));
    await clic(q('.imp-regola-apri'));
    verifica('dal riepilogo si apre la proprietà da cambiare', await b.js(`!document.querySelector('dialog[open]') && !!document.activeElement.closest('.imp-pannello [data-sezione="corso"]')`), await b.js('document.activeElement.outerHTML.slice(0,120)'));
  });

  // --- varianti della fixture: navigazione libera (i «Continua» restano note) e pulsante-lezione in avanti (regola al clic) ---
  const decisioni = async (corsoId) => (await sul(corsoId)).origine.filter((o) => o.rule === 'continue').map((o) => o.decisione ?? '');
  async function opera(corsoId, ...ops) {
    const c = await sul(corsoId);
    const r = await api(`/api/corsi/${corsoId}/modifiche`, J({ revisione: c.revisione, modifiche: ops.map((o) => ({ seme: randomUUID().replaceAll('-', '').slice(0, 16), ...o })) }));
    if (r.errore) throw new Error(r.errore);
    return r;
  }
  const PULSANTE = 'c["course"]["lessons"][0]["items"].insert(1, d.blocco(30, "interactive", "button", [{"type": "lesson", "destination": "lezione-2", "label": "Vai al turno", "description": "<p>Regole del turno.</p>"}], family="buttons"))';
  async function variante(nome, ritocco) {
    python(`import sys; sys.path.insert(0, sys.argv[1]); import rise_demo as d; prima = d.corso
def corso():
    c = prima()
    ${ritocco}
    return c
d.corso = corso; d.scrivi(sys.argv[2])`, `${SPIKE}fixtures`, `${D}/${nome}.zip`);
    return (await api(`/api/importa?nome=${nome}&lingua=it`, readFileSync(`${D}/${nome}.zip`))).id;
  }

  await prova('commenti', async () => {
    const con = await variante('commenti', `[a.update(feedback="<p>Corretto, sono blu.</p>" if a["correct"] else "<p>Non corretto, sono blu.</p>") for l in c["course"]["lessons"] for x in l["items"] for q in x.get("items", []) if q.get("id") == "domanda-1" for a in q["answers"]]`);
    const domandaCon = async () => slides((await sul(con)).corso).find((s) => s.question?.choices.some((x) => x.feedback));
    await apri(con);
    const q1 = (await domandaCon()).id, scheda = `document.querySelector('.imp-pagina[data-pagina="${q1}"]')`;
    const vai = async () => vaiLezione(lezioni(await corso()).find((l) => l.slides.some((s) => s.id === q1)).id);
    const radio = (n) => clic(`${scheda}.querySelectorAll('.b-quiz .radio')[${n}]`);
    const aperto = () => b.js(`(() => { const e = ${scheda}?.querySelector('.imp-commenti'); return Boolean(e) && !e.hidden; })()`);
    const commenti = async () => J((await corso()).scenes.flatMap((l) => l.slides).find((s) => s.id === q1).question.choices.map((x) => x.feedback));
    await vai();
    const prima = await commenti();
    verifica('commenti: nessun avviso finché la risposta corretta è quella di prima', !(await aperto()));
    await radio(1); await attesa(9000);
    verifica('cambiata la risposta corretta: avviso che resta sul blocco, commenti intatti', (await aperto()) && (await commenti()) === prima);
    await salva(); await apri(con); await vai();
    verifica('l\'avviso resta dopo salva e riapri', await aperto());
    await clic(q('.imp-esporta')); await attesa(2500);
    const t = await dialogo();
    verifica('prima di esportare lo dice, con la domanda', /commenti delle risposte/i.test(t) && /Lezione \d+, pagina \d+/.test(t) && !(await b.js('!!document.querySelector("#imp-scarica")')), t.slice(0, 200));
    await clic(q('.imp-esporta-scelte')); await attendi('!!document.querySelector("#imp-scarica")', 120000);
    verifica('il riepilogo di esportazione li elenca ancora', /Commenti delle risposte da controllare/.test(await dialogo()));
    await b.tasto('Escape'); await attesa(300);
    await clic(`${scheda}.querySelector('[aria-label^="Commento della risposta"]')`);
    await b.digita(' Rivisto.'); await attesa(500);
    verifica('correggere un commento non basta: l\'avviso resta', await aperto());
    await clic(`${scheda}.querySelector('.imp-commenti-ok')`); await attesa(300);
    verifica('«Ho controllato» lo toglie e il fuoco va sulla risposta corretta', !(await aperto()) && await b.js('document.activeElement.matches(".radio[aria-checked=true]")'));
    await salva(); await apri(con); await vai();
    verifica('controllato resta controllato', !(await aperto()));

    await radio(0); await attesa(300);
    const scritti = await commenti();
    await clic(`${scheda}.querySelector('.imp-svuota-commenti')`); await attesa(500);
    verifica('«Svuota i commenti» li toglie tutti, con fuoco sul primo', (await commenti()) === J([null, null, null]) && !(await aperto()) && /Commento della risposta 1/.test(await b.js('document.activeElement.getAttribute("aria-label") ?? ""')), await commenti());
    await annulla();
    verifica('«Annulla» li rimette, e torna l\'avviso', (await commenti()) === scritti && (await aperto()));
    await clic(`${scheda}.querySelector('.imp-svuota-commenti')`); await attesa(300);
    await b.digita('Nuovo commento'); await attesa(500);
    verifica('riscritti da zero: niente avviso', !(await aperto()), await commenti());
  });

  await prova('conflitto: elenco senza doppioni', async () => {
    await apri(id);
    await vaiLezione(una.id);
    await clic(`document.querySelector('.imp-pagina[data-pagina="${domanda}"] .b-quiz-domanda')`);
    await b.digita(' MIA'); await attesa(500);
    const mie = await b.js('window.__importato.stato().modifiche');
    const c = await sul(id);
    await api(`/api/corsi/${id}/modifiche`, J({ revisione: c.revisione, modifiche: mie.map((m) => ({ ...m, dopo: m.dopo.replace('MIA', 'ALTRA') })) }));
    await clic(q('.imp-salva')); await attesa(2500);
    const voci = await b.js('[...document.querySelectorAll("dialog[open] li")].map((x) => x.textContent)');
    verifica('il testo che non si può applicare è scritto una volta sola', voci.length === 1 && /MIA/.test(voci[0]), J([mie.length, voci]));
    await b.tasto('Escape');
  });

  await prova('conflitto: risposta corretta cambiata in due schede', async () => {
    await apri(id);
    await vaiLezione(una.id);
    const c = await sul(id), q_ = slides(c.corso).find((s) => s.id === domanda).question, era = q_.choices.map((x) => x.correct);
    const altre = era.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
    await clic(`document.querySelectorAll('.imp-pagina[data-pagina="${domanda}"] .b-quiz .radio')[${altre[0]}]`);
    await opera(id, ...q_.choices.map((x, i) => ({ id: x.id, campo: 'correct', prima: era[i], dopo: i === altre[1] })).filter((m) => m.prima !== m.dopo));
    await clic(q('.imp-salva')); await attesa(2500);
    await b.tasto('Escape'); await attesa(300);
    const viste = await b.js('window.__importato.stato().corso').then((k) => slides(k).find((s) => s.id === domanda).question.choices.map((x) => x.correct));
    verifica('domanda a una sola risposta: dopo il conflitto ne resta corretta una sola', viste.filter(Boolean).length === 1, J(viste));
    await clic(q('.imp-salva')); await attesa(2500);
    const disco = slides((await sul(id)).corso).find((s) => s.id === domanda).question.choices.map((x) => x.correct);
    verifica('e sul disco pure', disco.filter(Boolean).length === 1, J(disco));
  });

  await prova('continua', async () => {
    const libero = await variante('libero', 'c["course"]["navigationMode"] = "free"');
    await apri(libero);
    const punti = (await sul(libero)).origine.filter((o) => o.rule === 'continue');
    const lez = lezioni(await corso());
    const dove = lez.findIndex((l) => l.slides.some((s) => s.id === punti[0].page));
    await vaiLezione(lez[dove].id);
    verifica('«Continua» non applicato: riquadro sulla pagina precisa, con la scelta', punti.length > 0 && await b.js(`!!document.querySelector('.imp-pagina[data-pagina="${punti[0].page}"] .imp-continua .imp-continua-scelta')`), J([punti.length]));
    await b.js(`document.querySelector('.imp-pagina[data-pagina="${punti[0].page}"] .imp-continua-scelta').focus()`);
    await digitaScelta('La sistemo');
    verifica('la scelta si salva subito col corso, senza premere «Salva»', (await decisioni(libero))[0] === 'studio' && (await stato()) === 'Salvato', J(await decisioni(libero)));
    await b.js('localStorage.clear()');
    await apri(libero);
    await clic(q('.imp-riepilogo'));
    verifica('la scelta resta dopo aver riaperto ed è nel riepilogo, punto per punto', await b.js(`(()=>{const s=[...document.querySelectorAll('dialog[open] .imp-continua-scelta')];return s.length===${punti.length} && s[0].value==='studio' && s.slice(1).every((x)=>x.value==='')})()`));
    await b.tasto('Escape'); await attesa(300);
    await clic(q('.imp-esporta')); await attesa(800);
    verifica('prima di esportare chiede di decidere quelli rimasti', /Prima di esportare/.test(await dialogo()) && !(await b.js('!!document.querySelector("#imp-scarica")')));
    await b.js('document.querySelectorAll("dialog[open] .imp-continua-scelta")[1]?.focus()');
    await digitaScelta('Va bene');
    await clic(q('.imp-esporta-scelte'));
    await attendi('!!document.querySelector("#imp-scarica")', 120000);
    const t = await dialogo();
    verifica('il riepilogo di esportazione ripete le scelte e le regole', /La sistemo in Studio/.test(t) && /Va bene: la pagina resta libera/.test(t) && /Da decidere/.test(t) && /Regole del corso/.test(t), t.slice(0, 200));
    await b.tasto('Escape');
  });

  await prova('scelte: altra scheda e passaggio dal browser', async () => {
    const libero = await variante('scelte', 'c["course"]["navigationMode"] = "free"');
    await apri(libero);
    const c = await sul(libero), o = c.origine.filter((x) => x.rule === 'continue');
    const altra = await api(`/api/corsi/${libero}/decisioni`, J({ revisione: c.revisione, lesson: o[0].lesson, block: o[0].block, riseId: o[0].riseId, prima: '', decisione: 'libera' }));
    if (altra.errore) throw new Error(altra.errore);
    await clic(q('.imp-riepilogo'));
    await b.js('document.querySelector("dialog[open] .imp-continua-scelta").focus()');
    await digitaScelta('L'); await attesa(900); // un tasto solo: un cambio solo, quello rifiutato
    const vista = () => b.js('document.querySelector("dialog[open] .imp-continua-scelta").value');
    verifica('scelta cambiata altrove: non si sovrascrive, si vede quella salvata e lo dice', (await decisioni(libero))[0] === 'libera' && (await vista()) === 'libera' && /in un.altra scheda/.test(await b.js('document.body.textContent')), J([(await decisioni(libero))[0], await vista()]));
    await b.tasto('Escape'); await attesa(300);
    await b.js(`localStorage.setItem('scormcraft-continua:${libero}', JSON.stringify({ '${o[1].lesson}/${o[1].block}/${o[1].riseId}': 'studio', '${o[0].lesson}/${o[0].block}/${o[0].riseId}': 'studio' }))`);
    await apri(libero); await attesa(1500);
    const d = await decisioni(libero);
    verifica('una scelta rimasta nel browser passa al corso (senza toccare quelle già lì) e la chiave sparisce', d[1] === 'studio' && d[0] === 'libera' && await b.js(`localStorage.getItem('scormcraft-continua:${libero}') === null`), J(d));
  });

  await prova('spostamento comandato', async () => {
    await apri(id);
    await vaiLezione(una.id);
    let prime;
    const dove = async () => slides(await corso()).find((s) => J(s).includes(`"id":"${comandato}"`))?.id;
    const qui = await dove();
    await b.js(`document.querySelector('.imp-blocco[data-unita="${comandato}"]').focus()`);
    // gli spostamenti dentro la pagina riescono: si confronta con lo stato prima di quello che la lascia
    for (let i = 0; i < 6 && !(await dialogo()) && (await dove()) === qui; i++) { prime = J(await corso()); await b.tasto('ArrowDown', 1); await attesa(2500); }
    const t = await dialogo();
    verifica('spostare un blocco comandato in un\'altra pagina: rifiuto subito, coi nomi e la scelta di spostare', /Qualcosa lo comanda/.test(t) && /Non si può spostare senza una scelta/.test(t) && !/eliminando|ed elimina/.test(t) && /Togli i comandi e sposta/.test(t), t.slice(0, 260));
    await clic(q('.imp-togli-comandi')); await attesa(2500);
    const c = await corso();
    verifica('tolto il comando, il blocco si sposta', (await dove()) !== qui && !J(c).includes(PAUSA));
    await annulla();
    verifica('«Annulla» rimette blocco e comando', J(await corso()) === prime);
  });

  await prova('nessuna destinazione', async () => {
    const nessuna = await variante('nessuna', PULSANTE);
    const file = `${D}/corsi/${nessuna}/corso/course.json`, k = JSON.parse(readFileSync(file, 'utf8'));
    k.completion = { courseRules: [{ type: 'slidesVisited', minimum: slides(k).length }], logicOperator: 'all' };
    writeFileSync(file, J(k));
    await apri(nessuna);
    const [, l2] = lezioni(await corso());
    await azioneLezione(l2.id, 'elimina');
    const t = await dialogo();
    verifica('nessuna destinazione valida: lo dice e non fa scegliere', /Non si può fare/.test(t) && /Nessuna pagina/.test(t) && !(await b.js('!!document.querySelector("#imp-destinazione, .imp-togli-comandi")')), t.slice(0, 260));
    await clic(q('.imp-non-eliminare'));
  });

  await prova('destinazione del pulsante', async () => {
    const salto = await variante('salto', PULSANTE);
    await opera(salto, { op: 'proprieta', id: 'corso', nome: 'video', valore: 'off' });
    const pagine = () => sul(salto).then((c) => lezioni(c.corso).flatMap((l) => l.slides));
    const prime = await pagine(), [p1, p2, p3, p4] = prime.map((s) => s.id);
    const pulsante = prime[0].blocks.flatMap((x) => [x, ...(x.children ?? [])]).find((x) => x.type === 'button' && x.label.it === 'Vai al turno').id;
    const nome = (n) => `Pagina ${n}: ${prime[n - 1].name}`.slice(0, 14);
    const porta = () => b.js('document.querySelector(".imp-porta")?.textContent ?? ""');
    async function cambia(n) {
      await attendi('!!document.querySelector(".imp-salto")');
      await b.js('document.querySelector(".imp-salto").focus()');
      await digitaScelta(nome(n));
      await clic(q('.imp-cambia-salto')); await attesa(2000);
    }
    await apri(salto);
    await vaiLezione(lezioni(await corso())[0].id);
    verifica('destinazione: il menu ha tutte le pagine delle lezioni', await b.js(`document.querySelectorAll('.imp-salto option').length === ${prime.length}`), J(await b.js('document.querySelectorAll(".imp-salto option").length')));
    await cambia(3);
    verifica('cambiata: si vede dove porta e quando si apre (più avanti = già raggiunta), e lo annuncia', /pagina 3:/.test(await porta()) && /già stata raggiunta/.test(await porta()) && /già stata raggiunta\./.test(await b.js('document.querySelector("[aria-live]")?.parentElement.textContent ?? document.body.textContent')), await porta());
    await salva();

    // nel player, navigazione ristretta: «raggiunta»
    const pagina = () => b.js(`document.querySelector('[data-slide-id]')?.dataset.slideId`);
    async function nelPlayer(slide) {
      const c = await sul(salto), r = await api(`/api/corsi/${salto}/prova`, J({ revisione: c.revisione, modifiche: [], pagina: slide }));
      await b.cmd('Page.navigate', { url: server.base + r.url });
      await attendi(`document.querySelector('[data-slide-id]')?.dataset.slideId === ${J(slide)}`); await attesa(1200);
    }
    const premi = async () => { await clic(`[...document.querySelectorAll('.scormcraft-stage button, .scormcraft-viewport button')].find((x) => x.textContent.trim() === 'Vai al turno')`); await attesa(900); };
    const avanti = async () => { await clic('document.querySelector(".scormcraft-next")'); await attesa(900); };
    const indietro = async () => { await clic('document.querySelector("[aria-label=\'Diapositiva precedente\']")'); await attesa(900); };
    async function ascolta() {
      await attendi('[...document.querySelectorAll(".scormcraft-stage audio, .scormcraft-viewport audio")].some((a) => a.duration > 0)');
      await b.js('(async () => { const a = document.querySelector("audio"); a.muted = true; a.currentTime = a.duration - 0.2; await a.play(); })()');
      await attendi('document.querySelector("audio").ended'); await attesa(700);
    }
    await nelPlayer(p1);
    await premi();
    verifica('player ristretto: pagina non ancora raggiunta, il pulsante non salta', (await pagina()) === p1);
    await avanti(); await ascolta(); await avanti();
    const arrivato = (await pagina()) === p3;
    await indietro(); await indietro();
    await premi();
    verifica('player ristretto: raggiunta la pagina, il pulsante ci porta', arrivato && (await pagina()) === p3, J([arrivato]));

    // il pulsante sulla pagina con l'audio, verso la successiva: «completata»
    await opera(salto, { op: 'sposta-a', id: pulsante, pagina: p2, dopo: '' });
    await apri(salto);
    await vaiLezione(lezioni(await corso())[0].id);
    await cambia(4); await cambia(3);
    verifica('pagina successiva: si apre a pagina completata', /pagina 3:/.test(await porta()) && /pagina è completata/.test(await porta()), await porta());
    await salva();
    await nelPlayer(p2);
    await premi();
    const prima_ = (await pagina()) === p2;
    await ascolta(); await premi();
    verifica('player ristretto: a pagina completata il pulsante ci porta, prima no', prima_ && (await pagina()) === p3, J([prima_]));

    await opera(salto, { op: 'proprieta', id: 'corso', nome: 'navigazione', valore: 'free' });
    await apri(salto);
    await vaiLezione(lezioni(await corso())[0].id);
    await cambia(4);
    verifica('navigazione libera: nessuna condizione', /pagina 4:/.test(await porta()) && !/Si apre|si apre/.test(await porta()), await porta());
    await salva();
    await nelPlayer(p2);
    await premi();
    verifica('player libero: il pulsante porta subito alla pagina scelta', (await pagina()) === p4);
  });

  await prova('soglia', async () => {
    await apri(id);
    await clic(q('.imp-pannello [data-sezione="corso"] > summary'));
    await b.js(`(() => { const e = ${q('.imp-pannello [data-p="punteggio"] input')}; e.focus(); e.select(); })()`);
    await b.cmd('Input.insertText', { text: '60' }); await b.tasto('Tab'); await attesa(2000);
    const c = await corso(), testo = await b.js(`${q('.imp-pannello [data-sezione="corso"]')}.textContent`);
    verifica('cambiando la soglia cambia anche la regola di completamento, e il pannello non dice il contrario', c.completion.courseRules.find((r) => r.type === 'scoreAtLeast')?.minimum === 60 && !/non cambia da qui|si toglie anche/.test(testo) && /punteggio di almeno 60%/.test(testo), testo.slice(testo.indexOf('completato'), testo.indexOf('completato') + 200));
  });

  await prova('pulsante-lezione', async () => {
    const avanti = await variante('avanti', PULSANTE);
    await apri(avanti);
    const [l1, l2] = lezioni(await corso());
    await vaiLezione(l1.id);
    const porta = () => b.js('document.querySelector(".imp-porta")?.textContent ?? ""');
    verifica('il pulsante con la destinazione in una regola si vede, con dove porta', /Porta a: Lezione 2, pagina 1:/.test(await porta()) && /già stata raggiunta/.test(await porta()), await porta());
    await azioneLezione(l2.id, 'elimina');
    const t = await dialogo();
    verifica('eliminare la sua destinazione: il dialogo nomina il pulsante', /il pulsante «Vai al turno»/.test(t), t.slice(0, 250));
    const c0 = await sul(avanti);
    const proposte = (await api(`/api/corsi/${avanti}/anteprima`, J({ revisione: c0.revisione, modifiche: [{ op: 'lezione-elimina', id: l2.id, seme: 'provadestinazioni' }] }))).esiti.find((e) => e.destinazioni)?.destinazioni ?? [];
    const offerte = await b.js('[...document.querySelectorAll("#imp-destinazione option")].map((o) => o.value)');
    verifica('si offrono solo le destinazioni che il ponte dà per valide', proposte.length > 0 && J(offerte) === J(proposte), J([offerte.length, proposte.length]));
    await clic(q('.imp-cambia-destinazione')); await attesa(2500);
    await vaiLezione(l1.id);
    verifica('scelta la destinazione, la lezione se ne va e il pulsante la segue', lezioni(await corso()).every((l) => l.id !== l2.id) && /Porta a: Lezione 1, pagina 1:/.test(await porta()), J([await porta(), (await dialogo()).slice(0, 200), lezioni(await corso()).map((l) => l.name)]));
  });

  const errori = b.log.filter((x) => /ECCEZIONE/.test(x));
  verifica('nessuna eccezione in console', errori.length === 0, errori.slice(0, 3).join(' | ').slice(0, 400));
} finally {
  await b.chiudi();
  await server.spegni();
}
process.exitCode = riepilogo().ko ? 1 : 0;
