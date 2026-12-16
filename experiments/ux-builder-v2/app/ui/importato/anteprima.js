// Anteprima del corso importato: il player vero, con gli stessi file dell'esportazione, in un iframe sandbox.
// Il ponte la prepara con le modifiche non ancora salvate (POST /api/corsi/<id>/prova): il corso su disco non si tocca.
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { gruppoRadio } from '../gruppo-radio.js';

export function creaAnteprima({ prepara, errore }) {
  let dispositivo = 'computer', daPagina = null, qui = null;
  const scelta = (nome, opzioni, scegli) => {
    const bottoni = opzioni.map(([id, testo, ic]) => h('button', { type: 'button', role: 'radio', classe: 'segmento', dati: { [nome]: id }, onClick: () => scegli(id) }, ic && icona(ic, 's'), testo));
    const el = h('div', { classe: 'segmenti', role: 'radiogroup', 'aria-label': nome === 'dispositivo' ? 'Dispositivo' : 'Da dove cominciare' }, bottoni);
    const g = gruppoRadio(el, bottoni, { scegli: (i) => scegli(opzioni[i][0]) });
    return { el, imposta: (id) => { bottoni.forEach((b, i) => { b.setAttribute('aria-checked', String(opzioni[i][0] === id)); b.classList.toggle('on', opzioni[i][0] === id); }); g.sincronizza(); } };
  };
  const dispositivi = scelta('dispositivo', [['computer', 'Computer', 'desktop'], ['smartphone', 'Smartphone', 'phone']], (d) => { dispositivo = d; misura(); });
  const partenze = scelta('partenza', [['inizio', 'Dall\'inizio'], ['pagina', 'Da questa pagina']], (p) => { daPagina = p === 'pagina' ? qui : null; carica(); });
  const libera = h('input', { type: 'checkbox', id: 'imp-libera' });
  libera.addEventListener('change', () => carica());
  const avviso = h('p', { classe: 'imp-avviso imp-libera-avviso', role: 'status', hidden: true },
    'Navigazione libera: solo in anteprima. Puoi saltare a qualsiasi pagina dal menu e andare avanti senza rispondere; il corso esportato resta con le sue regole.');
  const stato = h('p', { classe: 'imp-stato-anteprima', role: 'status' });
  const cornice = h('div', { classe: 'imp-schermo' });
  const el = h('section', { classe: 'imp-prova', 'aria-label': 'Anteprima del corso', hidden: true },
    h('div', { classe: 'imp-prova-barra' }, dispositivi.el, partenze.el,
      h('label', { classe: 'imp-casella' }, libera, 'Navigazione libera (solo in anteprima)'),
      h('button', { type: 'button', classe: 'btn imp-ricarica', onClick: () => carica() }, icona('redo', 's'), 'Ricomincia')),
    avviso, stato, cornice);

  function misura() {
    dispositivi.imposta(dispositivo);
    cornice.dataset.dispositivo = dispositivo;
  }

  async function carica() {
    partenze.imposta(daPagina ? 'pagina' : 'inizio');
    misura();
    avviso.hidden = !libera.checked;
    stato.textContent = 'Preparo l\'anteprima…';
    try {
      const url = await prepara({ pagina: daPagina ?? '', libera: libera.checked });
      // Senza allow-same-origin: il player gira con un'origine tutta sua e non può toccare il builder né il ponte.
      cornice.replaceChildren(h('iframe', { src: url, title: 'Anteprima del corso nel player', sandbox: 'allow-scripts allow-popups', allow: 'autoplay; fullscreen' }));
      stato.textContent = '';
    } catch (e) { stato.textContent = ''; cornice.replaceChildren(); errore(`Anteprima non disponibile. ${e.message}`); }
  }

  return {
    el,
    apri(paginaCorrente) { qui = paginaCorrente; daPagina = null; el.hidden = false; return carica(); },
    chiudi() { el.hidden = true; cornice.replaceChildren(); },
  };
}
