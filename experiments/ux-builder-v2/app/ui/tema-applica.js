// Applica il tema del corso a un elemento: variabili --tema-* e attributi data-tema-* prodotti dal nucleo.
import { temaToCssVars, temaToAttributi } from '../../core/tema.js';

const applicato = new WeakMap();
export function applicaTema(el, tema) {
  if (applicato.get(el) === tema) return;
  applicato.set(el, tema);
  for (const [k, v] of Object.entries(temaToCssVars(tema))) el.style.setProperty(k, v);
  for (const [k, v] of Object.entries(temaToAttributi(tema))) el.setAttribute(k, v);
}
