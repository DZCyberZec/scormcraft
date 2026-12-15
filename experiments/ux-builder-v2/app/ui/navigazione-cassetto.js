// Sotto i 900 px l'indice e un cassetto: il fuoco entra, Tab/Maiusc+Tab restano dentro, Esc o un clic fuori lo chiudono e il fuoco torna al pulsante.
// Lo stato e la classe `indice-aperto` di `.app` (la leggono anche CSS e pulsante della barra): `apri()`/`chiudi()` la cambiano, qui si osserva e si gestisce il fuoco.
// `focalizzaPrimo()`: porta il fuoco sulla riga giusta dell'albero. Con `chiudi(true)` (Esc, clic fuori) il fuoco va al pulsante dell'indice, altrimenti al titolo della lezione.
export function montaCassetto(ctx, { app, contenitore, focalizzaPrimo }) {
  const stretto = matchMedia('(max-width: 900px)');
  const aperto = () => app.classList.contains('indice-aperto');
  const cassettoAperto = () => stretto.matches && aperto();
  const pulsanteIndice = () => document.querySelector('.btn-indice');
  let eraAperto = false, chiusoConEsc = false;
  new MutationObserver(() => {
    const ora = aperto();
    pulsanteIndice()?.setAttribute('aria-pressed', String(ora)); // la scelta di una lezione chiude il cassetto senza passare dal pulsante
    if (ora === eraAperto) return;
    eraAperto = ora;
    if (ora && stretto.matches) { // dopo che il cassetto e visibile (rAF e sospeso nelle schede in secondo piano); un secondo tentativo se il primo e troppo presto (visibility in transizione)
      const entra = () => { if (aperto() && !contenitore.contains(document.activeElement)) focalizzaPrimo(); };
      setTimeout(entra, 30); setTimeout(entra, 250);
    }
    else if (!ora && (contenitore.contains(document.activeElement) || document.activeElement === document.body)) {
      const conEsc = chiusoConEsc;
      setTimeout(() => (conEsc ? pulsanteIndice()?.focus() : ctx.focalizzaTitolo()), 0);
      chiusoConEsc = false;
    }
  }).observe(app, { attributes: true, attributeFilter: ['class'] });
  const chiudi = (conFuocoAlPulsante = false) => { chiusoConEsc = conFuocoAlPulsante; app.classList.remove('indice-aperto'); };
  contenitore.addEventListener('keydown', (e) => {
    if (!cassettoAperto()) return;
    if (e.key === 'Escape') { e.preventDefault(); chiudi(true); return; }
    if (e.key !== 'Tab') return;
    const f = [...contenitore.querySelectorAll('input, button, [tabindex="0"]')].filter((x) => x.tabIndex >= 0 && !x.disabled && !x.closest('[hidden]') && x.getClientRects().length);
    if (!f.length) return;
    const primo = f[0], ultimo = f[f.length - 1];
    if (e.shiftKey && document.activeElement === primo) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primo.focus(); }
  });
  document.addEventListener('pointerdown', (e) => { if (cassettoAperto() && !contenitore.contains(e.target) && !pulsanteIndice()?.contains(e.target) && !e.target.closest('.menu-nav, dialog')) chiudi(true); });
  return { apri: () => app.classList.add('indice-aperto'), chiudi, aperto };
}
