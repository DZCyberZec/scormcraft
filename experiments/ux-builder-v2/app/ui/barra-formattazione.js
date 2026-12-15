// Barra di formattazione sul testo selezionato: grassetto, corsivo, collegamento (http, https, mailto). Niente colori ne evidenziatore.
// Compare sopra la selezione dentro un campo di testo RICCO; usa solo bu.formattaSelezione / bu.rimuoviLink del nucleo
// (un passo annullabile ciascuno: Ctrl+Z la annulla). La selezione e in offset del TESTO SEMPLICE del campo (vedi testo-dom.js).
// Una sola barra flottante alla volta: mentre questa e visibile la barra del blocco si nasconde (body[data-formattazione], pannelli.css).
// Tastiera: Ctrl/Cmd+B, I, K sul testo selezionato; Tab dal testo entra nella barra; frecce tra i pulsanti; Esc o Tab dalla barra
// riporta nel testo con la selezione. Il testo ricco si ricostruisce nel DOM con scriviTesto (nodi, mai innerHTML).
import { h, svgStatico } from './dom.js';
import { leggiTesto, uguali } from './testo-dom.js';
import { trovaBlocco } from '../../core/contenuti.js';
import { TIPI } from '../../core/tipi-blocco.js';
import { formatoSelezione, linkValido, testoSemplice } from '../../core/testo-ricco.js';

const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = MAC ? '⌘' : 'Ctrl+';
const ERRORE_LINK = 'Indirizzo non valido. Deve cominciare con https://, http:// o mailto: (per esempio https://www.esempio.it).';

function iconaLink() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20'); svg.setAttribute('class', 'i'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.append(...svgStatico('<path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2L10 5.8M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2L10 14.2"/>'));
  return svg;
}

// ---------- posizione nel campo: offset del testo semplice <-> punti del DOM ----------
function offset(el, nodo, off) {
  const r = document.createRange();
  r.setStart(el, 0); r.setEnd(nodo, off);
  const n = r.toString().replace(/​/g, '').length + r.cloneContents().querySelectorAll('br').length; // un <br> vale un a capo
  return Math.min(n, leggiTesto(el, false).length); // il <br> finale e solo un segnaposto
}
function punto(el, n) {
  let resto = n;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let nodo = w.nextNode(); nodo; nodo = w.nextNode()) {
    if (nodo.nodeType === Node.TEXT_NODE) { if (resto <= nodo.data.length) return [nodo, resto]; resto -= nodo.data.length; } else if (nodo.nodeName === 'BR') {
      if (resto === 0) return [nodo.parentNode, [...nodo.parentNode.childNodes].indexOf(nodo)];
      resto -= 1;
    }
  }
  return [el, el.childNodes.length];
}
function intervallo(el, da, a) {
  const r = document.createRange();
  r.setStart(...punto(el, da)); r.setEnd(...punto(el, a));
  return r;
}

