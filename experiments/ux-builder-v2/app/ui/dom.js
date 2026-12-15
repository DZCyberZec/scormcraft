// Helper DOM. Regola: il testo dell'utente entra SOLO con textContent/createTextNode, mai con innerHTML.
// `svgStatico` e l'unica eccezione e accetta solo markup scritto nel codice (icone, miniature), mai dati.

// h('div', { classe:'x', dati:{id:'1'}, onClick: fn, 'aria-label':'..' }, 'testo', nodo, [altri...])
export function h(tag, attrs, ...figli) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'classe') el.className = v;
    else if (k === 'dati') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  aggiungi(el, figli);
  return el;
}

export function aggiungi(el, figli) {
  for (const f of figli.flat(Infinity)) {
    if (f == null || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

// Markup SVG statico -> nodo. Da usare solo con stringhe del codice.
const analizzatore = new DOMParser();
export function svgStatico(markup) {
  const doc = analizzatore.parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`, 'image/svg+xml');
  return [...doc.documentElement.childNodes].map((n) => document.importNode(n, true));
}

// Sposta/inserisce i figli di `contenitore` nell'ordine `voluti` toccando il DOM il meno possibile
// (un nodo spostato perde il fuoco e il cursore: chi scrive non deve mai accorgersene).
export function ordina(contenitore, voluti) {
  voluti.forEach((nodo, i) => {
    if (contenitore.children[i] !== nodo) contenitore.insertBefore(nodo, contenitore.children[i] ?? null);
  });
  while (contenitore.children.length > voluti.length) contenitore.lastElementChild.remove();
}
