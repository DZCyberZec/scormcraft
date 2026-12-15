// Indice del corso (colonna sinistra): corso, capitoli, lezioni. Contratto: montaNavigazione(ctx, contenitore) -> { aggiorna(vista) }.
// - Albero ARIA (tree) con una sola sosta per Tab (roving tabindex) e frecce; righe di altezza fissa e VIRTUALIZZATE:
//   si disegnano solo quelle in vista (+ qualche riga di margine), cosi 500 lezioni costano come 20.
// - Rinomina in linea (doppio clic o F2: Invio conferma, Esc annulla), duplica, elimina (con "Annulla" nel messaggio, mai conferme bloccanti),
//   sposta su/giu (menu, Alt+frecce) e trascinamento con pointer events (anche touch, dalla maniglia), capitoli richiudibili, ricerca.
// - Tutto passa dai comandi del nucleo (bu.*): ogni cosa e annullabile con Ctrl+Z.
// - Sotto i 900 px l'indice e un cassetto: qui il fuoco entra nel cassetto, e intrappolato, Esc lo chiude e rimette il fuoco sul pulsante.
// Esporta anche normalizza()/cercaLezioni() (usati dal "Vai a una lezione" di tastiera.js) e `misure` (tempi di disegno, per i test).
import { h, ordina, svgStatico } from './dom.js';
import { icona } from './icone.js';

const ALTEZZA = 40;   // altezza fissa di ogni riga (= bersaglio minimo): serve alla virtualizzazione
const MARGINE = 6;    // righe disegnate in piu sopra e sotto la finestra visibile

export const misure = { ultimoMs: 0, righe: 0, nodi: 0, disegni: 0 };

export const normalizza = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Lezioni il cui titolo (o quello del capitolo) contiene `q`, ignorando accenti e maiuscole.
export function cercaLezioni(corso, q) {
  const n = normalizza(q).trim();
  const out = [];
  corso.capitoli.forEach((capitolo, ci) => capitolo.lezioni.forEach((lezione, li) => {
    if (!n || normalizza(lezione.titolo).includes(n) || normalizza(capitolo.titolo).includes(n)) out.push({ lezione, capitolo, ci, li });
  }));
  return out;
}

// Icone che non sono in icone.js (non e un file mio): tre puntini e tastiera.
const SVG_LOCALI = {
  altro: '<circle cx="4.5" cy="10" r="1.5" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10" r="1.5" fill="currentColor" stroke="none"/>',
  tasti: '<rect x="2.5" y="5.5" width="15" height="9" rx="2"/><path d="M5.5 9h.01M8.5 9h.01M11.5 9h.01M14.5 9h.01M6.5 12h7"/>',
};
export function iconaLocale(nome, classe = 's') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('class', `i ${classe}`.trim());
  svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.append(...svgStatico(SVG_LOCALI[nome]));
  return svg;
}

