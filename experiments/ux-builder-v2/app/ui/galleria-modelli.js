// Galleria dei modelli di lezione ("Parti da un modello" e comando "/" > Modello). Evento ascoltato: 'apri-galleria-modelli'.
// Ogni modello mostra l'anteprima a miniature dei suoi blocchi, a cosa serve e quando usarlo. Si applica alla lezione aperta:
// se e vuota (nessun blocco, o solo paragrafi vuoti) subito; altrimenti la finestra chiede "Aggiungi in fondo" o "Sostituisci".
// Un solo passo di cronologia ("Applicazione del modello"): Ctrl+Z e il messaggio con "Annulla" lo tolgono.
import { h } from './dom.js';
import { icona } from './icone.js';
import { miniatura } from './miniature.js';
import { apriDialogo } from './dialogo.js';
import { MODELLI } from '../../core/modelli.js';
import { TIPI } from '../../core/tipi-blocco.js';
import { trovaLezione } from '../../core/contenuti.js';
import { testoSemplice } from '../../core/testo-ricco.js';

const QUANDO = {
  introduzione: 'All\'inizio di un corso, per dare il benvenuto e dire cosa si imparerà.',
  teorica: 'Quando devi spiegare un concetto: definizione, esempio e approfondimenti.',
  video: 'Quando il cuore della lezione è un video da guardare e poi ripassare.',
  'caso-pratico': 'Per far ragionare su una situazione reale, con una domanda finale.',
  verifica: 'A fine corso o fine capitolo, per controllare cosa è stato capito.',
};
const vuota = (lezione) => lezione.blocchi.every((b) => b.tipo === 'paragrafo' && testoSemplice(b.testo) === '');
const nBlocchi = (n) => `${n} ${n === 1 ? 'blocco' : 'blocchi'}`;

export function apriGalleria(ctx) {
  const { bu } = ctx;
  const lezioneId = bu.leggi().selezione.lezioneId;
  const lezione = () => trovaLezione(bu.leggi().contenuti, lezioneId).lezione;
  let scelta = null; // { modello, modo } deciso prima della chiusura; si applica a finestra chiusa, cosi il fuoco finale e quello giusto

  const corpo = h('div', { classe: 'galleria-corpo' });
  const { dialog, chiudi } = apriDialogo({ titolo: 'Parti da un modello', corpo, classe: 'dialogo-modelli' });
  dialog.addEventListener('close', () => {
    if (!scelta) return;
    const r = bu.applicaModello(lezioneId, scelta.modello.id, { modo: scelta.modo });
    if (!r.ok) return ctx.annuncia(r.errore, { tipo: 'errore' });
    ctx.focalizzaBlocco(r.ids[0]);
    ctx.annuncia(`Modello "${scelta.modello.nome}" ${scelta.modo === 'sostituisci' ? 'applicato' : 'aggiunto in fondo'}. Cambia ogni testo come vuoi.`,
      { azione: { etichetta: 'Annulla', fai: () => ctx.annulla() } });
  });
  const applica = (modello, modo) => { scelta = { modello, modo }; chiudi(); };

  function mostraElenco() {
    const lista = h('div', { classe: 'modelli-lista' }, MODELLI.map((m) => h('button', {
      type: 'button', classe: 'modello', dati: { modello: m.id }, 'aria-describedby': `modello-${m.id}`,
      onClick: () => (vuota(lezione()) ? applica(m, 'sostituisci') : mostraConferma(m)),
    },
    h('span', { classe: 'modello-anteprima', 'aria-hidden': 'true' }, m.tipi.map((t) => h('span', { classe: 'modello-mini', title: TIPI[t].nome }, miniatura(t)))),
    h('strong', null, m.nome),
    h('span', { id: `modello-${m.id}`, classe: 'modello-testo' }, m.descrizione, h('span', { classe: 'modello-quando' }, h('b', null, 'Quando usarlo: '), QUANDO[m.id])),
    h('span', { classe: 'modello-contenuto' }, `${nBlocchi(m.tipi.length)}: ${[...new Set(m.tipi.map((t) => TIPI[t].nome))].join(', ')}`))));
    corpo.replaceChildren(
      h('p', { classe: 'dialogo-nota' }, vuota(lezione())
        ? 'Scegli una lezione già impostata: ogni testo è un esempio da riscrivere.'
        : `Questa lezione ha già ${nBlocchi(lezione().blocchi.length)}: dopo la scelta potrai aggiungere il modello in fondo o sostituire quello che c'è.`),
      lista);
    lista.querySelector('button').focus();
  }

  // Conferma accessibile nella stessa finestra: due azioni chiare con il loro effetto, e un ritorno senza conseguenze.
  function mostraConferma(m) {
    const n = lezione().blocchi.length;
    const titolo = h('h3', { id: 'conferma-titolo', tabindex: '-1' }, `Usare "${m.nome}" in questa lezione?`);
    const scelte = h('div', { classe: 'conferma-scelte' },
      h('button', { type: 'button', classe: 'btn primario', dati: { modo: 'aggiungi' }, onClick: () => applica(m, 'aggiungi') }, icona('plus', 's'), 'Aggiungi in fondo'),
      h('button', { type: 'button', classe: 'btn', dati: { modo: 'sostituisci' }, onClick: () => applica(m, 'sostituisci') }, icona('swap', 's'), 'Sostituisci'),
      h('button', { type: 'button', classe: 'btn fantasma', onClick: mostraElenco }, 'Scegli un altro modello'));
    corpo.replaceChildren(h('section', { classe: 'conferma', role: 'group', 'aria-labelledby': 'conferma-titolo', 'aria-describedby': 'conferma-testo' },
      titolo,
      h('p', { id: 'conferma-testo' },
        h('b', null, 'Aggiungi in fondo'), ` mette i ${m.tipi.length} blocchi del modello dopo i ${nBlocchi(n)} che hai già. `,
        h('b', null, 'Sostituisci'), ` toglie i ${nBlocchi(n)} attuali e mette al loro posto il modello. Con Ctrl+Z torni indietro in entrambi i casi.`),
      scelte));
    scelte.querySelector('button').focus();
  }

  mostraElenco();
}

export function collega(ctx) { ctx.eventi.addEventListener('apri-galleria-modelli', () => apriGalleria(ctx)); }
