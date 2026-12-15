// Contrasti WCAG 2.x calcolati dalle computed style (1.4.3 testo, 1.4.11 componenti): funzione eseguita nella pagina.
export const CONTRASTI = (radiceSel = 'body') => `(() => {
  const radice = document.querySelector(${JSON.stringify(radiceSel)}) || document.body;
  const parse = (c) => { const m = c && c.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const rap = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const sopra = (f, s) => ({ r: f.r * f.a + s.r * (1 - f.a), g: f.g * f.a + s.g * (1 - f.a), b: f.b * f.a + s.b * (1 - f.a), a: 1 });
  const hex = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const sfondo = (e) => { const catena = []; for (let x = e; x; x = x.parentElement) catena.push(x); catena.reverse(); let acc = { r: 255, g: 255, b: 255, a: 1 }; let immagine = false;
    for (const x of catena) { const s = getComputedStyle(x); const c = parse(s.backgroundColor); if (c && c.a > 0) acc = sopra(c, acc); if (s.backgroundImage !== 'none' && !s.backgroundImage.startsWith('url(')) immagine = true; } return { c: acc, immagine }; };
  const opacita = (e) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= parseFloat(getComputedStyle(x).opacity); return o; };
  const descr = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  const out = { testo: [], testoTot: 0, controlli: [], controlliTot: 0, stati: [] };
  const viste = new Set();
  const provaTesto = (e, fgStr, pseudo, campione) => {
    const s = getComputedStyle(e, pseudo || null); const px = parseFloat(s.fontSize); const peso = parseInt(s.fontWeight, 10);
    const grande = px >= 24 || (px >= 18.66 && peso >= 700); const minimo = grande ? 3 : 4.5;
    const bg = sfondo(e); let fg = parse(fgStr); if (!fg) return; const o = opacita(e); fg = { ...fg, a: fg.a * o }; const fgc = sopra(fg, bg.c);
    const r = rap(fgc, bg.c); out.testoTot++;
    const chiave = hex(fgc) + '|' + hex(bg.c) + '|' + (grande ? 'G' : 'n');
    if (r < minimo && !viste.has(chiave + (pseudo || ''))) { viste.add(chiave + (pseudo || '')); out.testo.push({ el: descr(e) + (pseudo || ''), testo: campione.slice(0, 40), fg: hex(fgc), bg: hex(bg.c), r: +r.toFixed(2), minimo, px, peso, disabilitato: e.matches('[aria-disabled=true],:disabled,.inattivo') || !!e.closest('[aria-disabled=true],.inattivo'), immagine: bg.immagine }); }
  };
  const w = document.createTreeWalker(radice, NodeFilter.SHOW_ELEMENT);
  const els = []; for (let n = w.currentNode; n; n = w.nextNode()) els.push(n);
  for (const e of els) {
    if (!e.checkVisibility({ checkVisibilityCSS: true, visibilityProperty: true })) continue;
    if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue;
    const proprio = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    const s = getComputedStyle(e);
    if (proprio && !e.matches('script,style')) provaTesto(e, s.color, null, [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(' '));
    if (e.hasAttribute('data-vuoto')) provaTesto(e, getComputedStyle(e, '::before').color, '::before', e.getAttribute('data-segnaposto') || '');
    if (e.matches('input,textarea') && e.placeholder) { const ps = getComputedStyle(e, '::placeholder'); const sv = e.style.color; provaTesto(e, ps.color, null, 'placeholder: ' + e.placeholder); }
    // componenti: bordo o riempimento che definisce il controllo (1.4.11). Solo campi (input/select/textarea/contenteditable) e pulsanti con bordo o riempimento.
    const eCampo = e.matches('input:not([type=color]):not([type=range]),select,textarea,[contenteditable=true]');
    const eBtn = e.matches('button,[role=button],[role=radio],[role=tab],[role=switch]');
    if (eCampo || eBtn) {
      const genitore = e.parentElement; const bgG = sfondo(genitore).c; const bgE = sfondo(e).c;
      const bordi = ['Top', 'Right', 'Bottom', 'Left'].map((l) => ({ w: parseFloat(s['border' + l + 'Width']), st: s['border' + l + 'Style'], c: parse(s['border' + l + 'Color']) })).filter((b) => b.w >= 1 && b.st !== 'none' && b.c && b.c.a > 0);
      const rBordo = bordi.length ? Math.max(...bordi.map((b) => rap(sopra(b.c, bgG), bgG))) : 0;
      const rFondo = rap(bgE, bgG);
      const rIcona = (() => { const fg = sopra(parse(s.color), bgE); return rap(fg, bgE); })();
      out.controlliTot++;
      const identifica = Math.max(rBordo, rFondo);
      if (eCampo && identifica < 3 && !(e.matches('[contenteditable]') && !bordi.length)) out.controlli.push({ el: descr(e), tipo: 'campo', bordo: +rBordo.toFixed(2), riempimento: +rFondo.toFixed(2), nota: e.getAttribute('aria-label') || '' });
      if (eCampo && e.matches('[contenteditable]') && !bordi.length && rFondo < 3) out.controlli.push({ el: descr(e), tipo: 'campo-nella-pagina (senza bordo a riposo)', bordo: 0, riempimento: +rFondo.toFixed(2), nota: e.getAttribute('aria-label') || '' });
      if (eBtn && e.querySelector('svg') && !e.textContent.trim()) { if (rIcona < 3) out.controlli.push({ el: descr(e), tipo: 'icona', rapporto: +rIcona.toFixed(2), nota: e.getAttribute('aria-label') || '' }); }
    }
  }
  return out;
})()`;
export const riassunto = (r) => ({ testoControllati: r.testoTot, testoSottoSoglia: r.testo, controlli: r.controlliTot, controlliSottoSoglia: r.controlli });