export function montaNavigazione(ctx, contenitore) {
  const { bu } = ctx;
  const app = contenitore.closest('.app');
  const stretto = matchMedia('(max-width: 900px)');
  let vista = bu.leggi();
  let righe = [];                    // righe visibili (piatte), una per voce dell'albero
  let indice = new Map();            // chiave -> posizione in `righe`
  const nodi = new Map();            // chiave -> elemento disegnato (solo quelli in vista)
  const chiusi = new Set();          // capitoli richiusi
  let filtro = '';
  let modifica = null;               // chiave della riga in rinomina
  let focoChiave = null;             // riga con tabindex 0 (una sola sosta per Tab)
  let lezioneVista = null;
  let menuAperto = null;

  // ---------- scheletro ----------
  const cerca = h('input', { type: 'search', classe: 'indice-cerca', 'aria-label': 'Cerca nell\'indice', placeholder: 'Cerca una lezione', autocomplete: 'off', spellcheck: 'false' });
  const stato = h('p', { classe: 'indice-stato', role: 'status' });
  const lista = h('div', { classe: 'albero-lista' });
  const bersaglio = h('div', { classe: 'riga-bersaglio', 'aria-hidden': 'true', hidden: true });
  const pista = h('div', { classe: 'albero-pista' }, lista, bersaglio);
  const albero = h('div', { classe: 'albero', role: 'tree', 'aria-label': 'Corso, capitoli e lezioni' }, pista);
  const nuovoCap = h('button', { type: 'button', classe: 'aggiungi-voce', onClick: () => nuovoCapitolo() }, icona('plus', 's'), 'Nuovo capitolo');
  const scorciatoie = h('button', { type: 'button', classe: 'aggiungi-voce', onClick: (e) => ctx.emetti('apri-scorciatoie', { origine: e.currentTarget }) }, iconaLocale('tasti'), 'Scorciatoie da tastiera');
  contenitore.append(h('div', { classe: 'indice-ricerca' }, icona('search', 's'), cerca), stato, albero, h('div', { classe: 'indice-piede' }, nuovoCap, scorciatoie));

  const azioneAnnulla = { azione: { etichetta: 'Annulla', fai: () => ctx.annulla() } };
  const vuoto = (s) => (s.trim() ? s : 'Senza titolo');
  const corto = (s, n = 36) => { const v = vuoto(s); return v.length > n ? `${v.slice(0, n)}…` : v; }; // i messaggi non devono diventare lunghi come un titolo da 5000 caratteri
  const titoloRiga = (r) => (r.t === 'corso' ? r.corso.titolo : r.t === 'cap' ? r.c.titolo : r.t === 'lez' ? r.l.titolo : '');
  const datiDi = (chiave) => righe[indice.get(chiave)];

  // ---------- righe piatte ----------
  function calcolaRighe() {
    const corso = vista.contenuti, q = normalizza(filtro).trim(), out = [{ t: 'corso', chiave: 'k', corso, livello: 1 }];
    corso.capitoli.forEach((c, ci) => {
      if (q) {
        const capTrovato = normalizza(c.titolo).includes(q);
        const trovate = c.lezioni.map((l, li) => ({ l, li })).filter(({ l }) => capTrovato || normalizza(l.titolo).includes(q));
        if (!trovate.length) return;
        out.push({ t: 'cap', chiave: `c:${c.id}`, c, ci, aperto: true, livello: 2 });
        trovate.forEach(({ l, li }) => out.push({ t: 'lez', chiave: `l:${l.id}`, l, c, ci, li, livello: 3 }));
        return;
      }
      const aperto = !chiusi.has(c.id);
      out.push({ t: 'cap', chiave: `c:${c.id}`, c, ci, aperto, livello: 2 });
      if (!aperto) return;
      c.lezioni.forEach((l, li) => out.push({ t: 'lez', chiave: `l:${l.id}`, l, c, ci, li, livello: 3 }));
      out.push({ t: 'nuova', chiave: `n:${c.id}`, c, ci, livello: 3 });
    });
    return out;
  }
  function ricalcola() {
    righe = calcolaRighe();
    indice = new Map(righe.map((r, i) => [r.chiave, i]));
    if (!indice.has(focoChiave)) focoChiave = indice.has(`l:${vista.selezione.lezioneId}`) ? `l:${vista.selezione.lezioneId}` : righe[0].chiave;
    if (modifica && !indice.has(modifica)) modifica = null;
    if (filtro.trim()) { const n = righe.filter((r) => r.t === 'lez').length; stato.textContent = n ? `${n} ${n === 1 ? 'lezione trovata' : 'lezioni trovate'}` : 'Nessuna lezione trovata'; } else stato.textContent = '';
    stato.hidden = !filtro.trim();
    disegna();
  }

  // ---------- disegno virtualizzato ----------
  function creaRiga(r) {
    const rif = { sig: '', y: -1, roving: null };
    const testo = h('span', { classe: 'riga-testo' });
    const input = h('input', { type: 'text', classe: 'riga-input', 'aria-label': 'Nuovo nome', autocomplete: 'off', spellcheck: 'false', hidden: true });
    let voce;
    if (r.t === 'cap') {
      rif.num = h('span', { classe: 'riga-num', 'aria-hidden': 'true' }); rif.conta = h('span', { classe: 'riga-conta', 'aria-hidden': 'true' });
      voce = h('span', { classe: 'nav-voce' }, icona('chev-right', 's riga-chev'), rif.num, testo, rif.conta);
    } else if (r.t === 'nuova') voce = h('span', { classe: 'nav-voce aggiungi' }, icona('plus', 's'), testo);
    else voce = h('span', { classe: `nav-voce${r.t === 'lez' ? ' lezione-voce' : ''}` }, icona(r.t === 'corso' ? 'book' : 'file', 's'), testo);
    const el = h('div', { classe: `riga riga-${r.t}`, role: 'treeitem', tabindex: '-1', 'aria-level': String(r.livello), dati: { chiave: r.chiave } },
      (r.t === 'lez' || r.t === 'cap') && h('span', { classe: 'riga-grip', 'aria-hidden': 'true', title: 'Trascina per spostare' }), voce, input);
    if (r.t !== 'nuova') {
      rif.menu = h('button', { type: 'button', classe: 'riga-menu', tabindex: '-1', 'aria-haspopup': 'menu' }, iconaLocale('altro'));
      el.append(rif.menu);
    }
    Object.assign(rif, { testo, input, voce });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); chiudiModifica(true, true); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudiModifica(false, true); }
    });
    input.addEventListener('blur', () => { if (modifica === r.chiave) chiudiModifica(true, false); });
    el.rif = rif;
    return el;
  }

  function aggiornaRiga(el, r, i) {
    const rif = el.rif, corrente = r.t === 'lez' && r.l.id === vista.selezione.lezioneId;
    const titolo = titoloRiga(r), inModifica = modifica === r.chiave;
    const contiene = r.t === 'cap' && !r.aperto && r.c.lezioni.some((l) => l.id === vista.selezione.lezioneId);
    const sig = [titolo, r.aperto, r.ci, r.li, corrente, contiene, r.t === 'cap' ? r.c.lezioni.length : '', vista.contenuti.capitoli.length, inModifica].join('\u0001');
    if (sig !== rif.sig) {
      rif.sig = sig;
      const nome = r.t === 'nuova' ? 'Nuova lezione' : vuoto(titolo);
      rif.testo.textContent = nome;
      rif.voce.title = r.t === 'nuova' ? `Aggiungi una lezione a «${vuoto(r.c.titolo)}»` : nome;
      el.classList.toggle('corrente', corrente); el.classList.toggle('contiene-corrente', contiene); el.classList.toggle('in-modifica', inModifica);
      rif.voce.hidden = inModifica; rif.input.hidden = !inModifica;
      if (corrente) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
      if (r.t === 'cap') {
        el.setAttribute('aria-expanded', String(r.aperto));
        el.setAttribute('aria-label', `Capitolo ${r.ci + 1}: ${nome}, ${r.c.lezioni.length} ${r.c.lezioni.length === 1 ? 'lezione' : 'lezioni'}`);
        el.setAttribute('aria-posinset', String(r.ci + 1)); el.setAttribute('aria-setsize', String(vista.contenuti.capitoli.length));
        rif.num.textContent = String(r.ci + 1); rif.conta.textContent = String(r.c.lezioni.length);
      } else if (r.t === 'lez') {
        el.setAttribute('aria-label', nome); el.setAttribute('aria-posinset', String(r.li + 1)); el.setAttribute('aria-setsize', String(r.c.lezioni.length));
      } else if (r.t === 'nuova') el.setAttribute('aria-label', `Aggiungi una lezione a «${vuoto(r.c.titolo)}»`);
      else { el.setAttribute('aria-label', `Corso: ${nome}`); el.setAttribute('aria-expanded', 'true'); }
      rif.menu?.setAttribute('aria-label', `Azioni: ${nome}`);
    }
    const y = i * ALTEZZA;
    if (rif.y !== y) { el.style.transform = `translateY(${y}px)`; rif.y = y; }
    const roving = r.chiave === focoChiave;
    if (rif.roving !== roving) { el.tabIndex = roving ? 0 : -1; if (rif.menu) rif.menu.tabIndex = roving ? 0 : -1; rif.roving = roving; }
  }

  function disegna() {
    const t0 = performance.now();
    const n = righe.length, alt = albero.clientHeight || 480;
    pista.style.height = `${n * ALTEZZA}px`;
    const da = Math.max(0, Math.floor(albero.scrollTop / ALTEZZA) - MARGINE), a = Math.min(n, Math.ceil((albero.scrollTop + alt) / ALTEZZA) + MARGINE);
    const posizioni = new Set();
    for (let i = da; i < a; i++) posizioni.add(i);
    for (const k of [focoChiave, modifica, drag?.attivo ? drag.r.chiave : null]) if (indice.has(k)) posizioni.add(indice.get(k)); // queste righe non spariscono mai (fuoco, rinomina, trascinamento)
    const voluti = [...posizioni].sort((x, y) => x - y).map((i) => {
      const r = righe[i];
      let el = nodi.get(r.chiave);
      if (!el) { el = creaRiga(r); nodi.set(r.chiave, el); }
      aggiornaRiga(el, r, i);
      return el;
    });
    const insieme = new Set(voluti);
    for (const [k, el] of nodi) if (!insieme.has(el)) { nodi.delete(k); el.remove(); }
    ordina(lista, voluti);
    Object.assign(misure, { ultimoMs: performance.now() - t0, righe: n, nodi: lista.children.length, disegni: misure.disegni + 1 });
  }

  function scorriA(chiave) {
    const i = indice.get(chiave);
    if (i === undefined) return;
    const alt = albero.clientHeight || 480, su = i * ALTEZZA;
    if (su < albero.scrollTop) albero.scrollTop = su;
    else if (su + ALTEZZA > albero.scrollTop + alt) albero.scrollTop = su + ALTEZZA - alt;
  }
  function focalizza(chiave) {
    if (!indice.has(chiave)) return;
    focoChiave = chiave; scorriA(chiave); disegna();
    nodi.get(chiave)?.focus({ preventScroll: true });
  }
  let rotella = 0;
  albero.addEventListener('scroll', () => { if (!rotella) rotella = requestAnimationFrame(() => { rotella = 0; disegna(); }); }, { passive: true });
  new ResizeObserver(() => disegna()).observe(albero);

  // ---------- azioni ----------
  function inizia(chiave) {
    const r = datiDi(chiave);
    if (!r || r.t === 'nuova') return;
    modifica = chiave; scorriA(chiave); disegna();
    const input = nodi.get(chiave).rif.input;
    input.value = titoloRiga(r); input.focus(); input.select();
  }
  function chiudiModifica(conferma, rifocalizza) {
    const chiave = modifica;
    if (!chiave) return;
    modifica = null;
    const r = datiDi(chiave), input = nodi.get(chiave)?.rif.input;
    if (conferma && r && input) {
      const v = input.value.trim();
      if (!v) ctx.annuncia('Il titolo non può essere vuoto: ho lasciato quello di prima.', { tipo: 'errore' });
      else if (v !== titoloRiga(r)) {
        ctx.esito(r.t === 'corso' ? bu.rinominaCorso(v) : r.t === 'cap' ? bu.rinominaCapitolo(r.c.id, v) : bu.rinominaLezione(r.l.id, v));
        bu.chiudiGruppo();
      }
    }
    disegna();
    if (rifocalizza) focalizza(chiave);
  }
  function attiva(chiave) {
    const r = datiDi(chiave);
    if (!r) return;
    focoChiave = chiave;
    if (r.t === 'lez') bu.apriLezione(r.l.id);
    else if (r.t === 'cap') imposta(r.c.id, !!r.aperto && !filtro.trim());
    else if (r.t === 'nuova') nuovaLezione(r.c.id);
  }
  function imposta(capitoloId, chiudi) { // apre o richiude un capitolo (non durante la ricerca: li' si vedono tutti)
    if (filtro.trim()) return;
    if (chiudi) chiusi.add(capitoloId); else chiusi.delete(capitoloId);
    ricalcola();
  }
  function nuovaLezione(capitoloId) {
    chiusi.delete(capitoloId);
    const r = ctx.esito(bu.aggiungiLezione(capitoloId));
    if (r.ok) { ricalcola(); scorriA(`l:${r.id}`); disegna(); ctx.focalizzaTitolo(); getSelection().selectAllChildren(document.activeElement); } // il nome provvisorio si sovrascrive scrivendo
  }
  function nuovoCapitolo() {
    if (filtro) { cerca.value = ''; filtro = ''; }
    const r = ctx.esito(bu.aggiungiCapitolo());
    if (r.ok) { ricalcola(); inizia(`c:${r.id}`); }
  }
  function nuovoCorso() {
    const r = ctx.esito(bu.nuovoCorso('Nuovo corso'));
    if (!r.ok) return;
    cerca.value = ''; filtro = ''; chiusi.clear(); albero.scrollTop = 0; ricalcola();
    ctx.annuncia('Nuovo corso vuoto creato. Il corso di prima torna con Annulla.', azioneAnnulla);
    inizia('k');
  }
  function duplica(chiave) {
    const r = datiDi(chiave);
    if (r?.t !== 'lez') return;
    const x = ctx.esito(bu.duplicaLezione(r.l.id));
    if (!x.ok) return;
    ctx.annuncia('Lezione duplicata: ora stai modificando la copia.', azioneAnnulla);
    focalizza(`l:${x.id}`);
  }
  function elimina(chiave) {
    const r = datiDi(chiave);
    if (!r || (r.t !== 'lez' && r.t !== 'cap')) return;
    const nome = corto(titoloRiga(r)), nLez = r.t === 'cap' ? r.c.lezioni.length : 0;
    const x = ctx.esito(r.t === 'lez' ? bu.eliminaLezione(r.l.id) : bu.eliminaCapitolo(r.c.id));
    if (!x.ok) return;
    ctx.annuncia(r.t === 'lez' ? `Lezione «${nome}» eliminata.` : `Capitolo «${nome}» eliminato${nLez ? ` con ${nLez} ${nLez === 1 ? 'lezione' : 'lezioni'}` : ''}.`, azioneAnnulla);
    focalizza(`l:${bu.leggi().selezione.lezioneId}`);
  }
  function sposta(chiave, dir) {
    const r = datiDi(chiave);
    if (!r || (r.t !== 'lez' && r.t !== 'cap')) return;
    if (r.t === 'lez') {
      const x = ctx.esito(bu.spostaLezione(r.l.id, dir));
      if (x.ok && x.cambiato !== false) annunciaLezione(x);
    } else {
      const x = ctx.esito(bu.spostaCapitolo(r.c.id, dir));
      if (x.ok && x.cambiato !== false) ctx.annuncia(`Capitolo spostato in posizione ${x.indice + 1} di ${vista.contenuti.capitoli.length}.`, azioneAnnulla);
    }
    focalizza(chiave);
  }
  function annunciaLezione(x) {
    const c = vista.contenuti.capitoli.find((k) => k.id === x.capitoloId);
    ctx.annuncia(`Lezione spostata in «${corto(c?.titolo ?? '')}», posizione ${x.indice + 1} di ${c?.lezioni.length}.`, azioneAnnulla);
  }

  // ---------- menu "Azioni" di una riga (fuori dall'albero: non viene tagliato dallo scorrimento) ----------
  function vociMenu(r) {
    const v = (icn, testo, tasto, fai) => ({ icn, testo, tasto, fai });
    if (r.t === 'corso') return [v('pencil', 'Rinomina il corso', 'F2', () => inizia(r.chiave)), v('plus', 'Nuovo corso vuoto', '', nuovoCorso)];
    if (r.t === 'lez') return [v('pencil', 'Rinomina', 'F2', () => inizia(r.chiave)), v('copy', 'Duplica', 'Ctrl+D', () => duplica(r.chiave)), v('up', 'Sposta su', 'Alt+↑', () => sposta(r.chiave, 'su')), v('down', 'Sposta giù', 'Alt+↓', () => sposta(r.chiave, 'giu')), v('trash', 'Elimina', 'Canc', () => elimina(r.chiave))];
    return [v('pencil', 'Rinomina', 'F2', () => inizia(r.chiave)), v('plus', 'Nuova lezione', '', () => nuovaLezione(r.c.id)), v('up', 'Sposta su', 'Alt+↑', () => sposta(r.chiave, 'su')), v('down', 'Sposta giù', 'Alt+↓', () => sposta(r.chiave, 'giu')), v('trash', 'Elimina il capitolo', 'Canc', () => elimina(r.chiave))];
  }
  function chiudiMenu(rifocalizza = false) {
    if (!menuAperto) return;
    const { el, chiave } = menuAperto;
    menuAperto = null; el.remove();
    document.removeEventListener('pointerdown', fuoriMenu, true);
    if (rifocalizza) focalizza(chiave);
  }
  function fuoriMenu(e) { if (menuAperto && !menuAperto.el.contains(e.target) && !e.target.closest?.('.riga-menu')) chiudiMenu(); }
  function apriMenu(chiave, bottone) {
    const r = datiDi(chiave);
    if (!r) return;
    chiudiMenu();
    focoChiave = chiave;
    const voci = vociMenu(r);
    const el = h('div', { classe: 'menu menu-nav', role: 'menu', 'aria-label': `Azioni: ${vuoto(titoloRiga(r))}` },
      voci.map((x) => h('button', { type: 'button', role: 'menuitem', classe: `menu-voce${x.icn === 'trash' ? ' pericolo' : ''}`, tabindex: '-1', onClick: () => { chiudiMenu(); x.fai(); } },
        icona(x.icn), h('span', { classe: 'menu-testo' }, x.testo), x.tasto && h('kbd', null, x.tasto))));
    document.body.append(el);
    const b = bottone.getBoundingClientRect(), w = el.offsetWidth, alt = el.offsetHeight;
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, b.right - w))}px`;
    el.style.top = `${b.bottom + 4 + alt > innerHeight - 8 ? Math.max(8, b.top - alt - 4) : b.bottom + 4}px`;
    const items = () => [...el.querySelectorAll('[role="menuitem"]')];
    el.addEventListener('keydown', (e) => {
      const v = items(), i = v.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); v[(i + 1) % v.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); v[(i - 1 + v.length) % v.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); v[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); v[v.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudiMenu(true); }
      else if (e.key === 'Tab') { e.preventDefault(); chiudiMenu(true); }
    });
    menuAperto = { el, chiave };
    document.addEventListener('pointerdown', fuoriMenu, true);
    items()[0].focus();
  }

  // ---------- eventi sull'albero (delegati) ----------
  let finePrimaDrag = 0;
  albero.addEventListener('click', (e) => {
    if (performance.now() - finePrimaDrag < 60) { e.preventDefault(); e.stopPropagation(); return; } // il clic che chiude un trascinamento non e una scelta
    const riga = e.target.closest('.riga');
    if (!riga || e.target.closest('.riga-input, .riga-grip')) return;
    const chiave = riga.dataset.chiave;
    if (e.target.closest('.riga-menu')) apriMenu(chiave, e.target.closest('.riga-menu'));
    else attiva(chiave);
  }, true);
  albero.addEventListener('dblclick', (e) => {
    const riga = e.target.closest('.riga');
    if (riga && !e.target.closest('.riga-menu, .riga-input')) inizia(riga.dataset.chiave);
  });
  albero.addEventListener('focusin', (e) => {
    const riga = e.target.closest?.('.riga');
    if (!riga || riga.dataset.chiave === focoChiave) return;
    const prima = nodi.get(focoChiave);
    focoChiave = riga.dataset.chiave;
    if (prima) { prima.tabIndex = -1; if (prima.rif.menu) prima.rif.menu.tabIndex = -1; prima.rif.roving = false; }
    riga.tabIndex = 0; if (riga.rif.menu) riga.rif.menu.tabIndex = 0; riga.rif.roving = true;
  });
  albero.addEventListener('keydown', (e) => {
    const riga = e.target.closest?.('.riga');
    if (!riga || e.target.matches('input')) return;
    const chiave = riga.dataset.chiave, r = datiDi(chiave), i = indice.get(chiave);
    if (!r) return;
    const vai = (k) => focalizza(righe[Math.max(0, Math.min(righe.length - 1, k))].chiave);
    let gestito = true;
    if (e.target !== riga) { // sul pulsante "Azioni": solo ritorno alla riga
      if (e.key === 'ArrowLeft' || e.key === 'Escape') focalizza(chiave); else gestito = false;
    } else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'd') duplica(chiave);
    else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) sposta(chiave, e.key === 'ArrowUp' ? 'su' : 'giu');
    else if (e.ctrlKey || e.metaKey || e.altKey) gestito = false;
    else if (e.key === 'ArrowDown') vai(i + 1);
    else if (e.key === 'ArrowUp') { if (i === 0) cerca.focus(); else vai(i - 1); }
    else if (e.key === 'Home') vai(0);
    else if (e.key === 'End') vai(righe.length - 1);
    else if (e.key === 'ArrowRight') { if (r.t === 'cap' && !r.aperto && !filtro.trim()) { imposta(r.c.id, false); focalizza(chiave); } else if (r.t === 'cap') vai(i + 1); else gestito = false; }
    else if (e.key === 'ArrowLeft') {
      if (r.t === 'cap' && r.aperto && !filtro.trim()) { imposta(r.c.id, true); focalizza(chiave); } else if (r.t === 'lez' || r.t === 'nuova') focalizza(`c:${r.c.id}`); else gestito = false;
    } else if (e.key === 'Enter' || e.key === ' ') { const v = riga.querySelector('.lezione-voce'); if (v) v.click(); else attiva(chiave); }
    else if (e.key === 'F2') inizia(chiave);
    else if (e.key === 'Delete') elimina(chiave);
    else if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { if (r.t !== 'nuova') apriMenu(chiave, riga.rif.menu); }
    else gestito = false;
    if (gestito) { e.preventDefault(); e.stopPropagation(); }
  });

  // ---------- ricerca ----------
  cerca.addEventListener('input', () => { filtro = cerca.value; albero.scrollTop = 0; ricalcola(); });
  cerca.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cerca.value) { e.preventDefault(); e.stopPropagation(); cerca.value = ''; filtro = ''; ricalcola(); }
    else if (e.key === 'ArrowDown' || (e.key === 'Enter' && filtro.trim())) { e.preventDefault(); focalizza(righe.find((r) => r.t === 'lez')?.chiave ?? righe[0].chiave); }
  });

  // ---------- trascinamento di lezioni e capitoli (pointer events: mouse, penna, touch dalla maniglia) ----------
  let drag = null;
  const yPista = (cy) => cy - albero.getBoundingClientRect().top + albero.scrollTop;
  function destinazione(y) {
    const dr = drag.r;
    if (dr.t === 'lez') {
      const k = Math.max(0, Math.min(righe.length - 1, Math.floor(y / ALTEZZA))), r = righe[k], sopra = (y - k * ALTEZZA) / ALTEZZA < 0.5;
      let capId, gap, linea, dentro = null;
      if (r.t === 'lez') { capId = r.c.id; gap = r.li + (sopra ? 0 : 1); linea = (k + (sopra ? 0 : 1)) * ALTEZZA; }
      else if (r.t === 'nuova') { capId = r.c.id; gap = r.c.lezioni.length; linea = k * ALTEZZA; }
      else if (r.t === 'cap' && r.aperto) { capId = r.c.id; gap = 0; linea = (k + 1) * ALTEZZA; }
      else if (r.t === 'cap') { capId = r.c.id; gap = r.c.lezioni.length; dentro = r.chiave; }
      else return null;
      const stesso = capId === dr.c.id, finale = stesso && gap > dr.li ? gap - 1 : gap;
      return { capId, indice: finale, linea, dentro, noop: stesso && finale === dr.li };
    }
    const inizi = righe.flatMap((r, k) => (r.t === 'cap' ? [k] : []));
    let g = inizi.length;
    for (let c = 0; c < inizi.length; c++) { const fine = inizi[c + 1] ?? righe.length; if (y < ((inizi[c] + fine) / 2) * ALTEZZA) { g = c; break; } }
    const finale = g > dr.ci ? g - 1 : g;
    return { indice: finale, linea: (inizi[g] ?? righe.length) * ALTEZZA, noop: finale === dr.ci };
  }
  function mostraBersaglio() {
    nodi.forEach((el) => el.classList.remove('bersaglio-dentro'));
    const d = drag.dest;
    bersaglio.hidden = !d || d.noop || !!d.dentro;
    if (d && !bersaglio.hidden) bersaglio.style.transform = `translateY(${d.linea - 1}px)`;
    if (d?.dentro && !d.noop) nodi.get(d.dentro)?.classList.add('bersaglio-dentro');
  }
  function muoviDrag() {
    drag.fantasma.style.transform = `translate(${drag.px + 14}px, ${drag.py + 10}px)`;
    drag.dest = destinazione(yPista(drag.py));
    mostraBersaglio();
  }
  function ciclo() {
    if (!drag?.attivo) return;
    const rc = albero.getBoundingClientRect(), soglia = 44;
    const v = drag.py < rc.top + soglia ? -(1 - (drag.py - rc.top) / soglia) : drag.py > rc.bottom - soglia ? 1 - (rc.bottom - drag.py) / soglia : 0;
    if (v) { albero.scrollTop += Math.round(Math.max(-1, Math.min(1, v)) * 16); muoviDrag(); }
    drag.raf = requestAnimationFrame(ciclo);
  }
  function avviaDrag(e) {
    const dr = drag.r;
    drag.attivo = true;
    chiudiMenu();
    drag.fantasma = h('div', { classe: 'fantasma-nav', 'aria-hidden': 'true' }, icona(dr.t === 'cap' ? 'book' : 'file', 's'), vuoto(titoloRiga(dr)));
    document.body.append(drag.fantasma);
    document.body.classList.add('trascinando-indice');
    nodi.get(dr.chiave)?.classList.add('in-trascinamento');
    try { albero.setPointerCapture(e.pointerId); } catch { /* puntatore gia terminato */ }
    document.addEventListener('keydown', escDrag, true);
    drag.raf = requestAnimationFrame(ciclo);
  }
  function escDrag(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fineDrag(false); ctx.annuncia('Spostamento annullato: nulla è cambiato.'); } }
  function fineDrag(conferma) {
    if (!drag) return;
    const d = drag;
    drag = null;
    cancelAnimationFrame(d.raf);
    document.removeEventListener('keydown', escDrag, true);
    document.body.classList.remove('trascinando-indice');
    d.fantasma?.remove(); bersaglio.hidden = true;
    nodi.forEach((el) => el.classList.remove('bersaglio-dentro', 'in-trascinamento'));
    if (!d.attivo) return;
    finePrimaDrag = performance.now();
    if (conferma && d.dest && !d.dest.noop) {
      if (d.r.t === 'lez') {
        const x = ctx.esito(bu.spostaLezione(d.r.l.id, { capitoloId: d.dest.capId, indice: d.dest.indice }));
        if (x.ok && x.cambiato !== false) annunciaLezione(x);
      } else {
        const x = ctx.esito(bu.spostaCapitolo(d.r.c.id, d.dest.indice));
        if (x.ok && x.cambiato !== false) ctx.annuncia(`Capitolo spostato in posizione ${x.indice + 1} di ${vista.contenuti.capitoli.length}.`, azioneAnnulla);
      }
    }
    disegna();
  }
  albero.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || filtro.trim() || e.target.closest('.riga-menu, .riga-input')) return;
    const riga = e.target.closest('.riga'), r = riga && datiDi(riga.dataset.chiave);
    if (!r || (r.t !== 'lez' && r.t !== 'cap')) return;
    if (e.pointerType !== 'mouse' && !e.target.closest('.riga-grip')) return; // con il dito la lista scorre: si trascina dalla maniglia
    drag = { r, id: e.pointerId, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, attivo: false, dest: null };
  });
  albero.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.px = e.clientX; drag.py = e.clientY;
    if (!drag.attivo) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return; avviaDrag(e); }
    muoviDrag();
  });
  albero.addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) fineDrag(true); });
  albero.addEventListener('pointercancel', () => fineDrag(false));
  albero.addEventListener('lostpointercapture', (e) => { if (drag?.attivo && e.target === albero) fineDrag(false); }); // con il dito la cattura implicita passa all'albero: il suo 'lost' sulla maniglia non e una fine

  // ---------- cassetto sotto i 900 px: fuoco dentro, trappola, Esc, clic fuori ----------
  const cassettoAperto = () => stretto.matches && app.classList.contains('indice-aperto');
  const pulsanteIndice = () => document.querySelector('.btn-indice');
  let eraAperto = false, chiusoConEsc = false;
  new MutationObserver(() => {
    const aperto = app.classList.contains('indice-aperto');
    pulsanteIndice()?.setAttribute('aria-pressed', String(aperto)); // la scelta di una lezione chiude il cassetto senza passare dal pulsante
    if (aperto === eraAperto) return;
    eraAperto = aperto;
    if (aperto && stretto.matches) setTimeout(() => focalizza(indice.has(focoChiave) ? focoChiave : righe[0].chiave), 30); // dopo che il cassetto e visibile (rAF e sospeso nelle schede in secondo piano)
    else if (!aperto && contenitore.contains(document.activeElement) || (!aperto && document.activeElement === document.body)) {
      const conEsc = chiusoConEsc;
      setTimeout(() => (conEsc ? pulsanteIndice()?.focus() : ctx.focalizzaTitolo()), 0);
      chiusoConEsc = false;
    }
  }).observe(app, { attributes: true, attributeFilter: ['class'] });
  contenitore.addEventListener('keydown', (e) => {
    if (!cassettoAperto()) return;
    if (e.key === 'Escape') { e.preventDefault(); chiusoConEsc = true; pulsanteIndice()?.click(); return; }
    if (e.key !== 'Tab') return;
    const f = [...contenitore.querySelectorAll('input, button, [tabindex="0"]')].filter((x) => x.tabIndex >= 0 && !x.disabled && !x.closest('[hidden]') && x.getClientRects().length);
    if (!f.length) return;
    const primo = f[0], ultimo = f[f.length - 1];
    if (e.shiftKey && document.activeElement === primo) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primo.focus(); }
  });
  document.addEventListener('pointerdown', (e) => { if (cassettoAperto() && !contenitore.contains(e.target) && !pulsanteIndice()?.contains(e.target) && !e.target.closest('.menu-nav, dialog')) { chiusoConEsc = true; pulsanteIndice()?.click(); } });

  return {
    aggiorna(v) {
      const t0 = performance.now();
      vista = v;
      if (v.selezione.lezioneId !== lezioneVista) { // la lezione corrente e sempre in vista (anche se il suo capitolo era richiuso)
        lezioneVista = v.selezione.lezioneId;
        const pos = v.contenuti.capitoli.find((c) => c.lezioni.some((l) => l.id === lezioneVista));
        if (pos) chiusi.delete(pos.id);
        if (!contenitore.contains(document.activeElement)) focoChiave = `l:${lezioneVista}`;
        ricalcola(); scorriA(`l:${lezioneVista}`); disegna();
      } else ricalcola();
      misure.ultimoMs = performance.now() - t0;
    },
  };
}
