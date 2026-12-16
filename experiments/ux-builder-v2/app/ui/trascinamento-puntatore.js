// Motore comune del trascinamento con pointer events (mouse, penna, tocco): blocchi nella pagina e lezioni/capitoli nell'indice.
// Qui: soglia, cattura del puntatore, scorrimento automatico ai bordi, Esc, pulizia. Chi lo usa decide cosa si trascina e come si vede.
// Nessun trascinamento "fantasma": il puntatore e catturato gia al pointerdown (il rilascio fuori dalla finestra arriva comunque),
// un pointermove senza tasto premuto chiude tutto e un nuovo pointerdown chiude prima l'eventuale trascinamento rimasto.
//   parte(e) -> oggetto di stato | null    (puo chiamare e.preventDefault(); il motore ci aggiunge pointerId, px, py, attivo, el)
//   avvia(d)  il trascinamento e cominciato (oltre la soglia): crea fantasma e classi
//   muovi(d)  il puntatore si e spostato (o il foglio e scorso): aggiorna fantasma e destinazione
//   fine(d, conferma)  sempre, una volta: toglie fantasma e classi; se conferma && d.attivo applica lo spostamento
export function creaTrascinamento({ radice, scroller, soglia, bordo, passo, parte, avvia, muovi, fine, alEsc }) {
  let d = null;

  function termina(conferma) {
    if (!d) return;
    const x = d;
    d = null;
    cancelAnimationFrame(x.raf);
    document.removeEventListener('keydown', esc, true);
    ascolta(false);
    try { x.el.releasePointerCapture(x.pointerId); } catch { /* gia rilasciato */ }
    fine(x, conferma);
  }
  function esc(e) {
    if (e.key !== 'Escape') return;
    e.preventDefault(); e.stopPropagation();
    termina(false);
    alEsc?.();
  }
  function ciclo() {
    if (!d?.attivo) return;
    const r = scroller.getBoundingClientRect();
    const v = d.py < r.top + bordo ? -(1 - Math.max(0, d.py - r.top) / bordo) : d.py > r.bottom - bordo ? 1 - Math.max(0, r.bottom - d.py) / bordo : 0;
    if (v) { scroller.scrollTop += Math.round(Math.max(-1, Math.min(1, v)) * passo); muovi(d); }
    d.raf = requestAnimationFrame(ciclo);
  }

  // Durante il trascinamento si ascolta il documento intero: anche se la cattura del puntatore non e disponibile, ne' il rilascio ne' il movimento si perdono.
  const durante = {
    pointermove(e) {
      if (!d || e.pointerId !== d.pointerId) return;
      if (e.buttons === 0) return termina(false); // tasto rilasciato altrove: nessun trascinamento senza tasto premuto
      d.px = e.clientX; d.py = e.clientY;
      if (!d.attivo) {
        if (Math.hypot(d.px - d.x0, d.py - d.y0) < soglia) return;
        d.attivo = true;
        avvia(d);
        document.addEventListener('keydown', esc, true);
        d.raf = requestAnimationFrame(ciclo);
      }
      muovi(d);
    },
    pointerup(e) { if (d && e.pointerId === d.pointerId) termina(true); },
    pointercancel() { termina(false); },
    lostpointercapture() { termina(false); }, // dopo pointerup il trascinamento e gia chiuso: qui arriva solo se la cattura e persa davvero
  };
  const ascolta = (on) => { for (const [nome, fn] of Object.entries(durante)) document[on ? 'addEventListener' : 'removeEventListener'](nome, fn); };
  function giu(e) {
    if (e.button !== 0) return;
    termina(false);
    const dati = parte(e);
    if (!dati) return;
    d = Object.assign(dati, { pointerId: e.pointerId, el: e.target, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, attivo: false, raf: 0 });
    try { e.target.setPointerCapture(e.pointerId); } catch { /* puntatore gia terminato */ }
    ascolta(true);
  }
  radice.addEventListener('pointerdown', giu);

  return {
    attivo: () => d,
    annulla: () => termina(false),
    smonta() { termina(false); radice.removeEventListener('pointerdown', giu); },
  };
}
