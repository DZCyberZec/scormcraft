// Aggiornamento fedele di un corso Rise: si mandano al ponte SOLO i campi che l'utente ha davvero cambiato.
import { h } from './ui/dom.js';

// presi subito: un testo del corso può contenere gli stessi id
const FISSI = Object.fromEntries([...document.querySelectorAll('[id]')].map((e) => [e.id, e]));
const $ = (id) => FISSI[id];
let corso = null, lezione = 0;
const cambiati = new Map(); // chiave -> { campo, prima, dopo } non ancora salvati
const daRimettere = new Map(); // chiave -> percorso: modifiche salvate da togliere
const chiave = (campo) => JSON.stringify(campo);

async function api(url, opzioni) {
  const r = await fetch('/api/rise' + url, opzioni);
  const corpo = await r.json().catch(() => ({ errore: 'Il programma non risponde.' }));
  if (!r.ok) throw Object.assign(new Error(corpo.errore), { campo: corpo.campo });
  return corpo;
}
const invia = (url, dati) => api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dati ?? {}) });

async function prova(fai) {
  $('errore').hidden = true;
  document.body.setAttribute('aria-busy', 'true');
  $('contenuto').inert = true; // ciò che si scrive mentre salva andrebbe perso
  try { await fai(); }
  catch (e) { $('errore').textContent = e.message; $('errore').hidden = false; indica(e.campo); }
  $('contenuto').inert = false;
  document.body.removeAttribute('aria-busy');
}

function indica(campo) {
  const i = campo ? corso.lezioni.findIndex((l) => l.id === campo[0]) : -1;
  if (i < 0) return;
  if (i !== lezione) { lezione = i; disegna(); }
  const el = [...$('contenuto').querySelectorAll('[data-campo]')].find((e) => e.dataset.campo === chiave(campo));
  el?.classList.add('f-sbagliato');
  el?.scrollIntoView({ block: 'center' });
}

function stato(testo) {
  const n = cambiati.size + daRimettere.size;
  $('stato').textContent = testo ?? (n ? `${n} ${n === 1 ? 'modifica' : 'modifiche'} da salvare` : corso ? 'Tutto salvato' : '');
  for (const id of ['salva', 'annulla']) $(id).disabled = !n;
  for (const id of ['anteprima', 'esporta']) $(id).disabled = !corso;
}

// --- HTML del pacchetto: è di altri, quindi si mostra solo ripulito (la pagina ha comunque una CSP senza script in linea) ---
const AMMESSI = new Set(['P', 'BR', 'STRONG', 'EM', 'B', 'I', 'U', 'SPAN', 'DIV', 'A', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'SUB', 'SUP', 'S', 'BLOCKQUOTE']);
const pericoloso = (a) => a.name.startsWith('on') || a.name === 'srcdoc' || /^(javascript|vbscript|data):/i.test(a.value.replace(/[\u0000- ]/g, ''));
function analizza(testo) {
  return new DOMParser().parseFromString(testo, 'text/html').body; // documento inerte: niente script né caricamenti
}
function sicuro(corpo) {
  return [...corpo.querySelectorAll('*')].every((e) => AMMESSI.has(e.tagName) && ![...e.attributes].some(pericoloso));
}
const firma = (e, a) => `${e.tagName} ${a.name} ${a.value}`;
// Il browser, scrivendo, può aggiungere stili suoi: restano solo gli attributi che il testo aveva già (e quelli dei link).
function ripulisci(html, originale) {
  const gia = new Set([...analizza(originale).querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => firma(e, a))));
  const corpo = analizza(html);
  for (const e of [...corpo.querySelectorAll('*')]) {
    for (const a of [...e.attributes]) {
      if (!gia.has(firma(e, a)) && !(e.tagName === 'A' && ['href', 'rel', 'target'].includes(a.name))) e.removeAttribute(a.name);
    }
    if (e.tagName === 'FONT') e.replaceWith(...e.childNodes);
  }
  if (!analizza(originale).querySelector('b')) { // Rise non dà peso a <b>
    for (const b of [...corpo.querySelectorAll('b')]) { const s = document.createElement('strong'); s.append(...b.childNodes); b.replaceWith(s); }
  }
  return corpo.innerHTML;
}

function segna(campo, prima, dopo, riquadro) {
  if (dopo === prima) cambiati.delete(chiave(campo));
  else cambiati.set(chiave(campo), { campo, prima, dopo });
  riquadro?.classList.toggle('f-cambiato', cambiati.has(chiave(campo)));
  stato();
}

function nomeCampo(c, correlati = [c]) {
  return h('div', { classe: 'f-nome' }, h('span', null, c.etichetta), c.modificato && h('button', {
    type: 'button', classe: 'btn fantasma piccolo', title: 'Torna al valore del corso originale (poi premi Salva)',
    onClick: (e) => {
      for (const x of correlati) { cambiati.delete(chiave(x.campo)); daRimettere.set(chiave(x.campo), x.campo); }
      e.target.textContent = 'Tornerà come prima quando salvi';
      e.target.disabled = true;
      stato();
    },
  }, 'Rimetti come in origine'));
}

