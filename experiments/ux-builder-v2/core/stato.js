// Colla: stato completo del builder (contenuti + selezione + cronologia + tema + ui) e comandi.
// Ogni comando che cambia contenuti o tema e un passo annullabile; selezione e ui no.
import * as C from './contenuti.js';
import { TIPI } from './tipi-blocco.js';
import { trasformaBloccoNelCorso } from './trasformazioni.js';
import { applicaModello as applicaModelloAlCorso, MODELLI } from './modelli.js';
import { creaCronologia } from './cronologia.js';
import * as S from './selezione.js';
import * as T from './tema.js';

const UI_AMMESSA = {
  pannelloProprieta: (v) => typeof v === 'boolean',
  libreria: (v) => typeof v === 'boolean',
  modalita: (v) => v === 'modifica' || v === 'anteprima',
};

const VERSIONE_SALVATAGGIO = 2;

export function creaBuilder({ corso, tema, limiteCronologia = 200, finestraMs, durataMaxMs, ora } = {}) {
  let contenuti = corso ?? C.nuovoCorso().stato;
  let temaCorrente = tema ?? T.temaPredefinito();
  let selezione = S.riconcilia(S.selezioneVuota(), contenuti);
  let ui = { pannelloProprieta: true, libreria: false, modalita: 'modifica' };
  const storia = creaCronologia({ contenuti, tema: temaCorrente }, { limite: limiteCronologia, finestraMs, durataMaxMs, ora });
  const ascoltatori = new Set();
  let vista;

  const pubblica = () => {
    vista = { contenuti, selezione, tema: temaCorrente, ui, cronologia: storia.info() };
    ascoltatori.forEach((fn) => fn(vista));
  };
  pubblica();

  // Esito di un'operazione sui contenuti -> stato, cronologia, selezione, notifica.
  function esegui(r, etichetta, { gruppo = null, dopo = null } = {}) {
    if (!r.ok) return { ok: false, errore: r.errore };
    const { stato: nuovo, ...resto } = r;
    if (nuovo === contenuti) return { ok: true, cambiato: false, ...resto };
    const prima = selezione;
    // La selezione si calcola PRIMA di assegnare: se qualcosa lancia, lo stato non resta a meta.
    const nuovaSelezione = S.riconcilia(dopo ? dopo(r, prima) : prima, nuovo, { lezioneId: r.lezioneId, indice: r.indice, voceIndice: r.indice });
    contenuti = nuovo;
    selezione = nuovaSelezione;
    storia.registra({ contenuti, tema: temaCorrente }, { etichetta, gruppo, meta: prima });
    pubblica();
    return { ok: true, ...resto };
  }
  const registraTema = (r, etichetta, gruppo) => {
    if (!r.ok) return { ok: false, errore: r.errore };
    if (r.tema === temaCorrente) return { ok: true, cambiato: false };
    const prima = selezione;
    temaCorrente = r.tema;
    storia.registra({ contenuti, tema: temaCorrente }, { etichetta, gruppo, meta: prima });
    pubblica();
    return { ok: true, ...(r.avviso && { avviso: r.avviso }) };
  };
  function cambiaSelezione(r) {
    if (!r.ok) return { ok: false, errore: r.errore };
    const a = selezione, b = r.selezione;
    if (a.lezioneId !== b.lezioneId || a.bloccoId !== b.bloccoId || a.voceId !== b.voceId) { selezione = b; pubblica(); }
    return { ok: true };
  }
  function viaCronologia(r) {
    if (!r.ok) return { ok: false, errore: r.errore };
    const pos = selezione.bloccoId && C.trovaBlocco(contenuti, selezione.bloccoId); // dove stava il blocco, per sceglierne uno vicino
    ({ contenuti, tema: temaCorrente } = r.valore);
    selezione = S.riconcilia(r.meta ?? selezione, contenuti, { indice: pos?.bi ?? 0, lezioneId: pos?.lezione.id });
    pubblica();
    return { ok: true, etichetta: r.etichetta };
  }

  const gruppoTesto = (id, campo, spec) => (spec?.tipo === 'testo' || spec?.tipo === 'testoRicco' ? `testo:${id}:${campo}` : null);
  const bloccoDi = (id) => (C.trovaBlocco(contenuti, id)?.blocco ?? null);

  return {
    leggi: () => vista,
    sottoscrivi(fn) { ascoltatori.add(fn); return () => ascoltatori.delete(fn); },

    // --- corso, capitoli, lezioni ---
    nuovoCorso: (titolo) => esegui(C.nuovoCorso(titolo), 'Nuovo corso', { dopo: () => S.selezioneVuota() }),
    rinominaCorso: (titolo) => esegui(C.rinominaCorso(contenuti, titolo), 'Rinomina del corso', { gruppo: 'titolo:corso' }),
    aggiungiCapitolo: (titolo) => esegui(C.aggiungiCapitolo(contenuti, titolo), 'Nuovo capitolo'),
    rinominaCapitolo: (id, titolo) => esegui(C.rinominaCapitolo(contenuti, id, titolo), 'Rinomina del capitolo', { gruppo: `titolo:${id}` }),
    spostaCapitolo: (id, dest) => esegui(C.spostaCapitolo(contenuti, id, dest), 'Spostamento del capitolo'),
    eliminaCapitolo: (id) => esegui(C.eliminaCapitolo(contenuti, id), 'Eliminazione del capitolo'),
    aggiungiLezione: (capitoloId, titolo, indice) => esegui(C.aggiungiLezione(contenuti, capitoloId, titolo, indice), 'Nuova lezione', { dopo: (r) => ({ lezioneId: r.id, bloccoId: null, voceId: null }) }),
    rinominaLezione: (id, titolo) => esegui(C.rinominaLezione(contenuti, id, titolo), 'Rinomina della lezione', { gruppo: `titolo:${id}` }),
    duplicaLezione: (id) => esegui(C.duplicaLezione(contenuti, id), 'Duplicazione della lezione', { dopo: (r) => ({ lezioneId: r.id, bloccoId: null, voceId: null }) }),
    spostaLezione: (id, dest) => esegui(C.spostaLezione(contenuti, id, dest), 'Spostamento della lezione'),
    eliminaLezione: (id) => esegui(C.eliminaLezione(contenuti, id), 'Eliminazione della lezione'),
    // Nuova lezione gia compilata con un modello: un solo passo annullabile.
    nuovaLezioneDaModello(capitoloId, modelloId, titolo) {
      const modello = MODELLI.find((m) => m.id === modelloId);
      const a = C.aggiungiLezione(contenuti, capitoloId, titolo ?? modello?.nome);
      if (!a.ok) return { ok: false, errore: a.errore };
      const m = applicaModelloAlCorso(a.stato, a.id, modelloId);
      if (!m.ok) return { ok: false, errore: m.errore };
      return esegui({ ...m, id: a.id }, 'Nuova lezione da modello', { dopo: (r) => ({ lezioneId: r.id, bloccoId: null, voceId: null }) });
    },
    applicaModello: (lezioneId, modelloId, opzioni) => esegui(applicaModelloAlCorso(contenuti, lezioneId, modelloId, opzioni), 'Applicazione del modello'),

    // --- blocchi ---
    // Predefinito: subito dopo il blocco selezionato, altrimenti in fondo alla lezione aperta. Seleziona il nuovo blocco.
    inserisciBlocco(tipo, { indice, lezioneId = selezione.lezioneId, valori } = {}) { // valori: campi iniziali (es. { testo }): crea il blocco GIA scritto, in un solo passo
      let i = indice;
      if (i === undefined && selezione.bloccoId) {
        const p = C.trovaBlocco(contenuti, selezione.bloccoId);
        if (p && p.lezione.id === lezioneId) i = p.bi + 1;
      }
      return esegui(C.inserisciBlocco(contenuti, lezioneId, i, tipo, valori), 'Inserimento del blocco', { dopo: (r) => ({ lezioneId, bloccoId: r.id, voceId: null }) });
    },
    duplicaBlocco: (id) => esegui(C.duplicaBlocco(contenuti, id), 'Duplicazione del blocco', { dopo: (r) => ({ lezioneId: r.lezioneId, bloccoId: r.id, voceId: null }) }),
    spostaBlocco: (id, dest) => esegui(C.spostaBlocco(contenuti, id, dest), 'Spostamento del blocco'),
    eliminaBlocco: (id) => esegui(C.eliminaBlocco(contenuti, id), 'Eliminazione del blocco'),
    modificaCampo(id, campo, valore) {
      const b = bloccoDi(id);
      return esegui(C.modificaCampoBlocco(contenuti, id, campo, valore), 'Modifica del blocco', { gruppo: gruppoTesto(id, campo, b && TIPI[b.tipo]?.campi[campo]) });
    },
    // Formattazione: selezione [da, a) nel testo semplice del campo; `voceId` se il campo e di una voce. Un passo annullabile ciascuna.
    formattaSelezione: (id, campo, da, a, formato, voceId) => esegui(C.formattaSelezione(contenuti, id, campo, da, a, formato, voceId), 'Formattazione del testo'),
    rimuoviLink: (id, campo, da, a, voceId) => esegui(C.rimuoviLink(contenuti, id, campo, da, a, voceId), 'Rimozione del collegamento'),
    trasformaBlocco: (id, tipo) => esegui(trasformaBloccoNelCorso(contenuti, id, tipo), 'Cambio del tipo di blocco'),

    // --- voci ---
    aggiungiVoce: (id, indice) => esegui(C.aggiungiVoce(contenuti, id, indice), 'Nuova voce', { dopo: (r) => ({ lezioneId: r.lezioneId, bloccoId: id, voceId: r.id }) }),
    duplicaVoce: (id, voceId) => esegui(C.duplicaVoce(contenuti, id, voceId), 'Duplicazione della voce', { dopo: (r) => ({ lezioneId: r.lezioneId, bloccoId: id, voceId: r.id }) }),
    spostaVoce: (id, voceId, dest) => esegui(C.spostaVoce(contenuti, id, voceId, dest), 'Spostamento della voce'),
    rimuoviVoce: (id, voceId) => esegui(C.rimuoviVoce(contenuti, id, voceId), 'Eliminazione della voce'),
    modificaVoce(id, voceId, campo, valore) {
      const b = bloccoDi(id);
      return esegui(C.modificaVoce(contenuti, id, voceId, campo, valore), 'Modifica della voce', { gruppo: gruppoTesto(`${id}:${voceId}`, campo, b && TIPI[b.tipo]?.voci?.campi[campo]) });
    },
    impostaRispostaCorretta: (id, voceId) => esegui(C.impostaRispostaCorretta(contenuti, id, voceId), 'Risposta corretta'),

    // --- tema ---
    modificaTema(percorso, valore) {
      const spec = T.OPZIONI_TEMA[percorso];
      return registraTema(T.modificaTema(temaCorrente, percorso, valore), 'Modifica del tema', spec && spec.tipo !== 'scelta' ? `tema:${percorso}` : null);
    },
    applicaPreset: (id) => registraTema(T.applicaPreset(temaCorrente, id), 'Cambio dei colori del tema', null),

    // --- cronologia ---
    annulla: () => viaCronologia(storia.annulla()),
    ripristina: () => viaCronologia(storia.ripristina()),
    chiudiGruppo: () => storia.chiudiGruppo(), // da chiamare quando si esce da un campo di testo

    // --- selezione e interfaccia (non annullabili) ---
    apriLezione: (id) => cambiaSelezione(S.selezionaLezione(selezione, contenuti, id)),
    seleziona: (bloccoId, voceId) => cambiaSelezione(S.selezionaBlocco(selezione, contenuti, bloccoId, voceId ?? null)),
    deseleziona: () => cambiaSelezione(S.deseleziona(selezione)),
    bloccoVicino: (dir) => cambiaSelezione(S.bloccoVicino(selezione, contenuti, dir)),
    voceVicina: (dir) => cambiaSelezione(S.voceVicina(selezione, contenuti, dir)),
    impostaUi(chiave, valore) {
      if (!Object.hasOwn(UI_AMMESSA, chiave) || !UI_AMMESSA[chiave](valore)) return { ok: false, errore: 'Impostazione non valida' };
      if (ui[chiave] !== valore) { ui = { ...ui, [chiave]: valore }; pubblica(); }
      return { ok: true };
    },

    // --- salvataggio (JSON) ---
    esporta: () => ({ versione: VERSIONE_SALVATAGGIO, corso: contenuti, tema: temaCorrente }),
    importa(dati) {
      // v1 (testi semplici, senza impostazioni dei blocchi) e v2 (testo ricco) si leggono entrambe; si salva sempre in v2.
      // Tutto si prepara e si controlla prima di toccare lo stato: un file rifiutato non cambia niente. Corso e tema sono copie: chi chiama puo' riusare `dati`.
      let nuovoCorso, t, sel;
      try {
        nuovoCorso = dati?.versione === 1 || dati?.versione === 2 ? structuredClone(C.migraCorso(dati.corso).stato) : null;
        const v = nuovoCorso ? C.validaCorso(nuovoCorso) : { ok: false, errori: ['Formato sconosciuto'] };
        if (!v.ok) return { ok: false, errore: v.errori[0] };
        t = T.normalizzaTema(dati.tema ?? T.temaPredefinito());
        if (!t) return { ok: false, errore: 'Tema non valido' };
        sel = S.riconcilia(S.selezioneVuota(), nuovoCorso);
      } catch { return { ok: false, errore: 'File non valido' }; }
      contenuti = nuovoCorso;
      temaCorrente = t;
      selezione = sel;
      storia.reimposta({ contenuti, tema: temaCorrente });
      pubblica();
      return { ok: true };
    },
  };
}
