// Immagine e testo: immagine da un lato, titolo e testo modificabili dall'altro; lato dal campo `posizione`.
import { h } from '../dom.js';
import { campoBlocco, dettaglio, nota } from './comune.js';

export function monta(ctx, b) {
  const img = h('img', { classe: 'b-img', alt: '' });
  const titolo = campoBlocco(ctx, b.id, 'titolo', { etichetta: 'Titolo', segnaposto: 'Titolo (facoltativo)', classe: 'b-it-titolo' });
  const testo = campoBlocco(ctx, b.id, 'testo', { etichetta: 'Testo', segnaposto: 'Scrivi il testo', classe: 'b-it-testo', ricco: true, multiriga: true });
  const alt = dettaglio(ctx, b.id, 'alt', 'Descrizione per chi non vede l\'immagine', 'Descrivi cosa mostra l\'immagine');
  const manca = nota('Manca la descrizione: chi non vede l\'immagine non saprà cosa mostra.');
  const el = h('div', { classe: 'b-imgtesto' },
    h('div', { classe: 'b-it-griglia' }, h('div', { classe: 'b-img-cornice' }, img), h('div', { classe: 'b-it-corpo' }, titolo.el, testo.el)),
    h('div', { classe: 'dettagli' }, alt.el), manca);
  return {
    el,
    aggiorna(blocco) {
      el.dataset.posizione = blocco.posizione;
      if (img.getAttribute('src') !== blocco.src) img.setAttribute('src', blocco.src);
      img.setAttribute('alt', blocco.alt);
      titolo.aggiorna(blocco); testo.aggiorna(blocco); alt.aggiorna(blocco);
      manca.hidden = blocco.alt.trim() !== '';
      el.dataset.senzaAlt = manca.hidden ? 'no' : 'si';
    },
  };
}
