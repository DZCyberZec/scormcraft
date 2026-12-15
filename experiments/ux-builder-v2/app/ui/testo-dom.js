// Ponte tra il testo ricco del nucleo (stringa o lista di frammenti) e il DOM. Nessun innerHTML.
import { frammenti, normalizza, linkValido } from '../../core/testo-ricco.js';

function righe(testo, padre) {
  testo.split('\n').forEach((riga, i) => {
    if (i) padre.append(document.createElement('br'));
    if (riga) padre.append(document.createTextNode(riga));
  });
}

// Scrive `valore` dentro `el` (sostituisce il contenuto). Frammenti: grassetto -> <strong>, corsivo -> <em>, collegamento -> <a>.
export function scriviTesto(el, valore) {
  const nodi = [];
  for (const f of frammenti(valore)) {
    let corpo = document.createDocumentFragment();
    righe(f.t, corpo);
    if (f.g) { const n = document.createElement('strong'); n.append(corpo); corpo = n; }
    if (f.c) { const n = document.createElement('em'); n.append(corpo); corpo = n; }
    if (f.link) {
      const a = document.createElement('a');
      a.setAttribute('href', f.link); a.setAttribute('rel', 'noopener noreferrer');
      a.append(corpo); corpo = a;
    }
    nodi.push(corpo);
  }
  if (nodi.at(-1) && frammenti(valore).at(-1).t.endsWith('\n')) nodi.push(document.createElement('br')); // segnaposto dell'ultima riga vuota
  el.replaceChildren(...nodi);
}

// Legge il DOM di un campo modificabile e ricostruisce il valore (frammenti se `ricco`, altrimenti stringa).
export function leggiTesto(el, ricco) {
  const lista = [];
  const visita = (nodo, stato) => {
    if (nodo.nodeType === Node.TEXT_NODE) { if (nodo.data) lista.push({ t: nodo.data, ...stato }); return; }
    if (nodo.nodeType !== Node.ELEMENT_NODE) return;
    const tag = nodo.tagName;
    if (tag === 'BR') { lista.push({ t: '\n', ...stato }); return; }
    const s = { ...stato };
    if (ricco) {
      if (tag === 'B' || tag === 'STRONG') s.g = true;
      if (tag === 'I' || tag === 'EM') s.c = true;
      if (tag === 'A') { const url = nodo.getAttribute('href'); if (url && linkValido(url)) s.link = url; }
    }
    // Chrome puo creare <div>/<p> a ogni Invio non gestito: ogni blocco interno vale una riga a capo.
    const blocco = (tag === 'DIV' || tag === 'P') && lista.length && !String(lista.at(-1).t).endsWith('\n');
    if (blocco) lista.push({ t: '\n', ...stato });
    nodo.childNodes.forEach((f) => visita(f, s));
  };
  el.childNodes.forEach((n) => visita(n, {}));
  // Un <br> finale e solo il segnaposto dell'ultima riga: non e un a capo scritto dall'utente.
  if (lista.length && el.lastChild?.nodeName === 'BR' && lista.at(-1).t === '\n') lista.pop();
  const v = lista.map((f) => ({ ...f, t: f.t.replace(/​/g, '') }));
  return ricco ? normalizza(v) : v.map((f) => f.t).join('');
}

export const uguali = (a, b, ricco) => (ricco ? JSON.stringify(normalizza(a)) === JSON.stringify(normalizza(b)) : a === b);
