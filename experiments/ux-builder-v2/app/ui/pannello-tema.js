// Tema del corso: UNA finestra con tutte le impostazioni di OPZIONI_TEMA (colori con 4 preset e 4 colori personalizzabili con
// controllo del contrasto, carattere e dimensione, spaziatura, pulsanti, schede, fisarmonica, animazioni, immagini) e un
// foglio campione che si aggiorna mentre si cambia. Ogni modifica passa da bu.modificaTema / bu.applicaPreset (quindi vale
// per tutto il corso, anche nel foglio e nell'anteprima) ed e annullabile: in finestra ci sono Annulla / Ripristina,
// che riguardano SOLO le modifiche fatte da qui dentro.
import { h } from './dom.js';
import { icona } from './icone.js';
import { apriDialogo } from './dialogo.js';
import { applicaTema } from './tema-applica.js';
import { scelte } from './pannello-proprieta.js';
import { OPZIONI_TEMA, PRESET, temaPredefinito, contrasti, proporzioneImmagine } from '../../core/tema.js';
import { svgSegnaposto } from '../../core/segnaposto.js';

const SEZIONI = [['colori', 'Colori'], ['tipografia', 'Testo'], ['spaziatura', 'Spaziatura'], ['pulsanti', 'Pulsanti'], ['interazioni', 'Schede, fisarmonica e animazioni'], ['immagini', 'Immagini']];
// Nomi semplici per i valori ammessi dal nucleo, e una riga di spiegazione dove serve.
const VALORI = {
  'tipografia.famiglia': { sans: 'Moderno', serif: 'Classico', arrotondata: 'Morbido' },
  'tipografia.scala': { piccola: 'Piccola', standard: 'Media', grande: 'Grande' },
  spaziatura: { compatta: 'Compatta', standard: 'Standard', ariosa: 'Ariosa' },
  'pulsanti.stile': { pieno: 'Pieno', contorno: 'Solo contorno' },
  'interazioni.schede': { sottolineate: 'Sottolineate', pillole: 'A pillola', riquadri: 'A riquadro' },
  'interazioni.fisarmonica': { lineare: 'A righe', riquadri: 'A riquadri' },
  'interazioni.animazioni': { attive: 'Attive', ridotte: 'Ridotte' },
  'immagini.ombra': { nessuna: 'Nessuna', leggera: 'Leggera', marcata: 'Marcata' },
  'immagini.proporzione': { '16:9': 'Panoramica (16:9)', '4:3': 'Classica (4:3)', '1:1': 'Quadrata (1:1)', originale: 'Originale' },
};
const AIUTI = {
  spaziatura: 'Distanza tra i blocchi e dentro i riquadri.',
  'pulsanti.raggio': 'Con 0 gli angoli sono netti, con 40 il pulsante è tondo. Vale anche per le risposte del quiz, le schede e la fisarmonica «a riquadro» e le carte.',
  'pulsanti.stile': 'Si vede su: «Riprova» del quiz in anteprima e pulsanti del campione. Non cambia nient\'altro: né il foglio di modifica né le schede (quelle seguono solo gli angoli).',
  'interazioni.animazioni': 'Con «Ridotte» le carte e la fisarmonica cambiano senza movimento.',
  'immagini.proporzione': 'Vale per «Immagine e testo» e per le immagini che non hanno una forma scelta nel blocco.',
  'immagini.raggio': 'Con 0 gli angoli sono netti.',
};
const leggi = (o, percorso) => percorso.split('.').reduce((x, k) => x?.[k], o);
const rapporto = (n) => n.toFixed(1).replace('.', ',');