// il ripristino non vale più: il pulsante torna com'era
function nonRimettere(k, riquadro) {
  const b = daRimettere.delete(k) && riquadro?.querySelector('button');
  if (b) { b.disabled = false; b.textContent = 'Rimetti come in origine'; }
}

function campoTesto(c) {
  const k = chiave(c.campo), attuale = cambiati.get(k)?.dopo ?? c.valore;
  const riquadro = h('div', { classe: 'f-campo' + (cambiati.has(k) ? ' f-cambiato' : '') }, nomeCampo(c));
  riquadro.dataset.campo = k;
  if (c.genere === 'html' && (c.bloccato || !sicuro(analizza(c.valore)))) {
    riquadro.append(h('p', { classe: 'f-nota' }, 'Questo testo ha una formattazione particolare: resta invariato nell’export.'));
    return riquadro;
  }
  const semplice = c.genere === 'testo';
  const el = h('div', { classe: 'f-testo', contenteditable: semplice ? 'plaintext-only' : 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': c.etichetta });
  if (semplice) el.textContent = attuale;
  else el.append(...analizza(attuale).childNodes);
  // Il browser riscrive l'HTML a modo suo: si confronta con la sua stessa versione dell'originale, non con la stringa del corso.
  let intatto = c.valore;
  if (!semplice) intatto = analizza(c.valore).innerHTML;
  el.addEventListener('input', () => {
    nonRimettere(k, riquadro); // riscritto dopo «Rimetti come in origine»: vale quello che si vede
    const ora = semplice ? el.textContent : el.innerHTML;
    segna(c.campo, c.valore, ora === intatto ? c.valore : semplice ? ora : ripulisci(ora, c.valore), riquadro);
  });
  el.addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); });
  if (!semplice) el.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  riquadro.append(el);
  return riquadro;
}

function campoImmagine(c) {
  const k = chiave(c.campo), attuale = cambiati.get(k)?.dopo ?? c.valore;
  const src = (nome) => `/api/rise/${corso.id}/immagine?nome=${encodeURIComponent(nome)}`;
  const img = h('img', { src: src(attuale), alt: '' });
  const file = h('input', { type: 'file', accept: '.png,.jpg,.jpeg,.gif,.webp', classe: 'f-nascosto' });
  const riquadro = h('div', { classe: 'f-campo' + (cambiati.has(k) ? ' f-cambiato' : '') }, nomeCampo(c), img, h('label', { classe: 'btn piccolo' }, 'Sostituisci', file));
  file.addEventListener('change', () => prova(async () => {
    const f = file.files[0];
    if (!f) return;
    const r = await api(`/${corso.id}/immagine?est=${encodeURIComponent(f.name.split('.').pop())}`, { method: 'POST', body: f });
    img.src = src(r.file);
    daRimettere.delete(k);
    segna(c.campo, c.valore, r.file, riquadro);
    file.value = '';
  }));
  return riquadro;
}

function campoCorretta(c, tutte) {
  const k = chiave(c.campo);
  const domanda = tutte.filter((x) => x.genere === 'corretta' && x.domanda === c.domanda);
  const scelta = h('input', { type: c.singola ? 'radio' : 'checkbox', name: c.singola ? chiave(c.campo.slice(0, -2)) : null });
  scelta.checked = cambiati.get(k)?.dopo ?? c.valore;
  scelta.addEventListener('change', () => {
    // il ripristino vale per tutta la domanda o per niente, così si salva ciò che si vede
    const primo = [...riquadro.parentElement.children].find((e) => e.dataset?.campo === chiave(domanda[0].campo));
    for (const x of domanda) nonRimettere(chiave(x.campo), primo);
    for (const x of c.singola ? domanda : [c]) {
      segna(x.campo, x.valore, c.singola ? x === c : scelta.checked);
    }
    riquadro.parentElement.querySelector('[data-avviso]').hidden = false;
  });
  const riquadro = h('div', { classe: 'f-campo', dati: { campo: k } }, h('label', { classe: 'f-scelta' }, scelta, c.etichetta));
  // i commenti non si spostano da soli insieme alla risposta corretta
  if (domanda.at(-1) === c) riquadro.append(h('p', { classe: 'f-nota', role: 'status', dati: { avviso: '' }, hidden: true }, 'Ricontrolla i commenti alle risposte: restano quelli di prima.'));
  if (domanda.some((x) => x.modificato) && domanda[0] === c) riquadro.prepend(nomeCampo({ ...c, etichetta: 'Risposta corretta cambiata', modificato: true }, domanda));
  return riquadro;
}

