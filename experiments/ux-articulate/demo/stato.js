// Store in memoria della demo. Modulo ES: browser e Node, nessuna dipendenza.
// Tre parti separate: contenuti (snapshot immutabili, con annulla/ripristina), preferenze di
// visualizzazione e sessione (posizione dell'utente). Editor e anteprima leggono lo stesso `stato.contenuti`.
// Ogni funzione che cambia qualcosa restituisce { ok, avviso? } e notifica gli ascoltatori.

export const LIMITE_CRONOLOGIA = 100;
export const DISPOSITIVI = ["desktop", "smartphone"];
export const MODALITA = ["semplice", "avanzata"];
export const ATTESE = ["disattivata", "smartphone-tablet", "tutti"];
export const AVVISO_NESSUNA_CORRETTA = "Seleziona almeno una risposta corretta";
export const MOLTIPLICATORE_DEMO = 30; // "demo veloce" dell'anteprima: 5 minuti (300 s) -> 10 secondi
const CAMPI_TESTO = ["testo", "etichetta", "titolo", "didascalia", "domanda", "risposta", "dettaglio", "descrizione"];

const CHIAVI_ID_SESSIONE = ["selezioneId", "schedaAttivaId", "voceApertaId", "flashcardGirataId", "puntoApertoId"];
const NUOVI_BLOCCHI = {
  paragrafo: { testo: "Nuovo paragrafo" },
  titolo: { testo: "Nuovo titolo" },
};

function congela(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.values(o).forEach(congela);
    Object.freeze(o);
  }
  return o;
}

// Cerca un id fra blocchi, voci, risposte e punti di tutte le pagine.
export function trova(contenuti, id) {
  for (const pagina of contenuti.pagine) {
    for (const blocco of pagina.blocchi) {
      if (blocco.id === id) return { pagina, blocco, nodo: blocco };
      for (const lista of [blocco.voci, blocco.risposte, blocco.punti]) {
        const nodo = lista?.find((n) => n.id === id);
        if (nodo) return { pagina, blocco, nodo };
      }
    }
  }
  return null;
}

export function creaStato(dati) {
  const contenuti = congela(structuredClone(dati));
  const stato = {
    contenuti,
    preferenze: { dispositivo: "desktop", modalita: "semplice", pannelli: { indice: true, proprieta: true } },
    sessione: {
      paginaId: (contenuti.pagine.find((p) => p.id === "p4") ?? contenuti.pagine[0]).id,
      selezioneId: null, schedaAttivaId: null, voceApertaId: null, flashcardGirataId: null, puntoApertoId: null,
      attesa: "disattivata",
    },
    cronologia: { passato: [], futuro: [] },
    contatoreId: 0,
    ascoltatori: new Set(),
  };
  riallinea(stato); // porta nella sessione l'attesa già presente nei contenuti
  return stato;
}

// --- notifica ---------------------------------------------------------------
export function sottoscrivi(stato, listener) {
  stato.ascoltatori.add(listener);
  return () => stato.ascoltatori.delete(listener);
}

export function notifica(stato) {
  for (const l of [...stato.ascoltatori]) {
    try { l(stato); } catch (e) { console.error(e); } // un ascoltatore rotto non blocca gli altri
  }
}

// --- anteprima: lettura della stessa sorgente, senza copie -------------------
export function anteprima(stato, paginaId = stato.sessione.paginaId) {
  const c = stato.contenuti;
  return {
    dispositivo: stato.preferenze.dispositivo,
    attesa: stato.sessione.attesa,
    corso: c.corso, capitoli: c.capitoli, immagini: c.immagini,
    pagina: c.pagine.find((p) => p.id === paginaId) ?? null,
  };
}

// --- helper interni ------------------------------------------------------------
const nuovoId = (stato, base) => `${base}-n${++stato.contatoreId}`;

// Dopo rimozioni o annulla: azzera i riferimenti di sessione a elementi che non esistono più.
function riallinea(stato) {
  const s = { ...stato.sessione, attesa: stato.contenuti.impostazioni?.attesa ?? "disattivata" }; // specchio dell'attesa, che vive nei contenuti (annullabile)
  for (const k of CHIAVI_ID_SESSIONE) if (s[k] && !trova(stato.contenuti, s[k])) s[k] = null;
  if (!stato.contenuti.pagine.some((p) => p.id === s.paginaId)) s.paginaId = stato.contenuti.pagine[0]?.id ?? null;
  if (s.selezioneId && trova(stato.contenuti, s.selezioneId).pagina.id !== s.paginaId) s.selezioneId = null; // la selezione non resta su un'altra pagina
  stato.sessione = s;
}

// Applica `fn` a una copia dei contenuti; se fn non rifiuta, la copia diventa il nuovo snapshot.
function modifica(stato, fn) {
  const copia = structuredClone(stato.contenuti);
  const r = fn(copia) ?? { ok: true };
  if (r.ok === false || r.invariato) return { ...r, ok: r.ok !== false };
  const { passato } = stato.cronologia;
  passato.push(stato.contenuti);
  if (passato.length > LIMITE_CRONOLOGIA) passato.shift();
  stato.cronologia.futuro = [];
  stato.contenuti = congela(copia);
  riallinea(stato);
  notifica(stato);
  return r;
}