export function collega(ctx) {
  const { bu } = ctx;
  let snap = null; // { el, bloccoId, voceId, campo, da, a }: la selezione su cui lavora la barra

  // ---------- la barra ----------
  const pulsante = (testo, classe, etichetta, scorciatoia, fai) => h('button', { type: 'button', classe: `bf-bottone ${classe}`, 'aria-label': etichetta, title: scorciatoia ? `${etichetta} (${MOD}${scorciatoia})` : etichetta, 'aria-keyshortcuts': scorciatoia && `${MAC ? 'Meta' : 'Control'}+${scorciatoia}`, onClick: fai }, testo);
  const bGrassetto = pulsante('B', 'bf-g', 'Grassetto', 'B', () => alterna('grassetto'));
  const bCorsivo = pulsante('I', 'bf-c', 'Corsivo', 'I', () => alterna('corsivo'));
  const bLink = pulsante([iconaLink(), h('span', { classe: 'bf-testo' }, 'Link')], 'bf-l', 'Collegamento', 'K', () => apriLink());
  const bTogli = pulsante('Rimuovi link', 'bf-togli', 'Rimuovi il collegamento', null, () => rimuoviLink());
  const azioni = h('div', { classe: 'bf-azioni' }, bGrassetto, bCorsivo, bLink, bTogli);
  const campoLink = h('input', { type: 'text', classe: 'bf-campo', inputmode: 'url', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'https://…', 'aria-label': 'Indirizzo del collegamento', 'aria-describedby': 'bf-errore' });
  const bTogliForm = h('button', { type: 'button', classe: 'bf-bottone bf-togli', onClick: () => rimuoviLink() }, 'Rimuovi link');
  const form = h('form', { classe: 'bf-link', hidden: true, novalidate: true }, campoLink, h('button', { type: 'submit', classe: 'bf-bottone bf-applica' }, 'Applica'), bTogliForm);
  const errore = h('p', { classe: 'bf-errore', id: 'bf-errore', role: 'alert', hidden: true });
  const barra = h('div', { classe: 'barra-formattazione', role: 'toolbar', 'aria-label': 'Formattazione del testo', hidden: true }, azioni, form, errore);
  document.body.append(barra);
  const bottoniVisibili = () => [...barra.querySelectorAll('button')].filter((b) => !b.hidden && !b.closest('[hidden]'));

  // ---------- selezione -> campo del nucleo ----------
  function leggiSelezione() {
    const s = getSelection();
    if (!s.rangeCount || s.isCollapsed) return null;
    const r = s.getRangeAt(0);
    const radice = r.commonAncestorContainer.nodeType === Node.ELEMENT_NODE ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
    const el = radice?.closest('.campo-testo');
    const campo = el?.isConnected && identifica(el);
    if (!campo) return null;
    const da = offset(el, r.startContainer, r.startOffset), a = offset(el, r.endContainer, r.endOffset);
    return a > da ? { el, ...campo, da, a } : null;
  }
  // Il campo del nucleo non e scritto nel DOM: lo si riconosce dal contenuto (solo i campi ricchi del blocco o della voce).
  // shortcut: con due campi ricchi uguali nello stesso blocco vale l'ordine della pagina; si risolve con un data-campo in campoBlocco/campoVoce.
  function identifica(el) {
    const bloccoEl = el.closest('[data-blocco-id]');
    const p = bloccoEl && trovaBlocco(bu.leggi().contenuti, bloccoEl.dataset.bloccoId);
    if (!p) return null;
    const voceEl = el.closest('[data-voce-id]');
    const voce = voceEl && p.blocco.voci?.find((v) => v.id === voceEl.dataset.voceId);
    if (voceEl && !voce) return null;
    const specs = voce ? TIPI[p.blocco.tipo].voci.campi : TIPI[p.blocco.tipo].campi, oggetto = voce ?? p.blocco;
    const ricchi = Object.keys(specs).filter((n) => specs[n].tipo === 'testoRicco');
    const dom = leggiTesto(el, true);
    const uguale = ricchi.filter((n) => uguali(dom, oggetto[n], true));
    if (!uguale.length) return null;
    let campo = uguale[0];
    if (uguale.length > 1) {
      const gemelli = [...(voceEl ?? bloccoEl).querySelectorAll('.campo-testo')].filter((x) => uguali(leggiTesto(x, true), dom, true));
      campo = uguale[Math.min(gemelli.indexOf(el), uguale.length - 1)];
    }
    return { bloccoId: p.blocco.id, voceId: voce?.id ?? null, campo };
  }
  const valoreDi = (s) => {
    const p = trovaBlocco(bu.leggi().contenuti, s.bloccoId);
    if (!p) return null;
    return s.voceId ? p.blocco.voci?.find((v) => v.id === s.voceId)?.[s.campo] : p.blocco[s.campo];
  };

  // ---------- mostra / nascondi / posiziona ----------
  function stato() {
    const v = snap && valoreDi(snap);
    if (v == null || snap.a > testoSemplice(v).length) return false;
    const f = formatoSelezione(v, snap.da, snap.a);
    bGrassetto.setAttribute('aria-pressed', String(f.grassetto));
    bCorsivo.setAttribute('aria-pressed', String(f.corsivo));
    bLink.setAttribute('aria-pressed', f.link === 'misto' ? 'mixed' : String(Boolean(f.link)));
    bTogli.hidden = bTogliForm.hidden = !f.link;
    return true;
  }
  function posiziona() {
    if (!snap || barra.hidden) return;
    if (!snap.el.isConnected) return nascondi();
    const rettangoli = [...intervallo(snap.el, snap.da, snap.a).getClientRects()];
    const tavolo = document.querySelector('.tavolo')?.getBoundingClientRect() ?? { top: 0, left: 0, right: innerWidth, bottom: innerHeight };
    if (!rettangoli.length || rettangoli[0].bottom < tavolo.top || rettangoli.at(-1).top > tavolo.bottom) return nascondi(); // selezione fuori dalla pagina visibile
    const prima = rettangoli[0], ultima = rettangoli.at(-1);
    const l = barra.offsetWidth, a = barra.offsetHeight;
    // a destra non si copre mai la colonna dei comandi delle voci (riga-azioni) ne il pannello sovrapposto
    let destra = tavolo.right - 8;
    const comandi = snap.el.closest('.riga-voce')?.querySelector('.riga-azioni');
    if (comandi && comandi.offsetParent) destra = Math.min(destra, comandi.getBoundingClientRect().left - 8);
    const pannello = document.querySelector('.pannello:not(.chiuso)');
    if (pannello && getComputedStyle(pannello).position === 'absolute') destra = Math.min(destra, pannello.getBoundingClientRect().left - 8);
    const centro = (Math.min(...rettangoli.map((r) => r.left)) + Math.max(...rettangoli.map((r) => r.right))) / 2;
    const x = Math.max(tavolo.left + 8, Math.min(centro - l / 2, destra - l));
    let y = prima.top - a - 8;
    if (y < tavolo.top + 4) y = ultima.bottom + 8; // niente spazio sopra: sotto la selezione
    barra.style.left = `${Math.round(x)}px`; barra.style.top = `${Math.round(y)}px`;
  }
  function mostra(sel) {
    snap = sel;
    if (!stato()) return nascondi();
    barra.hidden = false;
    document.body.dataset.formattazione = 'attiva';
    posiziona();
  }
  function nascondi() {
    snap = null; barra.hidden = true;
    modoLink(false);
    delete document.body.dataset.formattazione;
  }
  function riseleziona() {
    if (!snap?.el.isConnected) return;
    const s = getSelection();
    s.removeAllRanges(); s.addRange(intervallo(snap.el, snap.da, snap.a));
  }
  function ritornaAlTesto() {
    if (!snap) return;
    modoLink(false);
    snap.el.focus({ preventScroll: true });
    riseleziona();
  }

  // ---------- azioni ----------
  function applica(formato) {
    const s = snap;
    if (!s) return null;
    const r = bu.formattaSelezione(s.bloccoId, s.campo, s.da, s.a, formato, s.voceId);
    if (!r.ok) { mostraErrore(r.errore); return r; }
    riseleziona(); stato();
    return r;
  }
  function alterna(chiave) {
    const v = snap && valoreDi(snap);
    if (v == null) return;
    applica({ [chiave]: !formatoSelezione(v, snap.da, snap.a)[chiave] });
  }
  function rimuoviLink() {
    const s = snap;
    if (!s) return;
    const r = bu.rimuoviLink(s.bloccoId, s.campo, s.da, s.a, s.voceId);
    if (!r.ok) return mostraErrore(r.errore);
    riseleziona(); stato();
    ritornaAlTesto();
  }
  function mostraErrore(testo) { errore.textContent = testo; errore.hidden = !testo; if (testo) campoLink.setAttribute('aria-invalid', 'true'); else campoLink.removeAttribute('aria-invalid'); posiziona(); }
  function modoLink(on) {
    azioni.hidden = on; form.hidden = !on; mostraErrore('');
    bLink.setAttribute('aria-expanded', String(on));
  }
  function apriLink() {
    if (!snap) return;
    const v = valoreDi(snap);
    const f = v == null ? {} : formatoSelezione(v, snap.da, snap.a);
    modoLink(true);
    campoLink.value = typeof f.link === 'string' ? f.link : '';
    posiziona();
    campoLink.focus(); campoLink.select();
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = campoLink.value.trim();
    if (!url) return mostraErrore('Scrivi l\'indirizzo del collegamento.');
    if (!linkValido(url)) return mostraErrore(ERRORE_LINK);
    const r = applica({ link: url });
    if (r?.ok) ritornaAlTesto();
  });
  campoLink.addEventListener('input', () => { if (!errore.hidden) mostraErrore(''); });

  // ---------- eventi ----------
  // I pulsanti non rubano il fuoco ne la selezione al testo (tranne il campo dell'indirizzo, che deve poterlo prendere).
  barra.addEventListener('mousedown', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
  barra.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); ritornaAlTesto(); return; }
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo || e.target.closest('input')) return;
    e.preventDefault();
    const b = bottoniVisibili(), i = b.indexOf(document.activeElement);
    b[(i + passo + b.length) % b.length]?.focus();
  });
  document.addEventListener('selectionchange', () => {
    if (barra.contains(document.activeElement)) return; // il fuoco e nella barra: la selezione resta quella salvata
    const sel = leggiSelezione();
    if (sel) mostra(sel); else nascondi();
  });
  document.addEventListener('keydown', (e) => {
    const attivo = document.activeElement;
    const nelCampo = attivo?.classList?.contains('campo-testo');
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && nelCampo && snap && !barra.hidden && snap.el === attivo) {
      e.preventDefault(); bottoniVisibili()[0]?.focus(); return;
    }
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || (!nelCampo && !barra.contains(attivo))) return;
    const k = e.key.toLowerCase();
    if (k !== 'b' && k !== 'i' && k !== 'k') return;
    const sel = nelCampo ? leggiSelezione() : snap;
    if (!sel) { if (nelCampo && k !== 'k' && !identifica(attivo)) e.preventDefault(); return; } // campo senza formattazione: niente grassetto nascosto
    e.preventDefault(); e.stopPropagation();
    if (nelCampo) { snap = sel; stato(); }
    if (k === 'k') apriLink(); else alterna(k === 'b' ? 'grassetto' : 'corsivo');
  }, true);
  addEventListener('scroll', () => requestAnimationFrame(posiziona), true);
  addEventListener('resize', () => requestAnimationFrame(posiziona));
  // Dopo annulla/ripristina o altre modifiche il testo e ridisegnato: la barra segue o sparisce.
  bu.sottoscrivi(() => { if (!snap) return; if (!snap.el.isConnected || !stato()) nascondi(); else { posiziona(); if (barra.contains(document.activeElement)) riseleziona(); } });

  return { scollega() { barra.remove(); delete document.body.dataset.formattazione; } };
}
