// Miniature illustrate dei 12 tipi di blocco (stile Atelier, ricolorate con l'unico accento) e due illustrazioni per le "porte".
// Solo markup statico del codice. Le classi .a/.b/.w/.k/.st sono colorate in interfaccia.css.
import { svgStatico } from './dom.js';

const ILL = {
  titolo: '<rect class="a" x="16" y="16" width="62" height="14" rx="7"/><rect class="b" x="16" y="38" width="80" height="6" rx="3"/><rect class="b" x="16" y="50" width="54" height="6" rx="3"/>',
  paragrafo: '<rect class="a" x="16" y="14" width="22" height="6" rx="3"/><rect class="b" x="42" y="14" width="54" height="6" rx="3"/><rect class="b" x="16" y="26" width="80" height="6" rx="3"/><rect class="b" x="16" y="38" width="76" height="6" rx="3"/><rect class="b" x="16" y="50" width="48" height="6" rx="3"/>',
  elenco: [18, 36, 54].map((y) => `<circle class="a" cx="22" cy="${y}" r="5"/><rect class="b" x="34" y="${y - 3}" width="${y === 36 ? 48 : 58}" height="6" rx="3"/>`).join(''),
  avviso: '<rect class="w" x="12" y="12" width="88" height="48" rx="12"/><circle class="a" cx="40" cy="36" r="10"/><rect class="w" x="38.8" y="30" width="2.4" height="9" rx="1.2"/><circle class="w" cx="40" cy="43" r="1.6"/><rect class="b" x="58" y="28" width="32" height="6" rx="3"/><rect class="b" x="58" y="40" width="24" height="6" rx="3"/>',
  immagine: '<rect class="w" x="14" y="10" width="84" height="52" rx="10"/><circle class="a" cx="36" cy="26" r="6"/><path class="b" d="M22 62L40 36l18 26z"/><path class="a" d="M46 62l22-28 22 28z"/>',
  'immagine-testo': '<rect class="w" x="10" y="12" width="46" height="48" rx="10"/><circle class="a" cx="24" cy="26" r="4"/><path class="b" d="M16 60l12-20 12 20z"/><path class="a" d="M32 60l11-17 10 17z"/><rect class="a" x="64" y="16" width="34" height="8" rx="4"/><rect class="b" x="64" y="32" width="38" height="5" rx="2.5"/><rect class="b" x="64" y="43" width="34" height="5" rx="2.5"/><rect class="b" x="64" y="54" width="38" height="5" rx="2.5"/>',
  video: '<rect class="k" x="12" y="8" width="88" height="46" rx="11"/><circle class="w" cx="56" cy="31" r="13"/><path class="a" d="M52 24l12 7-12 7z"/><rect class="a" x="12" y="60" width="52" height="5" rx="2.5"/><rect class="b" x="68" y="60" width="32" height="5" rx="2.5"/>',
  schede: [10, 42, 74].map((x, i) => { const y = i === 1 ? 10 : 16; return `<rect class="w${i === 1 ? ' sel' : ''}" x="${x}" y="${y}" width="28" height="46" rx="8"/><rect class="a" x="${x + 5}" y="${y + 7}" width="18" height="7" rx="3.5"/><rect class="b" x="${x + 5}" y="${y + 20}" width="18" height="4" rx="2"/><rect class="b" x="${x + 5}" y="${y + 29}" width="13" height="4" rx="2"/>`; }).join(''),
  fisarmonica: '<rect class="w" x="12" y="8" width="88" height="30" rx="9"/><rect class="a" x="20" y="14" width="38" height="6" rx="3"/><rect class="b" x="20" y="25" width="62" height="4" rx="2"/><path class="st" d="M84 13l5 4 5-4"/><rect class="w" x="12" y="42" width="88" height="12" rx="6"/><rect class="a" x="20" y="46" width="30" height="4" rx="2"/><rect class="w" x="12" y="58" width="88" height="12" rx="6"/><rect class="a" x="20" y="62" width="40" height="4" rx="2"/>',
  flashcard: '<rect class="b" x="24" y="10" width="68" height="42" rx="10" transform="rotate(-7 58 31)"/><rect class="w sel" x="16" y="18" width="76" height="46" rx="11"/><rect class="a" x="34" y="30" width="40" height="7" rx="3.5"/><rect class="b" x="34" y="43" width="28" height="5" rx="2.5"/><circle class="a" cx="82" cy="54" r="5"/>',
  quiz: '<rect class="a" x="14" y="8" width="62" height="8" rx="4"/>' + [22, 36, 50].map((y, i) => `<rect class="w" x="14" y="${y}" width="84" height="12" rx="6"/><circle class="${i === 1 ? 'a' : 'anello'}" cx="23" cy="${y + 6}" r="3.6"/><rect class="b" x="32" y="${y + 4}" width="${[46, 54, 40][i]}" height="4" rx="2"/>`).join(''),
  separatore: '<rect class="b" x="16" y="12" width="80" height="5" rx="2.5"/><rect class="b" x="16" y="22" width="56" height="5" rx="2.5"/><rect class="b" x="12" y="35" width="36" height="3" rx="1.5"/><rect class="b" x="64" y="35" width="36" height="3" rx="1.5"/><rect class="a" x="51" y="31" width="10" height="10" rx="2" transform="rotate(45 56 36)"/><rect class="b" x="16" y="48" width="80" height="5" rx="2.5"/><rect class="b" x="16" y="58" width="50" height="5" rx="2.5"/>',
  // porte della pagina vuota
  'porta-modello': '<g transform="rotate(-6 50 62)"><rect class="w sel" x="14" y="14" width="60" height="84" rx="9"/><rect class="a" x="22" y="22" width="30" height="6" rx="3"/><rect class="tinta" x="22" y="36" width="44" height="16" rx="4"/><rect class="b" x="22" y="58" width="42" height="4" rx="2"/><rect class="b" x="22" y="66" width="34" height="4" rx="2"/></g><g transform="rotate(5 130 56)"><rect class="w sel" x="98" y="10" width="60" height="84" rx="9"/><rect class="a" x="106" y="18" width="30" height="6" rx="3"/><rect class="b" x="106" y="32" width="44" height="4" rx="2"/><rect class="b" x="106" y="40" width="40" height="4" rx="2"/><rect class="tinta" x="106" y="52" width="44" height="26" rx="4"/></g>',
  'porta-zero': '<rect class="w sel dash" x="40" y="10" width="90" height="92" rx="14"/><rect class="tinta" x="58" y="28" width="54" height="9" rx="4.5"/><rect class="b" x="58" y="44" width="40" height="6" rx="3"/><circle class="a" cx="85" cy="78" r="12"/><path class="piu" d="M85 72v12M79 78h12"/>',
};

// miniatura('quiz') -> <svg> 112x72; illustrazione('porta-zero') -> <svg> 170x112
export function miniatura(tipo) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 112 72'); svg.setAttribute('class', 'ill'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.append(...svgStatico(`<rect class="sfondo" width="112" height="72"/>${ILL[tipo] ?? ''}`));
  return svg;
}
export function illustrazione(nome) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 170 112'); svg.setAttribute('class', 'ill porta-ill'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  svg.append(...svgStatico(ILL[nome]));
  return svg;
}
