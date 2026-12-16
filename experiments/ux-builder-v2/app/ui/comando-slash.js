// Comando rapido "/": scrivendo "/" come PRIMO e unico carattere di un paragrafo vuoto compare un menu sotto il campo, filtrabile
// scrivendo (es. "/qui"). Il fuoco resta nel paragrafo (schema "combobox": aria-activedescendant). Frecce scorrono, Invio sceglie,
// Esc chiude e lascia "/" come testo. In un testo non vuoto "/" resta un carattere normale. Il paragrafo vuoto viene sostituito dal blocco scelto
// (sono due passi di cronologia: elimina + inserisci; il messaggio con "Annulla" li annulla insieme). "Modello" apre la galleria dei modelli.
import { h } from './dom.js';
import { icona } from './icone.js';
import { cercaVoci } from './libreria-ricerca.js';
import { inserisciEFocalizza } from './libreria.js';
import { trovaBlocco } from '../../core/contenuti.js';

export function collega(ctx) {
  const { bu } = ctx;
  let m = null; // menu aperto: { campo, bloccoId, voci, attiva, el, lista, stato }

  const idOpzione = (i) => `slash-opzione-${i}`;
  function posiziona() {
    if (!m) return;
    const r = m.campo.getBoundingClientRect(), alto = m.el.offsetHeight;
    const sotto = r.bottom + 6 + alto <= innerHeight || r.top - 6 - alto < 0;
    m.el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - m.el.offsetWidth - 8))}px`;
    m.el.style.top = `${sotto ? r.bottom + 6 : r.top - 6 - alto}px`;
  }
  function disegna() {
    m.lista.replaceChildren(...m.voci.map((v, i) => h('div', {
      role: 'option', id: idOpzione(i), classe: 'slash-voce', 'aria-selected': String(i === m.attiva),
      onMousedown: (e) => e.preventDefault(), // il clic non toglie il fuoco al paragrafo
      onClick: () => scegli(v), onMousemove: () => { if (m.attiva !== i) { m.attiva = i; segnaAttiva(); } },
    }, icona(v.icona), h('span', null, h('b', null, v.nome), h('small', null, v.descrizione)))));
    m.lista.hidden = !m.voci.length;
    m.vuoto.hidden = m.voci.length > 0;
    m.stato.textContent = m.voci.length ? `${m.voci.length} ${m.voci.length === 1 ? 'blocco' : 'blocchi'}` : 'Nessun blocco trovato';
    segnaAttiva();
  }
  function segnaAttiva() {
    m.lista.querySelectorAll('[role=option]').forEach((o, i) => o.setAttribute('aria-selected', String(i === m.attiva)));
    if (m.voci.length) { m.campo.setAttribute('aria-activedescendant', idOpzione(m.attiva)); m.lista.children[m.attiva]?.scrollIntoView({ block: 'nearest' }); }
    else m.campo.removeAttribute('aria-activedescendant');
    posiziona();
  }
  function apri(campo) {
    const bloccoId = campo.closest('[data-blocco-id]')?.dataset.bloccoId;
    if (!bloccoId) return;
    const lista = h('div', { role: 'listbox', id: 'slash-lista', 'aria-label': 'Blocchi disponibili' });
    const vuoto = h('p', { classe: 'slash-vuoto', hidden: true }, 'Nessun blocco corrisponde.');
    const stato = h('p', { classe: 'solo-lettori', role: 'status', 'aria-live': 'polite' });
    const el = h('div', { classe: 'slash-menu' }, lista, vuoto, stato, h('p', { classe: 'slash-aiuto', 'aria-hidden': 'true' }, h('kbd', null, '↑'), h('kbd', null, '↓'), ' scegli · ', h('kbd', null, 'Invio'), ' inserisci · ', h('kbd', null, 'Esc'), ' chiudi'));
    document.body.append(el);
    campo.setAttribute('aria-controls', 'slash-lista'); campo.setAttribute('aria-expanded', 'true'); campo.setAttribute('aria-haspopup', 'listbox');
    m = { campo, bloccoId, voci: [], attiva: 0, el, lista, vuoto, stato };
    filtra('');
  }
  function chiudi() {
    if (!m) return;
    ['aria-controls', 'aria-expanded', 'aria-haspopup', 'aria-activedescendant'].forEach((a) => m.campo.removeAttribute(a));
    m.el.remove(); m = null;
  }
  function filtra(query) { m.voci = cercaVoci(query, { conModello: true }).filter((v) => ctx.tipiAmmessi?.has(v.id) ?? true); m.attiva = 0; disegna(); }

  function scegli(voce) {
    const { campo, bloccoId } = m;
    chiudi();
    const p = trovaBlocco(bu.leggi().contenuti, bloccoId);
    if (!p) return;
    bu.modificaCampo(bloccoId, 'testo', ''); // toglie "/" e quanto scritto dopo
    if (voce.id === 'paragrafo') return campo.focus();
    if (voce.id === 'modello') return ctx.emetti('apri-galleria-modelli', {});
    if (!ctx.esito(bu.eliminaBlocco(bloccoId)).ok) return;
    const r = inserisciEFocalizza(ctx, voce.id, p.bi);
    if (r.ok) ctx.annuncia(`Inserito: ${voce.nome}.`, { azione: { etichetta: 'Annulla', fai: () => { bu.annulla(); ctx.annulla(); ctx.focalizzaBlocco(bloccoId); } } });
  }

  const alleInput = (e) => {
    const campo = e.target.closest?.('.b-paragrafo-testo');
    if (m && (campo !== m.campo || !campo.textContent.startsWith('/'))) chiudi();
    if (!campo || e.isComposing) return;
    if (m) filtra(campo.textContent.slice(1));
    else if (campo.textContent === '/') apri(campo);
  };
  const alTasto = (e) => {
    if (!m || e.target !== m.campo || e.isComposing) return;
    const n = m.voci.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (n) { m.attiva = (m.attiva + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; segnaAttiva(); } }
    else if (e.key === 'Enter') { if (n) scegli(m.voci[m.attiva]); }
    else if (e.key === 'Escape') chiudi();
    else if (e.key === 'Tab') return chiudi();
    else return;
    e.preventDefault(); e.stopImmediatePropagation(); // prima del campo: Invio non va a capo, Esc non fa altro
  };
  const fuori = (e) => { if (m && !m.el.contains(e.target) && e.target !== m.campo) chiudi(); };
  document.addEventListener('input', alleInput);
  document.addEventListener('keydown', alTasto, true);
  document.addEventListener('pointerdown', fuori, true);
  document.addEventListener('focusout', (e) => { if (m && e.target === m.campo && !m.el.contains(e.relatedTarget)) chiudi(); });
  document.addEventListener('scroll', posiziona, true);
  addEventListener('resize', posiziona);
  return { scollega() { chiudi(); document.removeEventListener('input', alleInput); document.removeEventListener('keydown', alTasto, true); document.removeEventListener('pointerdown', fuori, true); } };
}
