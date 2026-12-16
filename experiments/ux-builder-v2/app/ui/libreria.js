// Libreria dei blocchi: finestra con miniature, categorie, ricerca per nome e sinonimi, inserimento immediato in posizione.
// Si apre con l'evento 'apri-libreria' { indice, origine } (emesso dal '+' tra i blocchi, da "Parti da zero" e da "Aggiungi blocco").
// Tastiera: nella ricerca Freccia giu entra nelle tessere e Invio sceglie la prima; frecce tra le tessere; Esc chiude e il fuoco torna
// all'elemento di partenza (la finestra e un <dialog> modale: il fuoco resta dentro finche e aperta).
// Ricerca e raggruppamento sono in libreria-ricerca.js (puri, con prove in prove/libreria.test.mjs).
import { h } from './dom.js';
import { icona } from './icone.js';
import { miniatura } from './miniature.js';
import { apriDialogo } from './dialogo.js';
import { cercaVoci, raggruppa, doveVa } from './libreria-ricerca.js';
import { CATEGORIE } from '../../core/tipi-blocco.js';
import { trovaLezione } from '../../core/contenuti.js';

// Inserisce un blocco di `tipo` alla posizione `indice` (undefined = dopo il blocco scelto) e porta il cursore dentro.
export function inserisciEFocalizza(ctx, tipo, indice) {
  const r = ctx.esito(ctx.bu.inserisciBlocco(tipo, indice === undefined ? {} : { indice }));
  if (r.ok) ctx.focalizzaBlocco(r.id);
  return r;
}

// Tessera piu vicina nella direzione 'su' | 'giu' (riga adiacente, colonna piu simile); null se non c'e.
function vicinaVerticale(tessere, corrente, verso) {
  const r = corrente.getBoundingClientRect();
  const altre = tessere.map((t) => ({ t, r: t.getBoundingClientRect() })).filter((x) => (verso === 'giu' ? x.r.top > r.top + 4 : x.r.top < r.top - 4));
  if (!altre.length) return null;
  const riga = verso === 'giu' ? Math.min(...altre.map((x) => x.r.top)) : Math.max(...altre.map((x) => x.r.top));
  return altre.filter((x) => Math.abs(x.r.top - riga) < 4).sort((a, b) => Math.abs(a.r.left - r.left) - Math.abs(b.r.left - r.left))[0].t;
}

