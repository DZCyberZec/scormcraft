// Pannello delle proprietà del corso importato (stesse classi del builder) e finestra del tema.
// Ogni controllo legge il Course JSON corrente e scrive con un'operazione del ponte (ponte/estensioni.py) o, per i testi
// che hanno già un campo, con la modifica puntuale. Ci sono solo proprietà che il player applica (PARITA.md).
import { h } from '../dom.js';
import { icona } from '../icone.js';
import { apriDialogo } from '../dialogo.js';
import { scelte, interruttore } from '../pannello-proprieta.js';
import { PRESET } from '../../../core/tema.js';
import * as I from '../../../core/importato.js';
import { chiedi } from './ponte.js';

const ICONE = { '': 'Nessuna', download: 'Scarica', document: 'Documento', 'external-link': 'Collegamento esterno', play: 'Riproduci', info: 'Informazione', 'chevron-right': 'Freccia' };
const slideDi = (c, id) => c.scenes.flatMap((s) => s.slides).find((s) => s.id === id);
const domande = (c) => c.scenes.flatMap((s) => s.slides).filter((s) => s.type === 'quiz');
const chiusa = (s) => (s.triggers ?? []).some((t) => t.event.type === 'quizPass');
const conta = (d, x) => (d.length === 1 ? d[0] : x); // il valore comune, o `x` se sono diversi

// --- controlli ---
let serie = 0;
function riga(p, nomeEl, controllo, aiuto) {
  return h('div', { classe: 'campo-pannello', dati: { p } }, nomeEl, controllo, aiuto && h('p', { classe: 'aiuto' }, aiuto));
}
const titoletto = (testo) => h('span', { classe: 'etichetta-campo', 'aria-hidden': 'true' }, testo);
export function testoCampo(p, etichetta, valore, cambia, { tipo = 'text', min, max, multiriga, aiuto, spento } = {}) {
  const id = `imp-pp-${++serie}`;
  const el = h(multiriga ? 'textarea' : 'input', { id, classe: 'campo-input', ...(!multiriga && { type: tipo }), min, max, rows: multiriga ? 3 : null, disabled: spento });
  el.value = String(valore ?? '');
  el.addEventListener('change', () => cambia(el.value));
  return riga(p, h('label', { classe: 'etichetta-campo', for: id }, etichetta), el, aiuto);
}
export function menu(p, etichetta, opzioni, valore, cambia, { aiuto, spento } = {}) {
  const id = `imp-pp-${++serie}`;
  const el = h('select', { id, classe: 'menu-campo', disabled: spento }, opzioni.map(([v, t]) => h('option', { value: v }, t)));
  el.value = String(valore ?? '');
  el.addEventListener('change', () => cambia(el.value));
  return riga(p, h('label', { classe: 'etichetta-campo', for: id }, etichetta), el, aiuto);
}
function gruppo(p, etichetta, opzioni, valore, cambia, aiuto) {
  const c = scelte({ etichetta, opzioni: opzioni.map(([v, testo]) => ({ valore: v, testo })), scegli: (v) => { if (v !== valore) cambia(v); } });
  c.imposta(valore);
  return riga(p, titoletto(etichetta), c.el, aiuto);
}
function acceso(p, etichetta, valore, cambia, aiuto) {
  const c = interruttore({ etichetta, cambia });
  c.imposta(valore);
  return riga(p, null, c.el, aiuto);
}
const azione = (ic, testo, fai, attr = {}) => h('button', { type: 'button', classe: 'btn piccolo', onClick: fai, ...attr }, icona(ic, 's'), testo);
const nota = (testo) => h('p', { classe: 'nota' }, testo);

// Che cosa fa davvero la scelta (operazioni.py `applica_blocchi`, player `guard.rs`) e che cosa succede oggi nel corso.
function aiutoAttese(c) {
  const a = I.attese(c), pagine = (n) => `${n} ${n === 1 ? 'pagina' : 'pagine'}`;
  const oggi = [a.video && `video in ${pagine(a.video)}`, a.audio && `audio in ${pagine(a.audio)}`, a.altro && `domande o parti da aprire in ${pagine(a.altro)}`].filter(Boolean).join(', ');
  return `${oggi ? `Oggi «Avanti» resta bloccato per: ${oggi}.` : 'Oggi nessun blocco del corso ferma «Avanti».'} Con «Spenta» o «Solo su telefono» il computer non aspetta i video (sul telefono li aspetta la protezione, se scelta); audio, carte, schede e domande restano richiesti finché la navigazione non è «Libera».`;
}

