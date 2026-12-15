// Menu "Azioni" di una riga dell'indice: sta in <body>, non dentro l'albero (lo scorrimento non lo taglia).
// apri({ bottone, nome, voci:[{ icn, testo, tasto, fai }], alChiudere }): alChiudere() parte solo se si chiude con Esc/Tab (il fuoco torna alla riga).
import { h } from './dom.js';
import { icona } from './icone.js';

export function creaMenu() {
  let aperto = null;
  function chiudi(rifocalizza = false) {
    if (!aperto) return;
    const { el, alChiudere } = aperto;
    aperto = null; el.remove();
    document.removeEventListener('pointerdown', fuori, true);
    if (rifocalizza) alChiudere();
  }
  function fuori(e) { if (aperto && !aperto.el.contains(e.target) && !e.target.closest?.('.riga-menu')) chiudi(); }
  function apri({ bottone, nome, voci, alChiudere }) {
    chiudi();
    const el = h('div', { classe: 'menu menu-nav', role: 'menu', 'aria-label': `Azioni: ${nome}` },
      voci.map((x) => h('button', { type: 'button', role: 'menuitem', classe: `menu-voce${x.icn === 'trash' ? ' pericolo' : ''}`, tabindex: '-1', onClick: () => { chiudi(); x.fai(); } },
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
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(true); }
      else if (e.key === 'Tab') { e.preventDefault(); chiudi(true); }
    });
    aperto = { el, alChiudere };
    document.addEventListener('pointerdown', fuori, true);
    items()[0].focus();
  }
  return { apri, chiudi };
}
