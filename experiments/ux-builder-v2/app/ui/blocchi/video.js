// Video dimostrativo: locandina disegnata (nessun file ne rete). Titolo e indirizzo si scrivono sotto quando il blocco e selezionato.
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { campoBlocco, dettaglio, nota } from './comune.js';

export function monta(ctx, b) {
  const did = campoBlocco(ctx, b.id, 'didascalia', { etichetta: 'Didascalia', segnaposto: 'Aggiungi una didascalia', classe: 'b-didascalia' });
  const titolo = dettaglio(ctx, b.id, 'titolo', 'Titolo del video', 'Es. Come indossare il casco');
  const url = dettaglio(ctx, b.id, 'url', 'Indirizzo del video', 'Incolla l\'indirizzo del video');
  const manca = nota('Manca l\'indirizzo del video: scrivilo qui sotto.');
  const nome = h('span', { classe: 'b-video-nome' });
  const el = h('figure', { classe: 'b-video' },
    h('div', { classe: 'b-video-poster', role: 'img', 'aria-label': 'Locandina del video (esempio)' },
      h('span', { classe: 'b-video-gioca' }, icona('play')), nome),
    h('figcaption', null, did.el), h('div', { classe: 'dettagli' }, titolo.el, url.el), manca);
  return {
    el,
    aggiorna(blocco) {
      nome.textContent = blocco.titolo;
      did.aggiorna(blocco); titolo.aggiorna(blocco); url.aggiorna(blocco);
      manca.hidden = blocco.url.trim() !== '';
      el.dataset.senzaUrl = manca.hidden ? 'no' : 'si';
    },
  };
}
