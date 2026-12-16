// Immagine: figura con didascalia modificabile e descrizione per chi non vede (obbligatoria, sempre visibile se manca).
// L'indirizzo dell'immagine e l'aspetto si cambiano dal pannello proprieta [FASE2].
import { h } from '../dom.js';
import { proporzioneImmagine } from '../../../core/tema.js';
import { campoBlocco, dettaglio, nota } from './comune.js';

export function monta(ctx, b) {
  const img = h('img', { classe: 'b-img', alt: '' });
  const cornice = h('div', { classe: 'b-img-cornice' }, img);
  const did = campoBlocco(ctx, b.id, 'didascalia', { etichetta: 'Didascalia', segnaposto: 'Aggiungi una didascalia', classe: 'b-didascalia' });
  const alt = dettaglio(ctx, b.id, 'alt', 'Descrizione per chi non vede l\'immagine', 'Descrivi cosa mostra l\'immagine');
  const manca = nota('Manca la descrizione: chi non vede l\'immagine non saprà cosa mostra.');
  const el = h('figure', { classe: 'b-immagine' }, cornice, h('figcaption', null, did.el), h('div', { classe: 'dettagli' }, alt.el), manca);
  return {
    el,
    aggiorna(blocco, info) {
      if (img.getAttribute('src') !== blocco.src) img.setAttribute('src', blocco.src);
      img.setAttribute('alt', blocco.alt);
      cornice.style.aspectRatio = proporzioneImmagine(info.tema, blocco.proporzione);
      did.aggiorna(blocco); alt.aggiorna(blocco);
      manca.hidden = blocco.alt.trim() !== '';
      el.dataset.senzaAlt = manca.hidden ? 'no' : 'si';
    },
  };
}
