// Quiz a risposta singola: domanda, risposte (una sola giusta, minimo 2) e spiegazione facoltativa.
// Per ogni risposta: il pulsante radio "Risposta corretta" (con la sua etichetta sempre visibile, non solo il colore) e UN solo "..." con il menu
// Duplica / Sposta su / Sposta giu / Elimina (comune.js). Le azioni sull'intero quiz sono nella barra del blocco; "Aggiungi risposta" chiude l'elenco.
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { campoBlocco, campoVoce, elencoVoci, nota } from './comune.js';
import { gruppoRadio } from '../gruppo-radio.js';

export function monta(ctx, b) {
  const domanda = campoBlocco(ctx, b.id, 'domanda', { etichetta: 'Domanda', segnaposto: 'Scrivi la domanda', classe: 'b-quiz-domanda' });
  const spiegazione = campoBlocco(ctx, b.id, 'spiegazione', { etichetta: 'Spiegazione dopo la risposta', segnaposto: 'Spiega perché la risposta è corretta (facoltativo)', classe: 'b-quiz-spiegazione', multiriga: true });
  const senza = nota('Scegli quale risposta è quella giusta.');
  const lista = elencoVoci(ctx, {
    id: b.id, nome: 'risposta', aggiungi: 'Aggiungi risposta', classe: 'b-quiz-voci',
    creaRiga(voce) {
      const radio = h('button', { type: 'button', role: 'radio', classe: 'radio', onClick: () => ctx.esito(ctx.bu.impostaRispostaCorretta(b.id, voce.id)) },
        h('span', { classe: 'radio-cerchio', 'aria-hidden': 'true' }, icona('check', 's')), h('span', { classe: 'radio-etichetta' }, 'Risposta corretta'));
      const t = campoVoce(ctx, b.id, voce.id, 'testo', { etichetta: 'Testo della risposta', segnaposto: 'Scrivi la risposta', classe: 'b-quiz-risposta', ricco: true, multiriga: true });
      return {
        prefisso: radio,
        el: h('div', { classe: 'quiz-riga' }, t.el),
        aggiorna(v, i, blocco) {
          radio.setAttribute('aria-checked', String(v.corretta));
          radio.setAttribute('aria-label', `Risposta corretta: risposta ${i + 1} di ${blocco.voci.length}`); // il nome e sempre lo stesso: lo stato lo dice aria-checked (niente doppio segnale)
          radio.title = v.corretta ? 'Questa è la risposta corretta' : 'Segna questa come risposta corretta';
          radio.closest('.riga-voce')?.classList.toggle('e-corretta', v.corretta);
          t.aggiorna(v);
        },
      };
    },
  });
  const gruppoEl = h('div', { classe: 'quiz-gruppo', role: 'radiogroup', 'aria-label': 'Risposte: scegli quella giusta' }, lista.el);
  const gruppo = gruppoRadio(gruppoEl, () => [...gruppoEl.querySelectorAll('.radio')]); // frecce spostano il fuoco, Invio/Spazio sceglie
  const el = h('div', { classe: 'b-quiz' },
    h('span', { classe: 'quiz-tag' }, icona('quiz', 's'), 'Quiz · una sola risposta giusta'),
    domanda.el, gruppoEl, senza,
    h('div', { classe: 'quiz-spieg' }, h('span', { classe: 'dettaglio-etichetta', 'aria-hidden': 'true' }, 'Spiegazione dopo la risposta'), spiegazione.el));
  return {
    el,
    aggiorna(blocco, info) {
      domanda.aggiorna(blocco); spiegazione.aggiorna(blocco);
      lista.aggiorna(blocco, info);
      gruppo.sincronizza();
      senza.hidden = blocco.voci.some((v) => v.corretta);
    },
  };
}
