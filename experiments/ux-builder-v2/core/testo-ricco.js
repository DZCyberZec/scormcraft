// Testo ricco: lista di frammenti { t, g?, c?, link? } (grassetto, corsivo, collegamento). Mai HTML.
// Forma canonica: testo senza formattazione = stringa semplice; con formattazione = array di frammenti normalizzati.
// Gli offset di selezione sono indici nel testo semplice (code unit JS, allineati ai confini delle coppie surrogate).
const CHIAVI_FRAMMENTO = new Set(['t', 'g', 'c', 'link']);
const CHIAVI_FORMATO = new Set(['grassetto', 'corsivo', 'link']);
const SCHEMI = new Set(['http:', 'https:', 'mailto:']);

// Solo http, https, mailto; niente spazi, caratteri di controllo, < > " (blocca javascript:, data:, vbscript:, file: ...).
export function linkValido(url) {
  if (typeof url !== 'string' || url.length > 2048 || !/^(?:https?:\/\/|mailto:)[^\s<>"\u0000-\u001f\u007f]+$/i.test(url)) return false;
  try { return SCHEMI.has(new URL(url).protocol); } catch { return false; }
}

function frammentoValido(f) {
  return !!f && typeof f === 'object' && !Array.isArray(f) && Object.keys(f).every((k) => CHIAVI_FRAMMENTO.has(k))
    && typeof f.t === 'string' && (f.g === undefined || typeof f.g === 'boolean') && (f.c === undefined || typeof f.c === 'boolean')
    && (f.link === undefined || linkValido(f.link));
}
export const eTestoRicco = (v) => typeof v === 'string' || (Array.isArray(v) && v.every(frammentoValido));

// Forma canonica di un valore valido: toglie i frammenti vuoti e le marcature false, fonde i frammenti adiacenti identici.
export function normalizza(v) {
  const out = [];
  for (const f of typeof v === 'string' ? [{ t: v }] : v) {
    if (f.t === '') continue;
    const n = { t: f.t, ...(f.g && { g: true }), ...(f.c && { c: true }), ...(f.link && { link: f.link }) };
    const u = out[out.length - 1];
    if (u && u.g === n.g && u.c === n.c && u.link === n.link) u.t += n.t; else out.push(n);
  }
  if (out.length === 0) return '';
  return out.length === 1 && !out[0].g && !out[0].c && !out[0].link ? out[0].t : out;
}

// Sempre una lista (per il rendering: un nodo di testo per frammento, <a rel="noopener"> se c'e link; mai innerHTML).
export const frammenti = (v) => (typeof v === 'string' ? (v === '' ? [] : [{ t: v }]) : v);
export const testoSemplice = (v) => (typeof v === 'string' ? v : v.map((f) => f.t).join(''));

// Quanti caratteri hanno ciascun formato: serve a dire cosa si perde cambiando tipo di blocco.
export function contaFormati(v) {
  const n = { grassetto: 0, corsivo: 0, collegamenti: 0 };
  if (typeof v !== 'string') for (const f of v) { if (f.g) n.grassetto += f.t.length; if (f.c) n.corsivo += f.t.length; if (f.link) n.collegamenti += f.t.length; }
  return n;
}

// Righe separate da "\n", conservando la formattazione; unisci e' l'inverso.
export function dividiRighe(v) {
  const righe = [[]];
  for (const f of frammenti(v)) {
    f.t.split('\n').forEach((parte, i) => { if (i > 0) righe.push([]); if (parte) righe[righe.length - 1].push({ ...f, t: parte }); });
  }
  return righe.map(normalizza);
}
export const unisci = (valori) => normalizza(valori.flatMap((x, i) => [...(i ? [{ t: '\n' }] : []), ...frammenti(x)]));

function allinea(testo, da, a) {
  const bassa = (i) => i > 0 && i < testo.length && /[\udc00-\udfff]/.test(testo[i]) && /[\ud800-\udbff]/.test(testo[i - 1]);
  return [bassa(da) ? da - 1 : da, bassa(a) ? a + 1 : a];
}

// Formato della selezione per la barra: { grassetto, corsivo } true solo se TUTTA la selezione lo ha;
// link = url comune, null se nessuno, 'misto' se diversi. Selezione non valida -> null.
export function formatoSelezione(v, da, a) {
  if (!eTestoRicco(v)) return null;
  const testo = testoSemplice(v);
  if (!Number.isInteger(da) || !Number.isInteger(a) || da < 0 || a > testo.length || da >= a) return null;
  [da, a] = allinea(testo, da, a);
  let g = true, c = true, link; let primo = true, uguale = true, o = 0;
  for (const f of frammenti(v)) {
    const [i, j] = [Math.max(da, o), Math.min(a, o + f.t.length)];
    o += f.t.length;
    if (i >= j) continue;
    g &&= !!f.g; c &&= !!f.c;
    if (primo) { link = f.link ?? null; primo = false; } else if ((f.link ?? null) !== link) uguale = false;
  }
  return { grassetto: g, corsivo: c, link: uguale ? link : 'misto' };
}

// Applica un formato alla selezione [da, a). formato: { grassetto?: bool, corsivo?: bool, link?: url|null } (almeno uno).
// Pura: { ok, valore } (valore canonico) oppure { ok:false, errore }.
export function formatta(v, da, a, formato) {
  if (!eTestoRicco(v)) return { ok: false, errore: 'Testo non valido' };
  const testo = testoSemplice(v);
  if (!Number.isInteger(da) || !Number.isInteger(a) || da < 0 || a > testo.length || da > a) return { ok: false, errore: 'Selezione non valida' };
  if (da === a) return { ok: false, errore: 'Seleziona del testo da formattare' };
  if (!formato || typeof formato !== 'object' || Array.isArray(formato)) return { ok: false, errore: 'Formato non valido' };
  const chiavi = Object.keys(formato);
  if (chiavi.length === 0 || chiavi.some((k) => !CHIAVI_FORMATO.has(k))) return { ok: false, errore: 'Formato non valido' };
  for (const k of ['grassetto', 'corsivo']) if (k in formato && typeof formato[k] !== 'boolean') return { ok: false, errore: 'Formato non valido' };
  let link = formato.link;
  if ('link' in formato && link !== null) {
    link = typeof link === 'string' ? link.trim() : link;
    if (!linkValido(link)) return { ok: false, errore: 'Collegamento non valido: sono ammessi solo indirizzi http, https e mailto' };
  }
  [da, a] = allinea(testo, da, a);
  const out = [];
  let o = 0;
  for (const f of frammenti(v)) {
    const [i, j] = [Math.max(da, o) - o, Math.min(a, o + f.t.length) - o];
    o += f.t.length;
    if (i >= j) { out.push(f); continue; }
    if (i > 0) out.push({ ...f, t: f.t.slice(0, i) });
    const m = { ...f, t: f.t.slice(i, j) };
    if ('grassetto' in formato) m.g = formato.grassetto;
    if ('corsivo' in formato) m.c = formato.corsivo;
    if ('link' in formato) m.link = link ?? undefined;
    out.push(m);
    if (j < f.t.length) out.push({ ...f, t: f.t.slice(j) });
  }
  return { ok: true, valore: normalizza(out) };
}
export const rimuoviLinkDa = (v, da, a) => formatta(v, da, a, { link: null });
