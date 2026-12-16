// Genera le schermate statiche. Uso: node _genera.mjs  (scrive i file .html accanto a questo script)
// Serve solo a non ripetere lo sprite delle icone e le miniature in ogni file: l'output e' HTML puro.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = dirname(fileURLToPath(import.meta.url));

/* ---------------- icone proprie (24x24, tratto 1.8) ---------------- */
const ICONS = {
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
  redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  grip:'<g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></g>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  trash:'<path d="M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M10 11v6M14 11v6"/>',
  up:'<path d="M12 19V5M6 11l6-6 6 6"/>',
  down:'<path d="M12 5v14M6 13l6 6 6-6"/>',
  chevr:'<path d="M9 6l6 6-6 6"/>', chevd:'<path d="M6 9l6 6 6-6"/>', chevu:'<path d="M6 15l6-6 6 6"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  panel:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>',
  blocks:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13.5v6M13.5 16.5h6"/>',
  template:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 9h16M10 9v12"/>',
  palette:'<path d="M12 3a9 9 0 100 18c1.5 0 2.2-1.1 1.7-2.3-.5-1.3.3-2.4 1.6-2.4H17a4 4 0 004-4 9 9 0 00-9-9z"/><g fill="currentColor" stroke="none"><circle cx="7.5" cy="11" r="1.4"/><circle cx="10" cy="7" r="1.4"/><circle cx="15" cy="7" r="1.4"/></g>',
  export:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  more:'<g fill="currentColor" stroke="none"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></g>',
  pencil:'<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bold:'<path d="M7 5h6a3.5 3.5 0 010 7H7zM7 12h7a3.5 3.5 0 010 7H7z"/>',
  italic:'<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
  link:'<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  /* glifi dei blocchi */
  titolo:'<path d="M5 6h14M12 6v13M9 19h6"/>',
  paragrafo:'<path d="M4 7h16M4 12h16M4 17h10"/>',
  elenco:'<circle cx="5" cy="7" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="17" r="1.2"/><path d="M10 7h10M10 12h10M10 17h10"/>',
  avviso:'<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.01"/>',
  immagine:'<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.5"/><path d="M4 17l5-4 4 3 3-2 4 3"/>',
  immtesto:'<rect x="3" y="5" width="9" height="14" rx="2.5"/><path d="M15 8h6M15 12h6M15 16h4"/>',
  video:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
  schede:'<rect x="3" y="6" width="5.5" height="12" rx="1.8"/><rect x="9.5" y="4" width="5.5" height="14" rx="1.8"/><rect x="16" y="6" width="5" height="12" rx="1.8"/>',
  fisarmonica:'<rect x="4" y="4" width="16" height="6" rx="2"/><rect x="4" y="12" width="16" height="3.5" rx="1.5"/><rect x="4" y="17.5" width="16" height="3" rx="1.5"/>',
  flashcard:'<rect x="3" y="7" width="14" height="11" rx="2.5"/><path d="M7 4h12a2 2 0 012 2v8"/><path d="M8.5 11.5a2 2 0 113 1.7c-.5.3-.5.6-.5 1M11 16v.01"/>',
  quiz:'<circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><path d="M11 7h9M11 17h9"/><path d="M5 17l.8.8L7.2 16.2"/>',
  separatore:'<path d="M3 12h7M14 12h7"/><rect x="10.5" y="9.5" width="3" height="3" rx=".6" transform="rotate(45 12 11)"/>',
};
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(ICONS).map(([k,v])=>`<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')}</defs></svg>`;
const ic = (n, c='') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

/* ---------------- blocchi: nome, categoria, illustrazione ---------------- */
const CATS = { testo:'Testo', media:'Media', interattivi:'Interattivi', verifica:'Verifica', struttura:'Struttura' };
const BLOCKS = [
  ['titolo','Titolo','testo'],['paragrafo','Paragrafo','testo'],['elenco','Elenco','testo'],['avviso','Avviso','testo'],
  ['immagine','Immagine','media'],['immtesto','Immagine e testo','media'],['video','Video dimostrativo','media'],
  ['schede','Schede','interattivi'],['fisarmonica','Fisarmonica','interattivi'],['flashcard','Flashcard','interattivi'],
  ['quiz','Quiz a risposta singola','verifica'],['separatore','Separatore','struttura'],
];
const ILL = {
  titolo:'<rect class="a" x="16" y="16" width="62" height="14" rx="7"/><rect class="b" x="16" y="38" width="80" height="6" rx="3"/><rect class="b" x="16" y="50" width="54" height="6" rx="3"/>',
  paragrafo:'<rect class="a" x="16" y="14" width="22" height="6" rx="3"/><rect class="b" x="42" y="14" width="54" height="6" rx="3"/><rect class="b" x="16" y="26" width="80" height="6" rx="3"/><rect class="b" x="16" y="38" width="76" height="6" rx="3"/><rect class="b" x="16" y="50" width="48" height="6" rx="3"/>',
  elenco:[18,36,54].map(y=>`<circle class="a" cx="22" cy="${y}" r="5"/><rect class="b" x="34" y="${y-3}" width="${y==36?48:58}" height="6" rx="3"/>`).join(''),
  avviso:'<rect class="w" x="12" y="12" width="88" height="48" rx="12"/><circle class="a" cx="40" cy="36" r="10"/><rect class="w" x="38.8" y="30" width="2.4" height="9" rx="1.2"/><circle class="w" cx="40" cy="43" r="1.6"/><rect class="b" x="58" y="28" width="32" height="6" rx="3"/><rect class="b" x="58" y="40" width="24" height="6" rx="3"/>',
  immagine:'<rect class="w" x="14" y="10" width="84" height="52" rx="10"/><circle class="a" cx="36" cy="26" r="6"/><path class="b" d="M22 62L40 36l18 26z"/><path class="a" d="M46 62l22-28 22 28z"/>',
  immtesto:'<rect class="w" x="10" y="12" width="46" height="48" rx="10"/><circle class="a" cx="24" cy="26" r="4"/><path class="b" d="M16 60l12-20 12 20z"/><path class="a" d="M32 60l11-17 10 17z"/><rect class="a" x="64" y="16" width="34" height="8" rx="4"/><rect class="b" x="64" y="32" width="38" height="5" rx="2.5"/><rect class="b" x="64" y="43" width="34" height="5" rx="2.5"/><rect class="b" x="64" y="54" width="38" height="5" rx="2.5"/>',
  video:'<rect class="k" x="12" y="8" width="88" height="46" rx="11"/><circle class="w" cx="56" cy="31" r="13"/><path class="a" d="M52 24l12 7-12 7z"/><rect class="a" x="12" y="60" width="52" height="5" rx="2.5"/><rect class="b" x="68" y="60" width="32" height="5" rx="2.5"/>',
  schede:[10,42,74].map((x,i)=>`<rect class="w" x="${x}" y="${i==1?10:16}" width="28" height="46" rx="8" ${i==1?'stroke="var(--fill)" stroke-width="2.5"':''}/><rect class="a" x="${x+5}" y="${(i==1?10:16)+7}" width="18" height="7" rx="3.5"/><rect class="b" x="${x+5}" y="${(i==1?10:16)+20}" width="18" height="4" rx="2"/><rect class="b" x="${x+5}" y="${(i==1?10:16)+29}" width="13" height="4" rx="2"/>`).join(''),
  fisarmonica:'<rect class="w" x="12" y="8" width="88" height="30" rx="9"/><rect class="a" x="20" y="14" width="38" height="6" rx="3"/><rect class="b" x="20" y="25" width="62" height="4" rx="2"/><path class="st" d="M84 13l5 4 5-4"/><rect class="w" x="12" y="42" width="88" height="12" rx="6"/><rect class="a" x="20" y="46" width="30" height="4" rx="2"/><rect class="w" x="12" y="58" width="88" height="12" rx="6"/><rect class="a" x="20" y="62" width="40" height="4" rx="2"/>',
  flashcard:'<rect class="b" x="24" y="10" width="68" height="42" rx="10" transform="rotate(-7 58 31)"/><rect class="w" x="16" y="18" width="76" height="46" rx="11" stroke="var(--fill)" stroke-width="2.5"/><text x="54" y="51" text-anchor="middle" font-size="30">?</text><circle class="a" cx="82" cy="54" r="5"/>',
  quiz:'<rect class="a" x="14" y="8" width="62" height="8" rx="4"/>'+[22,36,50].map((y,i)=>`<rect class="w" x="14" y="${y}" width="84" height="12" rx="6"/><circle ${i==1?'class="a"':'fill="none" stroke="var(--fill)" stroke-width="2"'} cx="23" cy="${y+6}" r="3.6"/><rect class="b" x="32" y="${y+4}" width="${[46,54,40][i]}" height="4" rx="2"/>`).join(''),
  separatore:'<rect class="b" x="16" y="12" width="80" height="5" rx="2.5"/><rect class="b" x="16" y="22" width="56" height="5" rx="2.5"/><rect class="b" x="12" y="35" width="36" height="3" rx="1.5"/><rect class="b" x="64" y="35" width="36" height="3" rx="1.5"/><rect class="a" x="51" y="31" width="10" height="10" rx="2" transform="rotate(45 56 36)"/><rect class="b" x="16" y="48" width="80" height="5" rx="2.5"/><rect class="b" x="16" y="58" width="50" height="5" rx="2.5"/>',
};
const ill = id => `<svg class="ill" viewBox="0 0 112 72" aria-hidden="true"><rect class="bg" width="112" height="72"/>${ILL[id]}</svg>`;
const bmap = Object.fromEntries(BLOCKS.map(b=>[b[0],b]));

/* ---------------- illustrazioni proprie ---------------- */
const casco = `<svg viewBox="0 0 280 200" role="img" aria-label="Casco di protezione giallo su sfondo azzurro"><rect width="280" height="200" fill="#CDE7EE"/><circle cx="222" cy="46" r="22" fill="#F6D68A"/><path d="M0 168c40-30 80-34 120-18s90 12 160-24V200H0z" fill="#9FCFDB"/><path d="M0 184c60-22 110-20 160-6s80 4 120-10V200H0z" fill="#1B6F8A"/><path d="M62 128a78 78 0 01156 0z" fill="#F2B21E"/><path d="M62 128a78 78 0 0156-75c-18 16-26 44-24 75z" fill="#F7C94E"/><rect x="126" y="44" width="28" height="84" rx="9" fill="#E09F10"/><rect x="42" y="124" width="196" height="16" rx="8" fill="#D9920B"/><rect x="42" y="124" width="196" height="6" rx="3" fill="#F2B21E"/></svg>`;
const cover = `<svg class="cover" viewBox="0 0 56 56" aria-hidden="true"><rect width="56" height="56" fill="#1B6F8A"/><circle cx="42" cy="15" r="7" fill="#F2B21E"/><path d="M0 44c10-10 20-12 30-6s16 4 26-4v22H0z" fill="#E0F0F5" opacity=".9"/><rect x="10" y="14" width="22" height="5" rx="2.5" fill="#fff"/><rect x="10" y="23" width="15" height="4" rx="2" fill="#fff" opacity=".7"/></svg>`;
const mark = `<svg width="34" height="34" viewBox="0 0 34 34" role="img" aria-label="Atelier"><rect width="34" height="34" rx="10" fill="#BC3F25"/><rect x="8" y="8" width="18" height="5.5" rx="2.75" fill="#fff"/><rect x="8" y="15.5" width="12" height="5.5" rx="2.75" fill="#fff" opacity=".85"/><rect x="8" y="23" width="15" height="4.5" rx="2.25" fill="#fff" opacity=".65"/><circle cx="25.5" cy="18.3" r="3.5" fill="#F2B21E"/></svg>`;
const stack = `<svg width="170" height="112" viewBox="0 0 170 112" aria-hidden="true"><rect x="40" y="10" width="90" height="92" rx="14" fill="#fff" stroke="#E0805F" stroke-width="2" stroke-dasharray="6 6"/><rect x="58" y="28" width="54" height="9" rx="4.5" fill="#E8EBFA"/><rect x="58" y="44" width="40" height="6" rx="3" fill="#F3EAF2"/><circle cx="85" cy="78" r="17" fill="#BC3F25"/><path d="M85 70v16M77 78h16" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/></svg>`;
const sheets = `<svg width="190" height="112" viewBox="0 0 190 112" aria-hidden="true"><g transform="rotate(-6 50 62)"><rect x="14" y="14" width="60" height="84" rx="9" fill="#fff"/><rect x="22" y="22" width="30" height="6" rx="3" fill="#2A1F2B"/><rect x="22" y="36" width="44" height="16" rx="4" fill="#D9F0F2"/><rect x="22" y="58" width="42" height="4" rx="2" fill="#CDBACB"/><rect x="22" y="67" width="34" height="4" rx="2" fill="#CDBACB"/></g><rect x="66" y="8" width="60" height="92" rx="9" fill="#fff" stroke="#E7D9E5"/><rect x="74" y="16" width="30" height="6" rx="3" fill="#2A1F2B"/><rect x="74" y="30" width="44" height="22" rx="4" fill="#0F6F7B"/><path d="M92 36l10 5-10 5z" fill="#fff"/><rect x="74" y="58" width="42" height="4" rx="2" fill="#CDBACB"/><rect x="74" y="67" width="30" height="4" rx="2" fill="#CDBACB"/><g transform="rotate(7 150 62)"><rect x="118" y="14" width="60" height="84" rx="9" fill="#fff"/><rect x="126" y="22" width="30" height="6" rx="3" fill="#2A1F2B"/><circle cx="132" cy="44" r="3.4" fill="#2FA876"/><rect x="140" y="42" width="30" height="4" rx="2" fill="#DCF1E6"/><circle cx="132" cy="56" r="3.4" fill="#2FA876"/><rect x="140" y="54" width="24" height="4" rx="2" fill="#DCF1E6"/><circle cx="132" cy="68" r="3.4" fill="#2FA876"/><rect x="140" y="66" width="28" height="4" rx="2" fill="#DCF1E6"/></g></svg>`;

/* ---------------- struttura comune ---------------- */
const TABS = [['lezioni','Lezioni','layers'],['blocchi','Blocchi','blocks'],['modelli','Modelli','template'],['tema','Tema','palette']];
const page = ({ title, tab, left, center, right, closed=false, lesson='Dispositivi di protezione individuale' }) => `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atelier - ${title}</title><link rel="stylesheet" href="atelier.css"></head>
<body>${sprite}
<div class="app">
<header class="top">
  <div class="brand">${mark}<span>Atelier</span></div>
  <nav class="crumb" aria-label="Posizione"><b>Sicurezza sul lavoro</b>${ic('chevr','sm')}<span>Capitolo 1</span>${ic('chevr','sm')}<span>${lesson}</span></nav>
  <span class="saved">${ic('check','sm')}Salvato</span>
  <div class="sp"></div>
  <button class="ibtn" aria-label="Annulla">${ic('undo')}</button>
  <button class="ibtn" aria-label="Ripeti" disabled>${ic('redo')}</button>
  <button class="btn btn-line">${ic('eye')}Anteprima</button>
  <button class="btn btn-primary">${ic('export')}Esporta SCORM</button>
</header>
<div class="work${closed?' r-closed':''}">
  <aside class="left" aria-label="Libreria">
    <div class="tabs" role="tablist">${TABS.map(([id,l,i])=>`<button class="tab" role="tab" aria-selected="${id===tab}">${ic(i,'lg')}${l}</button>`).join('')}</div>
    ${left}
  </aside>
  <main class="center">${center}</main>
  ${right}
</div></div></body></html>`;

/* pannello proprieta */
const rightRail = `<aside class="right" aria-label="Proprieta"><div class="rail"><button class="ibtn" aria-label="Apri il pannello proprieta">${ic('panel')}</button><span>Proprietà</span></div></aside>`;
const rightPanel = ({ icon, cat, name, sub, body }) => `<aside class="right" aria-label="Proprieta"><div class="rp-head cat-${cat}"><div class="ico">${ic(icon)}</div><div><b>${name}</b><small>${sub}</small></div><div class="sp"></div><button class="ibtn sm" aria-label="Chiudi il pannello proprieta">${ic('panel')}</button></div><div class="rp-body">${body}</div></aside>`;
const sw = on => `<span class="switch${on?' on':''}" role="switch" aria-checked="${!!on}"></span>`;
const rowSw = (l,on) => `<div class="row"><span>${l}</span>${sw(on)}</div>`;
const seg = (opts,sel) => `<div class="seg" role="group">${opts.map((o,i)=>`<button aria-pressed="${i===sel}">${o}</button>`).join('')}</div>`;
const sec = (h,b) => `<section class="sec"><h3>${h}</h3>${b}</section>`;
const transform = items => sec('Cambia tipo, tenendo il contenuto',`<div class="opts">${items.map(i=>`<button class="opt cat-${bmap[i][2]}">${ic(i)}${bmap[i][1]}</button>`).join('')}</div>`);

/* libreria */
const library = ({ active='Tutti', hover, focus=false, value='' }) => `<div class="panel">
  <div class="search">${ic('search')}<input type="search" placeholder="Cerca un blocco (es. quiz)" value="${value}" aria-label="Cerca un blocco"${focus?' class="is-focus"':''}><kbd>/</kbd></div>
  <div class="chips" role="group" aria-label="Categorie">
    <button class="chip" aria-pressed="${active==='Tutti'}">Tutti 12</button>
    ${Object.entries(CATS).map(([k,l])=>`<button class="chip cat-${k}" aria-pressed="${active===l}"><i></i>${l} ${BLOCKS.filter(b=>b[2]===k).length}</button>`).join('')}
  </div>
  <div class="grid3">${BLOCKS.map(([id,name,cat])=>`<button class="tile cat-${cat}${hover===id?' is-hover':''}" draggable="true"><span class="go">${ic('plus','sm')}</span>${ill(id)}<span>${name}</span></button>`).join('')}</div>
</div>`;

/* elementi di pagina */
const slot = (hot=false) => `<div class="slot${hot?' hot':''}"><button aria-label="Aggiungi qui un blocco">${ic('plus','sm')}${hot?'Aggiungi qui':''}</button></div>`;
const bar = ({ id, up=true }) => { const [, name, cat] = bmap[id]; return `<div class="bar cat-${cat}" role="toolbar" aria-label="Barra del blocco"><span class="grip" style="padding:0 2px">${ic('grip')}</span><span class="bar-type">${ic(id,'sm')}${name}</span><span class="vr"></span><button class="ibtn sm" aria-label="Sposta su"${up?'':' disabled'}>${ic('up','sm')}</button><button class="ibtn sm" aria-label="Sposta giu">${ic('down','sm')}</button><button class="ibtn sm" aria-label="Duplica">${ic('copy','sm')}</button><button class="ibtn sm danger" aria-label="Elimina">${ic('trash','sm')}</button></div>`; };
const INTRO = 'I dispositivi di protezione individuale, o DPI, sono le attrezzature che ogni lavoratore indossa per ridurre i rischi che non si possono eliminare in altro modo.';
const lessonHead = (ph=false) => `<span class="kicker">Capitolo 1 · Prime regole</span><h1 class="lesson-title${ph?' ph':''}">${ph?'<span class="caret"></span>Titolo della lezione':'Dispositivi di protezione individuale'}</h1>`;
const paraBlk = (extra='') => `<div class="blk"><p>${INTRO}</p>${extra}</div>`;
const ACC = [
  ['Casco di protezione','Protegge la testa da urti e dalla caduta di oggetti dall\'alto. Va indossato in tutte le aree di cantiere, anche per un lavoro breve.'],
  ['Guanti da lavoro','Proteggono le mani da tagli, abrasioni e sostanze irritanti. Scegli il materiale in base al compito.'],
  ['Scarpe antinfortunistiche','Hanno puntale rinforzato e suola antiscivolo. Controllale prima di ogni turno.'],
  ['Occhiali e visiera','Evitano schegge e schizzi negli occhi durante tagli, saldature e pulizie.'],
];

/* ---------------- 01 pagina vuota ---------------- */
const lessonsPanel = `<div class="panel">
  <div class="course">${cover}<div style="min-width:0"><b>Sicurezza sul lavoro</b><span class="muted">Nuovo corso · 1 lezione</span></div><div class="sp"></div><button class="ibtn sm" aria-label="Altre azioni sul corso">${ic('more')}</button></div>
  <div class="chap">${ic('chevd','sm')}<span>Capitolo 1 · Prime regole</span><div class="sp"></div><button class="ibtn sm" aria-label="Rinomina il capitolo">${ic('pencil','sm')}</button></div>
  <div class="les sel"><span class="grip">${ic('grip','sm')}</span><span class="no">1</span><span>Senza titolo</span><div class="acts"><button class="ibtn sm" aria-label="Rinomina">${ic('pencil','sm')}</button><button class="ibtn sm" aria-label="Duplica">${ic('copy','sm')}</button><button class="ibtn sm danger" aria-label="Elimina">${ic('trash','sm')}</button></div></div>
  <button class="addrow">${ic('plus','sm')}Nuova lezione</button>
  <button class="addrow">${ic('plus','sm')}Nuovo capitolo</button>
  <div class="steps"><button class="ibtn sm" aria-label="Nascondi">${ic('close','sm')}</button><h3>Per cominciare</h3><ul>
    <li class="done"><span class="dot">${ic('check','sm')}</span>Dai un nome al corso</li>
    <li class="done"><span class="dot">${ic('check','sm')}</span>Crea la prima lezione</li>
    <li><span class="dot"></span>Aggiungi il primo blocco</li></ul></div>
</div>`;
const s1 = page({ title:'Pagina vuota', tab:'lezioni', lesson:'Senza titolo', closed:true, left:lessonsPanel,
  right:rightRail, center:`<div class="sheet">${lessonHead(true)}
  <p class="empty-hint">${ic('info','sm')}Una lezione si costruisce a blocchi. Come vuoi cominciare?</p>
  <div class="cards2">
    <section class="choice"><div class="art">${sheets}</div><div><h2>Parti da un modello</h2><p>Cinque lezioni già impostate: introduzione, teoria, video, caso pratico e verifica. Cambi tutto quello che vuoi.</p></div><div class="quick" aria-label="Modelli disponibili"><span class="chip cat-struttura"><i></i>Introduzione</span><span class="chip cat-testo"><i></i>Lezione teorica</span><span class="chip cat-media"><i></i>Lezione con video</span><span class="chip cat-interattivi"><i></i>Caso pratico</span><span class="chip cat-verifica"><i></i>Verifica finale</span></div><button class="btn btn-line">${ic('template')}Sfoglia i modelli</button></section>
    <section class="choice main"><div class="art">${stack}</div><div><h2>Parti da zero</h2><p>Una pagina bianca. Aggiungi i blocchi uno alla volta, nell'ordine che preferisci.</p></div>
      <button class="btn btn-primary btn-lg">${ic('plus')}Aggiungi il primo blocco</button>
      <div class="quick" aria-label="Oppure inizia con">${['titolo','paragrafo','immagine','quiz'].map(i=>`<button class="chip cat-${bmap[i][2]}">${ic(i)}${bmap[i][1].replace(' a risposta singola','')}</button>`).join('')}</div>
      <p class="empty-hint" style="margin:0"><span>Scrivi <kbd>/</kbd> sulla pagina per cercare un blocco.</span></p></section>
  </div></div>` });

/* ---------------- 02 libreria aperta ---------------- */
const s2 = page({ title:'Libreria dei blocchi', tab:'blocchi', closed:true,
  left:library({ active:'Tutti', hover:'fisarmonica', focus:true }), right:rightRail,
  center:`<div class="sheet">${lessonHead()}
    ${paraBlk()}
    ${slot(true)}
    <div class="ghost">${ic('plus')}Il nuovo blocco apparirà qui, dopo il paragrafo</div>
    ${slot()}
  </div>` });

/* ---------------- 03 modifica quiz ---------------- */
const QA = [['Soltanto quando il capocantiere è presente',false],['Dove cadono oggetti dall\'alto',true],['Solo nelle giornate di pioggia',false]];
const ans = (t,ok,i) => `<div class="ans${ok?' ok':''}"><span class="grip">${ic('grip')}</span><button class="rad" role="radio" aria-checked="${ok}" aria-label="Risposta corretta">${ok?ic('check','sm'):''}</button><input value="${t}" aria-label="Risposta ${i+1}">${ok?`<span class="badge">Corretta</span>`:''}<span class="rowacts"><button class="ibtn sm" aria-label="Sposta su"${i==0?' disabled':''}>${ic('up','sm')}</button><button class="ibtn sm" aria-label="Sposta giu">${ic('down','sm')}</button><button class="ibtn sm danger" aria-label="Elimina la risposta">${ic('trash','sm')}</button></span></div>`;
const s3 = page({ title:'Modifica di un quiz', tab:'blocchi', left:library({ active:'Tutti' }),
  center:`<div class="sheet">${lessonHead()}
    <div class="blk"><h2>Verifica rapida</h2></div>
    ${slot()}
    <div class="blk sel cat-verifica">${bar({ id:'quiz' })}
      <div class="editor">
        <div class="lab">Domanda</div>
        <div class="q is-focus" contenteditable="true" role="textbox" aria-label="Domanda">Quando devi indossare il casco di protezione?</div>
        <div class="lab">Risposte · tocca il cerchio per indicare quella giusta</div>
        ${QA.map((a,i)=>ans(a[0],a[1],i)).join('')}
        <button class="addbtn cat-verifica">${ic('plus')}Aggiungi una risposta</button>
      </div></div>
    ${slot()}
  </div>`,
  right:rightPanel({ icon:'quiz', cat:'verifica', name:'Quiz a risposta singola', sub:'Proprietà del blocco', body:
    sec('Risposte',rowSw('Mescola l\'ordine delle risposte',false)+rowSw('Mostra subito se è giusto',true))
    +sec('Tentativi',seg(['1','2','Illimitati'],0))
    +sec('Messaggio se la risposta è giusta','<textarea rows="3" aria-label="Messaggio se giusta">Esatto! In cantiere il casco serve ovunque possa cadere qualcosa.</textarea>')
    +sec('Messaggio se la risposta è sbagliata','<textarea rows="3" aria-label="Messaggio se sbagliata">Non proprio. Riprova: pensa a cosa può cadere dall\'alto.</textarea>') }) });

/* ---------------- 04 modifica fisarmonica ---------------- */
const accItem = (t,body,i,open) => `<div class="accitem${open?' sel':''}"><div class="acchead"><span class="grip">${ic('grip')}</span><button class="ibtn sm" aria-label="${open?'Chiudi':'Apri'} la voce">${ic(open?'chevd':'chevr','sm')}</button><input value="${t}" aria-label="Titolo della voce ${i+1}"><span class="rowacts"><button class="ibtn sm" aria-label="Sposta su"${i==0?' disabled':''}>${ic('up','sm')}</button><button class="ibtn sm" aria-label="Sposta giu">${ic('down','sm')}</button><button class="ibtn sm" aria-label="Duplica la voce">${ic('copy','sm')}</button><button class="ibtn sm danger" aria-label="Elimina la voce">${ic('trash','sm')}</button></span></div>${open?`<div class="accbody"><label for="t${i}">Testo della voce</label><textarea id="t${i}" rows="3" class="is-focus">${body}</textarea></div>`:''}</div>`;
const s4 = page({ title:'Modifica di una fisarmonica', tab:'blocchi', left:library({ active:'Tutti' }),
  center:`<div class="sheet">${lessonHead()}
    <div class="blk"><h2>Quali DPI esistono?</h2></div>
    ${slot()}
    <div class="blk sel cat-interattivi">${bar({ id:'fisarmonica' })}
      <div class="editor">
        <div class="lab">Voci · ${ACC.length}</div>
        ${ACC.map((a,i)=>accItem(a[0],a[1],i,i===0)).join('')}
        <button class="addbtn cat-interattivi">${ic('plus')}Aggiungi una voce</button>
      </div></div>
    ${slot()}
  </div>`,
  right:rightPanel({ icon:'fisarmonica', cat:'interattivi', name:'Fisarmonica', sub:'Proprietà del blocco', body:
    sec('Comportamento',rowSw('Una sola voce aperta alla volta',true)+rowSw('Prima voce già aperta',true)+rowSw('Numera le voci',false))
    +sec('Aspetto',seg(['Con bordo','A righe','Piatta'],0))
    +transform(['schede','elenco']) }) });

/* ---------------- 05 pagina con contenuto ---------------- */
const s5 = page({ title:'Pagina con contenuto', tab:'blocchi', left:library({ active:'Tutti' }),
  center:`<div class="sheet">${lessonHead()}
    ${paraBlk()}
    ${slot()}
    <div class="blk sel cat-media">${bar({ id:'immtesto' })}
      <div class="imgtext">${casco}<div><h2>Il casco</h2><p>Protegge la testa da urti e cadute di materiali. Controlla che non sia incrinato prima di indossarlo.</p></div></div></div>
    ${slot()}
    <div class="blk"><div class="note"><span class="ico">${ic('info')}</span><div><p><b>Da ricordare</b>Un DPI danneggiato non protegge. Sostituiscilo subito e segnalalo al responsabile.</p></div></div></div>
    ${slot()}
    <div class="blk"><h2>Quali DPI esistono?</h2></div>
    <div class="blk">${ACC.slice(1).map(a=>`<div class="accrow"><span>${a[0]}</span>${ic('chevd')}</div>`).join('')}</div>
  </div>`,
  right:rightPanel({ icon:'immtesto', cat:'media', name:'Immagine e testo', sub:'Proprietà del blocco', body:
    sec('Posizione dell\'immagine',seg(['A sinistra','A destra'],0))
    +sec('Forma dell\'immagine',seg(['1:1','4:3','16:9'],1))
    +sec('Descrizione per chi non vede l\'immagine','<input value="Casco di protezione giallo" aria-label="Testo alternativo">')
    +sec('Aspetto',rowSw('Angoli come il tema',true))
    +transform(['immagine','paragrafo']) }) });

/* ---------------- 06 galleria modelli ---------------- */
const MODELS = [
  ['Introduzione','Apre il corso: obiettivi, cosa imparerai e un primo sguardo d\'insieme.',['titolo','paragrafo','immagine','elenco','avviso'],'5 min'],
  ['Lezione teorica','Spiega un concetto passo dopo passo con approfondimenti a scomparsa.',['titolo','paragrafo','immtesto','fisarmonica','avviso','separatore'],'10 min'],
  ['Lezione con video','Un video dimostrativo, i punti chiave e un ripasso con le flashcard.',['titolo','video','paragrafo','elenco','flashcard','quiz'],'8 min'],
  ['Caso pratico','Una situazione reale da esplorare con schede e una domanda finale.',['titolo','immtesto','schede','avviso','quiz'],'12 min'],
  ['Verifica finale','Tre domande a risposta singola per controllare cosa è rimasto.',['titolo','paragrafo','quiz','separatore','quiz','quiz'],'6 min'],
];
const MINI = { titolo:'<div class="mp-h"></div>', paragrafo:'<div class="mp-p"></div>', immagine:'<div class="mp-img"></div>', immtesto:'<div class="mp-img"></div><div class="mp-p" style="height:10px"></div>', video:'<div class="mp-vid"></div>', elenco:'<div class="mp-list"></div>', avviso:'<div class="mp-note"></div>', fisarmonica:'<div class="mp-acc"></div>', schede:'<div class="mp-cards"><i></i><i></i><i></i></div>', flashcard:'<div class="mp-flash"></div>', quiz:'<div class="mp-quiz"></div>', separatore:'<div class="mp-sep"></div>' };
const mini = bl => `<div class="mini">${bl.map(b=>MINI[b]).join('')}</div>`;
const tcard = ([n,d,bl,t],sel,tint) => `<button class="tcard${sel?' sel':''}"><span class="thumb" style="background:${tint}">${mini(bl)}</span><span><h2>${n}</h2><p>${d}</p><span class="meta"><span class="pill">${ic('blocks')}${bl.length} blocchi</span><span class="pill">${ic('clock')}${t}</span></span></span></button>`;
const TINTS = ['var(--struttura-tint)','var(--testo-tint)','var(--media-tint)','var(--interattivi-tint)','var(--verifica-tint)'];
const selM = MODELS[2];
const s6 = page({ title:'Galleria dei modelli', tab:'modelli',
  left:`<div class="panel"><h2 style="margin:4px 0 12px">Modelli di lezione</h2>
    <div class="chips" role="group" aria-label="Filtra"><button class="chip" aria-pressed="true">Tutti 5</button><button class="chip cat-struttura"><i></i>Apertura 1</button><button class="chip cat-testo"><i></i>Contenuto 2</button><button class="chip cat-verifica"><i></i>Verifica 2</button></div>
    <div class="group"><h3>Dove lo metto?</h3>${seg(['In questa lezione','In una nuova'],0)}</div>
    <p class="hint">${ic('info')}<span>Il modello aggiunge blocchi già scritti con testi di esempio. Li puoi cambiare, spostare o togliere.</span></p>
  </div>`,
  center:`<div class="gal"><div class="gal-head"><div><h1>Parti da una lezione già pronta</h1><p class="muted">Scegli un modello per vederne l'anteprima.</p></div></div>
    <div class="gal-grid">${MODELS.map((m,i)=>tcard(m,m===selM,TINTS[i])).join('')}
      <button class="tcard blank"><span class="thumb"><span class="mini" style="height:100%;align-items:center;justify-content:center;box-shadow:none;background:transparent;border:2px dashed var(--sand-300)">${ic('plus','lg')}</span></span><span><h2>Pagina vuota</h2><p>Nessun blocco: costruisci tutto da solo.</p></span></button>
    </div></div>`,
  right:`<aside class="right" aria-label="Anteprima del modello"><div class="rp-head"><div><b>Lezione con video</b><small>Anteprima del modello</small></div><div class="sp"></div><button class="ibtn sm" aria-label="Chiudi il pannello">${ic('panel')}</button></div>
    <div class="prev rp-body"><div class="frame">${mini(selM[2]).replace('class="mini"','class="mini" style="min-height:330px"')}</div>
      <ul class="blist">${selM[2].map(b=>`<li class="cat-${bmap[b][2]}"><i>${ic(b)}</i>${bmap[b][1]}</li>`).join('')}</ul>
      <button class="btn btn-primary btn-lg">${ic('check')}Usa questo modello</button></div></aside>` });

/* ---------------- 07 tema ---------------- */
const THEMES = [['Mare','#1B6F8A','#0F4A5E','#E0F0F5',true],['Bosco','#2F7D4F','#1B5233','#DDF0E4'],['Prugna','#7A3E8E','#512463','#EEE0F3'],['Corallo','#C2492F','#8E3019','#FBE3DA'],['Ocra','#9A6A00','#6B4800','#F8EACB'],['Grafite','#3D4A5C','#252E3A','#E3E8EE']];
const s7 = page({ title:'Tema globale', tab:'tema', closed:true, right:rightRail,
  left:`<div class="panel"><h2 style="margin:4px 0 4px">Tema del corso</h2><p class="muted" style="margin-bottom:14px">Vale per tutte le lezioni. I blocchi lo seguono da soli.</p>
    <div class="group" style="margin-top:0"><h3>Colori</h3><div class="sw3">${THEMES.map(t=>`<button class="sw" aria-pressed="${!!t[4]}">${t[4]?`<span class="tick">${ic('check','sm')}</span>`:''}<span class="chipsrow"><i style="background:${t[1]}"></i><i style="background:${t[2]}"></i><i style="background:${t[3]}"></i></span>${t[0]}</button>`).join('')}</div></div>
    <div class="group"><h3>Carattere</h3><div class="grid3">
      <button class="sw" aria-pressed="true"><span class="tick">${ic('check','sm')}</span><span class="big">Aa</span>Calda</button>
      <button class="sw"><span class="big" style="font-family:Georgia,'Times New Roman',serif">Aa</span>Classica</button>
      <button class="sw"><span class="big" style="font-family:'Helvetica Neue',Arial,sans-serif;font-weight:500">Aa</span>Neutra</button></div></div>
    <div class="group"><h3>Angoli</h3><div class="grid3">
      <button class="sw"><span class="shape" style="border-radius:3px"></span>Netti</button>
      <button class="sw" aria-pressed="true"><span class="tick">${ic('check','sm')}</span><span class="shape" style="border-radius:12px"></span>Morbidi</button>
      <button class="sw"><span class="shape" style="border-radius:22px"></span>Tondi</button></div></div>
    <div class="group"><h3>Spaziatura</h3><div class="grid3">
      <button class="sw"><span class="gaps" style="gap:2px"><i></i><i></i><i></i><i></i></span>Compatta</button>
      <button class="sw" aria-pressed="true"><span class="tick">${ic('check','sm')}</span><span class="gaps" style="gap:5px"><i></i><i></i><i></i></span>Comoda</button>
      <button class="sw"><span class="gaps" style="gap:9px"><i></i><i></i></span>Ampia</button></div></div>
  </div>`,
  center:s5.match(/<main class="center">([\s\S]*?)<\/main>/)[1].replace(' sel cat-media"','" ').replace(/<div class="bar[\s\S]*?<\/div>(?=\s*<div class="imgtext")/,'') });

const out = { '01-pagina-vuota.html':s1,'02-libreria-blocchi.html':s2,'03-modifica-quiz.html':s3,'04-modifica-fisarmonica.html':s4,'05-pagina-con-contenuto.html':s5,'06-galleria-modelli.html':s6,'07-tema.html':s7 };
for (const [f,h] of Object.entries(out)) writeFileSync(join(OUT,f),h);
console.log('scritti', Object.keys(out).length, 'file');
