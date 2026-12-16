// Pannello proprieta a destra: contestuale, richiudibile. I controlli nascono SOLO da campiPannello(tipo) del nucleo
// (scelta -> segmenti o menu, interruttore, numero, testo); ognuno chiama bu.modificaCampo, quindi lo stato cambia davvero e
// foglio e anteprima si ridisegnano da soli. Senza blocco scelto mostra le proprieta della lezione (il titolo).
// Si apre: pulsante "Proprieta" (barra alta o binario), doppio clic sul blocco (fuori dal testo), Invio sulla cornice di un blocco senza testo,
// Alt+Invio su qualunque blocco (nei blocchi con testo Invio semplice entra a scrivere, vedi tastiera.js).
// Esc lo chiude e rende il fuoco al blocco. Sotto i 1100 px e sovrapposto (vedi pannelli.css) e non si apre mai da solo.
// Contratto: montaPannello(ctx, contenitore) -> { aggiorna(vista) }; contenitore e <aside class="pannello">.
// Esporta anche `scelte` e `interruttore` (usati dal pannello del tema).
import { h } from './dom.js';
import { icona } from './icone.js';
import { gruppoRadio } from './gruppo-radio.js';
import { TIPI, campiPannello, indirizzoAmmesso } from '../../core/tipi-blocco.js';
import { trovaBlocco, trovaLezione } from '../../core/contenuti.js';
import { eSegnaposto } from '../../core/segnaposto.js';

// ---------- testi per chi scrive (il nucleo da etichetta e valori; qui solo parole semplici) ----------
// chiave `tipo.campo`: aiuto = che cosa cambia; anteprima = il foglio mostra tutto aperto, l'effetto si vede solo in anteprima; valori = nome di ogni scelta; etichetta = correzione degli accenti del nucleo.
const T = {
  'titolo.livello': { aiuto: 'Quanto è grande il titolo nella lezione.', valori: { 1: 'Grande', 2: 'Medio', 3: 'Piccolo' } },
  'immagine.src': { etichetta: 'Indirizzo dell\'immagine', aiuto: 'Indirizzo web della foto o dell\'illustrazione.' },
  'immagine.alt': { aiuto: 'Lo leggono i lettori di schermo: descrivi in una frase che cosa mostra l\'immagine.', mancante: 'Manca la descrizione: chi non vede l\'immagine non saprà cosa mostra.' },
  'immagine.didascalia': { aiuto: 'Testo sotto l\'immagine. Lascialo vuoto se non serve.' },
  'immagine.proporzione': { aiuto: 'La forma dell\'immagine. «Come il tema» segue la scelta fatta per tutto il corso.', valori: { tema: 'Come il tema', '16:9': 'Panoramica (16:9)', '4:3': 'Classica (4:3)', '1:1': 'Quadrata (1:1)', originale: 'Originale' } },
  'immagine-testo.src': { etichetta: 'Indirizzo dell\'immagine', aiuto: 'Indirizzo web della foto o dell\'illustrazione.' },
  'immagine-testo.alt': { aiuto: 'Lo leggono i lettori di schermo: descrivi in una frase che cosa mostra l\'immagine.', mancante: 'Manca la descrizione: chi non vede l\'immagine non saprà cosa mostra.' },
  'immagine-testo.posizione': { aiuto: 'Da che parte sta l\'immagine rispetto al testo.', valori: { sinistra: 'A sinistra', destra: 'A destra' } },
  'video.url': { aiuto: 'Indirizzo web (http o https) del video. L\'anteprima mostra il sito e un link «Apri il video»: il video non si riproduce dentro la lezione.', mancante: 'Manca l\'indirizzo del video.' },
  'video.titolo': { aiuto: 'Il nome del video: lo leggono i lettori di schermo.' },
  'video.didascalia': { aiuto: 'Testo sotto il video. Lascialo vuoto se non serve.' },
  'avviso.variante': { aiuto: 'Cambia colore e icona del riquadro.', valori: { info: 'Informazione', suggerimento: 'Suggerimento', attenzione: 'Attenzione', importante: 'Importante' } },
  'elenco.stile': { aiuto: 'Punti oppure numeri davanti a ogni voce.', valori: { puntato: 'Puntato', numerato: 'Numerato' } },
  'schede.orientamento': { anteprima: true, aiuto: 'Dove stanno i titoli delle schede. «Automatico» li mette in colonna sugli schermi stretti.', valori: { automatico: 'Automatico', orizzontale: 'In riga', verticale: 'In colonna' } },
  'fisarmonica.apriPrima': { anteprima: true, aiuto: 'La prima voce è già aperta quando si apre la pagina.' },
  'fisarmonica.numera': { aiuto: 'Mostra 1, 2, 3… davanti al titolo di ogni voce.' },
  'fisarmonica.apertureMultiple': { anteprima: true, etichetta: 'Consenti più voci aperte', aiuto: 'Aprire una voce non chiude le altre.' },
  'flashcard.mescola': { anteprima: true, aiuto: 'Le carte compaiono in ordine diverso a ogni apertura.' },
  'quiz.mescola': { anteprima: true, aiuto: 'Le risposte compaiono in ordine diverso a ogni apertura.' },
  'quiz.punti': { anteprima: true, aiuto: 'Punti per la risposta giusta, da 0 a 100. Con 0 il quiz non dà punti.' },
  'quiz.messaggioGiusto': { anteprima: true, etichetta: 'Messaggio se la risposta è giusta', aiuto: 'Si mostra dopo una risposta giusta. Vuoto: nessun messaggio.' },
  'quiz.messaggioSbagliato': { anteprima: true, etichetta: 'Messaggio se la risposta è sbagliata', aiuto: 'Si mostra dopo una risposta sbagliata. Vuoto: nessun messaggio.' },
  'separatore.stile': { aiuto: 'Una linea, uno spazio vuoto o tre puntini tra le sezioni.', valori: { linea: 'Linea', spazio: 'Spazio', puntini: 'Puntini' } },
};