export function apriLibreria(ctx, { indice, origine, dove } = {}) {
  const { lezione } = trovaLezione(ctx.bu.leggi().contenuti, ctx.bu.leggi().selezione.lezioneId);
  let categoria = 'tutti';
  let scelto = false;

  const cerca = h('input', { type: 'text', role: 'searchbox', classe: 'campo-ricerca', 'aria-label': 'Cerca un blocco', placeholder: 'Cerca: quiz, immagine, elenco, domanda…', autocomplete: 'off', spellcheck: 'false' });
  const chip = (id, nome) => {
    const conteggio = h('span', { classe: 'chip-n' });
    return { id, conteggio, el: h('button', { type: 'button', classe: 'chip-cat', dati: { cat: id }, onClick: () => { categoria = id; mostra(); } }, nome, conteggio) };
  };
  const chips = [chip('tutti', 'Tutti'), ...CATEGORIE.map((c) => chip(c.id, c.nome))];
  const categorie = h('div', { classe: 'chip-gruppo', role: 'group', 'aria-label': 'Categorie' }, chips.map((c) => c.el));
  const contenuto = h('div', { classe: 'lib-contenuto' });
  const stato = h('p', { classe: 'solo-lettori', role: 'status', 'aria-live': 'polite' });
  const vuota = h('p', { classe: 'lib-vuota', hidden: true }, 'Nessun blocco corrisponde. Prova con un\'altra parola, per esempio "domanda" o "immagine".');
  const corpo = h('div', { classe: 'libreria-corpo' },
    h('p', { classe: 'lib-dove' }, dove ?? doveVa(indice, lezione.blocchi.length)),
    h('div', { classe: 'lib-ricerca' }, icona('search'), cerca), categorie, contenuto, vuota, stato);
  const { dialog, chiudi } = apriDialogo({ titolo: 'Aggiungi un blocco', corpo, classe: 'dialogo-libreria', daFocalizzare: cerca });

  // Dopo la chiusura (il <dialog> rimette il fuoco su chi lo aveva): inserisce e porta il cursore nel nuovo blocco, oppure
  // rimette il fuoco sul '+' di partenza (in Safari un clic non da il fuoco al pulsante).
  dialog.addEventListener('close', () => {
    if (!scelto && origine?.isConnected && document.activeElement !== origine) origine.focus();
  });
  const scegli = (tipo) => {
    scelto = true;
    dialog.addEventListener('close', () => inserisciEFocalizza(ctx, tipo, indice), { once: true });
    chiudi();
  };

  const tessera = (v) => h('button', { type: 'button', classe: 'tessera', tabindex: '-1', dati: { tipo: v.id }, onClick: () => scegli(v.id) },
    miniatura(v.id), h('b', null, v.nome), h('span', null, v.descrizione));
  function mostra() {
    const query = cerca.value;
    const tutte = cercaVoci(query).filter((v) => ctx.tipiAmmessi?.has(v.id) ?? true); // il corso importato non ha tutti i tipi
    chips.forEach((c) => {
      c.el.setAttribute('aria-pressed', String(c.id === categoria));
      c.conteggio.textContent = String(c.id === 'tutti' ? tutte.length : tutte.filter((v) => v.categoria === c.id).length);
    });
    const trovate = categoria === 'tutti' ? tutte : tutte.filter((v) => v.categoria === categoria);
    // senza ricerca: sezioni per categoria; con una ricerca: un solo elenco, dal piu pertinente
    const gruppi = query.trim() ? [{ id: 'risultati', voci: trovate }] : raggruppa(trovate);
    contenuto.replaceChildren(...gruppi.map((g) => h('section', { classe: 'lib-sezione', 'aria-label': g.nome }, g.nome && h('h3', null, g.nome), h('div', { classe: 'lib-griglia' }, g.voci.map(tessera)))));
    contenuto.querySelector('.tessera')?.setAttribute('tabindex', '0');
    vuota.hidden = trovate.length > 0;
    contenuto.hidden = trovate.length === 0;
    stato.textContent = trovate.length ? `${trovate.length} ${trovate.length === 1 ? 'blocco' : 'blocchi'}` : 'Nessun blocco trovato';
  }
  cerca.addEventListener('input', mostra);

  corpo.addEventListener('focusin', (e) => { // un solo punto di sosta con Tab tra le tessere; le frecce fanno il resto
    if (e.target.classList.contains('tessera')) contenuto.querySelectorAll('.tessera').forEach((t) => { t.tabIndex = t === e.target ? 0 : -1; });
  });
  corpo.addEventListener('keydown', (e) => {
    const tessere = [...contenuto.querySelectorAll('.tessera')];
    const i = tessere.indexOf(document.activeElement);
    if (document.activeElement === cerca) {
      if (e.key === 'Enter' && tessere[0]) { e.preventDefault(); scegli(tessere[0].dataset.tipo); }
      else if (e.key === 'ArrowDown' && tessere[0]) { e.preventDefault(); tessere[0].focus(); }
      return;
    }
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    const dest = { ArrowRight: tessere[i + 1], ArrowLeft: tessere[i - 1], Home: tessere[0], End: tessere.at(-1),
      ArrowDown: e.key === 'ArrowDown' && vicinaVerticale(tessere, tessere[i], 'giu'), ArrowUp: e.key === 'ArrowUp' && vicinaVerticale(tessere, tessere[i], 'su') }[e.key];
    if (dest === undefined) return;
    e.preventDefault();
    if (dest) dest.focus(); else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') cerca.focus();
  });
  mostra();
}

export function collega(ctx) { ctx.eventi.addEventListener('apri-libreria', (e) => apriLibreria(ctx, e.detail)); }
