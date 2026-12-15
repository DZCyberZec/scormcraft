// Anteprima: la lezione come la vede chi la segue, interattiva (schede, fisarmonica, flashcard, quiz). Sola lettura.
// Usa il tema del corso e le funzioni pure del nucleo (interazioni.js, proporzioneImmagine): nessuna logica copiata.
// Dispositivo: 'computer' (larghezza piena del foglio) o 'smartphone' (390 px). Nessun innerHTML: tutto testo e nodi.
import { h, aggiungi } from './dom.js';
import { icona } from './icone.js';
import { scriviTesto } from './testo-dom.js';
import { applicaTema } from './tema-applica.js';
import { TONI } from './toni.js';
import { gruppoRadio } from './gruppo-radio.js';
import { infoVideo, linkVideo } from './video-link.js';
import { trovaLezione } from '../../core/contenuti.js';
import { ordineVoci, esitoQuiz, vociAperteIniziali, alternaVoce } from '../../core/interazioni.js';
import { proporzioneImmagine } from '../../core/tema.js';
import { testoSemplice } from '../../core/testo-ricco.js';

const ricco = (tag, valore, classe) => { const el = h(tag, classe ? { classe } : null); scriviTesto(el, valore); return el; };
const vuoto = (v) => testoSemplice(v).trim() === '';
let contatore = 0;
const nuovoNome = (p) => `${p}-${++contatore}`; // id unici per aria-controls / aria-labelledby

