// Contrasti dei token del tema nei 4 preset (calcolo diretto dalle funzioni del nucleo + formula WCAG), e della locandina video.
import { PRESET, temaPredefinito, temaToCssVars, contrasto } from '../../core/tema.js';
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixN = (a, b, t) => hexRgb(a).map((v, i) => v + (hexRgb(b)[i] - v) * t);
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const Lr = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (x, y) => { const [p, q] = [Lr(x), Lr(y)].sort((a, b) => b - a); return (p + 0.05) / (q + 0.05); };
const f = (n) => n.toFixed(2);
console.log('preset | testo/sfondo | attenuato/sfondo | primario/sfondo (link) | su-primario/primario (pulsante) | accento/sfondo | bordo/sfondo | cerchio radio (attenuato)/sfondo | bianco/locandina (min dei 2 estremi)');
for (const id of Object.keys(PRESET)) {
  const t = { ...temaPredefinito(), preset: id, colori: { ...PRESET[id].colori } }; const v = temaToCssVars(t); const c = t.colori;
  const rgb = (h) => hexRgb(h);
  const loc1 = mixN(c.primario, '#000000', 0.45), loc2 = mixN(c.accento, '#000000', 0.55);
  const colori = { sfondo: v['--tema-sfondo'], testo: v['--tema-testo'], att: v['--tema-testo-attenuato'], pri: v['--tema-primario'], su: v['--tema-su-primario'], acc: v['--tema-accento'], bor: v['--tema-bordo'], sup: v['--tema-superficie'] };
  console.log([id, f(contrasto(colori.testo, colori.sfondo)), f(contrasto(colori.att, colori.sfondo)) + ' (su superficie ' + f(contrasto(colori.att, colori.sup)) + ')', f(contrasto(colori.pri, colori.sfondo)), f(contrasto(colori.su, colori.pri)), f(contrasto(colori.acc, colori.sfondo)), f(contrasto(colori.bor, colori.sfondo)) + ' (su superficie ' + f(contrasto(colori.bor, colori.sup)) + ')', f(contrasto(colori.att, colori.sfondo)), f(Math.min(cr([255, 255, 255], loc1), cr([255, 255, 255], loc2)))].join(' | '));
}
// colori propri limite: primario chiaro => locandina video con testo bianco
for (const p of ['#ffffff', '#fde68a', '#7dd3fc']) { const l = mixN(p, '#000000', 0.45); console.log(`locandina con primario ${p}: bianco/estremo ${f(cr([255, 255, 255], l))}:1`); }
