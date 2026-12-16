// Icone proprie (viewBox 20x20, tratto 1.5). `icona('nome')` -> <svg> pronto da inserire. Nomi dei tipi di blocco = id del registro (`TIPI[x].icona`).
import { svgStatico } from './dom.js';

const ICONE = {
  plus: '<path d="M10 4v12M4 10h12"/>',
  up: '<path d="M10 16V4M5 9l5-5 5 5"/>',
  down: '<path d="M10 4v12M5 11l5 5 5-5"/>',
  copy: '<rect x="7" y="7" width="9" height="9" rx="2"/><path d="M13 7V5.5A1.5 1.5 0 0 0 11.5 4h-6A1.5 1.5 0 0 0 4 5.5v6A1.5 1.5 0 0 0 5.5 13H7"/>',
  trash: '<path d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6M9 9v4M11 9v4"/>',
  undo: '<path d="M7 5L4 8l3 3M4 8h7a4 4 0 0 1 0 8H8"/>',
  redo: '<path d="M13 5l3 3-3 3M16 8H9a4 4 0 0 0 0 8h3"/>',
  eye: '<path d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10z"/><circle cx="10" cy="10" r="2.2"/>',
  pencil: '<path d="M4 16l1-4 8-8 3 3-8 8-4 1zM11 6l3 3"/>',
  panel: '<rect x="3" y="4" width="14" height="12" rx="2"/><path d="M12 4v12"/>',
  search: '<circle cx="9" cy="9" r="5"/><path d="M13 13l4 4"/>',
  'chev-down': '<path d="M5 8l5 5 5-5"/>',
  'chev-right': '<path d="M8 5l5 5-5 5"/>',
  check: '<path d="M5 10.5l3.2 3.2L15 6.5"/>',
  close: '<path d="M5 5l10 10M15 5L5 15"/>',
  swap: '<path d="M4 7h11l-3-3M16 13H5l3 3"/>',
  grip: '<path d="M7.5 5v.1M7.5 10v.1M7.5 15v.1M12.5 5v.1M12.5 10v.1M12.5 15v.1" stroke-width="2.4" stroke-linecap="round"/>',
  palette: '<path d="M10 3a7 7 0 1 0 0 14c1.2 0 1.6-.8 1.2-1.6-.5-1 .1-2 1.2-2H14a3 3 0 0 0 3-3A7 7 0 0 0 10 3z"/><circle cx="6.8" cy="9.5" r=".8"/><circle cx="10" cy="6.6" r=".8"/><circle cx="13.2" cy="9" r=".8"/>',
  play: '<path d="M7 4.5v11l9-5.5z"/>',
  phone: '<rect x="6" y="3" width="8" height="14" rx="2"/><path d="M9 14.5h2"/>',
  desktop: '<rect x="3" y="4" width="14" height="9" rx="1.5"/><path d="M7 16.5h6M10 13v3.5"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H16v12H5.5A1.5 1.5 0 0 0 4 16.5zM4 16.5A1.5 1.5 0 0 0 5.5 18H16v-3"/>',
  file: '<path d="M6 3h5l4 4v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 3v4h4"/>',
  info: '<circle cx="10" cy="10" r="7"/><path d="M10 9v4.5M10 6.6v.1"/>',
  bulb: '<path d="M7.5 13.5h5M8 16h4M10 3a4.5 4.5 0 0 0-2.5 8.2c.4.3.5.8.5 1.3h4c0-.5.1-1 .5-1.3A4.5 4.5 0 0 0 10 3z"/>',
  warning: '<path d="M10 3.5l7 12.5H3z"/><path d="M10 8.5v3.5M10 14v.1"/>',
  altro: '<circle cx="4.5" cy="10" r="1.5" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10" r="1.5" fill="currentColor" stroke="none"/>',
  star: '<path d="M10 3l2.1 4.3 4.7.7-3.4 3.3.8 4.7L10 13.7 5.8 16l.8-4.7L3.2 8l4.7-.7z"/>',
  // tipi di blocco (nomi del registro)
  heading: '<path d="M5 4v12M15 4v12M5 10h10"/>',
  text: '<path d="M4 5h12M4 9h12M4 13h8"/>',
  image: '<rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7.5" cy="8.5" r="1.4"/><path d="M3 14l4-3.5 3 2.5 3-3 4 3.5"/>',
  'image-text': '<rect x="3" y="4" width="7" height="12" rx="1.5"/><path d="M13 6h4M13 10h4M13 14h4"/>',
  video: '<rect x="3" y="5" width="14" height="10" rx="2"/><path d="M9 8.2v3.6l3-1.8z"/>',
  callout: '<circle cx="10" cy="10" r="7"/><path d="M10 9v4.5M10 6.6v.1"/>',
  list: '<circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="10" r="1"/><circle cx="4.5" cy="14" r="1"/><path d="M8 6h8M8 10h8M8 14h8"/>',
  tabs: '<rect x="3" y="5" width="6" height="10" rx="1.5"/><rect x="11" y="5" width="6" height="10" rx="1.5"/>',
  accordion: '<rect x="3" y="3.5" width="14" height="4" rx="1.2"/><path d="M3 11h14M3 15h14"/>',
  flashcard: '<rect x="3" y="8" width="11" height="8" rx="1.5"/><path d="M6 8V6.5A1.5 1.5 0 0 1 7.5 5h8A1.5 1.5 0 0 1 17 6.5v6a1.5 1.5 0 0 1-1.5 1.5H14"/>',
  quiz: '<circle cx="10" cy="10" r="7"/><path d="M7 10.2l2.2 2.2L13.2 8"/>',
  divider: '<path d="M3 10h3M8.5 10h3M14 10h3"/>',
};

const ELENCO = Object.keys(ICONE);
export const haIcona = (nome) => Object.hasOwn(ICONE, nome);

export function icona(nome, classe = '') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('class', `i ${classe}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.append(...svgStatico(ICONE[nome] ?? ICONE.file));
  return svg;
}
export { ELENCO as NOMI_ICONE };

// Marchio originale: foglio con un angolo piegato (nessun logo di terzi).
export function marchio() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'marchio-svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(...svgStatico('<path d="M5 3h10l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#1F5A4C"/><path d="M15 3v4a1 1 0 0 0 1 1h4z" fill="#EEE9DF" opacity=".55"/><path d="M8 13h8M8 16.5h5" stroke="#FFFEFB" stroke-width="1.6" stroke-linecap="round" fill="none"/>'));
  return svg;
}