// ---------- un renderer per tipo ----------
const RENDER = {
  titolo: (b) => h(`h${b.livello}`, { classe: 'p-titolo', dati: { livello: b.livello } }, b.testo),
  paragrafo: (b) => ricco('p', b.testo, 'p-paragrafo'),
  immagine: (b, tema) => h('figure', { classe: 'b-immagine' },
    h('div', { classe: 'b-img-cornice', style: `aspect-ratio:${proporzioneImmagine(tema, b.proporzione)}` }, h('img', { classe: 'b-img', src: b.src, alt: b.alt })),
    !vuoto(b.didascalia) && h('figcaption', null, b.didascalia)),
  'immagine-testo': (b) => h('div', { classe: 'b-imgtesto', dati: { posizione: b.posizione } },
    h('div', { classe: 'b-it-griglia' }, h('div', { classe: 'b-img-cornice' }, h('img', { classe: 'b-img', src: b.src, alt: b.alt })),
      h('div', { classe: 'b-it-corpo' }, !vuoto(b.titolo) && h('h3', { classe: 'b-it-titolo' }, b.titolo), ricco('p', b.testo, 'b-it-testo')))),
  video(b) {
    const info = infoVideo(b.url);
    const poster = h('div', { classe: 'b-video-poster', dati: { host: info?.host ?? '' } }, h('span', { classe: 'b-video-nome' }, b.titolo), h('span', { classe: 'b-video-barra', 'aria-hidden': 'true' }, h('span')));
    if (info?.host) { poster.setAttribute('role', 'img'); poster.setAttribute('aria-label', `Video${b.titolo ? ` «${b.titolo}»` : ''} su ${info.host}`); poster.append(h('span', { classe: 'b-video-sito' }, info.host)); } else {
      // senza un indirizzo apribile resta il video dimostrativo: un esempio di come si presenta, non un video vero
      const gioca = h('button', { type: 'button', classe: 'b-video-gioca', 'aria-pressed': 'false', 'aria-label': `Riproduci il video${b.titolo ? `: ${b.titolo}` : ''} (esempio)` }, icona('play'));
      gioca.addEventListener('click', () => {
        const on = poster.classList.toggle('in-riproduzione');
        gioca.setAttribute('aria-pressed', String(on));
        gioca.replaceChildren(on ? icona('close') : icona('play'));
        gioca.setAttribute('aria-label', on ? 'Ferma il video (esempio)' : 'Riproduci il video (esempio)');
      });
      poster.prepend(gioca);
    }
    return h('figure', { classe: 'b-video' }, poster, linkVideo(info), !vuoto(b.didascalia) && h('figcaption', null, b.didascalia));
  },
  avviso: (b) => h('div', { classe: 'b-avviso', role: 'group', dati: { variante: b.variante }, 'aria-label': `Avviso: ${TONI[b.variante].nome}` },
    h('span', { classe: 'b-avviso-segno' }, icona(TONI[b.variante].icona)),
    h('div', { classe: 'b-avviso-corpo' }, h('span', { classe: 'b-avviso-tono' }, TONI[b.variante].nome), !vuoto(b.titolo) && h('p', { classe: 'b-avviso-titolo' }, b.titolo), ricco('p', b.testo, 'b-avviso-testo'))),
  elenco: (b) => h(b.stile === 'numerato' ? 'ol' : 'ul', { classe: 'p-elenco' }, b.voci.map((v) => ricco('li', v.testo))),
  separatore: (b) => h('div', { classe: 'b-separatore', role: 'separator', dati: { stile: b.stile } }, h('span', { classe: 'b-sep-segno', 'aria-hidden': 'true' })),

  schede(b) {
    const base = nuovoNome('sc');
    const linguette = b.voci.map((v, i) => h('button', { type: 'button', role: 'tab', id: `${base}-t${i}`, 'aria-controls': `${base}-p${i}`, classe: 'scheda-tab' }, v.titolo || `Scheda ${i + 1}`));
    const pannelli = b.voci.map((v, i) => h('div', { role: 'tabpanel', id: `${base}-p${i}`, 'aria-labelledby': `${base}-t${i}`, classe: 'scheda-pannello', tabindex: '0' }, ricco('p', v.testo)));
    const mostra = (n, fuoco) => {
      linguette.forEach((t, i) => { t.setAttribute('aria-selected', String(i === n)); t.tabIndex = i === n ? 0 : -1; pannelli[i].hidden = i !== n; });
      if (fuoco) linguette[n].focus();
    };
    linguette.forEach((t, i) => {
      t.addEventListener('click', () => mostra(i));
      t.addEventListener('keydown', (e) => {
        const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (passo) { e.preventDefault(); mostra((i + passo + linguette.length) % linguette.length, true); }
        else if (e.key === 'Home') { e.preventDefault(); mostra(0, true); } else if (e.key === 'End') { e.preventDefault(); mostra(linguette.length - 1, true); }
      });
    });
    mostra(0);
    return h('div', { classe: 'b-schede p-schede', dati: { orientamento: b.orientamento } }, h('div', { role: 'tablist', classe: 'scheda-lista', 'aria-label': 'Schede' }, linguette), h('div', { classe: 'scheda-corpo' }, pannelli));
  },

  fisarmonica(b) {
    const base = nuovoNome('fi');
    let aperte = vociAperteIniziali(b);
    const voci = b.voci.map((v, i) => {
      const testa = h('button', { type: 'button', classe: 'fisa-testa', 'aria-controls': `${base}-p${i}`, id: `${base}-t${i}` },
        b.numera && h('span', { classe: 'fisa-numero', 'aria-hidden': 'true' }, `${i + 1}`), h('span', { classe: 'fisa-titolo' }, v.titolo || `Sezione ${i + 1}`), icona('chev-down', 'fisa-segno'));
      const corpo = h('div', { role: 'region', id: `${base}-p${i}`, 'aria-labelledby': `${base}-t${i}`, classe: 'fisa-corpo' }, ricco('p', v.testo));
      testa.addEventListener('click', () => { aperte = alternaVoce(b, aperte, v.id); mostra(); });
      return { el: h('div', { classe: 'fisa-voce' }, h('div', { classe: 'fisa-intesta' }, testa), corpo), testa, corpo, id: v.id };
    });
    function mostra() { voci.forEach((x) => { const on = aperte.includes(x.id); x.testa.setAttribute('aria-expanded', String(on)); x.corpo.hidden = !on; x.el.classList.toggle('aperta', on); }); }
    mostra();
    return h('div', { classe: 'b-fisarmonica p-fisarmonica' }, voci.map((x) => x.el));
  },

  flashcard(b) {
    const ordine = ordineVoci(b, Date.now());
    const carte = ordine.map((i) => {
      const v = b.voci[i];
      const fronte = h('div', { classe: 'carta-faccia carta-fronte' }, ricco('p', v.fronte)), retro = h('div', { classe: 'carta-faccia carta-retro', 'aria-hidden': 'true' }, ricco('p', v.retro));
      const carta = h('button', { type: 'button', classe: 'carta', 'aria-pressed': 'false' }, h('span', { classe: 'carta-interno' }, fronte, retro), h('span', { classe: 'carta-gira' }, icona('swap', 's'), 'Gira la carta'));
      carta.addEventListener('click', () => {
        const on = carta.classList.toggle('girata');
        carta.setAttribute('aria-pressed', String(on));
        fronte.setAttribute('aria-hidden', String(on)); retro.setAttribute('aria-hidden', String(!on));
      });
      return carta;
    });
    return h('div', { classe: 'b-flashcard p-flashcard' }, carte);
  },

  quiz(b) {
    const base = nuovoNome('qz');
    let risolto = false;
    const esito = h('div', { classe: 'quiz-esito', role: 'status', 'aria-live': 'polite' });
    const riprova = h('button', { type: 'button', classe: 'btn-tema piccolo', hidden: true }, 'Riprova');
    const scelte = ordineVoci(b, Date.now()).map((i) => {
      const v = b.voci[i];
      const segno = h('span', { classe: 'quiz-segno', 'aria-hidden': 'true' });
      const el = h('button', { type: 'button', role: 'radio', 'aria-checked': 'false', classe: 'quiz-scelta' }, segno, ricco('span', v.testo, 'quiz-testo'), h('span', { classe: 'quiz-verdetto' }));
      el.addEventListener('click', () => {
        if (risolto) return;
        azzera();
        const r = esitoQuiz(b, v.id);
        el.setAttribute('aria-checked', 'true');
        el.classList.add(r.corretta ? 'giusta' : 'sbagliata');
        el.querySelector('.quiz-verdetto').textContent = r.corretta ? 'Corretta' : 'Non corretta';
        segno.replaceChildren(icona(r.corretta ? 'check' : 'close', 's'));
        esito.replaceChildren();
        aggiungi(esito, [
          !vuoto(r.messaggio) && h('p', { classe: 'quiz-messaggio' }, r.messaggio),
          r.corretta && r.punti > 0 && h('p', { classe: 'quiz-punti' }, `+${r.punti} punti`),
          r.corretta && !vuoto(r.spiegazione) && h('p', { classe: 'quiz-spiegazione-letta' }, r.spiegazione)]);
        if (r.corretta) { risolto = true; scelte.forEach((s) => s.el.setAttribute('aria-disabled', 'true')); }
        riprova.hidden = false;
        gruppo.sincronizza();
      });
      return { el, v };
    });
    const scelteEl = h('div', { role: 'radiogroup', 'aria-labelledby': `${base}-d`, classe: 'quiz-scelte' }, scelte.map((s) => s.el));
    const gruppo = gruppoRadio(scelteEl, scelte.map((s) => s.el)); // frecce: spostano il fuoco, la risposta si da con Invio/Spazio
    gruppo.sincronizza();
    function azzera() {
      scelte.forEach(({ el }) => { el.className = 'quiz-scelta'; el.setAttribute('aria-checked', 'false'); el.removeAttribute('aria-disabled'); el.querySelector('.quiz-verdetto').textContent = ''; el.querySelector('.quiz-segno').replaceChildren(); });
      esito.replaceChildren(); risolto = false;
      gruppo.sincronizza();
    }
    riprova.addEventListener('click', () => { azzera(); riprova.hidden = true; scelte[0].el.focus(); }); // il pulsante sparisce: il fuoco torna alle risposte
    return h('div', { classe: 'b-quiz p-quiz' }, h('p', { classe: 'quiz-domanda', id: `${base}-d` }, b.domanda),
      scelteEl, esito, riprova);
  },
};

