// Menu delle azioni ("..."): UNO solo per tutta l'app (ctx.menu), usato dalle righe dell'indice e dalle voci dei blocchi (risposte, schede, carte...).
// Sta in <body>, non dentro il foglio o l'albero (lo scorrimento non lo taglia). Contratto ARIA: il pulsante ha aria-haspopup="menu" e aria-expanded;
// il menu ha role="menu" e voci role="menuitem"; si apre con clic, Invio, Spazio, Freccia giu (Freccia su: parte dall'ultima voce); Frecce, Inizio, Fine, lettere (ricerca
// per iniziale); Esc e Tab chiudono e il fuoco torna al pulsante; un clic fuori o lo scorrimento chiudono (il fuoco, se era nel menu, torna al pulsante).
// apri({ bottone, nome, voci:[{ icn, testo, tasto?, nota?, abilitata?, pericolo?, fai }], alChiudere?, primo?:'primo'|'ultimo' })
//   alChiudere() parte solo se si chiude con Esc/Tab (di norma riporta il fuoco alla riga); senza, il fuoco va al pulsante.
//   Una voce con abilitata:false resta visibile con la sua `nota` (il motivo) e non fa nulla.
import { h } from './dom.js';
import { icona } from './icone.js';
import { indiceDopoTasto, cercaPerIniziale } from './menu-azioni-logica.js';

export function creaMenuAzioni() {
  let aperto = null;
  let scritto = '', timerScritto = 0;

  function chiudi(rifocalizza = false) {
    if (!aperto) return;
    const { el, bottone, alChiudere } = aperto;
    const dentro = el.contains(document.activeElement);
    aperto = null; el.remove();
    if (dentro && !rifocalizza && bottone.isConnected) bottone.focus(); // chiuso da scorrimento o resize con il fuoco nel menu: non va perso
    bottone.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', fuori, true);
    document.removeEventListener('scroll', soft, true);
    removeEventListener('resize', soft);
    if (rifocalizza) (alChiudere ?? (() => bottone.focus()))();
  }
  const soft = () => chiudi();
  function fuori(e) { if (aperto && !aperto.el.contains(e.target) && !aperto.bottone.contains(e.target)) chiudi(); }

  function apri({ bottone, nome, voci, alChiudere, primo = 'primo' }) {
    if (aperto?.bottone === bottone) return chiudi(true); // un secondo clic sul pulsante richiude
    chiudi();
    const scegli = (x) => { if (x.abilitata === false) return; chiudi(); x.fai(); queueMicrotask(() => { if (document.activeElement === document.body && bottone.isConnected) bottone.focus(); }); };
    const el = h('div', { classe: 'menu menu-nav', role: 'menu', 'aria-label': `Azioni: ${nome}` },
      voci.map((x) => h('button', {
        type: 'button', role: 'menuitem', tabindex: '-1', dati: { azione: x.id ?? '' }, 'aria-disabled': x.abilitata === false ? 'true' : null,
        classe: `menu-voce${x.pericolo || x.icn === 'trash' ? ' pericolo' : ''}${x.abilitata === false ? ' disabilitata' : ''}`, onClick: () => scegli(x),
      }, icona(x.icn), h('span', { classe: 'menu-testo' }, x.testo, x.nota && h('small', null, x.nota)), x.tasto && h('kbd', null, x.tasto))));
    document.body.append(el);
    const b = bottone.getBoundingClientRect(), w = el.offsetWidth, alt = el.offsetHeight;
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, b.right - w))}px`;
    el.style.top = `${b.bottom + 4 + alt > innerHeight - 8 ? Math.max(8, b.top - alt - 4) : b.bottom + 4}px`;
    const items = () => [...el.querySelectorAll('[role="menuitem"]')];
    el.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const v = items(), i = v.indexOf(document.activeElement), j = indiceDopoTasto(e.key, i, v.length);
      if (j >= 0) { e.preventDefault(); v[j].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(true); }
      else if (e.key === 'Tab') { e.preventDefault(); chiudi(true); }
      else if (e.key.length === 1 && e.key !== ' ') { // ricerca per iniziale: le lettere battute di seguito (entro 0,7 s) si sommano
        clearTimeout(timerScritto); scritto += e.key; timerScritto = setTimeout(() => { scritto = ''; }, 700);
        const k = cercaPerIniziale(v.map((x) => x.textContent), scritto, i);
        if (k >= 0) { e.preventDefault(); v[k].focus(); }
      }
    });
    aperto = { el, bottone, alChiudere };
    bottone.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', fuori, true);
    document.addEventListener('scroll', soft, true);
    addEventListener('resize', soft);
    scritto = '';
    const v = items();
    (primo === 'ultimo' ? v[v.length - 1] : v[0])?.focus();
  }
  return { apri, chiudi, aperto: () => !!aperto };
}

// Pulsante "..." legato al menu: `nome()` e `voci()` si leggono all'apertura (stato sempre fresco). L'etichetta accessibile la imposta chi lo usa (aria-label).
export function bottoneAzioni(menu, { classe = '', nome, voci, alChiudere }) {
  const el = h('button', { type: 'button', classe: `btn-icona azioni ${classe}`.trim(), 'aria-haspopup': 'menu', 'aria-expanded': 'false' }, icona('altro'));
  const apri = (primo) => menu.apri({ bottone: el, nome: nome(), voci: voci(), alChiudere, primo });
  el.addEventListener('click', () => apri('primo')); // anche Invio e Spazio: pulsante nativo
  el.addEventListener('keydown', (e) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); apri(e.key === 'ArrowUp' ? 'ultimo' : 'primo'); }
  });
  return el;
}