export function creaPannello(ctx) {
  const corpo = h('div', { classe: 'pannello-corpo' });
  const titolo = h('h2', { id: 'pannello-titolo' }, 'Proprietà');
  const chiudi = h('button', { type: 'button', classe: 'btn-icona', 'aria-label': 'Chiudi il pannello delle proprietà', title: 'Chiudi (Esc)', onClick: () => ctx.chiudiPannello() }, icona('close'));
  const el = h('aside', { classe: 'pannello imp-pannello', 'aria-labelledby': 'pannello-titolo', hidden: true },
    h('div', { classe: 'pannello-aperto' }, h('div', { classe: 'pannello-testa' }, titolo, chiudi), corpo));
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); ctx.chiudiPannello(); } });

  const chiuse = new Set(['corso']);
  let lingue = null;
  let premuto = false, inSospeso = false; // ridisegnare sotto il puntatore farebbe perdere il clic
  el.addEventListener('pointerdown', () => { premuto = true; });
  addEventListener('pointerup', () => { premuto = false; if (inSospeso) setTimeout(disegna); });

  const poni = (id, nome, valore) => ctx.opera([{ op: 'proprieta', id, nome, valore: String(valore) }]);
  const sezione = (chiave, nome, figli) => {
    const d = h('details', { classe: 'imp-sezione', dati: { sezione: chiave }, open: !chiuse.has(chiave) }, h('summary', null, nome), figli);
    d.addEventListener('toggle', () => { if (d.open) chiuse.delete(chiave); else chiuse.add(chiave); });
    return d;
  };

  function pulsante(b) {
    const contorno = Boolean(b.border?.width) && b.fill === '#ffffff';
    return [
      gruppo('stile', 'Stile del pulsante', [['pieno', 'Pieno'], ['contorno', 'Contorno']], contorno ? 'contorno' : 'pieno', (v) => poni(b.id, 'stile', v)),
      menu('icona', 'Icona del pulsante', Object.entries(ICONE), b.icon ?? '', (v) => poni(b.id, 'icona', v)),
    ];
  }

  function alt(b) {
    return b.campo && testoCampo('alt', 'Testo alternativo', ctx.corrente() && I.valore(ctx.corrente(), b.id, b.campo), (v) => ctx.imposta([[b.id, b.campo, v]]), { multiriga: true, aiuto: 'Lo leggono i lettori di schermo al posto dell\'immagine.' });
  }

  function misure(b) {
    const a = b.flow?.alignSelf, x = b.position.x, w = b.size.width;
    const lato = a ? { start: 'sinistra', center: 'centro', end: 'destra' }[a] : x < 90 && w < 1100 ? 'sinistra' : x + w > 1190 && w < 1100 ? 'destra' : 'centro';
    const grande = [['piccola', 360], ['media', 640], ['grande', 960]].find(([, n]) => Math.abs(n - w) < 3)?.[0];
    return [
      gruppo('allinea', 'Allineamento', [['sinistra', 'Sinistra'], ['centro', 'Centro'], ['destra', 'Destra']], lato, (v) => poni(b.id, 'allinea', v)),
      gruppo('dimensione', 'Dimensione', [['piccola', 'Piccola'], ['media', 'Media'], ['grande', 'Grande']], grande, (v) => poni(b.id, 'dimensione', v)),
    ];
  }

  function sottotitoli(b) {
    const lingua = ctx.corrente().metadata.language;
    const file = h('input', { type: 'file', accept: '.vtt', classe: 'imp-vtt', 'aria-label': 'Carica i sottotitoli (.vtt)' });
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      try { poni(b.id, 'sottotitoli', await ctx.caricaFile(file.files[0], 'captions')); } catch (e) { ctx.errore(e.message); }
    });
    const ha = b.captions?.[lingua];
    return riga('sottotitoli', h('span', { classe: 'etichetta-campo' }, 'Sottotitoli'), h('div', { classe: 'imp-comandi' }, file, ha && azione('trash', 'Togli i sottotitoli', () => poni(b.id, 'sottotitoli', ''))),
      ha ? 'Il video ha i sottotitoli: un nuovo file .vtt li sostituisce.' : 'Il video non ha sottotitoli in questa lingua.');
  }

  function controlliBlocco(u) {
    const c = ctx.corrente(), b = I.trova(c, u.uid), v = u.dati;
    const tipo = u.tipo;
    if (tipo === 'titolo' && b.type === 'text')
      return [gruppo('livello', 'Grandezza del titolo', [['1', 'Grande'], ['2', 'Medio'], ['3', 'Piccolo']], { 48: '1', 40: '2', 32: '3' }[b.style?.fontSize], (x) => poni(b.id, 'livello', x))];
    if (tipo === 'immagine')
      return [alt(v), ...misure(b), gruppo('ritaglio', 'Ritaglio', [['contain', 'Immagine intera'], ['cover', 'Riempi il riquadro']], b.fit ?? 'contain', (x) => poni(b.id, 'ritaglio', x), 'Si nota quando il riquadro ha una forma diversa dall\'immagine.')];
    if (tipo === 'video')
      return [riga('file', titoletto('File del video'), ctx.sostituzione(v, 'il video')), sottotitoli(b), ...misure(b)];
    if (tipo === 'immagine-testo') {
      const img = v.dentro?.find((x) => x.tipo === 'immagine');
      const destra = b.children?.findIndex((x) => x.type === 'image') > 0;
      return [img && alt(img), gruppo('posizione', 'Immagine', [['sinistra', 'A sinistra'], ['destra', 'A destra']], destra ? 'destra' : 'sinistra', (x) => poni(b.id, 'posizione', x))];
    }
    if (tipo === 'avviso' && b.border) {
      return [menu('variante', 'Tipo di avviso', I.AVVISI.map(([v, t]) => [v, t]), I.tipoAvviso(c, b.border.color)?.[0], (x) => poni(b.id, 'variante', x), { aiuto: 'Cambia il colore del riquadro.' })];
    }
    if (tipo === 'elenco' && b.type === 'text')
      return [gruppo('elenco', 'Stile dell\'elenco', [['puntato', 'Puntato'], ['numerato', 'Numerato']], /<ol\b/.test(Object.values(b.content)[0]) ? 'numerato' : 'puntato', (x) => poni(b.id, 'elenco', x))];
    if (tipo === 'separatore')
      return [gruppo('separatore', 'Stile', [['linea', 'Linea'], ['spazio', 'Spazio']], b.opacity === 0 ? 'spazio' : 'linea', (x) => poni(b.id, 'separatore', x))];
    if (tipo === 'allegato' || (tipo === 'collegamento' && b.action)) return pulsante(b);
    return [nota('Questo blocco non ha altre impostazioni: il testo si scrive nella pagina.')];
  }

  function controlliPagina(s, p) {
    if (p.tipo === 'presentazione') return p.avvio ? pulsante(I.trova(ctx.corrente(), p.avvio.id)) : [];
    const out = [
      testoCampo('nome', 'Nome nel menu', s.name, (v) => (v.trim() ? ctx.imposta([[s.id, 'name', v]]) : ctx.errore('Il nome non può essere vuoto.'))),
      acceso('menu', 'Mostra nel menu', s.showInMenu !== false, (v) => poni(s.id, 'menu', v ? 'si' : 'no')),
    ];
    if (s.backgroundStack) out.push(riga('sfondo', titoletto('Sfondo'), nota('Questa pagina ha uno sfondo composto: si cambia in Studio.')));
    else {
      const col = h('input', { type: 'color', classe: 'campo-colore', 'aria-label': 'Colore di sfondo della pagina' });
      col.value = /^#[0-9a-f]{6}$/i.test(s.background?.color ?? '') ? s.background.color : ctx.corrente().theme?.colors?.background ?? '#ffffff';
      col.addEventListener('change', () => poni(s.id, 'sfondo', col.value));
      out.push(riga('sfondo', titoletto('Sfondo della pagina'), h('div', { classe: 'imp-comandi' }, col, s.background?.color && azione('close', 'Come il tema', () => poni(s.id, 'sfondo', '')))));
    }
    if (p.tipo === 'voci' && s.layers?.length)
      out.push(acceso('aperta', 'Prima voce già aperta', s.layers[0].visible === true, (v) => poni(s.id, 'aperta', v ? 'si' : 'no')));
    if (p.tipo === 'quiz') {
      const q = s.question, lingua = ctx.corrente().metadata.language;
      out.push(
        testoCampo('punti', 'Punti', q.points, (v) => poni(s.id, 'punti', v), { tipo: 'number', min: 0, max: 100 }),
        testoCampo('tentativi', 'Tentativi', q.maxAttempts ?? 0, (v) => poni(s.id, 'tentativi', v), { tipo: 'number', min: 0, max: 10, spento: chiusa(s), aiuto: chiusa(s) ? 'Si va avanti solo rispondendo bene: i tentativi restano illimitati.' : '0 = illimitati.' }),
        testoCampo('giusto', 'Commento se la risposta è giusta', q.feedback?.correct?.[lingua], (v) => poni(s.id, 'giusto', v), { multiriga: true, aiuto: 'Il commento scritto sulla singola risposta, se c\'è, vince su questo.' }),
        testoCampo('sbagliato', 'Commento se la risposta è sbagliata', q.feedback?.incorrect?.[lingua], (v) => poni(s.id, 'sbagliato', v), { multiriga: true }),
      );
      if (p.invia) out.push(...pulsante(I.trova(ctx.corrente(), p.invia.id)));
    }
    if (p.tipo === 'voci') {
      out.push(h('div', { classe: 'campo-pannello', dati: { p: 'voci' } }, titoletto('Voci'),
        h('ul', { classe: 'imp-voci-elenco' }, p.voci.map((v, i) => h('li', null, h('span', null, I.valore(ctx.corrente(), v.id, 'name')),
          h('button', { type: 'button', classe: 'btn-icona', 'aria-label': `Sposta su la voce ${i + 1}`, disabled: i === 0, onClick: () => ctx.opera([{ op: 'voce-sposta', pagina: s.id, voce: v.id, verso: 'su' }]) }, icona('up', 's')),
          h('button', { type: 'button', classe: 'btn-icona', 'aria-label': `Sposta giù la voce ${i + 1}`, disabled: i === p.voci.length - 1, onClick: () => ctx.opera([{ op: 'voce-sposta', pagina: s.id, voce: v.id, verso: 'giu' }]) }, icona('down', 's')),
          h('button', { type: 'button', classe: 'btn-icona elimina', 'aria-label': `Elimina la voce ${i + 1}`, onClick: () => ctx.opera([{ op: 'voce-elimina', pagina: s.id, voce: v.id }]) }, icona('trash', 's'))))),
        azione('plus', 'Aggiungi voce', () => ctx.opera([{ op: 'voce-aggiungi', pagina: s.id }]))));
    }
    return out;
  }

  function controlliCorso() {
    const c = ctx.corrente(), lingua = c.metadata.language, nav = c.navigation ?? {}, quiz = domande(c);
    const regola = c.completion?.courseRules?.[0];
    const tentativi = [...new Set(quiz.map((s) => s.question.maxAttempts ?? c.scoring?.maxAttempts ?? 0))];
    const limite = quiz.some(chiusa);
    const comp = !regola || regola.type === 'allSlides' ? 'pagine' : regola.type === 'percentViewed' ? 'viste' : 'altro';
    const soglia = c.completion?.courseRules?.find((r) => r.type === 'scoreAtLeast');
    return [
      testoCampo('titolo', 'Titolo del corso', c.metadata.title?.[lingua], (v) => poni('corso', 'titolo', v)),
      menu('lingua', 'Lingua', Object.entries(lingue ?? { [lingua]: lingua }), lingua, (v) => poni('corso', 'lingua', v), { aiuto: 'Cambia la lingua dichiarata del corso (pulsanti e messaggi del player), non traduce i testi.' }),
      menu('navigazione', 'Navigazione', [['free', 'Libera: si salta ovunque'], ['linear', 'In ordine: una pagina dopo l\'altra'], ['locked', 'Bloccata: dal menu solo pagine già viste']], nav.mode ?? 'linear', (v) => poni('corso', 'navigazione', v)),
      acceso('indietro', 'Si può tornare indietro', nav.allowBack !== false, (v) => poni('corso', 'indietro', v ? 'si' : 'no')),
      acceso('indice', 'Mostra il menu del corso', nav.showMenu !== false, (v) => poni('corso', 'indice', v ? 'si' : 'no')),
      menu('video', 'Protezione dei video', [['off', 'Spenta'], ['mobile', 'Solo su telefono e tablet'], ['always', 'Sempre: «Avanti» dopo la durata intera']], nav.videoGuard ?? 'off', (v) => poni('corso', 'video', v), { aiuto: aiutoAttese(c) }),
      testoCampo('punteggio', 'Punteggio minimo per superare (%)', c.scoring?.passingScore, (v) => poni('corso', 'punteggio', v), { tipo: 'number', min: 0, max: 100,
        aiuto: soglia && soglia.minimum !== c.scoring?.passingScore ? `Il completamento chiede a parte un punteggio di almeno ${soglia.minimum}% (regola di Studio): quella non cambia da qui.` : undefined }),
      quiz.length > 0 && testoCampo('tentativi', 'Tentativi per ogni domanda', conta(tentativi, ''), (v) => poni('corso', 'tentativi', v), { tipo: 'number', min: 0, max: 10, spento: limite, aiuto: limite ? 'Questo corso va avanti solo con la risposta giusta: i tentativi restano illimitati.' : tentativi.length > 1 ? 'Oggi le domande hanno valori diversi.' : '0 = illimitati.' }),
      menu('completamento', 'Il corso è completato quando', [['pagine', 'Sono state viste tutte le pagine'], ['viste', 'È stata vista una parte delle pagine'], ...(comp === 'altro' ? [['altro', 'Regola importata o di Studio']] : [])], comp,
        (v) => poni('corso', 'completamento', v === 'viste' ? 'viste:80' : 'pagine'),
        { aiuto: `Adesso: ${I.completamentoInParole(c)}.${soglia ? ' La richiesta del punteggio resta anche cambiando questa scelta (si toglie solo in Studio).' : ''}` }),
      comp === 'viste' && testoCampo('percentuale', 'Pagine da vedere (%)', regola.minimum, (v) => poni('corso', 'completamento', `viste:${v}`), { tipo: 'number', min: 1, max: 100 }),
      azione('palette', 'Tema: colori e caratteri', () => apriTema(ctx)),
    ];
  }

  function disegna() {
    if (el.hidden || !ctx.corrente()) return;
    if (premuto) { inSospeso = true; return; }
    inSospeso = false;
    if (!lingue) { lingue = {}; chiedi('/api/lingue').then((l) => { lingue = Object.fromEntries(l.map((x) => [x.codice, x.nome])); disegna(); }).catch(() => {}); }
    const fuoco = corpo.contains(document.activeElement) ? document.activeElement : null;
    const suo = fuoco?.closest('[data-p]'), dove = fuoco?.closest('[data-sezione]')?.dataset.sezione;
    const posto = suo && [dove, suo.dataset.p, [...suo.querySelectorAll('input, select, textarea, button')].indexOf(fuoco)];
    const scorso = corpo.scrollTop;
    const { paginaId, pagina, unita, nomeUnita } = ctx.selezione();
    const s = paginaId && slideDi(ctx.corrente(), paginaId);
    corpo.replaceChildren(...[
      unita && !unita.intera && sezione('blocco', `Blocco: ${nomeUnita}`, controlliBlocco(unita).filter(Boolean)),
      s && pagina && sezione('pagina', pagina.tipo === 'quiz' ? 'Domanda (questa pagina)' : pagina.tipo === 'voci' ? 'Interazione (questa pagina)' : 'Pagina', controlliPagina(s, pagina)),
      sezione('corso', 'Corso', controlliCorso().filter(Boolean)),
    ].filter(Boolean));
    corpo.scrollTop = scorso;
    if (posto) {
      const [sez, p, i] = posto;
      corpo.querySelector(`[data-sezione="${sez}"] [data-p="${p}"]`)?.querySelectorAll('input, select, textarea, button')[Math.max(i, 0)]?.focus();
    }
  }
  // Apre una sezione e mette il fuoco su una proprietà (dal riepilogo: «Apri l'impostazione»).
  function vai(sez, p) {
    chiuse.delete(sez);
    disegna();
    corpo.querySelector(`[data-sezione="${sez}"] [data-p="${p}"] :is(input, select, textarea, button)`)?.focus();
  }
  return { el, disegna, vai };
}