// ---------- controlli riusabili ----------
// Gruppo di scelte (radio): frecce per spostarsi, un solo punto di sosta con Tab.
export function scelte({ etichetta, opzioni, scegli }) {
  const bottoni = opzioni.map((o) => h('button', { type: 'button', role: 'radio', classe: 'scelta', 'aria-checked': 'false', onClick: () => scegli(o.valore) }, o.testo));
  const el = h('div', { classe: 'scelte', role: 'radiogroup', 'aria-label': etichetta }, bottoni);
  const g = gruppoRadio(el, bottoni, { scegli: (i) => scegli(opzioni[i].valore) });
  return {
    el,
    imposta(valore) {
      bottoni.forEach((b, i) => b.setAttribute('aria-checked', String(String(opzioni[i].valore) === String(valore))));
      g.sincronizza();
    },
  };
}

// Interruttore acceso/spento (role="switch"): il testo e dentro il pulsante, quindi e anche il suo nome.
export function interruttore({ etichetta, descrizioneId, cambia }) {
  const el = h('button', { type: 'button', role: 'switch', classe: 'interruttore', 'aria-checked': 'false', 'aria-describedby': descrizioneId, onClick: () => cambia(el.getAttribute('aria-checked') !== 'true') },
    h('span', { classe: 'int-testo' }, etichetta), h('span', { classe: 'int-binario', 'aria-hidden': 'true' }, h('i')));
  return { el, imposta: (v) => el.setAttribute('aria-checked', String(Boolean(v))) };
}

const avvisoCampo = (testo) => h('p', { classe: 'avviso-campo', hidden: true }, icona('warning', 's'), h('span', null, testo));