export function apriPannelloTema(ctx) {
  const { bu } = ctx;
  const id = (p) => `tema-${p.replace('.', '-')}`;

  // ---------- annulla / ripristina solo di questa finestra ----------
  const fatti = [], annullati = []; // quanti passi della cronologia vale ogni azione fatta da qui
  const stato = h('p', { classe: 'tema-stato', role: 'status', 'aria-live': 'polite' });
  const dillo = (t) => { stato.textContent = t; };
  // Si contano i passi NUOVI con il loro riferimento (passoId): la posizione nella pila non serve, e con la pila piena non cambia.
  function esegui(fai) {
    let ultimo = bu.leggi().cronologia.passoId, n = 0;
    const smetti = bu.sottoscrivi((v) => { if (v.cronologia.passoId !== ultimo) { ultimo = v.cronologia.passoId; n++; } });
    fai();
    smetti();
    if (n > 0) { fatti.push(n); annullati.length = 0; }
    return n;
  }
  function vaiIndietro() {
    if (!fatti.length) return dillo('Non c\'è niente da annullare in questa finestra.');
    const n = fatti.pop(); for (let i = 0; i < n; i++) bu.annulla();
    annullati.push(n); dillo('Modifica annullata.');
  }
  function vaiAvanti() {
    if (!annullati.length) return dillo('Non c\'è niente da ripristinare.');
    const n = annullati.pop(); for (let i = 0; i < n; i++) bu.ripristina();
    fatti.push(n); dillo('Modifica ripristinata.');
  }
  const bAnnulla = h('button', { type: 'button', classe: 'btn piccolo', onClick: vaiIndietro }, icona('undo', 's'), 'Annulla');
  const bRipristina = h('button', { type: 'button', classe: 'btn piccolo', onClick: vaiAvanti }, icona('redo', 's'), 'Ripristina');
  const bPredefiniti = h('button', { type: 'button', classe: 'btn piccolo', onClick: () => {
    bu.chiudiGruppo();
    const n = esegui(() => {
      const def = temaPredefinito();
      const t = bu.leggi().tema;
      if (t.preset !== def.preset || Object.keys(def.colori).some((k) => t.colori[k] !== def.colori[k])) bu.applicaPreset(def.preset);
      for (const percorso of Object.keys(OPZIONI_TEMA)) {
        if (!percorso.startsWith('colori.') && leggi(bu.leggi().tema, percorso) !== leggi(def, percorso)) bu.modificaTema(percorso, leggi(def, percorso));
      }
    });
    dillo(n ? 'Impostazioni predefinite ripristinate. Puoi annullare.' : 'Il tema è già quello predefinito.');
  } }, 'Ripristina predefiniti');
  const barra = h('div', { classe: 'tema-barra' }, bAnnulla, bRipristina, h('span', { classe: 'spazio' }), bPredefiniti); // una sola riga: il messaggio sta sotto, non nella barra fissa

  // ---------- colori: preset a tessere ----------
  const tessere = Object.entries(PRESET).map(([pid, p]) => ({ pid, el: h('button', { type: 'button', classe: 'preset', 'aria-pressed': 'false',
    onClick: () => { esegui(() => bu.applicaPreset(pid)); dillo(`Colori «${p.nome}» applicati.`); } },
    h('span', { classe: 'preset-campione', 'aria-hidden': 'true', style: `background:${p.colori.sfondo};color:${p.colori.testo};border-color:${p.colori.primario}` },
      h('i', { style: `background:${p.colori.primario}` }), h('i', { style: `background:${p.colori.accento}` }), 'Aa'),
    h('strong', null, p.nome), h('span', { classe: 'preset-attivo', 'aria-hidden': 'true' }, 'In uso')) }));
  const personalizzato = h('p', { classe: 'aiuto' }, 'I colori sono personalizzati.');

  // ---------- contrasto (calcolato dal nucleo) ----------
  const leggibilita = (() => {
    const riepilogo = h('p', { classe: 'leggibilita-riepilogo', role: 'status', 'aria-live': 'polite' });
    const lista = h('ul', { classe: 'leggibilita-lista' });
    return { el: h('div', { classe: 'leggibilita' }, h('h4', null, 'Leggibilità dei colori'), riepilogo, lista), aggiorna(t) {
      const c = contrasti(t), male = c.filter((x) => !x.superato);
      riepilogo.textContent = male.length ? `Attenzione: ${male.length === 1 ? 'una coppia di colori è poco leggibile' : `${male.length} coppie di colori sono poco leggibili`}.` : 'Tutti i colori sono leggibili.';
      riepilogo.classList.toggle('problema', male.length > 0);
      lista.replaceChildren(...c.map((x) => h('li', { classe: x.superato ? 'ok' : 'no' }, icona(x.superato ? 'check' : 'warning', 's'),
        h('span', { classe: 'l-nome' }, x.nome), h('span', { classe: 'l-valore' }, `${rapporto(x.rapporto)}:1`),
        h('span', { classe: 'l-esito' }, x.superato ? 'Leggibile' : `Troppo basso: servono almeno ${rapporto(x.minimo)}:1`))));
    } };
  })();

  // ---------- un controllo per ogni opzione del nucleo ----------
  const controlli = []; // { percorso, aggiorna(tema) }
  function creaOpzione(percorso, spec) {
    const aiutoId = `${id(percorso)}-aiuto`;
    const aiuto = AIUTI[percorso] && h('p', { classe: 'aiuto', id: aiutoId }, AIUTI[percorso]);
    const metti = (valore) => { esegui(() => bu.modificaTema(percorso, valore)); };
    if (spec.tipo === 'colore') {
      const campo = h('input', { type: 'color', id: id(percorso), classe: 'campo-colore' });
      const codice = h('code', { classe: 'colore-codice' });
      campo.addEventListener('input', () => { metti(campo.value); });
      campo.addEventListener('change', () => bu.chiudiGruppo());
      return { el: h('div', { classe: 'opzione opzione-colore' }, h('label', { for: id(percorso) }, spec.etichetta), campo, codice), aggiorna: (t) => { const v = leggi(t, percorso); if (campo.value !== v) campo.value = v; codice.textContent = v.toUpperCase(); } };
    }
    if (spec.tipo === 'intero') {
      const campo = h('input', { type: 'range', id: id(percorso), classe: 'campo-intervallo', min: spec.min, max: spec.max, step: 1, 'aria-describedby': aiuto ? aiutoId : null });
      const valore = h('output', { for: id(percorso), classe: 'intervallo-valore' });
      campo.addEventListener('input', () => { metti(Number(campo.value)); });
      campo.addEventListener('change', () => bu.chiudiGruppo());
      return { el: h('div', { classe: 'opzione' }, h('label', { for: id(percorso) }, spec.etichetta), h('div', { classe: 'intervallo' }, campo, valore), aiuto), aggiorna: (t) => { const v = leggi(t, percorso); if (Number(campo.value) !== v) campo.value = String(v); valore.textContent = `${v} px`; } };
    }
    const c = scelte({ etichetta: spec.etichetta, opzioni: spec.valori.map((v) => ({ valore: v, testo: VALORI[percorso]?.[v] ?? String(v) })), scegli: metti });
    return { el: h('div', { classe: 'opzione' }, h('span', { classe: 'etichetta-campo', 'aria-hidden': 'true' }, spec.etichetta), c.el, aiuto), aggiorna: (t) => c.imposta(leggi(t, percorso)) };
  }
  const opzioni = Object.entries(OPZIONI_TEMA);
  const sezioniEl = SEZIONI.map(([gruppo, nome]) => {
    const dentro = opzioni.filter(([p]) => p.split('.')[0] === gruppo).map(([p, s]) => { const o = creaOpzione(p, s); controlli.push({ percorso: p, ...o }); return o.el; });
    const intestazione = h('h3', null, nome);
    return h('section', { classe: 'tema-sezione' }, intestazione,
      gruppo === 'colori' ? [h('div', { classe: 'preset-lista', role: 'group', 'aria-label': 'Colori pronti' }, tessere.map((t) => t.el)), personalizzato, h('div', { classe: 'colori-propri' }, dentro), leggibilita.el] : dentro);
  });

  // ---------- foglio campione ----------
  const cornice = h('div', { classe: 'b-img-cornice' }, h('img', { classe: 'b-img', src: svgSegnaposto('Immagine'), alt: '' }));
  const linguette = ['Prima', 'Seconda', 'Terza'].map((nome, i) => h('button', { type: 'button', role: 'tab', classe: 'scheda-tab', 'aria-selected': String(i === 0) }, nome));
  const testoScheda = h('p', null, 'Il contenuto della scheda scelta.');
  linguette.forEach((l) => l.addEventListener('click', () => linguette.forEach((x) => x.setAttribute('aria-selected', String(x === l)))));
  const voceFisa = (titolo, aperta) => {
    const testa = h('button', { type: 'button', classe: 'fisa-testa', 'aria-expanded': String(aperta) }, h('span', { classe: 'fisa-titolo' }, titolo), icona('chev-down', 'fisa-segno'));
    const corpo = h('div', { classe: 'fisa-corpo', hidden: !aperta }, h('p', null, 'Il testo si apre e si chiude al clic.'));
    const el = h('div', { classe: `fisa-voce${aperta ? ' aperta' : ''}` }, h('div', { classe: 'fisa-intesta' }, testa), corpo);
    testa.addEventListener('click', () => { const on = testa.getAttribute('aria-expanded') !== 'true'; testa.setAttribute('aria-expanded', String(on)); corpo.hidden = !on; el.classList.toggle('aperta', on); });
    return el;
  };
  const carta = h('button', { type: 'button', classe: 'carta', 'aria-pressed': 'false' }, h('span', { classe: 'carta-interno' },
    h('span', { classe: 'carta-faccia carta-fronte' }, 'Davanti: una domanda?'), h('span', { classe: 'carta-faccia carta-retro' }, 'Dietro: la risposta.')), h('span', { classe: 'carta-gira' }, icona('swap', 's'), 'Gira la carta'));
  carta.addEventListener('click', () => { const on = carta.classList.toggle('girata'); carta.setAttribute('aria-pressed', String(on)); });
  const campione = h('div', { classe: 'foglio campione', role: 'group', 'aria-label': 'Foglio campione' },
    h('span', { classe: 'kicker' }, 'Capitolo 1'), h('div', { classe: 'lezione-titolo-fisso' }, 'Titolo della lezione'),
    h('p', { classe: 'p-paragrafo' }, 'Un paragrafo di prova con un ', h('a', { href: '#', onClick: (e) => e.preventDefault() }, 'collegamento'), ' e un testo lungo abbastanza da andare a capo.'),
    h('figure', { classe: 'b-immagine' }, cornice, h('figcaption', null, 'Didascalia dell\'immagine')),
    h('div', { classe: 'b-avviso', dati: { variante: 'suggerimento' } }, h('span', { classe: 'b-avviso-segno' }, icona('bulb')), h('div', { classe: 'b-avviso-corpo' }, h('span', { classe: 'b-avviso-tono' }, 'Suggerimento'), h('p', { classe: 'b-avviso-testo' }, 'Un avviso nel colore di accento.'))),
    h('div', { classe: 'campione-riga' }, h('button', { type: 'button', classe: 'btn-tema' }, 'Continua'), h('button', { type: 'button', classe: 'btn-tema' }, 'Riprova'),
      h('button', { type: 'button', classe: 'quiz-scelta campione-scelta' }, h('span', { classe: 'quiz-testo' }, 'Una risposta del quiz'))),
    h('div', { classe: 'b-schede p-schede', dati: { orientamento: 'orizzontale' } }, h('div', { role: 'tablist', classe: 'scheda-lista' }, linguette), h('div', { classe: 'scheda-corpo' }, h('div', { classe: 'scheda-pannello' }, testoScheda))),
    h('div', { classe: 'p-fisarmonica' }, voceFisa('Prima sezione', true), voceFisa('Seconda sezione', false)),
    h('div', { classe: 'p-flashcard' }, carta));

  // ---------- finestra ----------
  const comandi = h('div', { classe: 'tema-comandi' }, barra, stato, sezioniEl);
  const anteprima = h('div', { classe: 'tema-anteprima' }, h('h3', null, 'Anteprima dal vivo'), campione);
  const corpo = h('div', { classe: 'tema-corpo' }, comandi, anteprima);

  function aggiorna({ tema, cronologia }) {
    applicaTema(campione, tema);
    cornice.style.aspectRatio = proporzioneImmagine(tema, 'tema');
    controlli.forEach((c) => c.aggiorna(tema));
    leggibilita.aggiorna(tema);
    tessere.forEach(({ pid, el }) => { const on = tema.preset === pid; el.setAttribute('aria-pressed', String(on)); el.classList.toggle('in-uso', on); });
    personalizzato.hidden = tema.preset !== 'personalizzato';
    for (const [b, puo] of [[bAnnulla, fatti.length > 0], [bRipristina, annullati.length > 0 && cronologia.puoRipristinare]]) { b.setAttribute('aria-disabled', String(!puo)); b.classList.toggle('inattivo', !puo); }
  }
  bu.chiudiGruppo();
  const { dialog } = apriDialogo({ titolo: 'Tema del corso', corpo, classe: 'dialogo-tema', daFocalizzare: tessere[0].el });
  aggiorna(bu.leggi());
  const disiscrivi = bu.sottoscrivi(aggiorna);
  dialog.addEventListener('close', () => { disiscrivi(); bu.chiudiGruppo(); });
  dialog.addEventListener('keydown', (e) => { // Ctrl/Cmd+Z come fuori dalla finestra, ma solo per le modifiche fatte qui
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); vaiIndietro(); } else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); vaiAvanti(); }
  });
}
