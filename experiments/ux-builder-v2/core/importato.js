// Corso importato (Course JSON di SCORMCraft): vista a lezioni e pagine, e modifiche puntuali per id.
// Il Course JSON resta la fonte: la vista si ricalcola e non si salva (experiments/builder-import/DISEGNO.md).
// Funzioni pure, usate dal builder e da experiments/builder-import/strumenti/vista.mjs.
//
// shortcut: riconosce le forme dell'importatore Rise di oggi (crates/scorm/src/model.rs) e quelle di
// experiments/builder-import/ponte/operazioni.py; il resto è "sconosciuto" e resta in sola lettura.
// La struttura (inserisci, sposta, elimina...) la cambia solo il ponte.

const BODY_Y = 160; // crates/scorm/src/model.rs: sopra questa y c'è il titolo della slide

const figli = (b) => b.children ?? b.innerBlocks ?? [];
export const tutti = (bs) => bs.flatMap((b) => [b, ...tutti(figli(b))]);
const ENTITA = { lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' };
export const solo = (html) => html.replace(/<[^>]+>/g, '').replace(/&(lt|gt|quot|#39|amp);/g, (_, e) => ENTITA[e]);
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Il contenuto di un paragrafo (senza il <p>) -> frammenti del builder ({t, g, c, link}, core/testo-ricco.js),
// o null se il builder non sa rappresentarlo: solo <strong>, <em>, <br>, <a href="https:|mailto:">.
function daInline(interno) {
  const out = [];
  let g = false, c = false, link;
  for (const tok of interno.split(/(<[^>]+>)/)) {
    if (tok === '') continue;
    if (tok === '<strong>' && !g) g = true;
    else if (tok === '</strong>' && g) g = false;
    else if (tok === '<em>' && !c) c = true;
    else if (tok === '</em>' && c) c = false;
    else if (/^<a href="(https:\/\/|mailto:)[^"<>\s]+">$/.test(tok) && !link) link = solo(tok.slice(9, -2));
    else if (tok === '</a>' && link) link = undefined;
    else if (tok !== '<br>' && tok.startsWith('<')) return null;
    else out.push({ t: tok === '<br>' ? '\n' : solo(tok), ...(g && { g }), ...(c && { c }), ...(link && { link }) });
  }
  return g || c || link ? null : out;
}
export function daHtml(html) {
  const m = /^<p>(.*)<\/p>$/s.exec(html);
  return m && !m[1].includes('</p>') ? daInline(m[1]) : null;
}
const aInline = (fr) => fr.map((f) => {
  let s = esc(f.t).replace(/\n/g, '<br>');
  if (f.c) s = `<em>${s}</em>`;
  if (f.g) s = `<strong>${s}</strong>`;
  return f.link ? `<a href="${f.link.replace(/&/g, '&amp;').replace(/"/g, '%22')}">${s}</a>` : s;
}).join('');
export const aHtml = (fr) => `<p>${aInline(fr)}</p>`;

// <b>, <i> e <br/> dicono la stessa cosa di <strong>, <em> e <br>.
const uniforma = (h) => h.replace(/<(\/?)b>/g, '<$1strong>').replace(/<(\/?)i>/g, '<$1em>').replace(/<br\s*\/>/g, '<br>');
// Ciò che il builder non sa conservare in quel pezzo (nomi per chi forma); vuoto = si modifica senza perdere nulla.
function perdite(interno) {
  const h = uniforma(interno);
  if (daInline(h)) return [];
  const out = new Set();
  for (const [t, tag] of h.matchAll(/<\/?([a-z0-9]+)[^>]*>/gi)) {
    if (/^<\/?(strong|em)>$|^<br>$|^<a href="(https:\/\/|mailto:)[^"<>\s]+">$|^<\/a>$/.test(t)) continue;
    out.add({ u: 'la sottolineatura', s: 'il barrato', sub: 'apici e pedici', sup: 'apici e pedici', a: 'il collegamento', span: 'colori e stili', font: 'colori e stili', img: 'un\'immagine nel testo' }[tag.toLowerCase()] ?? 'parte della formattazione');
  }
  return [...out].length ? [...out] : ['parte della formattazione'];
}
// Frammenti anche dove qualcosa si perde: restano testo, grassetto, corsivo e collegamenti sicuri.
function senzaPerdere(interno) {
  const h = uniforma(interno).replace(/<(?!\/?(strong|em|a)\b|br>)[^>]*>/g, '');
  return daInline(h) ?? [{ t: solo(h) }];
}

const BLOCCHI_HTML = /(<\/?(?:p|li|ul|ol|table|caption|colgroup|col|thead|tbody|tfoot|tr|td|th|h[1-6]|div|blockquote|figure|pre)\b[^>]*>)/i;
export const dividi = (html) => html.split(BLOCCHI_HTML); // posizioni pari: testo; dispari: tag di blocco. join('') = html
// I pezzi di testo di un blocco (paragrafi, voci di elenco, celle): ciascuno si modifica da solo, il resto non si tocca.
// frammenti = null: modificandolo si perde `perde`, e il builder lo chiede prima.
export function parti(html) {
  const tok = dividi(html), aperti = [], out = [];
  tok.forEach((t, k) => {
    if (k % 2) { if (t.startsWith('</')) aperti.pop(); else if (!/^<col\b/i.test(t)) aperti.push(/^<([a-z0-9]+)/i.exec(t)[1].toLowerCase()); return; }
    const vuoto = t.trim() === '' && !(tok.length === 1 || (/^<(p|li|td|th|h\d)\b/i.test(tok[k - 1] ?? '') && /^<\/(p|li|td|th|h\d)>/i.test(tok[k + 1] ?? '')));
    if (vuoto) return;
    const tipo = aperti.includes('li') ? 'voce' : aperti.some((a) => a === 'td' || a === 'th') ? 'cella' : aperti.some((a) => /^h\d$/.test(a)) ? 'titolo' : 'paragrafo';
    const perde = perdite(t), semplici = senzaPerdere(t);
    out.push({ k, tipo, html: t, perde, semplici, frammenti: perde.length ? null : semplici });
  });
  return out;
}
const uguali = (a, b) => JSON.stringify(aInline(a)) === JSON.stringify(aInline(b));
// L'HTML con il pezzo `k` riscritto. Se torna com'era in `originale`, torna la stringa di partenza, byte per byte.
export function scriviPezzo(html, k, fr, originale) {
  const tok = dividi(html), prima = originale === undefined ? null : dividi(originale);
  tok[k] = prima?.length === tok.length && uguali(senzaPerdere(prima[k]), fr) ? prima[k] : aInline(fr);
  return tok.join('');
}
// Voci di un elenco: una nuova sotto quella del pezzo `k`, o via quella del pezzo `k` (null se non si può).
export function aggiungiVoce(html, k) {
  const tok = dividi(html), j = tok.findIndex((t, i) => i > k && /^<\/li>/i.test(t));
  return j < 0 ? null : `${tok.slice(0, j + 1).join('')}<li><p></p></li>${tok.slice(j + 1).join('')}`;
}
export function togliVoce(html, k) {
  const tok = dividi(html);
  const da = tok.findLastIndex((t, i) => i < k && /^<li\b/i.test(t)), a = tok.findIndex((t, i) => i > k && /^<\/li>/i.test(t));
  if (da < 0 || a < 0 || tok.slice(da + 1, a).some((t) => /^<(ul|ol)\b/i.test(t)) || tok.filter((t) => /^<li\b/i.test(t)).length < 2) return null;
  tok.splice(da, a - da + 1);
  return tok.join('');
}
// Sposta di un posto la voce che contiene il pezzo `k`, fra le voci dello stesso elenco. null se non si può.
export function spostaVoce(html, k, verso) {
  const tok = dividi(html), voci = [], aperte = []; // [da, a, profondità] di ogni <li>
  tok.forEach((t, i) => {
    if (/^<li\b/i.test(t)) aperte.push(i);
    else if (/^<\/li>/i.test(t) && aperte.length) voci.push([aperte.pop(), i, aperte.length]);
  });
  const mia = voci.filter(([da, a]) => da < k && k < a).sort((x, y) => y[2] - x[2])[0];
  if (!mia) return null;
  const accanto = (a, da) => a < da && tok.slice(a + 1, da).join('').trim() === ''; // niente in mezzo: stesso elenco
  const vicina = voci.find(([da, a, p]) => p === mia[2] && (verso === 'su' ? accanto(a, mia[0]) : accanto(mia[1], da)));
  if (!vicina) return null;
  const [primo, secondo] = [mia, vicina].sort((x, y) => x[0] - y[0]);
  return [...tok.slice(0, primo[0]), ...tok.slice(secondo[0], secondo[1] + 1), ...tok.slice(primo[0], primo[1] + 1), ...tok.slice(secondo[1] + 1)].join('');
}
// Il testo leggibile di un pezzo di HTML (elenchi: una riga per voce).
export const leggibile = (html) => solo(html.replace(/<li>/g, '• ').replace(/<\/(li|p)>|<br\s*\/?>/g, '\n')).trim();

const primo = (locale) => Object.keys(locale)[0];

const eTitolo = (b) => (b.style?.fontSize ?? (b.position.y < BODY_Y ? 40 : 0)) >= 32;

function testo(b) {
  const lingua = primo(b.content), html = b.content[lingua];
  return { tipo: /<(ul|ol)\b/.test(html) ? 'elenco' : eTitolo(b) ? 'titolo' : 'testo', id: b.id, campo: `content/${lingua}`, parti: parti(html) };
}

const servizio = (b, verso) => b.a11y?.role === 'tablist' || (b.type === 'button' && b.action?.type !== 'openUrl' && !verso?.has(b.id));
// I pulsanti che portano a un'altra pagina: con l'azione, o (navigazione ristretta) con una regola al clic.
// id pulsante -> { pagina, seAperta } (seAperta: porta lì solo se quella lezione è già stata raggiunta).
function destinazioni(s) {
  const out = new Map(tutti(s.blocks ?? []).filter((b) => b.type === 'button' && b.action?.type === 'goToSlide').map((b) => [b.id, { pagina: b.action.target }]));
  for (const t of s.triggers ?? []) {
    const a = t.event.type === 'click' && t.actions.find((x) => x.type === 'goToSlide');
    if (a) out.set(t.event.targetId, { pagina: a.slideId, seAperta: Boolean(t.conditions?.length) });
  }
  return out;
}

function oggetto(b, verso) {
  if (b.type === 'text') return testo(b);
  if (b.type === 'button' && verso?.has(b.id)) return { tipo: 'collegamento', id: b.id, campo: `label/${primo(b.label)}`, verso: verso.get(b.id) };
  if (b.type === 'image') return { tipo: 'immagine', id: b.id, src: b.src, file: 'src', ...(b.alt && { campo: `alt/${primo(b.alt)}` }) };
  if (b.type === 'video') return { tipo: 'video', id: b.id, src: b.src, file: 'src', ...(b.captions && { sottotitoli: Object.keys(b.captions) }) };
  if (b.type === 'shape') return { tipo: 'separatore', id: b.id };
  if (b.type === 'button' && b.action?.type === 'openUrl' && String(b.action.target).startsWith('media/'))
    return { tipo: 'allegato', id: b.id, src: b.action.target, file: 'action/target', campo: `label/${primo(b.label)}` };
  if (b.type === 'container' || b.type === 'scroll-panel') {
    const interni = (b.children ?? b.innerBlocks ?? []).filter((x) => !servizio(x, verso));
    const tipo = b.background && b.border ? 'avviso' : b.layout === 'row' && interni.some((x) => x.type === 'image') ? 'immagine-testo' : 'gruppo';
    // Una carta da girare: un retro nascosto e il pulsante che la gira.
    const tutti = b.children ?? b.innerBlocks ?? [];
    const carta = tutti.some((x) => x.initialState === 'hidden') && tutti.some((x) => x.type === 'button');
    const dentro = interni.map((x) => ({ ...oggetto(x, verso), ...(carta && { faccia: x.initialState === 'hidden' ? 'Retro' : 'Fronte' }) }));
    return { tipo, id: b.id, dentro, ...(tipo === 'avviso' && { bordo: b.border.color, fondo: b.background.color }) };
  }
  return { tipo: 'sconosciuto', id: b.id, nome: b.type };
}
// I tipi di avviso: il colore del bordo dice quale (come il ponte, `VARIANTI`).
export const AVVISI = [['info', 'Informazione', 'primary'], ['suggerimento', 'Suggerimento', 'success'], ['attenzione', 'Attenzione', 'warning'], ['importante', 'Importante', 'error']];
export const tipoAvviso = (corso, bordo) => AVVISI.find(([, , ruolo]) => corso.theme?.colors?.[ruolo] === bordo);
// Gli oggetti semplici dentro un blocco (un riquadro o una colonna ne contengono altri).
export const foglie = (o) => (o.dentro ? o.dentro.flatMap(foglie) : [o]);

// I blocchi di contenuto sotto `blocchi` (contenitori aperti; righe di pulsanti delle voci e pulsanti di servizio esclusi).
function contenuto(blocchi) {
  return blocchi.flatMap((b) => (servizio(b) ? [] : b.type === 'container' || b.type === 'scroll-panel' ? contenuto(b.children ?? b.innerBlocks ?? []) : [b]));
}
const testata = (blocchi) => contenuto(blocchi).find((b) => b.type === 'text' && eTitolo(b));
const intestazione = (blocchi) => {
  const t = testata(blocchi);
  return t ? solo(t.content[primo(t.content)]) : '';
};
export const titoloDi = (corso, slideId) => intestazione(trova(corso, slideId).blocks);

// La lista dei blocchi di una pagina di contenuto (come operazioni.py `radice`): una pagina a flusso è una colonna sola.
export function radice(s) {
  const bs = s.blocks ?? [];
  if (!(bs.length === 1 && bs[0].type === 'container' && bs[0].layout === 'column' && bs[0].size?.width === 1280)) return bs;
  const dentro = bs[0].children ?? [];
  const colonna = dentro.length === 1 && dentro[0].type === 'scroll-panel' && dentro[0].innerBlocks?.length === 1 ? dentro[0].innerBlocks[0] : null;
  return colonna?.layout === 'column' ? colonna.children ?? [] : dentro;
}

const senzaDuePunti = (t) => t.replace(/:+$/, '').trim();

function voce(layer) {
  const titolo = senzaDuePunti(layer.name);
  return {
    id: layer.id, titolo: layer.name,
    blocchi: contenuto(layer.blocks).filter((b) => !(b.type === 'text' && eTitolo(b))).map((b) => {
      const o = oggetto(b);
      // Il titolo ripetuto in grassetto nel corpo (rise.rs, `item`) segue il titolo della voce: non si modifica qui.
      for (const p of o.parti ?? []) p.eco = p.html.startsWith('<strong>') && p.html.endsWith('</strong>') && senzaDuePunti(solo(p.html)) === titolo;
      return o;
    }).filter((o) => !o.parti || o.parti.some((p) => !p.eco)),
  };
}

const pulsante = (b) => ({ id: b.id, campo: `label/${primo(b.label)}` });

function pagina(s) {
  const base = { id: s.id, nome: s.name };
  if (s.type === 'quiz') {
    const q = s.question;
    if (q.type !== 'multiple-choice') return { ...base, tipo: 'contenuto', blocchi: [{ tipo: 'sconosciuto', id: s.id, nome: `domanda ${q.type}` }] };
    const lingua = primo(q.prompt);
    const testi = tutti(s.blocks ?? []).filter((b) => b.type === 'text');
    const copia = testi.find((b) => solo(b.content[primo(b.content)]) === q.prompt[lingua]);
    const invia = tutti(s.blocks ?? []).find((b) => b.type === 'button' && b.action?.type === 'submit');
    return {
      ...base, tipo: 'quiz', multipla: Boolean(q.allowMultiple), punti: q.points, tentativi: q.maxAttempts,
      testi: testi.filter((b) => b !== copia).map(testo), invia: invia && pulsante(invia),
      // La domanda posta sulla slide è scritta due volte (domanda e testo): si cambiano insieme.
      domanda: { id: s.id, campo: `question/prompt/${lingua}`, copia: copia ? { id: copia.id, campo: `content/${primo(copia.content)}` } : null },
      risposte: q.choices.map((c) => ({ id: c.id, testo: `text/${primo(c.text)}`, ...(c.feedback && { feedback: `feedback/${primo(c.feedback)}` }) })),
    };
  }
  if (s.layers?.length) {
    const tablist = tutti(s.blocks).some((b) => b.a11y?.role === 'tablist');
    const testa = testata(s.blocks);
    const chiusure = new Set((s.triggers ?? []).filter((t) => t.actions.some((a) => a.type === 'hideLayer')).map((t) => t.event.targetId));
    return {
      ...base, tipo: tablist ? 'voci' : 'punti', titolo: intestazione(s.blocks),
      testa: testa && { id: testa.id, campo: `content/${primo(testa.content)}`, k: 2 }, // <p>titolo</p>: il testo è il pezzo 2
      blocchi: tablist ? [] : contenuto(s.blocks).filter((b) => b.type === 'image').map((b) => oggetto(b)),
      voci: s.layers.map(voce),
      chiudi: tutti(s.layers.flatMap((l) => l.blocks)).filter((b) => b.type === 'button' && chiusure.has(b.id)).map(pulsante),
    };
  }
  if (s.backgroundStack) return { ...base, tipo: 'sfondo', blocchi: contenuto(s.blocks ?? []).filter((b) => b.type === 'text').map(testo) };
  // La pagina del punteggio di un quiz finale (rise.rs): la scrive il player, qui non c'è niente da cambiare.
  if (s.type === 'results') return { ...base, tipo: 'risultati', blocchi: [] };
  const verso = destinazioni(s);
  return { ...base, tipo: 'contenuto', componibile: true, blocchi: radice(s).filter((b) => !servizio(b, verso)).map((b) => oggetto(b, verso)) };
}

// Quando si apre un pulsante che porta a una pagina (ponte `porta_pulsante`, rise.rs `hold_jumps`): la frase da aggiungere.
export function condizioneSalto(corso, daPagina, { pagina: verso, seAperta }) {
  if (!seAperta) return '';
  const pagine = corso.scenes.filter((sc) => !ePresentazione(sc)).flatMap((sc) => sc.slides.map((s) => s.id));
  return pagine.indexOf(verso) === pagine.indexOf(daPagina) + 1 ? 'Si apre quando questa pagina è completata.'
    : 'Il corso non lascia saltare avanti: si apre solo quando quella pagina è già stata raggiunta.';
}

// I commenti per risposta sono scritti per certe risposte corrette: se cambiano, chi studia può leggere il contrario
// dell'esito. `risposte` = [{ id, feedback (campo del commento) }]; `appunto` = { giuste: per quali erano scritti o
// controllati, vecchi?: i testi svuotati da poi riconoscere se «Annulla» li rimette }.
export const risposteGiuste = (corso, risposte) => risposte.filter((r) => valore(corso, r.id, 'correct')).map((r) => r.id).sort().join(' ');
export const commentiDi = (corso, risposte) => risposte.map((r) => r.feedback && valore(corso, r.id, r.feedback)).filter((t) => t?.trim());
export function commentiDaRivedere(corso, risposte, appunto) {
  if (!appunto || appunto.giuste === risposteGiuste(corso, risposte)) return false;
  return commentiDi(corso, risposte).some((t) => !appunto.vecchi || appunto.vecchi.includes(t));
}
// Domande a una sola risposta che, rifatte le modifiche dopo un conflitto, non ne avrebbero una sola corretta: i loro
// «correct» vanno insieme, o si applicano tutti o nessuno.
export function scelteSpaiate(corso, modifiche) {
  return corso.scenes.flatMap((s) => s.slides)
    .filter((s) => s.question?.choices && !s.question.allowMultiple && s.question.choices.filter((c) => c.correct).length !== 1)
    .flatMap((s) => modifiche.filter((m) => m.campo === 'correct' && s.question.choices.some((c) => c.id === m.id)));
}

// Cambiare il titolo di una voce cambia tutte le sue copie: livello, pulsanti di ogni riga, nomi e titolo ripetuto.
// Restituisce [[id, campo, dopo], ...].
export function titoloVoce(corso, slideId, layerId, v) {
  const s = trova(corso, slideId), k = s.layers.findIndex((l) => l.id === layerId), layer = s.layers[k], prima = layer.name;
  const taglio = (t) => ([...t.trim()].length <= 28 ? t.trim() : `${[...t.trim()].slice(0, 27).join('').trimEnd()}…`); // model.rs `tab_label`
  const rinomina = (nome) => (nome.includes(': ') ? `${nome.slice(0, nome.indexOf(': ') + 2)}${v}` : v).slice(0, 255);
  const cambi = [[layerId, 'name', v.slice(0, 255)]];
  const sulLivello = (s.triggers ?? []).filter((t) => t.actions.some((a) => a.layerId === layerId));
  // I pulsanti della voce li dicono i trigger che aprono e chiudono il suo livello, mai la posizione; la scheda aperta
  // nel proprio livello non ha trigger e si riconosce da `selected`. «Chiudi» di un punto chiude ma non è la voce.
  const apre = new Set(sulLivello.filter((t) => t.actions.some((a) => a.type === 'showLayer')).map((t) => t.event.targetId));
  const bersagli = new Set([
    ...sulLivello.map((t) => t.event.targetId).filter((id) => apre.has(id) || trova(corso, id).a11y?.role === 'tab'),
    ...tutti(layer.blocks).filter((b) => b.a11y?.role === 'tab' && b.a11y.selected).map((b) => b.id),
  ]);
  // La fisarmonica mostra il titolo intero (model.rs `tab_button`), le schede lo tagliano a 28 caratteri.
  const intera = tutti(s.blocks).find((b) => b.a11y?.role === 'tablist')?.layout === 'column';
  const scritta = (t) => (intera ? [...t.trim()].slice(0, 200).join('') : taglio(t));
  for (const id of bersagli) {
    const b = trova(corso, id), lingua = primo(b.label);
    if (b.label[lingua] === scritta(prima) || b.label[lingua] === taglio(prima)) cambi.push([id, `label/${lingua}`, scritta(v)]);
    if (b.name) cambi.push([id, 'name', rinomina(b.name)]);
    if (b.a11y?.ariaLabel !== undefined) cambi.push([id, 'a11y/ariaLabel', v.slice(0, 255)]);
  }
  for (const t of sulLivello) if (t.name) cambi.push([t.id, 'name', rinomina(t.name)]);
  for (const b of tutti(layer.blocks).filter((x) => x.type === 'text' && !eTitolo(x))) {
    const lingua = primo(b.content);
    for (const p of parti(b.content[lingua])) {
      if (p.html.startsWith('<strong>') && p.html.endsWith('</strong>') && senzaDuePunti(solo(p.html)) === senzaDuePunti(prima))
        cambi.push([b.id, `content/${lingua}`, scriviPezzo(b.content[lingua], p.k, [{ t: v, g: true }])]);
    }
  }
  return cambi;
}
// Il titolo di una pagina a voci è ripetuto nella pagina, in ogni livello, sulla riga dei pulsanti e (di solito) nel nome.
export function titoloInterazione(corso, slideId, v) {
  const s = trova(corso, slideId), prima = intestazione(s.blocks), tutto = tutti([...s.blocks, ...(s.layers ?? []).flatMap((l) => l.blocks)]);
  return [
    ...tutto.filter((b) => b.type === 'text' && eTitolo(b) && solo(b.content[primo(b.content)]) === prima).map((b) => [b.id, `content/${primo(b.content)}`, aHtml([{ t: v }])]),
    ...tutto.filter((b) => b.a11y?.role === 'tablist' && b.a11y.ariaLabel === prima).map((b) => [b.id, 'a11y/ariaLabel', v.slice(0, 255)]),
    ...(s.name === prima && v.trim() ? [[slideId, 'name', v.slice(0, 255)]] : []),
  ];
}

// La pagina di presentazione (rise.rs `present`) è una scena a sé, prima delle lezioni: testi e immagini, niente struttura.
export const ePresentazione = (scena) => scena.id.startsWith('presentation-');
const eRiga = (b) => b.type === 'button' || (b.size?.height === 56 && /^<p><strong>[^<]*<\/strong><\/p>$/.test(b.content?.[primo(b.content)] ?? ''));
function parteDellaPresentazione(s) {
  const colonna = tutti(s.blocks ?? []).find((b) => figli(b).length === 2 && figli(b)[0].background);
  const [fascia, corpo] = colonna ? figli(colonna) : [];
  const dentro = fascia ? tutti([fascia]) : [];
  return { fascia, corpo: corpo ? figli(corpo) : [], titolo: dentro.find((b) => b.type === 'text'), avvio: dentro.find((b) => b.type === 'button') };
}
function presentazione(s) {
  const { fascia, corpo, titolo, avvio } = parteDellaPresentazione(s);
  if (!titolo || !avvio) return { id: s.id, nome: s.name, tipo: 'contenuto', blocchi: [{ tipo: 'sconosciuto', id: s.id, nome: 'presentazione' }] };
  const logo = corpo.find((b) => b.type === 'image');
  return {
    id: s.id, nome: s.name, tipo: 'presentazione',
    sfondo: fascia.background.kind === 'image' ? { tipo: 'immagine', id: fascia.id, src: fascia.background.src, file: 'background/src' } : null,
    titolo: testo(titolo), avvio: pulsante(avvio), logo: logo ? oggetto(logo) : null,
    testi: corpo.filter((b) => b.type === 'text' && !eRiga(b)).map(testo),
    righe: corpo.filter(eRiga).map((b) => solo((b.label ?? b.content)[primo(b.label ?? b.content)])),
  };
}
// Quale riga dell'elenco porta a quale lezione: id riga -> id lezione. Si calcola sul corso appena aperto.
export function righeLezioni(corso) {
  const p = corso.scenes.find(ePresentazione), out = new Map();
  if (!p) return out;
  const righe = parteDellaPresentazione(p.slides[0]).corpo.filter(eRiga);
  corso.scenes.filter((sc) => sc !== p).forEach((sc, i) => {
    const riga = righe.find((b) => !out.has(b.id) && (b.type === 'button'
      ? (b.action?.type === 'goToSlide' && b.action.target === sc.slides[0].id) || (i === 0 && b.action?.type === 'nextSlide')
      : solo(b.content[primo(b.content)]) === sc.name));
    if (riga) out.set(riga.id, sc.id);
  });
  return out;
}
// Il titolo di una lezione è scritto anche nella sua riga dell'elenco.
export function titoloLezione(corso, sceneId, v, righe) {
  const cambi = [[sceneId, 'name', v]];
  if (!v.trim()) return cambi;
  for (const [id, lezione] of righe) {
    if (lezione !== sceneId) continue;
    const b = trova(corso, id);
    if (b.type === 'text') cambi.push([id, `content/${primo(b.content)}`, `<p><strong>${esc(v)}</strong></p>`]);
    else cambi.push([id, `label/${primo(b.label)}`, v.slice(0, 200)], [id, 'name', `${b.name.split(':')[0]}: ${v}`.slice(0, 255)]);
  }
  return cambi;
}

// `origine`: origine.json dell'importatore (facoltativo): tipo Rise e posizione del blocco originale di ogni slide.
export function vista(corso, origine = []) {
  const perSlide = new Map(origine.filter((o) => o.slide).map((o) => [o.slide, o]));
  return {
    lezioni: corso.scenes.map((sc) => ({
      id: sc.id, titolo: sc.name, ...(ePresentazione(sc) && { presentazione: true }),
      pagine: sc.slides.map((s) => (ePresentazione(sc) ? presentazione(s) : { ...pagina(s), origine: perSlide.get(s.id) })),
    })),
  };
}

export function nomeRise(tipo = '') {
  const [famiglia, variante = ''] = tipo.split('/');
  if (famiglia === 'knowledgeCheck') return 'Quiz';
  const nomi = {
    accordion: 'Fisarmonica', tabs: 'Schede', flashcard: 'Flashcard', stack: 'Flashcard (pila)', process: 'Processo',
    labeledgraphic: 'Immagine con punti', timeline: 'Linea del tempo', carousel: 'Galleria',
  };
  if (nomi[variante]) return nomi[variante];
  const famiglie = { text: 'Testo', multimedia: variante === 'attachment' ? 'Allegato' : variante === 'video' ? 'Video' : 'Contenuto multimediale', image: 'Immagine', list: 'Elenco', quote: 'Citazione' };
  return famiglie[famiglia] ?? tipo;
}

// Le regole del corso dette dall'importatore (voci `rule` di origine.json): punteggio, completamento, «Continua» non applicati.
export const regole = (origine = []) => origine.filter((o) => o.rule);
// Il completamento com'è adesso nel corso, in parole.
export function completamentoInParole(corso) {
  const dette = (corso.completion?.courseRules ?? [{ type: 'allSlides' }]).map((r) => ({
    allSlides: () => 'tutte le pagine viste', percentViewed: () => `almeno il ${r.minimum}% delle pagine viste`,
    slidesVisited: () => `almeno ${r.minimum} pagine viste`, scoreAtLeast: () => `punteggio di almeno ${r.minimum}%`,
  }[r.type] ?? (() => 'una regola impostata in Studio'))());
  return dette.join(corso.completion?.logicOperator === 'any' ? ' oppure ' : ' e ');
}

// Il riepilogo per chi forma: per ogni blocco originale di Rise, che cosa è diventato nel builder.
export function riepilogo(origine) {
  return origine.filter((o) => !o.rule).map((o) => { // le voci rule/* non sono blocchi: `regole`
    const nome = nomeRise(o.type);
    const esito = o.outcome === 'lost' ? { stato: 'perso', testo: 'Non importato.' }
      : o.outcome === 'partial' ? { stato: 'in parte', testo: 'Convertito in parte: il contenuto c\'è, senza l\'interazione o l\'impaginazione originale.' }
      : o.type.startsWith('knowledgeCheck') ? { stato: 'modificabile', testo: 'Domanda, risposte e risposta corretta modificabili; risposte da aggiungere o togliere. Punti e tentativi si cambiano nel pannello Proprietà.' }
      : o.outcome === 'slide' ? { stato: 'modificabile', testo: 'Titoli, testi e immagini delle voci modificabili; in schede e fisarmoniche le voci si aggiungono, tolgono e spostano. La posizione dei punti sulle immagini si cambia in Studio.' }
      : o.type === 'multimedia/attachment' ? { stato: 'convertito', testo: 'Diventato un pulsante "Scarica": etichetta e file modificabili.' }
      : { stato: 'convertito', testo: 'Testi e file modificabili; il blocco si sposta, duplica ed elimina.' };
    return { lezione: o.lesson, blocco: o.block, tipo: nome, idRise: o.riseId, ...esito };
  });
}

// --- «Avanti»: che cosa aspetta davvero ogni pagina (crates/player: trigger di blocco e protezione dei video) ---
// null se nessun blocco acceso tiene la pagina; altrimenti gli id di video e audio da finire e se c'è altro da fare.
export function attesa(corso, s) {
  const accesi = (s.triggers ?? []).filter((t) => t.enabled !== false);
  if (!accesi.some((t) => t.actions.some((a) => a.type === 'lockNavigation'))) return null;
  const eventi = accesi.filter((t) => t.actions.some((a) => a.type === 'unlockNavigation')).map((t) => t.event);
  return { media: new Set(eventi.filter((e) => e.type === 'mediaComplete').map((e) => e.objectId)), altro: eventi.some((e) => e.type !== 'mediaComplete') };
}
const slideCon = (corso, id) => corso.scenes.flatMap((sc) => sc.slides).find((s) => tutti([...(s.blocks ?? []), ...(s.layers ?? []).flatMap((l) => l.blocks ?? [])]).some((b) => b.id === id));
// La frase sotto un video o un audio: che cosa succede con «Avanti» con il corso com'è adesso.
export function avantiMedia(corso, blockId) {
  const s = slideCon(corso, blockId);
  if (!s) return '';
  const video = trova(corso, blockId).type === 'video', cosa = video ? 'questo video' : 'questo audio';
  const a = attesa(corso, s), protezione = corso.navigation?.videoGuard ?? 'off';
  const intera = 'conta l\'intera durata sullo schermo, anche se si salta o si accelera';
  if (a?.media.has(blockId)) {
    const resto = a.altro || a.media.size > 1 ? ' e non è fatto anche il resto che la pagina chiede' : '';
    return `«Avanti» resta bloccato finché ${cosa} non è finito${resto}${video && protezione === 'always' ? `; ${intera}` : ''}.`;
  }
  if (video && protezione === 'always') return `«Avanti» aspetta ${cosa}: ${intera} (protezione dei video «Sempre»).`;
  if (video && protezione === 'mobile') return `Su telefono e tablet «Avanti» aspetta la durata di ${cosa}; su computer no.`;
  return `«Avanti» non aspetta ${cosa}: si può andare avanti senza ${video ? 'guardarlo' : 'ascoltarlo'}.`;
}
// Il riassunto di oggi per le impostazioni: in quante pagine «Avanti» aspetta un video, un audio, altro.
export function attese(corso) {
  const out = { video: 0, audio: 0, altro: 0 };
  for (const s of corso.scenes.flatMap((sc) => sc.slides)) {
    const a = attesa(corso, s);
    if (!a) continue;
    const tipi = [...a.media].map((id) => trova(corso, id).type);
    if (tipi.includes('video')) out.video++;
    if (tipi.includes('audio')) out.audio++;
    if (a.altro) out.altro++;
  }
  return out;
}

// L'oggetto con quell'id, ovunque nel corso; deve essere uno solo.
export function trova(corso, id) {
  const visti = [];
  (function giro(v) {
    if (Array.isArray(v)) v.forEach(giro);
    else if (v && typeof v === 'object') { if (v.id === id) visti.push(v); Object.values(v).forEach(giro); }
  })(corso);
  if (visti.length !== 1) throw new Error(`id ${id}: ${visti.length} oggetti`);
  return visti[0];
}

// Dove sta `campo` ("content/it") nell'oggetto `id`: [contenitore, chiave].
export function posto(corso, id, campo) {
  const chiavi = campo.split('/');
  const ultimo = chiavi.pop();
  return [chiavi.reduce((o, k) => o?.[k], trova(corso, id)), ultimo];
}
// Un commento che non c'è vale "": vuoto e assente sono la stessa cosa (come in Studio).
export const valore = (corso, id, campo) => { const [dove, k] = posto(corso, id, campo); return dove?.[k] ?? (campo.startsWith('feedback/') ? '' : undefined); };
// Scrive `v` nel campo (null toglie la chiave: i sottotitoli); un commento vuoto toglie la chiave, e `feedback` se non resta nessuna lingua.
export function scrivi(corso, id, campo, v) {
  if (!campo.startsWith('feedback/')) { const [dove, k] = posto(corso, id, campo); if (v === null) delete dove[k]; else dove[k] = v; return; }
  const scelta = trova(corso, id), lingua = campo.slice('feedback/'.length);
  if (v.trim()) (scelta.feedback ??= {})[lingua] = v;
  else if (scelta.feedback) {
    delete scelta.feedback[lingua];
    if (!Object.keys(scelta.feedback).length) delete scelta.feedback;
  }
}

const esiste = (corso, id) => { try { trova(corso, id); return true; } catch { return false; } };

// I campi obbligatori vuoti (svuotati, o nati vuoti con un blocco nuovo), nell'ordine in cui si vedono:
// [{ id, campo, k (pezzo), nuovo, lezioneId, messaggio }]. Ciò che era già vuoto nel pacchetto non blocca.
export function vuoti(corso, base, origine = []) {
  const out = [];
  let i = -1; // la presentazione non conta fra le lezioni
  vista(corso, origine).lezioni.forEach((l) => {
    if (!l.presentazione) i++;
    const controlla = (id, campo, cosa, pagina, k) => {
      const pezzo = (v) => (k === undefined ? v : solo(dividi(v)[k] ?? '')).trim();
      const ora = valore(corso, id, campo);
      if (pezzo(ora)) return;
      let nuovo = !esiste(base, id);
      if (!nuovo) {
        // cambiata la lingua del corso, il testo di prima sta sotto la lingua di prima
        const prima = valore(base, id, campo) ?? valore(base, id, campo.replace(/\/[^/]+$/, `/${base.metadata?.language}`));
        nuovo = prima === undefined || (k !== undefined && dividi(prima).length !== dividi(ora).length);
        if (!nuovo && !pezzo(prima)) return;
      }
      const dove = l.presentazione ? 'Pagina di presentazione' : `Lezione ${i + 1}${pagina ? `, pagina ${pagina}` : ''}`;
      out.push({ id, campo, k, nuovo, lezioneId: l.id, messaggio: `${dove}: ${cosa} è vuoto. Scrivi qualcosa o usa Annulla.` });
    };
    if (!l.presentazione) controlla(l.id, 'name', 'il campo «Titolo della lezione»');
    l.pagine.forEach((p, n) => {
      const blocchi = (bs) => {
        for (const b of bs.flatMap(foglie)) {
          if (b.tipo === 'allegato' || b.tipo === 'collegamento') controlla(b.id, b.campo, 'il campo «Etichetta del pulsante»', n + 1);
          b.parti?.forEach((x) => {
            if (!x.eco && x.frammenti) controlla(b.id, b.campo, `il campo «${{ titolo: 'Titolo', elenco: 'Voce di elenco' }[b.tipo] ?? 'Testo'}»`, n + 1, x.k);
          });
        }
      };
      blocchi(p.testi ?? []);
      blocchi(p.blocchi ?? []);
      if (p.tipo === 'presentazione') {
        blocchi([p.titolo, ...p.testi]);
        controlla(p.avvio.id, p.avvio.campo, 'il campo «Testo del pulsante di avvio»');
      }
      if (p.testa) controlla(p.testa.id, p.testa.campo, 'il campo «Titolo della pagina»', n + 1, p.testa.k);
      for (const v of p.voci ?? []) { controlla(v.id, 'name', 'il campo «Titolo della voce»', n + 1); blocchi(v.blocchi); }
      for (const b of [...(p.chiudi ?? []), ...(p.invia ? [p.invia] : [])]) controlla(b.id, b.campo, 'il campo «Testo del pulsante»', n + 1);
      if (p.tipo !== 'quiz') return;
      controlla(p.domanda.id, p.domanda.campo, 'il campo «Domanda»', n + 1);
      p.risposte.forEach((r, j) => controlla(r.id, r.testo, `il campo «Testo della risposta ${j + 1}»`, n + 1));
    });
  });
  return out;
}

// Modifiche puntuali: [{ id, campo: "content/it", prima, dopo }]. Se il valore attuale non è `prima`
// (il corso è cambiato altrove, per esempio in Studio) la modifica è rifiutata: niente sovrascritture alla cieca.
export function applica(corso, modifiche) {
  const nuovo = structuredClone(corso);
  for (const m of modifiche) {
    if (JSON.stringify(valore(nuovo, m.id, m.campo)) !== JSON.stringify(m.prima)) throw new Error(`conflitto su ${m.id} ${m.campo}`);
    scrivi(nuovo, m.id, m.campo, m.dopo);
  }
  return nuovo;
}
