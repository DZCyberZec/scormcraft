// Quiz a risposta singola: domanda, risposte (una sola giusta, minimo 2) e spiegazione facoltativa.
// Comandi per risposta: scegli come giusta, su, giu, duplica, elimina; in fondo "Aggiungi una risposta".
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { campoBlocco, campoVoce, elencoVoci, nota } from './comune.js';
import { gruppoRadio } from '../gruppo-radio.js';

export function monta(ctx, b) {
  const domanda = campoBlocco(ctx, b.id, 'domanda', { etichetta: 'Domanda', segnaposto: 'Scrivi la domanda', classe: 'b-quiz-domanda' });
  const spiegazione = campoBlocco(ctx, b.id, 'spiegazione', { etichetta: 'Spiegazione dopo la risposta', segnaposto: 'Spiega perché la risposta è corretta (facoltativo)', classe: 'b-quiz-spiegazione', multiriga: true });
  const senza = nota('Scegli quale risposta è quella giusta.');
  const lista = elencoVoci(ctx, {
    id: b.id, nome: 'risposta', aggiungi: 'Aggiungi una risposta', classe: 'b-quiz-voci',
    creaRiga(voce) {
      const radio = h('button', { type: 'button', role: 'radio', classe: 'radio', onClick: () => ctx.esito(ctx.bu.impostaRispostaCorretta(b.id, voce.id)) }, icona('check', 's'));
      const ok = h('span', { classe: 'etichetta-ok' }, 'Corretta');
      const t = campoVoce(ctx, b.id, voce.id, 'testo', { etichetta: 'Testo della risposta', segnaposto: 'Scrivi la risposta', classe: 'b-quiz-risposta', ricco: true, multiriga: true });
      return {
        prefisso: radio,
        el: h('div', { classe: 'quiz-riga' }, t.el, ok),
        aggiorna(v, i) {
          radio.setAttribute('aria-checked', String(v.corretta));
          radio.setAttribute('aria-label', `Risposta ${i + 1}: ${v.corretta ? 'è la risposta corretta' : 'segna come corretta'}`);
          radio.title = v.corretta ? 'Risposta corretta' : 'Segna come risposta corretta';
          ok.hidden = !v.corretta;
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
