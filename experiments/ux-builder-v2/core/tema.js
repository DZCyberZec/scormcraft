// Tema globale: design token -> variabili CSS (e attributi per le varianti strutturali). Nessun DOM qui.
const FAMIGLIE = {
  sans: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  serif: "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, 'Times New Roman', serif",
  arrotondata: "ui-rounded, 'SF Pro Rounded', 'Nunito', 'Varela Round', system-ui, sans-serif",
};
const SCALE = { piccola: { base: 15, rapporto: 1.2 }, standard: { base: 17, rapporto: 1.25 }, grande: { base: 19, rapporto: 1.3 } };
const SPAZI = {
  compatta: { blocchi: 12, interno: 12, sezione: 24, interlinea: 1.5 },
  standard: { blocchi: 20, interno: 16, sezione: 40, interlinea: 1.6 },
  ariosa: { blocchi: 32, interno: 24, sezione: 64, interlinea: 1.75 },
};
const OMBRE = { nessuna: 'none', leggera: '0 2px 8px rgba(15, 23, 42, 0.12)', marcata: '0 10px 30px rgba(15, 23, 42, 0.28)' };
export const PROPORZIONI = { '16:9': '16 / 9', '4:3': '4 / 3', '1:1': '1 / 1', originale: 'auto' };

// Proporzione CSS (aspect-ratio) di un'immagine: il valore del blocco, o quella del tema se il blocco dice 'tema'.
export const proporzioneImmagine = (tema, valoreBlocco = 'tema') => PROPORZIONI[Object.hasOwn(PROPORZIONI, valoreBlocco) ? valoreBlocco : tema.immagini.proporzione];

// Percorsi modificabili e valori ammessi: servono sia alla validazione sia all'interfaccia.
export const OPZIONI_TEMA = {
  'colori.primario': { tipo: 'colore', etichetta: 'Colore principale' },
  'colori.sfondo': { tipo: 'colore', etichetta: 'Sfondo' },
  'colori.testo': { tipo: 'colore', etichetta: 'Testo' },
  'colori.accento': { tipo: 'colore', etichetta: 'Accento' },
  'tipografia.famiglia': { tipo: 'scelta', valori: Object.keys(FAMIGLIE), etichetta: 'Carattere' },
  'tipografia.scala': { tipo: 'scelta', valori: Object.keys(SCALE), etichetta: 'Dimensione del testo' },
  spaziatura: { tipo: 'scelta', valori: Object.keys(SPAZI), etichetta: 'Spaziatura' },
  'pulsanti.raggio': { tipo: 'intero', min: 0, max: 40, etichetta: 'Arrotondamento dei pulsanti' },
  'pulsanti.stile': { tipo: 'scelta', valori: ['pieno', 'contorno'], etichetta: 'Stile dei pulsanti' },
  'interazioni.schede': { tipo: 'scelta', valori: ['sottolineate', 'pillole', 'riquadri'], etichetta: 'Aspetto delle schede' },
  'interazioni.fisarmonica': { tipo: 'scelta', valori: ['lineare', 'riquadri'], etichetta: 'Aspetto della fisarmonica' },
  'interazioni.animazioni': { tipo: 'scelta', valori: ['attive', 'ridotte'], etichetta: 'Animazioni' },
  'immagini.raggio': { tipo: 'intero', min: 0, max: 40, etichetta: 'Arrotondamento delle immagini' },
  'immagini.ombra': { tipo: 'scelta', valori: Object.keys(OMBRE), etichetta: 'Ombra delle immagini' },
  'immagini.proporzione': { tipo: 'scelta', valori: Object.keys(PROPORZIONI), etichetta: 'Proporzioni delle immagini' },
};

export const PRESET = {
  oceano: { nome: 'Oceano', colori: { primario: '#1d4ed8', sfondo: '#ffffff', testo: '#0f172a', accento: '#0e7490' } },
  foresta: { nome: 'Foresta', colori: { primario: '#166534', sfondo: '#f7fbf4', testo: '#14221a', accento: '#b45309' } },
  terracotta: { nome: 'Terracotta', colori: { primario: '#b3411a', sfondo: '#fffaf5', testo: '#2b1a12', accento: '#0f766e' } },
  notte: { nome: 'Notte', colori: { primario: '#7dd3fc', sfondo: '#0f172a', testo: '#e2e8f0', accento: '#fbbf24' } },
};

