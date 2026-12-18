// Barra alta: marchio, posizione (corso / capitolo / lezione), annulla e ripristina, tema, Modifica | Anteprima, pannello proprieta.
// Annulla e ripristina restano sempre cliccabili: senza cronologia dicono "niente da annullare" (nessun pulsante disabilitato).
import { h } from './dom.js';
import { icona, marchio } from './icone.js';
import { trovaLezione } from '../../core/contenuti.js';
import { apriPannelloTema } from './pannello-tema.js';
import { gruppoRadio } from './gruppo-radio.js';
import { apriImporta } from './importato/ponte.js';

export function montaIntestazione(ctx, contenitore) {
  const { bu } = ctx;
  const briciole = h('nav', { classe: 'briciole', 'aria-label': 'Posizione' });
  const annulla = h('button', { type: 'button', classe: 'btn-icona', title: 'Annulla (Ctrl+Z)', 'aria-label': 'Annulla', onClick: () => ctx.annulla() }, icona('undo'));
  const ripristina = h('button', { type: 'button', classe: 'btn-icona', title: 'Ripristina (Ctrl+Maiusc+Z)', 'aria-label': 'Ripristina', onClick: () => ctx.ripristina() }, icona('redo'));
  const modo = (id, ic, testo) => h('button', { type: 'button', role: 'radio', classe: 'segmento', dati: { modo: id }, onClick: () => bu.impostaUi('modalita', id) }, icona(ic, 's'), h('span', { classe: 'testo-btn' }, testo));
  const bottoniModo = [modo('modifica', 'pencil', 'Modifica'), modo('anteprima', 'eye', 'Anteprima')];
  const indice = h('button', { type: 'button', classe: 'btn-icona btn-indice', title: 'Mostra o nascondi l\'indice del corso', 'aria-label': 'Indice del corso', 'aria-pressed': 'false', onClick: () => { const c = ctx.indice; if (c.aperto()) c.chiudi(); else c.apri(); indice.setAttribute('aria-pressed', String(c.aperto())); } }, icona('book'));
  const modi = h('div', { classe: 'segmenti', role: 'radiogroup', 'aria-label': 'Modalità' }, bottoniModo);
  const gruppoModo = gruppoRadio(modi, bottoniModo, { scegli: (i) => bu.impostaUi('modalita', bottoniModo[i].dataset.modo) });
  const pannello = h('button', { type: 'button', classe: 'btn-icona', title: 'Mostra o nascondi le proprietà', 'aria-label': 'Proprietà del blocco', 'aria-pressed': 'false', onClick: () => bu.impostaUi('pannelloProprieta', !bu.leggi().ui.pannelloProprieta) }, icona('panel'));
  contenitore.append(
    indice, h('div', { classe: 'marchio' }, marchio(), h('span', { classe: 'marchio-nome' }, 'ScormCraft')), briciole, h('span', { classe: 'spazio' }),
    // Solo quando la pagina è servita dal ponte locale (experiments/builder-import): importare un corso richiede il core.
    ...(document.querySelector('meta[name="scormcraft-ponte"]') ? [h('button', { type: 'button', classe: 'btn fantasma imp-apri', onClick: () => apriImporta(), title: 'Importa un corso esportato da Rise' }, icona('file', 's'), h('span', { classe: 'testo-btn' }, 'Importa corso'))] : []),
    ...(document.querySelector('meta[name="scormcraft-ponte"]') ? [h('a', { classe: 'btn fantasma imp-apri', href: 'fedele.html', title: 'Cambia testi e immagini di un corso Rise lasciando il resto identico' }, icona('file', 's'), h('span', { classe: 'testo-btn' }, 'Aggiorna corso Rise'))] : []),
    annulla, ripristina, h('span', { classe: 'sep-v' }),
    h('button', { type: 'button', classe: 'btn fantasma', onClick: () => apriPannelloTema(ctx), title: 'Tema del corso (Ctrl+Alt+T)', 'aria-keyshortcuts': 'Control+Alt+T' }, icona('palette', 's'), h('span', { classe: 'testo-btn' }, 'Tema')), modi, pannello);
  let firma = '';

  return {
    aggiorna({ contenuti, selezione, ui, cronologia }) {
      const pos = trovaLezione(contenuti, selezione.lezioneId);
      const f = `${contenuti.titolo}|${pos?.capitolo.titolo}|${pos?.lezione.titolo}`;
      if (f !== firma) {
        firma = f;
        briciole.replaceChildren(h('span', { classe: 'bri', title: contenuti.titolo }, contenuti.titolo), h('span', { classe: 'sep', 'aria-hidden': 'true' }, '/'),
          h('span', { classe: 'bri', title: pos?.capitolo.titolo }, pos?.capitolo.titolo), h('span', { classe: 'sep', 'aria-hidden': 'true' }, '/'),
          h('b', { classe: 'bri', 'aria-current': 'page', title: pos?.lezione.titolo }, pos?.lezione.titolo));
      }
      const imposta = (b, puo, nome, etichetta) => {
        b.setAttribute('aria-disabled', String(!puo)); b.classList.toggle('inattivo', !puo);
        b.title = puo ? `${nome} (${etichetta})` : `Niente da ${nome.toLowerCase()}`;
      };
      imposta(annulla, cronologia.puoAnnullare, 'Annulla', 'Ctrl+Z'); imposta(ripristina, cronologia.puoRipristinare, 'Ripristina', 'Ctrl+Maiusc+Z');
      modi.querySelectorAll('button').forEach((b) => { const on = b.dataset.modo === ui.modalita; b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on); });
      gruppoModo.sincronizza();
      pannello.setAttribute('aria-pressed', String(ui.pannelloProprieta));
      pannello.hidden = ui.modalita === 'anteprima';
    },
  };
}
