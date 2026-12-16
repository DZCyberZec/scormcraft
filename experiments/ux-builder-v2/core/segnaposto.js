// Immagini segnaposto: SVG inventati come data-URI (nessun file, nessuna rete).
export const URL_VIDEO_DEMO = 'demo:video-dimostrativo'; // il renderer lo disegna come video sintetico

const PALETTE = [
  ['#2563eb', '#7dd3fc'], ['#059669', '#a7f3d0'], ['#d97706', '#fde68a'],
  ['#7c3aed', '#ddd6fe'], ['#db2777', '#fbcfe8'],
];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function svgSegnaposto(etichetta = 'Immagine', variante = 0, { larghezza = 800, altezza = 450 } = {}) {
  const [a, b] = PALETTE[Math.abs(variante) % PALETTE.length];
  const w = larghezza, h = altezza;
  const testo = esc(String(etichetta).slice(0, 40));
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
    `<rect width="${w}" height="${h}" fill="url(#g)"/>` +
    `<circle cx="${w * 0.78}" cy="${h * 0.25}" r="${h * 0.11}" fill="#ffffff" fill-opacity="0.7"/>` +
    `<polygon points="0,${h} ${w * 0.3},${h * 0.5} ${w * 0.52},${h * 0.8} ${w * 0.72},${h * 0.55} ${w},${h}" fill="#ffffff" fill-opacity="0.35"/>` +
    `<text x="${w / 2}" y="${h * 0.9}" font-family="sans-serif" font-size="${h * 0.07}" fill="#0f172a" text-anchor="middle">${testo}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Vero se `v` e uno dei segnaposto generati qui (non un indirizzo scritto dall'utente): l'interfaccia lo mostra come "esempio".
export const eSegnaposto = (v) => typeof v === 'string' && v.startsWith('data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox');