// Un campo del pannello. Restituisce { el, aggiorna(valore) }: `aggiorna` si chiama a ogni cambio di stato e non tocca
// un campo di testo mentre l'utente lo sta scrivendo (il valore e gia quello giusto).
function creaCampo(ctx, tipo, id, spec) {
  const { bu } = ctx;
  const info = T[`${tipo}.${spec.nome}`] ?? {};
  const etichetta = info.etichetta ?? spec.etichetta;
  const dom = `pp-${spec.nome}`, aiutoId = `${dom}-aiuto`;
  const aiuto = h('p', { classe: 'aiuto', id: aiutoId }, info.aiuto ?? '', info.anteprima && ' Nel foglio non si vede: provalo nell\'anteprima.');
  const scrivi = (valore) => ctx.esito(bu.modificaCampo(id, spec.nome, valore));
  let visto;

  if (spec.tipo === 'interruttore') {
    const c = interruttore({ etichetta, descrizioneId: aiutoId, cambia: scrivi });
    return { el: h('div', { classe: 'campo-pannello' }, c.el, aiuto), aggiorna: (v) => c.imposta(v) };
  }

  if (spec.tipo === 'scelta') {
    const opzioni = spec.valori.map((v) => ({ valore: v, testo: info.valori?.[v] ?? String(v) }));
    if (opzioni.length > 4) { // tante scelte: un menu
      const nome = h('label', { classe: 'etichetta-campo', for: dom }, etichetta);
      const sel = h('select', { id: dom, classe: 'menu-campo', 'aria-describedby': aiutoId }, opzioni.map((o) => h('option', { value: String(o.valore) }, o.testo)));
      sel.addEventListener('change', () => scrivi(spec.valori.find((v) => String(v) === sel.value)));
      return { el: h('div', { classe: 'campo-pannello' }, nome, sel, aiuto), aggiorna: (v) => { sel.value = String(v); } };
    }
    const c = scelte({ etichetta, opzioni, scegli: scrivi });
    const titolo = h('span', { classe: 'etichetta-campo', 'aria-hidden': 'true' }, etichetta);
    return { el: h('div', { classe: 'campo-pannello' }, titolo, c.el, aiuto), aggiorna: (v) => c.imposta(v) };
  }

  const nome = h('label', { classe: 'etichetta-campo', for: dom }, etichetta, spec.richiesto && h('span', { classe: 'obbligatorio' }, 'obbligatoria'));
  if (spec.tipo === 'numero') {
    const campo = h('input', { type: 'number', id: dom, classe: 'campo-input', inputmode: 'numeric', min: spec.min, max: spec.max, step: 1, 'aria-describedby': aiutoId });
    const errore = avvisoCampo(`Scrivi un numero intero da ${spec.min} a ${spec.max}.`);
    const controlla = () => campo.value.trim() !== '' && /^-?\d+$/.test(campo.value.trim()) && Number(campo.value) >= spec.min && Number(campo.value) <= spec.max;
    campo.addEventListener('change', () => {
      errore.hidden = controlla();
      campo.setAttribute('aria-invalid', String(!errore.hidden));
      if (controlla()) scrivi(Number(campo.value));
    });
    campo.addEventListener('blur', () => { errore.hidden = true; campo.removeAttribute('aria-invalid'); campo.value = String(visto); }); // un valore non valido non resta nel campo
    return {
      el: h('div', { classe: 'campo-pannello' }, nome, campo, aiuto, errore),
      aggiorna(v) { if (v !== visto) { visto = v; campo.value = String(v); } },
    };
  }

  // testo
  const mancante = avvisoCampo(info.mancante ?? 'Da completare.');
  const sbagliato = spec.indirizzo && avvisoCampo(spec.erroreValore);
  const campo = h('input', { type: 'text', id: dom, classe: 'campo-input', autocomplete: 'off', spellcheck: spec.media ? 'false' : 'true', placeholder: spec.nome === 'src' || spec.nome === 'url' ? 'https://…' : null, 'aria-describedby': `${aiutoId}${spec.richiesto ? ` ${dom}-manca` : ''}${sbagliato ? ` ${dom}-errore` : ''}` });
  mancante.id = `${dom}-manca`;
  if (sbagliato) sbagliato.id = `${dom}-errore`;
  const errato = () => Boolean(spec.indirizzo) && !indirizzoAmmesso(campo.value, spec.indirizzo);
  const mostraValore = (v) => { campo.value = eSegnaposto(v) ? '' : v; }; // il segnaposto e un lungo codice: non lo si mostra
  campo.addEventListener('input', () => {
    // un indirizzo non ammesso non arriva al nucleo: l'avviso e qui, vicino al campo (non un messaggio a ogni tasto)
    if (sbagliato) sbagliato.hidden = !errato();
    mancante.hidden = !spec.richiesto || campo.value.trim() !== '';
    if (!mancante.hidden || errato()) campo.setAttribute('aria-invalid', 'true'); else campo.removeAttribute('aria-invalid');
    if (!errato()) scrivi(campo.value);
  });
  campo.addEventListener('blur', () => {
    bu.chiudiGruppo();
    if (errato()) { mostraValore(visto); if (sbagliato) sbagliato.hidden = true; campo.removeAttribute('aria-invalid'); } // un valore rifiutato non resta nel campo
  });
  return {
    el: h('div', { classe: 'campo-pannello' }, nome, campo, aiuto, mancante, sbagliato),
    aggiorna(v) {
      if (v !== visto) { visto = v; if (!(errato() && document.activeElement === campo)) mostraValore(v); }
      const vuoto = spec.richiesto && v.trim() === '';
      mancante.hidden = !vuoto;
      if (vuoto) campo.setAttribute('aria-invalid', 'true'); else if (!errato()) campo.removeAttribute('aria-invalid');
      if (spec.nome === 'src') aiuto.textContent = eSegnaposto(v) ? 'Ora c\'è un\'immagine di esempio: incolla qui l\'indirizzo della tua.' : info.aiuto;
    },
  };
}

