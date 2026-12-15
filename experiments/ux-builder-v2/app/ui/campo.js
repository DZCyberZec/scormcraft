// Campo di testo modificabile direttamente nella pagina (contenteditable controllato).
// Il valore va al nucleo a ogni digitazione (`scrivi`); dal nucleo torna `aggiorna(valore)`, che tocca il DOM
// solo se il valore del nucleo e diverso da quello mostrato: cosi cursore e IME non saltano mentre si scrive.
import { h } from './dom.js';
import { scriviTesto, leggiTesto, uguali, offsetDa, puntoDa } from './testo-dom.js';
import { testoSemplice } from '../../core/testo-ricco.js';

// opzioni: { etichetta (aria-label), segnaposto, classe, ricco, multiriga, scrivi(valore), alBlur(),
//            alInvio(e) -> true se gestito (in un campo a riga singola Invio non va mai a capo),
//            alVuoto(e) -> Backspace su campo vuoto (es. elimina il blocco), campo = nome del campo del nucleo (-> data-campo) }
export function campo(o) {
  const el = h('div', {
    classe: `campo-testo ${o.classe ?? ''}`.trim(), contenteditable: 'true', role: 'textbox', spellcheck: 'true',
    'aria-label': o.etichetta, 'aria-multiline': o.multiriga ? 'true' : 'false', 'data-segnaposto': o.segnaposto ?? '', 'data-campo': o.campo,
  });
  let componendo = false;
  const segnaVuoto = (v) => el.toggleAttribute('data-vuoto', testoSemplice(v) === '');

  const invia = () => {
    const v = leggiTesto(el, o.ricco);
    segnaVuoto(v);
    if (testoSemplice(v) === '' && el.firstChild) el.replaceChildren(); // toglie il <br> che lascia il browser
    o.scrivi(v);
  };
  el.addEventListener('input', () => { if (!componendo) invia(); });
  el.addEventListener('compositionstart', () => { componendo = true; });
  el.addEventListener('compositionend', () => { componendo = false; invia(); });
  el.addEventListener('blur', () => o.alBlur?.());
  el.addEventListener('drop', (e) => e.preventDefault());
  el.addEventListener('paste', (e) => {
    e.preventDefault();
    let t = e.clipboardData?.getData('text/plain') ?? '';
    if (!o.multiriga) t = t.replace(/\s*\r?\n\s*/g, ' ');
    document.execCommand('insertText', false, t);
    // Chrome trasforma i \n incollati in <div>: si riscrive il campo con il testo letto e il cursore torna dov'era.
    if (el.querySelector('div, p')) {
      const sel = getSelection(), n = sel.rangeCount ? offsetDa(el, sel.anchorNode, sel.anchorOffset) : null;
      scriviTesto(el, leggiTesto(el, o.ricco));
      if (n != null) { const r = document.createRange(); r.setStart(...puntoDa(el, n)); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); }
    }
  });
  el.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') e.preventDefault();
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!e.shiftKey && o.alInvio?.(e) === true) return;
      if (o.multiriga) document.execCommand('insertLineBreak');
    } else if (e.key === 'Backspace' && o.alVuoto && testoSemplice(leggiTesto(el, o.ricco)) === '') {
      e.preventDefault(); o.alVuoto(e);
    }
  });

  return {
    el,
    // `valore` dal nucleo (stringa o frammenti).
    aggiorna(valore) {
      segnaVuoto(valore);
      if (componendo || uguali(leggiTesto(el, o.ricco), valore, o.ricco)) return;
      scriviTesto(el, valore);
      if (document.activeElement === el) { // dopo annulla/ripristina: cursore in fondo
        const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      }
    },
  };
}