// --- tema ---
const COLORI = [['primary', 'Colore principale'], ['text', 'Colore del testo'], ['surface', 'Colore dei riquadri'], ['background', 'Sfondo delle pagine']];
export function apriTema(ctx) {
  const corpo = h('div', { classe: 'imp-corpo imp-tema' });
  apriDialogo({ titolo: 'Tema del corso', corpo });
  const tema = (lista) => ctx.opera(lista.map(([nome, valore]) => ({ op: 'tema', nome, valore: String(valore) }))).then(disegna);
  function disegna() {
    const c = ctx.corrente(), t = c.theme;
    if (!t) return corpo.replaceChildren(nota('Questo corso non ha un tema: si cambia in Studio.'));
    const famiglie = [...new Set([...Object.values(c.fonts ?? {}).map((f) => f.family), t.fonts?.heading, t.fonts?.body, 'Arial', 'Georgia', 'Verdana', 'system-ui'].filter(Boolean))];
    const prima = document.activeElement?.closest?.('[data-p]')?.dataset.p;
    const blocchi = I.tutti(c.scenes.flatMap((s) => s.slides).flatMap((s) => [...(s.blocks ?? []), ...(s.layers ?? []).flatMap((l) => l.blocks ?? [])]));
    const immagini = blocchi.filter((b) => b.type === 'image');
    // Le scelte attuali: il tema pronto con quei tre colori, e la forma dei pulsanti se è la stessa per tutti.
    // «Notte» ha lo sfondo scuro: i riquadri chiari scritti nei blocchi importati diventerebbero illeggibili.
    const pronti = Object.entries(PRESET).filter(([k]) => k !== 'notte'), uguale = (a, b) => a?.toLowerCase() === b.toLowerCase();
    const attuale = pronti.find(([, p]) => uguale(t.colors?.text, p.colori.testo) && uguale(t.colors?.primary, p.colori.primario) && uguale(t.colors?.background, p.colori.sfondo))?.[0] ?? '';
    const forme = [...new Set(blocchi.filter((b) => b.type === 'button' && ['submit', 'openUrl', 'nextSlide', 'goToSlide'].includes(b.action?.type))
      .map((b) => (b.border?.width ? 'contorno' : uguale(b.fill, t.colors?.primary ?? '') ? 'pieno' : '')))];
    corpo.replaceChildren(
      gruppo('preset', 'Temi pronti', pronti.map(([k, p]) => [k, p.nome]), attuale, (k) => {
        const { colori } = PRESET[k];
        tema([['text', colori.testo], ['primary', colori.primario], ['background', colori.sfondo]]);
      }),
      ...COLORI.map(([k, nome]) => {
        const col = h('input', { type: 'color', classe: 'campo-colore', 'aria-label': nome });
        col.value = t.colors?.[k] ?? '#ffffff';
        col.addEventListener('change', () => tema([[k, col.value]]));
        return riga(k, titoletto(nome), col);
      }),
      menu('heading', 'Carattere dei titoli', famiglie.map((f) => [f, f]), t.fonts?.heading, (v) => tema([['heading', v]])),
      menu('body', 'Carattere del testo', famiglie.map((f) => [f, f]), t.fonts?.body, (v) => tema([['body', v]])),
      gruppo('angoli', 'Angoli delle immagini', [['0', 'Netti'], ['12', 'Arrotondati'], ['24', 'Molto arrotondati']], String(immagini[0]?.border?.radius ?? 0), (v) => tema([['angoli', v]])),
      gruppo('ombra', 'Ombra delle immagini', [['nessuna', 'Nessuna'], ['leggera', 'Leggera'], ['marcata', 'Marcata']], !immagini[0]?.shadow ? 'nessuna' : immagini[0].shadow.blur > 12 ? 'marcata' : 'leggera', (v) => tema([['ombra', v]])),
      gruppo('pulsanti', 'Tutti i pulsanti', [['pieno', 'Pieni'], ['contorno', 'A contorno']], forme.length === 1 ? forme[0] : '', (v) => tema([['pulsanti', v]])),
    );
    if (prima) corpo.querySelector(`[data-p="${prima}"] :is(input, select, button)`)?.focus();
  }
  disegna();
}
