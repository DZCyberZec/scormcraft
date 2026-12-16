// Video dimostrativo: locandina disegnata (nessun file ne rete). Titolo e indirizzo si scrivono sotto quando il blocco e selezionato.
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { infoVideo, linkVideo } from '../video-link.js';
import { campoBlocco, dettaglio, nota } from './comune.js';

export function monta(ctx, b) {
  const did = campoBlocco(ctx, b.id, 'didascalia', { etichetta: 'Didascalia', segnaposto: 'Aggiungi una didascalia', classe: 'b-didascalia' });
  const titolo = dettaglio(ctx, b.id, 'titolo', 'Titolo del video', 'Es. Come indossare il casco');
  const url = dettaglio(ctx, b.id, 'url', 'Indirizzo del video', 'Incolla l\'indirizzo del video');
  const manca = nota('Manca l\'indirizzo del video: scrivilo qui sotto.');
  const nome = h('span', { classe: 'b-video-nome' });
  const sito = h('span', { classe: 'b-video-sito', hidden: true });
  const gioca = h('span', { classe: 'b-video-gioca' }, icona('play'));
  const poster = h('div', { classe: 'b-video-poster', role: 'img', 'aria-label': 'Locandina del video (esempio)' }, gioca, nome, sito);
  const apri = h('div', { classe: 'b-video-apri-posto' }); // il link "Apri il video", se l'indirizzo e apribile
  const el = h('figure', { classe: 'b-video' }, poster, apri,
    h('figcaption', null, did.el), h('div', { classe: 'dettagli' }, titolo.el, url.el), manca);
  return {
    el,
    aggiorna(blocco) {
      const info = infoVideo(blocco.url);
      nome.textContent = blocco.titolo;
      sito.hidden = !info?.host; sito.textContent = info?.host ?? ''; gioca.hidden = Boolean(info?.host); // un video vero non ha il pulsante "esempio"
      poster.setAttribute('aria-label', info?.host ? `Video${blocco.titolo ? ` «${blocco.titolo}»` : ''} su ${info.host}` : 'Locandina del video (esempio)');
      apri.replaceChildren(...[linkVideo(info)].filter(Boolean));
      did.aggiorna(blocco); titolo.aggiorna(blocco); url.aggiorna(blocco);
      manca.hidden = blocco.url.trim() !== '';
      el.dataset.senzaUrl = manca.hidden ? 'no' : 'si';
    },
  };
}
