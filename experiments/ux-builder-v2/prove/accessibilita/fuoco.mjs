// Misura del fuoco corrente: descrizione, indicatore (outline + ombra), colore dello sfondo effettivo, contrasto, oscuramento.
import { rapporto } from './cdp.mjs';
export const INFO = `(() => {
  const a = document.activeElement; if (!a || a === document.body) return { corpo: true };
  const s = getComputedStyle(a); const r = a.getBoundingClientRect();
  const nome = (a.getAttribute('aria-label') || a.getAttribute('title') || a.textContent || a.getAttribute('placeholder') || '').trim().replace(/\\s+/g, ' ').slice(0, 40);
  const parse = (c) => { const m = c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const sfondo = (e) => { let acc = { r: 255, g: 255, b: 255 }; const catena = []; for (let x = e; x; x = x.parentElement) catena.push(x); catena.reverse();
    for (const x of catena) { const c = parse(getComputedStyle(x).backgroundColor); if (c && c.a > 0) acc = { r: acc.r * (1 - c.a) + c.r * c.a, g: acc.g * (1 - c.a) + c.g * c.a, b: acc.b * (1 - c.a) + c.b * c.a }; } return [acc.r, acc.g, acc.b].map(Math.round); };
  const oc = parse(s.outlineColor);
  const cx = Math.min(Math.max(r.x + r.width / 2, 0), innerWidth - 1), cy = Math.min(Math.max(r.y + r.height / 2, 0), innerHeight - 1);
  const top = document.elementFromPoint(cx, cy);
  const fv = a.matches(':focus-visible');
  return {
    desc: a.tagName.toLowerCase() + (a.getAttribute('role') ? '[' + a.getAttribute('role') + ']' : '') + '.' + String(a.className).trim().split(/\\s+/).slice(0, 2).join('.') + ' "' + nome + '"',
    focusVisible: fv, outlineW: parseFloat(s.outlineWidth), outlineStyle: s.outlineStyle, outlineColor: oc ? [oc.r, oc.g, oc.b] : null, outlineOffset: parseFloat(s.outlineOffset), ombra: s.boxShadow,
    sfondo: sfondo(a.parentElement || a), sfondoSelf: sfondo(a), rect: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)],
    inVista: r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth, oscurato: !(top === a || a.contains(top) || (top && top.contains(a) && top.closest('dialog'))), copertoDa: top && !(top === a || a.contains(top)) ? top.tagName.toLowerCase() + '.' + String(top.className).trim().split(/\\s+/)[0] : null,
    opacita: parseFloat(s.opacity), inDialog: !!a.closest('dialog'),
  };
})()`;
export function valuta(i) {
  if (i.corpo) return { ok: false, nota: 'fuoco sul corpo' };
  const spessoreOmbra = /(\d+)px\s+(\d+)px\s+(\d+)px\s+(\d+)px/.test(i.ombra) ? null : null;
  const haOutline = i.outlineStyle !== 'none' && i.outlineW >= 2;
  const c = i.outlineColor ? rapporto(i.outlineColor, i.sfondo) : null;
  const cSelf = i.outlineColor ? rapporto(i.outlineColor, i.sfondoSelf) : null;
  return { haOutline, contrastoFuori: c && +c.toFixed(2), contrastoDentro: cSelf && +cSelf.toFixed(2), ok: haOutline && c >= 3 };
}
