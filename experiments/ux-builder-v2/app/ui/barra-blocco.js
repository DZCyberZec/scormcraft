// Barra del blocco selezionato: tipo, "Trasforma in", sposta su/giu, duplica, elimina. Sono le azioni sull'INTERO blocco (le righe interne hanno il loro "...": comune.js).
// Sta dentro il blocco (la pagina la sposta sul blocco selezionato), quindi segue il fuoco da tastiera.
import { h } from './dom.js';
import { icona } from './icone.js';
import { TIPI } from '../../core/tipi-blocco.js';
import { tabellaCompatibilita } from '../../core/trasformazioni.js';
import { spostaBloccoAnnunciando } from './trascinamento.js';

const COMPATIBILI = tabellaCompatibilita(); // pura e costante: una volta sola

export function creaBarraBlocco(ctx) {
  let blocco = null;
  const tipo = h('span', { classe: 'barra-tipo' });
  const trasforma = h('button', { type: 'button', classe: 'btn piccolo barra-trasforma', 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, 'Trasforma in', icona('chev-down', 's'));
  const menu = h('div', { classe: 'menu', role: 'menu', hidden: true, 'aria-label': 'Trasforma in' });
  const cmd = (az, ic, testo, fai) => h('button', { type: 'button', classe: `btn-icona${az === 'elimina' ? ' elimina' : ''}`, dati: { azione: az }, title: testo, 'aria-label': testo, onClick: fai }, icona(ic));
  const dopo = (az) => requestAnimationFrame(() => el.querySelector(`[data-azione="${az}"]`)?.focus()); // il blocco spostato perde il fuoco

  const bSu = cmd('su', 'up', 'Sposta il blocco su', () => { spostaBloccoAnnunciando(ctx, blocco.id, 'su'); dopo('su'); });
  const bGiu = cmd('giu', 'down', 'Sposta il blocco giù', () => { spostaBloccoAnnunciando(ctx, blocco.id, 'giu'); dopo('giu'); });
  const bDup = cmd('dup', 'copy', 'Duplica il blocco', () => { ctx.esito(ctx.bu.duplicaBlocco(blocco.id)); dopo('dup'); });
  const bElim = cmd('elimina', 'trash', 'Elimina il blocco', () => ctx.eliminaBlocco(blocco.id));
  const el = h('div', { classe: 'barra-blocco', role: 'toolbar', 'aria-label': 'Comandi del blocco' }, tipo, trasforma, h('span', { classe: 'sep-v' }), bSu, bGiu, bDup, bElim);
  el.append(menu);

  // --- menu "Trasforma in", costruito da tabellaCompatibilita() del nucleo ---
  const chiudiMenu = (rifocalizza = false) => {
    menu.hidden = true; trasforma.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', fuori, true);
    if (rifocalizza) trasforma.focus();
  };
  const fuori = (e) => { if (!menu.contains(e.target) && !trasforma.contains(e.target)) chiudiMenu(); };
  const voci = () => [...menu.querySelectorAll('[role="menuitem"]')];
  function apriMenu() {
    menu.replaceChildren(...COMPATIBILI[blocco.tipo].map(({ a, perde }) => h('button', {
      type: 'button', role: 'menuitem', classe: 'menu-voce', tabindex: '-1',
      onClick: () => { const id = blocco.id; chiudiMenu(); ctx.esito(ctx.bu.trasformaBlocco(id, a), { annulla: true }); ctx.focalizzaCornice(id); }, // il blocco trasformato e un nodo nuovo: il fuoco torna sulla sua cornice
    }, icona(TIPI[a].icona), h('span', null, h('b', null, TIPI[a].nome), perde.length ? h('small', null, `Potrebbe perdere: ${perde.join(', ')}`) : h('small', null, 'Non si perde nulla')))));
    menu.hidden = false; trasforma.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', fuori, true);
    voci()[0]?.focus();
  }
  trasforma.addEventListener('click', () => (menu.hidden ? apriMenu() : chiudiMenu(true)));
  menu.addEventListener('keydown', (e) => {
    const v = voci(), i = v.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); v[(i + 1) % v.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); v[(i - 1 + v.length) % v.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudiMenu(true); }
    else if (e.key === 'Tab') chiudiMenu();
  });

  return {
    el,
    aggiorna(b, indice, totale) {
      if (!menu.hidden && blocco?.id !== b.id) chiudiMenu();
      blocco = b;
      el.setAttribute('aria-label', `Comandi dell'intero blocco ${TIPI[b.tipo].nome}`);
      tipo.replaceChildren(icona(TIPI[b.tipo].icona), TIPI[b.tipo].nome);
      trasforma.hidden = COMPATIBILI[b.tipo].length === 0; // niente voce se il blocco non si puo trasformare
      bSu.setAttribute('aria-label', `Sposta il blocco su (ora è il ${indice + 1} di ${totale})`);
      bGiu.setAttribute('aria-label', `Sposta il blocco giù (ora è il ${indice + 1} di ${totale})`);
    },
  };
}
