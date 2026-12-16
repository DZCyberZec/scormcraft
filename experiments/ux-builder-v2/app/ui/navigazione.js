// Indice del corso (colonna sinistra): corso, capitoli, lezioni. Contratto: montaNavigazione(ctx, contenitore) -> { aggiorna(vista), cassetto }.
// - Albero ARIA (tree) con una sola sosta per Tab (roving tabindex) e frecce; righe VIRTUALIZZATE (altezza 40 px, 56 se il titolo va su due linee; offset cumulati, ricerca binaria):
//   si disegnano solo quelle in vista (+ qualche riga di margine), cosi 500 lezioni costano come 20.
// - Rinomina in linea (doppio clic o F2: Invio conferma, Esc annulla), duplica, elimina (con "Annulla" nel messaggio, mai conferme bloccanti),
//   sposta su/giu (menu, Alt+frecce), capitoli richiudibili, ricerca. Tutto passa dai comandi del nucleo (bu.*): ogni cosa e annullabile con Ctrl+Z.
// Moduli: navigazione-modello.js (righe e ricerca, senza DOM), menu-azioni.js (menu Azioni, condiviso con le voci dei blocchi), navigazione-trascinamento.js (+ trascinamento-puntatore.js),
// navigazione-cassetto.js (sotto i 900 px l'indice e un cassetto: `cassetto.apri()`, `cassetto.chiudi()`, `cassetto.aperto()`).
// Esporta anche normalizza()/cercaLezioni() (usati dal "Vai a una lezione" di tastiera.js) e `misure` (tempi di disegno, per i test).
import { h, ordina, svgStatico } from './dom.js';
import { icona } from './icone.js';
import { calcolaOffset, calcolaRighe, corto, intervalloVisibile, normalizza, titoloRiga, vuoto } from './navigazione-modello.js';
import { montaCassetto } from './navigazione-cassetto.js';
import { montaTrascinamentoAlbero } from './navigazione-trascinamento.js';

export { normalizza, cercaLezioni } from './navigazione-modello.js';

const MARGINE = 6;    // righe disegnate in piu sopra e sotto la finestra visibile