const rifiuto = (avviso) => ({ ok: false, avviso });

// --- selezione e sessione --------------------------------------------------------
export function selezionaBlocco(stato, id) {
  if (id === null) return impostaSessione(stato, "selezioneId", null);
  const t = trova(stato.contenuti, id);
  if (!t || t.blocco.id !== id) return rifiuto("Blocco non trovato");
  stato.sessione = { ...stato.sessione, selezioneId: id, paginaId: t.pagina.id };
  notifica(stato);
  return { ok: true };
}

// Scheda attiva, voce aperta, flashcard girata, punto aperto, pagina corrente.
export function impostaSessione(stato, chiave, valore) {
  if (chiave === "paginaId" ? !stato.contenuti.pagine.some((p) => p.id === valore)
    : !CHIAVI_ID_SESSIONE.includes(chiave) || (valore !== null && !trova(stato.contenuti, valore))) {
    return rifiuto("Valore di sessione non valido");
  }
  if (stato.sessione[chiave] !== valore) {
    stato.sessione = { ...stato.sessione, [chiave]: valore, ...(chiave === "paginaId" && { selezioneId: null }) }; // cambiare pagina toglie la selezione
    notifica(stato);
  }
  return { ok: true };
}

// Impostazione dell'intero corso: entra nella cronologia come le altre modifiche (contenuti.impostazioni).
// `sessione.attesa` ne è lo specchio, aggiornato da riallinea: chi la legge non cambia.
export function impostaAttesa(stato, valore) {
  if (!ATTESE.includes(valore)) return rifiuto("Valore di attesa non valido");
  const r = modifica(stato, (c) => {
    if ((c.impostazioni?.attesa ?? "disattivata") === valore) return { ok: true, invariato: true };
    c.impostazioni = { ...c.impostazioni, attesa: valore };
  });
  return r.ok ? { ok: true } : r;
}

// --- preferenze di visualizzazione -----------------------------------------------
// Cambia solo la preferenza: contenuti, selezione e posizione non si toccano.
export function cambiaDispositivo(stato, dispositivo) {
  if (!DISPOSITIVI.includes(dispositivo)) return rifiuto("Dispositivo non valido");
  if (stato.preferenze.dispositivo !== dispositivo) {
    stato.preferenze = { ...stato.preferenze, dispositivo };
    notifica(stato);
  }
  return { ok: true };
}

export function impostaModalita(stato, modalita) {
  if (!MODALITA.includes(modalita)) return rifiuto("Modalità non valida");
  stato.preferenze = { ...stato.preferenze, modalita };
  notifica(stato);
  return { ok: true };
}

export function impostaPannello(stato, nome, aperto) {
  if (!(nome in stato.preferenze.pannelli)) return rifiuto("Pannello non valido");
  stato.preferenze = { ...stato.preferenze, pannelli: { ...stato.preferenze.pannelli, [nome]: !!aperto } };
  notifica(stato);
  return { ok: true };
}

// --- modifica dei contenuti (con cronologia) --------------------------------------
// Il testo si salva così com'è: nessun taglio, nessuna normalizzazione degli spazi.
export function modificaTesto(stato, idNodo, testo, { campo = "testo" } = {}) {
  if (typeof testo !== "string") return rifiuto("Il testo deve essere una stringa");
  return modifica(stato, (c) => {
    const t = trova(c, idNodo);
    if (!t || !CAMPI_TESTO.includes(campo) || typeof t.nodo[campo] !== "string") return rifiuto("Elemento o campo non trovato");
    if (t.nodo[campo] === testo) return { ok: true, invariato: true };
    t.nodo[campo] = testo;
  });
}

export function modificaTitoloScheda(stato, idScheda, titolo) {
  if (typeof titolo !== "string") return rifiuto("Il titolo deve essere una stringa");
  return modifica(stato, (c) => {
    const t = trova(c, idScheda);
    if (!t || t.blocco.tipo !== "schede" || t.nodo === t.blocco) return rifiuto("Scheda non trovata");
    if (t.nodo.etichetta === titolo) return { ok: true, invariato: true };
    t.nodo.etichetta = titolo;
  });
}

// Avviso di validazione del quiz, oppure null se è a posto.
export function avvisoQuiz(contenuti, idQuiz) {
  const q = trova(contenuti, idQuiz)?.blocco;
  if (!q || q.tipo !== "quiz") return null;
  return q.risposte.some((r) => r.corretta) ? null : AVVISO_NESSUNA_CORRETTA;
}

const esitoQuiz = (stato, idQuiz) => {
  const avviso = avvisoQuiz(stato.contenuti, idQuiz);
  return avviso ? { ok: true, avviso } : { ok: true };
};

