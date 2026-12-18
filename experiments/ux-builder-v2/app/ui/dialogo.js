// Finestra modale nativa (<dialog>): fuoco intrappolato, Esc e ritorno del fuoco gestiti dal browser.
import { h } from './dom.js';
import { icona } from './icone.js';

// apriDialogo({ titolo, corpo: Node, classe?, daFocalizzare?: Node|selettore }) -> { dialog, chiudi }
export function apriDialogo({ titolo, corpo, classe = '', daFocalizzare }) {
  const prima = document.activeElement;
  const dialog = h('dialog', { classe: `dialogo ${classe}`.trim(), 'aria-labelledby': 'dialogo-titolo' },
    h('div', { classe: 'dialogo-testa' },
      h('h2', { id: 'dialogo-titolo' }, titolo),
      h('button', { type: 'button', classe: 'btn-icona', 'aria-label': 'Chiudi', onClick: () => dialog.close() }, icona('close'))),
    corpo);
  const chiudi = () => dialog.close();
  // «close» arriva dopo: se chi ha chiuso ha già portato il fuoco altrove (un «Vai al punto»), lì resta.
  dialog.addEventListener('close', () => { dialog.remove(); if (prima?.isConnected && document.activeElement === document.body) prima.focus(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); }); // clic sullo sfondo
  document.body.append(dialog);
  dialog.showModal();
  (typeof daFocalizzare === 'string' ? dialog.querySelector(daFocalizzare) : daFocalizzare)?.focus();
  return { dialog, chiudi };
}