export const misure = { ultimoMs: 0, righe: 0, nodi: 0, disegni: 0 };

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
  let vista = bu.leggi();
  let righe = [];                    // righe visibili (piatte), una per voce dell'albero
  let indice = new Map();            // chiave -> posizione in `righe`
  let offset = [0];                  // y cumulate delle righe (offset[i] = inizio della riga i, l'ultimo = altezza totale)
  let larghezzaAlbero = 0;
  const nodi = new Map();            // chiave -> elemento disegnato (solo quelli in vista)
  const chiusi = new Set();          // capitoli richiusi
  let filtro = '';
  let modifica = null;               // chiave della riga in rinomina
  let focoChiave = null;             // riga con tabindex 0 (una sola sosta per Tab)
  let lezioneVista = null;
  const menu = ctx.menu; // menu delle azioni condiviso (ui/menu-azioni.js): uno solo aperto alla volta in tutta l'app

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
  const datiDi = (chiave) => righe[indice.get(chiave)];

  // ---------- righe piatte ----------
  function ricalcola() {
    righe = calcolaRighe(vista.contenuti, filtro, chiusi);
    indice = new Map(righe.map((r, i) => [r.chiave, i]));
    if (!indice.has(focoChiave)) focoChiave = indice.has(`l:${vista.selezione.lezioneId}`) ? `l:${vista.selezione.lezioneId}` : righe[0].chiave;
    if (modifica && !indice.has(modifica)) modifica = null;
    ricalcolaOffset();
    if (filtro.trim()) { const n = righe.filter((r) => r.t === 'lez').length; stato.textContent = n ? `${n} ${n === 1 ? 'lezione trovata' : 'lezioni trovate'}` : 'Nessuna lezione trovata'; } else stato.textContent = '';
    stato.hidden = !filtro.trim();
    disegna();
  }

  // ---------- altezze delle righe (titoli lunghi su due linee) ----------
  // Una sola lettura del DOM per tipo di riga (non per riga): font e spazio che resta al testo, misurati su una riga di prova nascosta.
  const canvas = document.createElement('canvas').getContext('2d'), cacheMisure = new Map();
  let dimensioni = null; // { cap: { px, font }, lez: { px, font } }
  function misuraDimensioni() {
    const out = {};
    for (const t of ['cap', 'lez']) {
      const el = creaRiga({ t }); el.style.visibility = 'hidden'; el.style.width = `${albero.clientWidth}px`;
      el.rif.testo.textContent = 'x'.repeat(400); lista.append(el);
      const cs = getComputedStyle(el.rif.testo);
      out[t] = { px: el.rif.testo.clientWidth - 20, font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}` }; // -20: spazio per il numero di lezioni a piu cifre
      el.remove();
    }
    return out;
  }
  function ricalcolaOffset() {
    if (!dimensioni || albero.clientWidth !== larghezzaAlbero) { larghezzaAlbero = albero.clientWidth; dimensioni = larghezzaAlbero ? misuraDimensioni() : null; }
    if (!dimensioni) { offset = calcolaOffset(righe, {}, () => 0); return; } // albero non visibile (cassetto chiuso): righe a una linea
    const misura = (t, tipo) => { const font = dimensioni[tipo].font, k = `${font}\u0001${t}`; let w = cacheMisure.get(k); if (w === undefined) { canvas.font = font; w = canvas.measureText(t).width; cacheMisure.set(k, w); } return w; };
    const larghezze = { cap: dimensioni.cap.px, lez: dimensioni.lez.px };
    offset = calcolaOffset(righe, larghezze, misura);
  }

  // ---------- disegno virtualizzato ----------
  function creaRiga(r) {
    const rif = { sig: '', y: -1, alt: 0, roving: null };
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
      rif.menu = h('button', { type: 'button', classe: 'riga-menu', tabindex: '-1', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, iconaLocale('altro'));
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
      const nomeNuova = r.t === 'nuova' ? `Nuova lezione in «${vuoto(r.c.titolo)}»` : ''; // il nome accessibile contiene il testo visibile (2.5.3)
      rif.testo.textContent = nome;
      rif.voce.title = r.t === 'nuova' ? nomeNuova : nome;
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
      } else if (r.t === 'nuova') el.setAttribute('aria-label', nomeNuova);
      else { el.setAttribute('aria-label', `Corso: ${nome}`); el.setAttribute('aria-expanded', 'true'); }
      rif.menu?.setAttribute('aria-label', `Azioni: ${nome}`);
    }
    const y = offset[i], alt = offset[i + 1] - y;
    if (rif.y !== y) { el.style.transform = `translateY(${y}px)`; rif.y = y; }
    if (rif.alt !== alt) { el.style.height = `${alt}px`; rif.alt = alt; }
    const roving = r.chiave === focoChiave;
    if (rif.roving !== roving) { el.tabIndex = roving ? 0 : -1; if (rif.menu) rif.menu.tabIndex = roving ? 0 : -1; rif.roving = roving; }
  }

  function disegna() {
    const t0 = performance.now();
    const n = righe.length, alt = albero.clientHeight || 480;
    pista.style.height = `${offset[n]}px`;
    const [da, a] = intervalloVisibile(offset, albero.scrollTop, alt, MARGINE);
    const posizioni = new Set();
    for (let i = da; i < a; i++) posizioni.add(i);
    for (const k of [focoChiave, modifica, trascina.chiave()]) if (indice.has(k)) posizioni.add(indice.get(k)); // queste righe non spariscono mai (fuoco, rinomina, trascinamento)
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
    const alt = (albero.clientHeight || 480) - (document.querySelector('.avviso-stato')?.offsetHeight ?? 0), su = offset[i], giu = offset[i + 1]; // il messaggio di stato sta sopra le ultime righe: la riga col fuoco non ci finisce sotto
    if (su < albero.scrollTop) albero.scrollTop = su;
    else if (giu > albero.scrollTop + alt) albero.scrollTop = giu - alt;
  }
  function focalizza(chiave) {
    if (!indice.has(chiave)) return;
    focoChiave = chiave; scorriA(chiave); disegna();
    nodi.get(chiave)?.focus({ preventScroll: true });
  }
  let rotella = 0;
  albero.addEventListener('scroll', () => { if (!rotella) rotella = requestAnimationFrame(() => { rotella = 0; disegna(); }); }, { passive: true });
  new ResizeObserver(() => { if (albero.clientWidth !== larghezzaAlbero) ricalcolaOffset(); disegna(); }).observe(albero); // se cambia la larghezza cambiano le righe a due linee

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
  function annunciaSposta(r, x) { // dopo uno spostamento (menu, tastiera o trascinamento): dice dove e finito, con "Annulla"
    if (!x.ok || x.cambiato === false) return;
    if (r.t === 'lez') {
      const c = vista.contenuti.capitoli.find((k) => k.id === x.capitoloId);
      ctx.annuncia(`Lezione spostata in «${corto(c?.titolo ?? '')}», posizione ${x.indice + 1} di ${c?.lezioni.length}.`, azioneAnnulla);
    } else ctx.annuncia(`Capitolo spostato in posizione ${x.indice + 1} di ${vista.contenuti.capitoli.length}.`, azioneAnnulla);
  }
  function sposta(chiave, dir) {
    const r = datiDi(chiave);
    if (!r || (r.t !== 'lez' && r.t !== 'cap')) return;
    annunciaSposta(r, ctx.esito(r.t === 'lez' ? bu.spostaLezione(r.l.id, dir) : bu.spostaCapitolo(r.c.id, dir)));
    focalizza(chiave);
  }

  // ---------- menu "Azioni" di una riga (fuori dall'albero: non viene tagliato dallo scorrimento) ----------
  function vociMenu(r) {
    const v = (icn, testo, tasto, fai) => ({ icn, testo, tasto, fai });
    if (r.t === 'corso') return [v('pencil', 'Rinomina il corso', 'F2', () => inizia(r.chiave)), v('plus', 'Nuovo corso vuoto', '', nuovoCorso)];
    if (r.t === 'lez') return [v('pencil', 'Rinomina', 'F2', () => inizia(r.chiave)), v('copy', 'Duplica', 'Ctrl+D', () => duplica(r.chiave)), v('up', 'Sposta su', 'Alt+↑', () => sposta(r.chiave, 'su')), v('down', 'Sposta giù', 'Alt+↓', () => sposta(r.chiave, 'giu')), v('trash', 'Elimina', 'Canc', () => elimina(r.chiave))];
    return [v('pencil', 'Rinomina', 'F2', () => inizia(r.chiave)), v('plus', 'Nuova lezione', '', () => nuovaLezione(r.c.id)), v('up', 'Sposta su', 'Alt+↑', () => sposta(r.chiave, 'su')), v('down', 'Sposta giù', 'Alt+↓', () => sposta(r.chiave, 'giu')), v('trash', 'Elimina il capitolo', 'Canc', () => elimina(r.chiave))];
  }
  function apriMenu(chiave, bottone) {
    const r = datiDi(chiave);
    if (!r) return;
    focoChiave = chiave;
    menu.apri({ bottone, nome: vuoto(titoloRiga(r)), voci: vociMenu(r), alChiudere: () => focalizza(chiave) });
  }

  // ---------- eventi sull'albero (delegati) ----------
  albero.addEventListener('click', (e) => {
    if (trascina.appenaFinito()) { e.preventDefault(); e.stopPropagation(); return; }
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

  // ---------- trascinamento di lezioni e capitoli, cassetto ----------
  const trascina = montaTrascinamentoAlbero(ctx, { albero, bersaglio, nodi, righe: () => righe, offset: () => offset, datiDi, filtroAttivo: () => !!filtro.trim(), chiudiMenu: () => menu.chiudi(), disegna, annunciaSposta });
  const cassetto = montaCassetto(ctx, { app, contenitore, focalizzaPrimo: () => focalizza(indice.has(focoChiave) ? focoChiave : righe[0].chiave) });

  return {
    cassetto,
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