function campoSino(c) {
  const k = chiave(c.campo);
  const scelta = h('input', { type: 'checkbox' });
  scelta.checked = cambiati.get(k)?.dopo ?? c.valore;
  const riquadro = h('div', { classe: 'f-campo' }, c.modificato && nomeCampo({ ...c, etichetta: 'Regola cambiata' }), h('label', { classe: 'f-scelta' }, scelta, c.etichetta));
  scelta.addEventListener('change', () => { nonRimettere(k, riquadro); segna(c.campo, c.valore, scelta.checked); });
  return riquadro;
}
const campoInfo = (c) => h('p', { classe: 'f-nota' }, `${c.etichetta}: ${c.valore} (non si cambia da qui)`);

function disegna() {
  const l = corso.lezioni[lezione];
  [...$('lezioni').children].forEach((b, i) => b.setAttribute('aria-current', String(i === lezione)));
  const mostra = (c, tutte) => (c.nascosto ? null : c.genere === 'immagine' ? campoImmagine(c) : c.genere === 'corretta' ? campoCorretta(c, tutte) : c.genere === 'sino' ? campoSino(c) : c.genere === 'info' ? campoInfo(c) : campoTesto(c));
  $('contenuto').replaceChildren(
    ...(l.titolo.length ? [h('section', { classe: 'f-blocco' }, l.titolo.map((c) => mostra(c, l.titolo)))] : []),
    ...l.blocchi.map((b) => h('section', { classe: 'f-blocco' }, h('h2', null, b.tipo),
      b.campi.some((c) => c.campo) ? b.campi.map((c) => mostra(c, b.campi)) : h('p', { classe: 'f-nota' }, 'Qui non si può cambiare niente: resta invariato nell’export.'))),
  );
}

function mostraCorso(nuovo) {
  corso = nuovo;
  cambiati.clear();
  daRimettere.clear();
  lezione = Math.min(lezione, corso.lezioni.length - 1);
  $('lezioni').replaceChildren(...corso.lezioni.map((l, i) => h('button', { type: 'button', classe: 'btn fantasma', onClick: () => { lezione = i; disegna(); $('contenuto').scrollTop = 0; } }, l.nome)));
  disegna();
  stato();
}

async function elenco(scelto) {
  const corsi = await api('');
  $('corsi').replaceChildren(h('option', { value: '' }, corsi.length ? 'Scegli…' : 'Nessuno'), ...corsi.map((c) => h('option', { value: c.id }, c.nome)));
  $('corsi').value = scelto ?? '';
}
const lascia = () => !(cambiati.size + daRimettere.size) || confirm('Ci sono modifiche non salvate: le perdi. Continuare?');
async function apri(id) {
  lezione = 0;
  mostraCorso(await api('/' + id));
  await elenco(id);
}
const richiesta = () => ({ revisione: corso.revisione, modifiche: [...cambiati.values()], ripristina: [...daRimettere.values()] });
// i commenti restano legati alle risposte: cambiando la corretta possono dire il contrario
function commentiDaControllare() {
  return corso.lezioni.flatMap((l) => l.blocchi).some((b) => {
    const commenti = b.campi.filter((c) => c.campo && c.etichetta.startsWith('Commento') && c.valore);
    const toccato = (c) => cambiati.has(chiave(c.campo)) || daRimettere.has(chiave(c.campo));
    return commenti.length && b.campi.some((c) => c.genere === 'corretta' && toccato(c)) && !commenti.some(toccato);
  });
}
async function salva() {
  if (!(cambiati.size + daRimettere.size)) return true;
  if (commentiDaControllare() && !confirm('Hai cambiato la risposta corretta ma non i commenti: ora potrebbero dire il contrario.\n\nOK: li ho controllati, salva.\nAnnulla: torna a modificarli.')) return false;
  mostraCorso(await invia(`/${corso.id}/modifiche`, richiesta()));
  return true;
}

$('corsi').addEventListener('change', (e) => { if (e.target.value && lascia()) prova(() => apri(e.target.value)); else e.target.value = corso?.id ?? ''; });
$('carica').addEventListener('change', (e) => prova(async () => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f || !lascia()) return;
  stato('Carico il corso…');
  try { await apri((await api(`/importa?nome=${encodeURIComponent(f.name)}`, { method: 'POST', body: f })).id); }
  finally { stato(); }
}));
$('salva').addEventListener('click', () => prova(salva));
$('annulla').addEventListener('click', () => { if (lascia()) mostraCorso(corso); });
$('anteprima').addEventListener('click', () => prova(async () => {
  const r = await invia(`/${corso.id}/anteprima`, richiesta());
  $('cornice').src = r.url;
  $('prova').showModal();
}));
$('prova').addEventListener('close', () => { $('cornice').src = 'about:blank'; });
$('esporta').addEventListener('click', () => prova(async () => {
  if (!(await salva())) return;
  stato('Preparo il pacchetto…');
  try {
    const r = await invia(`/${corso.id}/esporta`);
    h('a', { href: `/api/rise/${corso.id}/esporta/${r.file}`, download: r.file }).click();
    stato(`Scaricato ${r.file}`);
  } catch (e) { stato(); throw e; }
}));
addEventListener('beforeunload', (e) => { if (cambiati.size + daRimettere.size) e.preventDefault(); });

stato();
prova(() => elenco());
