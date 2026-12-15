// Gruppo di radio come da ARIA: una sola sosta con Tab (tabindex "a rotazione") e frecce / Inizio / Fine per spostarsi.
// `radios` = elenco di elementi o funzione che lo restituisce (righe che cambiano). Con `scegli(i)` la freccia sceglie subito
// (interruttori di modalita); senza, sposta solo il fuoco e si sceglie con Invio/Spazio (quiz: muoversi non deve dare la risposta).
export function gruppoRadio(gruppo, radios, { scegli } = {}) {
  const elenco = () => (typeof radios === 'function' ? radios() : radios);
  const ruota = (attivo) => elenco().forEach((r) => { r.tabIndex = r === attivo ? 0 : -1; });
  gruppo.addEventListener('focusin', (e) => { if (elenco().includes(e.target)) ruota(e.target); });
  gruppo.addEventListener('keydown', (e) => {
    const l = elenco(), i = l.indexOf(document.activeElement);
    const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (i < 0 || j === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const k = (j + l.length) % l.length;
    if (scegli) scegli(k);
    l[k].focus();
  });
  // Da chiamare dopo ogni cambio di stato: la sosta va sul radio scelto (o sul primo).
  return { sincronizza() { const l = elenco(); ruota(l.find((r) => r.getAttribute('aria-checked') === 'true') ?? l[0]); } };
}