export function montaAnteprima(ctx, contenitore) {
  let dispositivo = 'computer', ultimo = null;
  const scegli = (id) => { dispositivo = id; mostra(); };
  const segmento = (id, ic, testo) => h('button', { type: 'button', role: 'radio', classe: 'segmento', dati: { dispositivo: id }, onClick: () => scegli(id) }, icona(ic, 's'), testo);
  const bottoniDispositivo = [segmento('computer', 'desktop', 'Computer'), segmento('smartphone', 'phone', 'Smartphone')];
  const segmenti = h('div', { classe: 'segmenti', role: 'radiogroup', 'aria-label': 'Dispositivo' }, bottoniDispositivo);
  const gruppoDispositivo = gruppoRadio(segmenti, bottoniDispositivo, { scegli: (i) => scegli(bottoniDispositivo[i].dataset.dispositivo) });
  const pagina = h('article', { classe: 'foglio anteprima-pagina', 'aria-label': 'Anteprima della lezione' });
  const schermo = h('div', { classe: 'anteprima-schermo' }, pagina);
  const barra = h('div', { classe: 'anteprima-barra' }, h('p', null, 'Così vede la lezione chi la segue. Prova schede, fisarmonica, carte e quiz.'), segmenti);
  const el = h('div', { classe: 'anteprima' }, barra, schermo);
  contenitore.append(el);

  function mostra() {
    schermo.dataset.dispositivo = dispositivo;
    segmenti.querySelectorAll('button').forEach((b) => { const on = b.dataset.dispositivo === dispositivo; b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on); });
    gruppoDispositivo.sincronizza();
  }
  mostra();

  return {
    el,
    aggiorna(vista) {
      if (vista.ui.modalita !== 'anteprima') { ultimo = null; return; } // si ridisegna solo quando si guarda
      const pos = trovaLezione(vista.contenuti, vista.selezione.lezioneId);
      if (!pos) return;
      if (ultimo && ultimo.l === pos.lezione && ultimo.t === vista.tema) return;
      ultimo = { l: pos.lezione, t: vista.tema };
      applicaTema(pagina, vista.tema);
      pagina.replaceChildren(h('header', { classe: 'lezione-testa' }, h('span', { classe: 'kicker' }, pos.capitolo.titolo), h('h1', { classe: 'lezione-titolo-fisso' }, pos.lezione.titolo)),
        h('div', { classe: 'anteprima-blocchi' }, pos.lezione.blocchi.map((b) => h('section', { classe: 'p-blocco' }, RENDER[b.tipo](b, vista.tema)))));
    },
  };
}
