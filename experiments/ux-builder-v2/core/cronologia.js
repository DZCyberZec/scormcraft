// Annulla/ripristina su snapshot immutabili (condivisi strutturalmente: ogni passo costa solo i nodi cambiati).
// Valore generico: lo stato completo da riportare indietro. `meta` e opaco (es. la selezione prima del passo).
export function creaCronologia(iniziale, { limite = 200, finestraMs = Infinity, durataMaxMs = Infinity, ora = Date.now } = {}) {
  let serie = 0; // numero progressivo dei passi: non cambia col limite, a differenza della posizione
  let pila = [{ valore: iniziale, etichetta: null, gruppo: null, meta: null, t: 0, t0: 0, n: 0 }]; // t = ultimo tasto del passo, t0 = primo; pila[0] = stato di partenza
  let i = 0;                // posizione corrente
  let gruppoAperto = null;  // gruppo dell'ultimo passo, se ancora "fondibile"
  const ascoltatori = new Set();

  const info = () => ({
    puoAnnullare: i > 0,
    puoRipristinare: i < pila.length - 1,
    etichettaAnnulla: i > 0 ? pila[i].etichetta : null,
    etichettaRipristina: i < pila.length - 1 ? pila[i + 1].etichetta : null,
    passi: i,
    passoId: pila[i].n, // riferimento stabile al passo corrente: due letture uguali = stesso punto della storia (anche con la pila piena)
  });
  const notifica = () => ascoltatori.forEach((fn) => fn(info()));

  return {
    corrente: () => pila[i].valore,
    info,
    // Registra il nuovo stato. Con `gruppo` uguale a quello del passo precedente (e senza altro in mezzo)
    // si fonde con esso: digitare in un campo = un solo annulla (ma una pausa oltre `finestraMs` o un gruppo piu lungo di `durataMaxMs` dal primo tasto apre un passo nuovo). Ritorna false se lo stato non e cambiato.
    registra(valore, { etichetta = null, gruppo = null, meta = null } = {}) {
      if (valore === pila[i].valore) return false;
      const adesso = ora();
      if (gruppo && gruppo === gruppoAperto && i > 0 && i === pila.length - 1 && adesso - pila[i].t <= finestraMs && adesso - pila[i].t0 <= durataMaxMs) {
        pila[i] = { ...pila[i], valore, t: adesso };
      } else {
        pila = [...pila.slice(0, i + 1), { valore, etichetta, gruppo, meta, t: adesso, t0: adesso, n: ++serie }];
        if (pila.length > limite + 1) pila = pila.slice(pila.length - limite - 1);
        i = pila.length - 1;
      }
      gruppoAperto = gruppo;
      notifica();
      return true;
    },
    chiudiGruppo() { gruppoAperto = null; },
    // Lo stesso stato detto in un altro modo (dopo un salvataggio cambia la base): il passo resta quello, niente si fonde con esso.
    sostituisci(valore) {
      pila[i] = { ...pila[i], valore };
      gruppoAperto = null;
      notifica();
    },
    annulla() {
      if (i === 0) return { ok: false, errore: 'Niente da annullare' };
      const e = pila[i];
      i -= 1;
      gruppoAperto = null;
      notifica();
      return { ok: true, valore: pila[i].valore, etichetta: e.etichetta, meta: e.meta };
    },
    ripristina() {
      if (i >= pila.length - 1) return { ok: false, errore: 'Niente da ripristinare' };
      i += 1;
      gruppoAperto = null;
      notifica();
      return { ok: true, valore: pila[i].valore, etichetta: pila[i].etichetta, meta: pila[i].meta };
    },
    reimposta(valore) {
      pila = [{ valore, etichetta: null, gruppo: null, meta: null, t: 0, t0: 0, n: ++serie }];
      i = 0;
      gruppoAperto = null;
      notifica();
    },
    sottoscrivi(fn) { ascoltatori.add(fn); return () => ascoltatori.delete(fn); },
  };
}