export function montaPannello(ctx, contenitore) {
  const { bu } = ctx;
  const chiudi = h('button', { type: 'button', classe: 'btn-icona', 'aria-label': 'Chiudi il pannello delle proprietà', title: 'Chiudi (Esc)', onClick: () => chiudiEFocalizza() }, icona('close'));
  const titolo = h('h2', { id: 'pannello-titolo' });
  const corpo = h('div', { classe: 'pannello-corpo' });
  const aperto = h('div', { classe: 'pannello-aperto', role: 'region', 'aria-labelledby': 'pannello-titolo' }, h('div', { classe: 'pannello-testa' }, titolo, chiudi), corpo);
  const apri = h('button', { type: 'button', classe: 'btn-icona', 'aria-label': 'Apri il pannello delle proprietà', title: 'Apri il pannello delle proprietà', onClick: () => bu.impostaUi('pannelloProprieta', true) }, icona('panel'), h('span', { classe: 'binario-testo', 'aria-hidden': 'true' }, 'Proprietà'));
  const binario = h('div', { classe: 'pannello-binario' }, apri);
  contenitore.append(aperto, binario);

  let attuale = { chiave: null, campi: [] }; // controlli costruiti per il blocco (o la lezione) mostrato

  function chiudiEFocalizza() {
    const { selezione } = bu.leggi();
    bu.impostaUi('pannelloProprieta', false);
    const cornice = selezione.bloccoId && document.querySelector(`.blocco[data-blocco-id="${CSS.escape(selezione.bloccoId)}"]`);
    if (cornice) cornice.focus(); else ctx.focalizzaTitolo(); // la cornice, non il testo: da li Invio entra a scrivere
  }
  function apriEFocalizza() {
    bu.impostaUi('pannelloProprieta', true);
    requestAnimationFrame(() => corpo.querySelector('input, select, [role="radio"][tabindex="0"], [role="switch"]')?.focus());
  }
  aperto.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); chiudiEFocalizza(); } });

  // Invio sul blocco (non dentro un campo) e doppio clic fuori dal testo aprono il pannello.
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    const blocco = e.target.closest?.('.blocco[data-blocco-id]');
    if (!blocco) return;
    // Invio sulla cornice di un blocco senza testo; Alt+Invio ("Proprieta", come in Esplora risorse) anche dove Invio serve a scrivere.
    if (e.altKey || (e.target === blocco && !blocco.querySelector('[contenteditable]'))) { e.preventDefault(); if (bu.leggi().selezione.bloccoId !== blocco.dataset.bloccoId) bu.seleziona(blocco.dataset.bloccoId); apriEFocalizza(); }
  });
  document.addEventListener('dblclick', (e) => {
    const blocco = e.target.closest?.('.blocco[data-blocco-id]');
    if (!blocco || e.target.closest('.campo-testo, button, input, select, a, .barra-blocco, .riga-azioni, [contenteditable]')) return;
    bu.seleziona(blocco.dataset.bloccoId);
    apriEFocalizza();
  });

  function costruisciBlocco(blocco) {
    const spec = campiPannello(blocco.tipo);
    if (!spec.length) return { campi: [], nodi: [h('p', { classe: 'nota' }, `${TIPI[blocco.tipo].nome}: si scrive direttamente nella pagina. Seleziona una parte del testo per metterla in grassetto, in corsivo o farne un collegamento.`)] };
    const campi = spec.map((s) => ({ nome: s.nome, ...creaCampo(ctx, blocco.tipo, blocco.id, s) }));
    return { campi, nodi: campi.map((c) => c.el) };
  }
  function costruisciLezione(lezione) {
    const dom = 'pp-titolo-lezione';
    const campo = h('input', { type: 'text', id: dom, classe: 'campo-input', autocomplete: 'off', 'aria-describedby': `${dom}-aiuto` });
    let visto;
    campo.addEventListener('input', () => bu.rinominaLezione(lezione.id, campo.value));
    campo.addEventListener('blur', () => bu.chiudiGruppo());
    const el = h('div', { classe: 'campo-pannello' }, h('label', { classe: 'etichetta-campo', for: dom }, 'Titolo della lezione'), campo,
      h('p', { classe: 'aiuto', id: `${dom}-aiuto` }, 'È il titolo in cima alla pagina e nell\'indice del corso.'));
    return { campi: [{ nome: 'titolo', el, aggiorna: (v) => { if (v !== visto) { visto = v; campo.value = v; } } }], nodi: [el, h('p', { classe: 'nota' }, 'Scegli un blocco per vedere le sue impostazioni.')] };
  }

  return {
    aggiorna({ ui, contenuti, selezione }) {
      aperto.hidden = !ui.pannelloProprieta; binario.hidden = ui.pannelloProprieta;
      const p = selezione.bloccoId && trovaBlocco(contenuti, selezione.bloccoId);
      const lez = trovaLezione(contenuti, selezione.lezioneId)?.lezione;
      const oggetto = p ? p.blocco : lez;
      if (!oggetto) return;
      titolo.textContent = p ? `Proprietà: ${TIPI[p.blocco.tipo].nome}` : 'Proprietà: lezione';
      const chiave = p ? `${p.blocco.id}/${p.blocco.tipo}` : `lezione/${lez.id}`;
      if (chiave !== attuale.chiave) {
        const nuovo = p ? costruisciBlocco(p.blocco) : costruisciLezione(lez);
        attuale = { chiave, campi: nuovo.campi };
        corpo.replaceChildren(...nuovo.nodi);
        corpo.scrollTop = 0;
      }
      for (const c of attuale.campi) c.aggiorna(p ? p.blocco[c.nome] : lez.titolo);
    },
  };
}
