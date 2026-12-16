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

// UNA sola visita del campo: ogni pezzo di testo, ogni <br> e ogni "a capo implicito" (Chrome crea <div>/<p> a ogni Invio non
// gestito) nell'ordine. La usano leggiTesto, offsetDa e puntoDa: chi legge il testo e chi conta le posizioni non possono divergere.
function visita(el, ricco) {
  const lista = [];
  const rec = (nodo, stato) => {
    if (nodo.nodeType === Node.TEXT_NODE) { if (nodo.data) lista.push({ t: nodo.data, nodo, ...stato }); return; }
    if (nodo.nodeType !== Node.ELEMENT_NODE) return;
    const tag = nodo.tagName;
    if (tag === 'BR') { lista.push({ t: '\n', nodo, ...stato }); return; }
    const s = { ...stato };
    if (ricco) {
      if (tag === 'B' || tag === 'STRONG') s.g = true;
      if (tag === 'I' || tag === 'EM') s.c = true;
      if (tag === 'A') { const url = nodo.getAttribute('href'); if (url && linkValido(url)) s.link = url; }
    }
    if ((tag === 'DIV' || tag === 'P') && lista.length && !String(lista.at(-1).t).endsWith('\n')) lista.push({ t: '\n', nodo, implicito: true, ...stato });
    nodo.childNodes.forEach((f) => rec(f, s));
  };
  el.childNodes.forEach((n) => rec(n, {}));
  // Un <br> finale e solo il segnaposto dell'ultima riga: non e un a capo scritto dall'utente. Chrome lo mette anche da solo in un
  // <div>/<p> finale (dopo un incolla che finisce con un a capo): li' e il segnaposto del <div>, non una riga in piu.
  const ultimo = el.lastChild;
  const segnaposto = ultimo?.nodeName === 'BR' ? ultimo : (ultimo?.nodeName === 'DIV' || ultimo?.nodeName === 'P') && ultimo.childNodes.length === 1 && ultimo.firstChild.nodeName === 'BR' ? ultimo.firstChild : null;
  if (segnaposto && lista.at(-1)?.nodo === segnaposto) lista.pop();
  return lista;
}

// Legge il DOM di un campo modificabile e ricostruisce il valore (frammenti se `ricco`, altrimenti stringa).
export function leggiTesto(el, ricco) {
  const v = visita(el, ricco).map(({ nodo, implicito, ...f }) => ({ ...f, t: f.t.replace(/\u200b/g, '') }));
  return ricco ? normalizza(v) : v.map((f) => f.t).join('');
}

// Quanti caratteri del testo semplice stanno prima del punto DOM (nodo, off): la posizione di una selezione.
export function offsetDa(el, nodo, off) {
  const r = document.createRange();
  r.setStart(el, 0); r.setEnd(nodo, off);
  let n = 0;
  for (const x of visita(el, false)) {
    const t = x.t.replace(/\u200b/g, '');
    if (x.nodo.nodeType === Node.TEXT_NODE) {
      if (x.nodo === nodo) return n + Math.min(off, t.length);
      if (r.comparePoint(x.nodo, x.nodo.data.length) > 0) break; // il testo comincia dopo il punto
    } else if (r.comparePoint(x.implicito ? x.nodo : x.nodo.parentNode, x.implicito ? 0 : [...x.nodo.parentNode.childNodes].indexOf(x.nodo) + 1) > 0) break;
    n += t.length;
  }
  return n;
}
// Il punto DOM [nodo, offset] che corrisponde alla posizione `n` del testo semplice (l'inverso di offsetDa).
export function puntoDa(el, n) {
  let resto = n;
  for (const x of visita(el, false)) {
    if (x.nodo.nodeType === Node.TEXT_NODE) { if (resto <= x.nodo.data.length) return [x.nodo, resto]; resto -= x.nodo.data.length; } else {
      if (resto === 0 && !x.implicito) return [x.nodo.parentNode, [...x.nodo.parentNode.childNodes].indexOf(x.nodo)];
      resto -= 1;
    }
  }
  return [el, el.childNodes.length];
}

export const uguali = (a, b, ricco) => (ricco ? JSON.stringify(normalizza(a)) === JSON.stringify(normalizza(b)) : a === b);