export function modificaRispostaQuiz(stato, idQuiz, idRisposta, testo) {
  if (typeof testo !== "string") return rifiuto("Il testo deve essere una stringa");
  const r = modifica(stato, (c) => {
    const t = trova(c, idRisposta);
    if (!t || t.blocco.id !== idQuiz || t.blocco.tipo !== "quiz" || t.nodo === t.blocco) return rifiuto("Risposta non trovata");
    if (t.nodo.testo === testo) return { ok: true, invariato: true };
    t.nodo.testo = testo;
  });
  return r.ok ? esitoQuiz(stato, idQuiz) : r;
}

// Una sola risposta corretta; con null le toglie tutte e restituisce l'avviso.
export function impostaRispostaCorretta(stato, idQuiz, idRisposta) {
  const r = modifica(stato, (c) => {
    const q = trova(c, idQuiz)?.blocco;
    if (!q || q.tipo !== "quiz" || q.id !== idQuiz) return rifiuto("Quiz non trovato");
    if (idRisposta !== null && !q.risposte.some((x) => x.id === idRisposta)) return rifiuto("Risposta non trovata");
    const prima = q.risposte.map((x) => x.corretta).join();
    q.risposte.forEach((x) => { x.corretta = x.id === idRisposta; });
    if (prima === q.risposte.map((x) => x.corretta).join()) return { ok: true, invariato: true };
  });
  return r.ok ? esitoQuiz(stato, idQuiz) : r;
}

// --- struttura della pagina -------------------------------------------------------
// Aggiunge un blocco dopo `dopoId` (null = in fondo alla pagina corrente) e lo seleziona.
export function aggiungiRiga(stato, dopoId, tipo = "paragrafo") {
  if (!NUOVI_BLOCCHI[tipo]) return rifiuto("Tipo di blocco non disponibile in questa demo");
  const id = nuovoId(stato, tipo);
  const r = modifica(stato, (c) => {
    const t = dopoId === null ? null : trova(c, dopoId);
    if (dopoId !== null && (!t || t.blocco.id !== dopoId)) return rifiuto("Blocco non trovato");
    const pagina = t ? t.pagina : c.pagine.find((p) => p.id === stato.sessione.paginaId);
    if (!pagina) return rifiuto("Pagina non trovata");
    const i = t ? pagina.blocchi.indexOf(t.blocco) + 1 : pagina.blocchi.length;
    pagina.blocchi.splice(i, 0, { id, tipo, ...NUOVI_BLOCCHI[tipo] });
  });
  if (r.ok) selezionaBlocco(stato, id);
  return r.ok ? { ok: true, id } : r;
}

function sposta(stato, idBlocco, delta) {
  return modifica(stato, (c) => {
    const t = trova(c, idBlocco);
    if (!t || t.blocco.id !== idBlocco) return rifiuto("Blocco non trovato");
    const lista = t.pagina.blocchi;
    const i = lista.indexOf(t.blocco);
    if (i + delta < 0 || i + delta >= lista.length) return rifiuto(delta < 0 ? "Il blocco è già il primo" : "Il blocco è già l'ultimo");
    [lista[i], lista[i + delta]] = [lista[i + delta], lista[i]];
  });
}
export const spostaSu = (stato, idBlocco) => sposta(stato, idBlocco, -1);
export const spostaGiu = (stato, idBlocco) => sposta(stato, idBlocco, 1);

// Copia il blocco subito sotto; il blocco e tutte le sue voci ricevono id nuovi.
export function duplica(stato, idBlocco) {
  let nuovo;
  const r = modifica(stato, (c) => {
    const t = trova(c, idBlocco);
    if (!t || t.blocco.id !== idBlocco) return rifiuto("Blocco non trovato");
    const rinumera = (o) => {
      if (Array.isArray(o)) return o.forEach(rinumera);
      if (o && typeof o === "object") {
        if (o.id) o.id = nuovoId(stato, o.id);
        Object.values(o).forEach(rinumera);
      }
    };
    nuovo = structuredClone(t.blocco);
    rinumera(nuovo);
    t.pagina.blocchi.splice(t.pagina.blocchi.indexOf(t.blocco) + 1, 0, nuovo);
  });
  if (r.ok) selezionaBlocco(stato, nuovo.id);
  return r.ok ? { ok: true, id: nuovo.id } : r;
}

export function rimuovi(stato, idBlocco) {
  return modifica(stato, (c) => {
    const t = trova(c, idBlocco);
    if (!t || t.blocco.id !== idBlocco) return rifiuto("Blocco non trovato");
    t.pagina.blocchi.splice(t.pagina.blocchi.indexOf(t.blocco), 1);
  });
}

// --- annulla / ripristina -----------------------------------------------------------
export const puoAnnullare = (stato) => stato.cronologia.passato.length > 0;
export const puoRipristinare = (stato) => stato.cronologia.futuro.length > 0;

function viaCronologia(stato, da, a) {
  if (!da.length) return rifiuto("Niente da " + (da === stato.cronologia.passato ? "annullare" : "ripristinare"));
  a.push(stato.contenuti);
  stato.contenuti = da.pop();
  riallinea(stato);
  notifica(stato);
  return { ok: true };
}
export const annulla = (stato) => viaCronologia(stato, stato.cronologia.passato, stato.cronologia.futuro);
export const ripristina = (stato) => viaCronologia(stato, stato.cronologia.futuro, stato.cronologia.passato);