export function temaPredefinito() {
  return {
    preset: 'oceano',
    colori: { ...PRESET.oceano.colori },
    tipografia: { famiglia: 'sans', scala: 'standard' },
    spaziatura: 'standard',
    pulsanti: { raggio: 8, stile: 'pieno' },
    interazioni: { schede: 'sottolineate', fisarmonica: 'lineare', animazioni: 'attive' },
    immagini: { raggio: 12, ombra: 'leggera', proporzione: '16:9' },
  };
}

// ---------- colore ----------
export function normalizzaColore(c) {
  if (typeof c !== 'string') return null;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join('') : m[1];
  return `#${h.toLowerCase()}`;
}
const rgb = (hex) => { const h = normalizzaColore(hex); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
export function luminanza(hex) {
  const [r, g, b] = rgb(hex).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
// Rapporto di contrasto WCAG 2.x (da 1 a 21).
export function contrasto(a, b) {
  const [la, lb] = [luminanza(a), luminanza(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
const mescola = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
const attenuato = (c) => mescola(c.testo, c.sfondo, 0.3); // didascalie, segnaposto, etichette
const suColore = (sfondo) => (contrasto('#ffffff', sfondo) >= contrasto('#111111', sfondo) ? '#ffffff' : '#111111');

// ---------- validazione ----------
function leggi(tema, percorso) { return percorso.split('.').reduce((o, k) => o?.[k], tema); }
function valoreAmmesso(spec, v) {
  if (spec.tipo === 'colore') return normalizzaColore(v) !== null;
  if (spec.tipo === 'intero') return Number.isInteger(v) && v >= spec.min && v <= spec.max;
  return spec.valori.includes(v);
}

// Coppie di colori che contano per la leggibilita, con la soglia WCAG AA.
export function contrasti(tema) {
  const { primario, sfondo, testo, accento } = tema.colori;
  const pieno = tema.pulsanti.stile === 'pieno';
  const coppie = [
    ['Testo su sfondo', testo, sfondo, 4.5],
    ['Testo secondario (didascalie, etichette)', attenuato(tema.colori), sfondo, 4.5],
    [pieno ? 'Testo dei pulsanti' : 'Testo dei pulsanti (contorno)', pieno ? suColore(primario) : primario, pieno ? primario : sfondo, 4.5],
    ['Collegamenti su sfondo', primario, sfondo, 4.5],
    ['Accento su sfondo', accento, sfondo, 3],
  ];
  return coppie.map(([nome, a, b, minimo]) => {
    const rapporto = contrasto(a, b);
    return { nome, rapporto, minimo, superato: rapporto >= minimo };
  });
}
const fmt = (n) => n.toFixed(1).replace('.', ',');

// { ok: struttura valida, errori, avvisi (contrasto sotto soglia), contrasti }
export function validaTema(tema) {
  const errori = [];
  for (const [percorso, spec] of Object.entries(OPZIONI_TEMA)) {
    if (!valoreAmmesso(spec, leggi(tema, percorso))) errori.push(`Valore non valido per ${percorso}`);
  }
  if (errori.length) return { ok: false, errori, avvisi: [], contrasti: [] };
  const c = contrasti(tema);
  const avvisi = c.filter((x) => !x.superato).map((x) => `${x.nome}: contrasto ${fmt(x.rapporto)}:1, ne servono almeno ${fmt(x.minimo)}:1`);
  return { ok: true, errori, avvisi, contrasti: c };
}

// Copia pulita di un tema da fonte non fidata (file importato): solo i percorsi di OPZIONI_TEMA, colori normalizzati. null se non valido.
export function normalizzaTema(t) {
  if (!t || typeof t !== 'object' || !validaTema(t).ok) return null;
  const n = { preset: t.preset === 'personalizzato' || (typeof t.preset === 'string' && Object.hasOwn(PRESET, t.preset)) ? t.preset : 'personalizzato' };
  for (const [percorso, spec] of Object.entries(OPZIONI_TEMA)) {
    const chiavi = percorso.split('.'), ultimo = chiavi.pop();
    const v = leggi(t, percorso);
    chiavi.reduce((o, k) => (o[k] ??= {}), n)[ultimo] = spec.tipo === 'colore' ? normalizzaColore(v) : v;
  }
  return n;
}

// Modifica pura: { ok, tema, avviso? }. L'avviso segnala un contrasto insufficiente ma la modifica si applica.
export function modificaTema(tema, percorso, valore) {
  const spec = typeof percorso === 'string' && Object.hasOwn(OPZIONI_TEMA, percorso) ? OPZIONI_TEMA[percorso] : null;
  if (!spec) return { ok: false, tema, errore: `Impostazione sconosciuta: ${percorso}` };
  if (!valoreAmmesso(spec, valore)) return { ok: false, tema, errore: `Valore non valido per ${spec.etichetta}` };
  const nuovo = spec.tipo === 'colore' ? normalizzaColore(valore) : valore;
  if (leggi(tema, percorso) === nuovo) return { ok: true, tema, cambiato: false };
  const chiavi = percorso.split('.');
  const copia = structuredClone(tema);
  const ultimo = chiavi.pop();
  (chiavi.reduce((o, k) => o[k], copia))[ultimo] = nuovo;
  if (percorso.startsWith('colori.')) copia.preset = 'personalizzato';
  const v = validaTema(copia);
  return { ok: true, tema: copia, ...(v.avvisi.length && { avviso: v.avvisi.join('. ') }) };
}

export function applicaPreset(tema, presetId) {
  if (typeof presetId !== 'string' || !Object.hasOwn(PRESET, presetId)) return { ok: false, tema, errore: 'Preset sconosciuto' };
  return { ok: true, tema: { ...tema, preset: presetId, colori: { ...PRESET[presetId].colori } } };
}

// ---------- uscita verso il rendering ----------
export function temaToCssVars(tema) {
  const { colori: c, tipografia: t, pulsanti: p, immagini: im } = tema;
  const sc = SCALE[t.scala], sp = SPAZI[tema.spaziatura];
  const px = (n) => `${Math.round(n * 10) / 10}px`;
  const pieno = p.stile === 'pieno';
  return {
    '--tema-primario': c.primario,
    '--tema-sfondo': c.sfondo,
    '--tema-testo': c.testo,
    '--tema-accento': c.accento,
    '--tema-superficie': mescola(c.sfondo, c.testo, 0.05),
    '--tema-bordo': mescola(c.sfondo, c.testo, 0.2),
    '--tema-testo-attenuato': attenuato(c),
    '--tema-su-primario': suColore(c.primario),
    '--tema-font': FAMIGLIE[t.famiglia],
    '--tema-font-base': px(sc.base),
    '--tema-font-piccolo': px(sc.base / sc.rapporto),
    '--tema-font-h3': px(sc.base * sc.rapporto),
    '--tema-font-h2': px(sc.base * sc.rapporto ** 2),
    '--tema-font-h1': px(sc.base * sc.rapporto ** 3),
    '--tema-interlinea': String(sp.interlinea),
    '--tema-spazio-blocchi': px(sp.blocchi),
    '--tema-spazio-interno': px(sp.interno),
    '--tema-spazio-sezione': px(sp.sezione),
    '--tema-pulsante-raggio': px(p.raggio),
    '--tema-pulsante-sfondo': pieno ? c.primario : 'transparent',
    '--tema-pulsante-testo': pieno ? suColore(c.primario) : c.primario,
    '--tema-pulsante-bordo': c.primario,
    '--tema-durata': tema.interazioni.animazioni === 'attive' ? '200ms' : '0ms',
    '--tema-immagine-raggio': px(im.raggio),
    '--tema-immagine-ombra': OMBRE[im.ombra],
    '--tema-immagine-proporzione': PROPORZIONI[im.proporzione],
  };
}

// Varianti strutturali (non esprimibili con una sola variabile): il renderer le legge come attributi data-*.
export function temaToAttributi(tema) {
  return {
    'data-tema-schede': tema.interazioni.schede,
    'data-tema-fisarmonica': tema.interazioni.fisarmonica,
    'data-tema-animazioni': tema.interazioni.animazioni,
  };
}
