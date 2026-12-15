// Pezzi condivisi dai componenti dei blocchi (render EDITABILE): campi legati al nucleo, righe di voci con i loro comandi.
import { h, ordina } from '../dom.js';
import { icona } from '../icone.js';
import { campo } from '../campo.js';
import { trovaBlocco } from '../../../core/contenuti.js';

// Campo legato a un campo del blocco. Restituisce { el, aggiorna(blocco) }.
export function campoBlocco(ctx, id, nome, opz) {
  // Un valore rifiutato dal nucleo (es. un indirizzo non ammesso) si dice subito, e uscendo dal campo si torna a quello valido.
  const c = campo({
    ...opz, campo: nome,
    scrivi: (v) => { const r = ctx.bu.modificaCampo(id, nome, v); if (!r.ok) ctx.esito(r); return r; },
    alBlur: () => { ctx.bu.chiudiGruppo(); const p = trovaBlocco(ctx.bu.leggi().contenuti, id); if (p) c.aggiorna(p.blocco[nome]); },
  });
  return { el: c.el, aggiorna: (b) => c.aggiorna(b[nome]) };
}
// Campo legato a un campo di una voce. Restituisce { el, aggiorna(voce) }.
export function campoVoce(ctx, id, voceId, nome, opz) {
  const c = campo({ ...opz, campo: nome, scrivi: (v) => ctx.bu.modificaVoce(id, voceId, nome, v), alBlur: () => ctx.bu.chiudiGruppo() });
  return { el: c.el, aggiorna: (v) => c.aggiorna(v[nome]) };
}

// Riga "etichetta + campo semplice" per i dettagli di un blocco (descrizione dell'immagine, indirizzo del video...).
export function dettaglio(ctx, id, nome, etichetta, segnaposto) {
  const c = campoBlocco(ctx, id, nome, { etichetta, segnaposto, classe: 'campo-riga' });
  const el = h('div', { classe: 'dettaglio' }, h('span', { classe: 'dettaglio-etichetta', 'aria-hidden': 'true' }, etichetta), c.el);
  return { el, aggiorna: c.aggiorna };
}
// Messaggio di attenzione con icona e testo (mai solo colore).
export const nota = (testo) => h('p', { classe: 'nota-attenzione', hidden: true }, icona('warning', 's'), h('span', null, testo));

export function cursoreInFondo(el) {
  const s = getSelection();
  if (!s.rangeCount || !s.isCollapsed || !el.contains(s.anchorNode)) return false;
  const r = document.createRange();
  r.selectNodeContents(el); r.setStart(s.anchorNode, s.anchorOffset);
  return r.toString() === '';
}

// Invio a fine testo di un titolo o paragrafo: nuovo paragrafo subito sotto, con il cursore dentro.
export function paragrafoDopo(ctx, id, el) {
  if (!cursoreInFondo(el)) return false;
  const p = trovaBlocco(ctx.bu.leggi().contenuti, id);
  const r = ctx.esito(ctx.bu.inserisciBlocco('paragrafo', { indice: p.bi + 1 }));
  if (r.ok) ctx.focalizzaBlocco(r.id);
  return true;
}
// Backspace su un titolo o paragrafo vuoto: elimina il blocco e porta il cursore al precedente.
export function eliminaVuoto(ctx, id) {
  const p = trovaBlocco(ctx.bu.leggi().contenuti, id);
  const precedente = p.lezione.blocchi[p.bi - 1]?.id;
  if (ctx.esito(ctx.bu.eliminaBlocco(id)).ok) precedente ? ctx.focalizzaBlocco(precedente, { inFondo: true }) : ctx.focalizzaTitolo();
}

const ETICHETTE_AZIONE = { su: 'Sposta su', giu: 'Sposta giù', dup: 'Duplica', elimina: 'Elimina' };

