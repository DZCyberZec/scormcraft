// Foglio centrale (modifica diretta nella pagina): titolo della lezione, blocchi, '+' tra i blocchi, pagina vuota con le due porte.
// Aggiornamento "per chiave": i blocchi non cambiati non si toccano e l'ordine si corregge con il minimo di spostamenti nel DOM,
// cosi chi sta scrivendo non perde ne il fuoco ne il cursore.
// Eventi emessi con ctx.emetti: 'apri-libreria' { indice, origine } (clic su '+' o "Parti da zero"), 'apri-galleria-modelli'.
import { h, ordina } from './dom.js';
import { icona } from './icone.js';
import { illustrazione } from './miniature.js';
import { campo } from './campo.js';
import { COMPONENTI } from './blocchi/index.js';
import { creaBarraBlocco } from './barra-blocco.js';
import { applicaTema } from './tema-applica.js';
import { TIPI } from '../../core/tipi-blocco.js';
import { trovaLezione } from '../../core/contenuti.js';

const TIPI_RAPIDI = ['titolo', 'paragrafo', 'immagine', 'schede', 'quiz'];

export function montaPagina(ctx, contenitore) {
  const { bu } = ctx;
  const barra = creaBarraBlocco(ctx);
  const unita = new Map();
  let lezioneId = null;

  // --- intestazione della lezione ---
  const kicker = h('span', { classe: 'kicker' });
  const titolo = campo({
    etichetta: 'Titolo della lezione', segnaposto: 'Titolo della lezione', classe: 'lezione-titolo',
    scrivi: (v) => bu.rinominaLezione(lezioneId, v), alBlur: () => bu.chiudiGruppo(),
    alInvio: () => {
      const l = trovaLezione(bu.leggi().contenuti, lezioneId).lezione;
      if (l.blocchi.length) return ctx.focalizzaBlocco(l.blocchi[0].id), true;
      const r = ctx.esito(bu.inserisciBlocco('paragrafo', { indice: 0 }));
      if (r.ok) ctx.focalizzaBlocco(r.id);
      return true;
    },
  });

  // --- pagina vuota: invito al primo blocco ---
  const porta = (classe, nome, titoloPorta, testo, fai) => h('button', { type: 'button', classe: `porta ${classe}`, onClick: fai }, illustrazione(nome), h('strong', null, titoloPorta), h('span', null, testo));
  const invito = h('section', { classe: 'invito', 'aria-labelledby': 'invito-titolo' },
    h('h2', { id: 'invito-titolo' }, 'Questa lezione è ancora vuota'),
    h('p', null, 'Una lezione si costruisce a blocchi: un titolo, un testo, un\'immagine, un quiz. Come vuoi cominciare?'),
    h('div', { classe: 'porte' },
      porta('', 'porta-modello', 'Parti da un modello', 'Una lezione già impostata, da adattare.', () => ctx.emetti('apri-galleria-modelli', {})),
      porta('principale', 'porta-zero', 'Parti da zero', 'Aggiungi il primo blocco e vai avanti da lì.', (e) => ctx.emetti('apri-libreria', { indice: 0, origine: e.currentTarget }))),
    h('div', { classe: 'rapidi' }, h('span', null, 'Oppure inizia subito con:'),
      TIPI_RAPIDI.map((t) => h('button', { type: 'button', classe: 'chip', onClick: () => { const r = ctx.esito(bu.inserisciBlocco(t, { indice: 0 })); if (r.ok) ctx.focalizzaBlocco(r.id); } }, icona(TIPI[t].icona, 's'), TIPI[t].nome))));

  // --- elenco dei blocchi ---
  const elenco = h('div', { classe: 'elenco-blocchi' });
  const traFinale = creaTra(0);
  const foglio = h('article', { classe: 'foglio in-modifica', 'aria-label': 'Lezione in modifica' },
    h('header', { classe: 'lezione-testa' }, kicker, titolo.el), elenco, traFinale.el, invito);
  contenitore.append(foglio);

  function creaTra(indice) {
    const bottone = h('button', { type: 'button', classe: 'piu', title: 'Aggiungi un blocco qui', onClick: (e) => ctx.emetti('apri-libreria', { indice: t.indice, origine: e.currentTarget }) }, icona('plus', 's'));
    const t = { el: h('div', { classe: 'tra' }, bottone), bottone, indice };
    return t;
  }

  function creaUnita(b) {
    const comp = COMPONENTI[b.tipo](ctx, b);
    const tra = creaTra(0);
    const blocco = h('section', { classe: 'blocco', role: 'group', dati: { bloccoId: b.id }, tabindex: '-1' }, h('div', { classe: 'margine' }), comp.el);
    const u = { tipo: b.tipo, comp, tra, blocco, el: h('div', { classe: 'unita' }, tra.el, blocco), ref: null, chiave: '' };
    blocco.addEventListener('focusin', (e) => bu.seleziona(b.id, e.target.closest?.('[data-voce-id]')?.dataset.voceId ?? null));
    blocco.addEventListener('click', () => { if (bu.leggi().selezione.bloccoId !== b.id) bu.seleziona(b.id); });
    return u;
  }

  function aggiorna(vista) {
    const { contenuti, selezione, tema } = vista;
    const pos = trovaLezione(contenuti, selezione.lezioneId);
    if (!pos) return;
    const { lezione, capitolo } = pos;
    lezioneId = lezione.id;
    applicaTema(foglio, tema);
    kicker.textContent = capitolo.titolo;
    titolo.aggiorna(lezione.titolo);

    const n = lezione.blocchi.length, selIndice = lezione.blocchi.findIndex((b) => b.id === selezione.bloccoId);
    const voluti = lezione.blocchi.map((b, i) => {
      let u = unita.get(b.id);
      if (u && u.tipo !== b.tipo) { u.el.remove(); unita.delete(b.id); u = null; } // trasformato: stesso id, altro componente
      if (!u) { u = creaUnita(b); unita.set(b.id, u); }
      const selezionato = i === selIndice;
      const chiave = `${i}/${n}/${selezionato}/${selezionato ? selezione.voceId : ''}`;
      if (u.ref !== b || u.chiave !== chiave || u.tema !== tema) {
        u.comp.aggiorna(b, { selezionato, voceId: selezionato ? selezione.voceId : null, tema, indice: i, totale: n });
        u.blocco.setAttribute('aria-label', `Blocco ${i + 1} di ${n}: ${TIPI[b.tipo].nome}`);
        u.blocco.classList.toggle('selezionato', selezionato);
        u.blocco.tabIndex = b.tipo === 'separatore' ? 0 : -1;
        u.ref = b; u.chiave = chiave; u.tema = tema;
      }
      u.tra.indice = i;
      u.tra.bottone.setAttribute('aria-label', `Aggiungi un blocco prima del blocco ${i + 1}`);
      u.tra.bottone.tabIndex = i === 0 || i === selIndice + 1 ? 0 : -1; // pochi punti di sosta con Tab: il '+' dopo il blocco scelto e quello iniziale
      if (selezionato) { barra.aggiorna(b, i, n); if (barra.el.parentNode !== u.blocco) u.blocco.prepend(barra.el); }
      return u.el;
    });
    for (const [id, u] of unita) if (!lezione.blocchi.some((b) => b.id === id)) { unita.delete(id); u.el.remove(); }
    if (selIndice < 0) barra.el.remove();
    ordina(elenco, voluti);
    traFinale.indice = n;
    traFinale.bottone.setAttribute('aria-label', 'Aggiungi un blocco in fondo');
    traFinale.bottone.tabIndex = n && n === selIndice + 1 ? 0 : -1;
    traFinale.el.hidden = n === 0;
    invito.hidden = n > 0;
  }

  return {
    aggiorna,
    // Porta il cursore nel primo campo del blocco (o in fondo al suo testo).
    focalizzaBlocco(id, { inFondo = false } = {}) {
      const u = unita.get(id);
      if (!u) return;
      const campoEl = u.blocco.querySelector('[contenteditable]');
      (campoEl ?? u.blocco).focus();
      if (campoEl && inFondo) { const r = document.createRange(); r.selectNodeContents(campoEl); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    },
    bloccoEl: (id) => unita.get(id)?.blocco ?? null,
    focalizzaTitolo: () => titolo.el.focus(),
    focalizzaInvito: () => invito.querySelector('button')?.focus(),
  };
}