// Elenco di voci con i comandi di riga (su, giu, duplica, elimina) visibili quando il blocco e selezionato.
// creaRiga(voce) -> { el, prefisso?, aggiorna(voce, indice, blocco, info) }; `nome` = singolare ("risposta"), `aggiungi` = testo del pulsante.
export function elencoVoci(ctx, { id, nome, aggiungi, classe = '', creaRiga }) {
  const righe = new Map();
  const lista = h('div', { classe: `voci ${classe}`.trim(), role: 'list' });
  const focalizzaRiga = (voceId) => righe.get(voceId)?.riga.querySelector('[contenteditable]')?.focus();
  const bAggiungi = h('button', {
    type: 'button', classe: 'btn aggiungi-voce',
    onClick: () => { const r = ctx.esito(ctx.bu.aggiungiVoce(id)); if (r.ok) focalizzaRiga(r.id); },
  }, icona('plus', 's'), aggiungi);
  const el = h('div', { classe: 'voci-wrap' }, lista, bAggiungi);

  function nuova(voce) {
    const parte = creaRiga(voce);
    const bottoni = {};
    const comando = (az, ic, fai) => (bottoni[az] = h('button', {
      type: 'button', classe: `btn-icona${az === 'elimina' ? ' elimina' : ''}`, dati: { azione: az }, title: ETICHETTE_AZIONE[az],
      onClick: () => fai(),
    }, icona(ic)));
    const dopo = (az, r) => { if (r.ok) righe.get(r.id ?? voce.id)?.bottoni[az].focus(); }; // il nodo spostato perde il fuoco: lo si rida
    const elimina = () => {
      const i = [...lista.children].indexOf(righe.get(voce.id).riga);
      if (!ctx.esito(ctx.bu.rimuoviVoce(id, voce.id)).ok) return;
      const ids = [...lista.children].map((x) => x.dataset.voceId);
      focalizzaRiga(ids[Math.min(i, ids.length - 1)]);
    };
    const riga = h('div', { classe: 'riga-voce', role: 'listitem', dati: { voceId: voce.id } },
      parte.prefisso, h('div', { classe: 'riga-contenuto' }, parte.el),
      h('div', { classe: 'riga-azioni', role: 'group', 'aria-label': 'Comandi' },
        comando('su', 'up', () => dopo('su', ctx.esito(ctx.bu.spostaVoce(id, voce.id, 'su')))),
        comando('giu', 'down', () => dopo('giu', ctx.esito(ctx.bu.spostaVoce(id, voce.id, 'giu')))),
        comando('dup', 'copy', () => dopo('dup', ctx.esito(ctx.bu.duplicaVoce(id, voce.id)))),
        comando('elimina', 'trash', elimina)));
    const r = { riga, parte, bottoni, voce: null, chiave: '' };
    righe.set(voce.id, r);
    return r;
  }

  return {
    el,
    focalizzaRiga,
    aggiorna(blocco, info) {
      const voci = blocco.voci;
      const voluti = voci.map((v, i) => {
        const r = righe.get(v.id) ?? nuova(v);
        const chiave = `${i}/${voci.length}/${info.selezionato}/${blocco.numera}/${blocco.stile}`;
        if (r.voce !== v || r.chiave !== chiave) {
          r.parte.aggiorna(v, i, blocco, info);
          // stesso nome su piu righe = indistinguibili: ogni campo dice a quale voce appartiene
          r.riga.querySelectorAll('.campo-testo').forEach((c) => { c.dataset.base ??= c.getAttribute('aria-label'); c.setAttribute('aria-label', `${c.dataset.base}: ${nome} ${i + 1} di ${voci.length}`); });
          for (const [az, b] of Object.entries(r.bottoni)) b.setAttribute('aria-label', `${ETICHETTE_AZIONE[az]}: ${nome} ${i + 1} di ${voci.length}`);
          r.voce = v; r.chiave = chiave;
        }
        r.riga.classList.toggle('corrente', info.selezionato && info.voceId === v.id);
        return r.riga;
      });
      for (const [vid, r] of righe) if (!voci.some((v) => v.id === vid)) { righe.delete(vid); r.riga.remove(); }
      ordina(lista, voluti);
    },
  };
}
