// Prove di robustezza del nucleo (dalla REVISIONE): importazione di file alterati, cronologia con finestra e limite,
// tema importato come copia, indirizzi di immagini e video, e contratto tra impostazioni e renderer (analisi dei file, senza browser).
// Avvio: node --test prove/
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creaBuilder } from '../core/stato.js';
import { creaCronologia } from '../core/cronologia.js';
import { corsoDemo } from '../core/demo-dati.js';
import { ELENCO_TIPI, TIPI, campiPannello, indirizzoAmmesso } from '../core/tipi-blocco.js';
import * as T from '../core/tema.js';

const radice = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const ok = (r) => { assert.equal(r.ok, true, r.errore); return r; };
const no = (r) => { assert.equal(r.ok, false); assert.equal(typeof r.errore, 'string'); return r; };
const clona = (o) => JSON.parse(JSON.stringify(o));
const blocchiDi = (corso) => corso.capitoli.flatMap((c) => c.lezioni.flatMap((l) => l.blocchi));

// Tutti i comandi su un blocco/voce: nessuno deve lanciare, qualunque cosa sia stata importata.
function stressa(bu) {
  const v = bu.leggi();
  const b = blocchiDi(v.contenuti)[0];
  const lez = v.contenuti.capitoli[0].lezioni[0];
  const prove = [
    () => bu.duplicaBlocco(b.id), () => bu.spostaBlocco(b.id, 'giu'), () => bu.modificaCampo(b.id, 'testo', 'x'), () => bu.modificaCampo(b.id, 'voci', []),
    () => bu.trasformaBlocco(b.id, 'paragrafo'), () => bu.aggiungiVoce(b.id), () => bu.rimuoviVoce(b.id, b.voci?.[0]?.id), () => bu.modificaVoce(b.id, b.voci?.[0]?.id, 'testo', 'y'),
    () => bu.formattaSelezione(b.id, 'testo', 0, 1, { grassetto: true }), () => bu.duplicaLezione(lez.id), () => bu.eliminaBlocco(b.id), () => bu.annulla(), () => bu.ripristina(),
  ];
  for (const p of prove) assert.doesNotThrow(p);
}

describe('importa(): file alterati', () => {
  const base = () => { const bu = creaBuilder(); bu.inserisciBlocco('paragrafo'); return bu.esporta(); };

  it('rifiuta le chiavi non dichiarate dal registro (blocchi, voci, corso, capitoli, lezioni) e non cambia nulla', () => {
    const casi = {
      'voci in un paragrafo': (d) => { d.corso.capitoli[0].lezioni[0].blocchi[0].voci = 'xx'; },
      'voci con oggetti spuri': (d) => { d.corso.capitoli[0].lezioni[0].blocchi[0].voci = [{ id: 'v1', testo: 1 }]; },
      'campo qualunque': (d) => { d.corso.capitoli[0].lezioni[0].blocchi[0].extra = 1; },
      'costruttore': (d) => { d.corso.capitoli[0].lezioni[0].blocchi[0].constructor = 'x'; },
      'chiave extra del corso': (d) => { d.corso.nota = 'x'; },
      'chiave extra del capitolo': (d) => { d.corso.capitoli[0].nota = 'x'; },
      'chiave extra della lezione': (d) => { d.corso.capitoli[0].lezioni[0].nota = 'x'; },
    };
    for (const [nome, altera] of Object.entries(casi)) {
      const d = clona(base()); altera(d);
      const bu = creaBuilder({ corso: corsoDemo() });
      const prima = bu.leggi();
      no(bu.importa(d));
      assert.equal(bu.leggi(), prima, `${nome}: lo stato e rimasto lo stesso`);
    }
  });

  it('un __proto__ dentro un blocco o un voce e rifiutato; uno nel tema non sporca niente', () => {
    const d = JSON.parse(JSON.stringify(base()).replace('"tipo":"paragrafo"', '"tipo":"paragrafo","__proto__":{"x":1}'));
    no(creaBuilder().importa(d));
    const t = JSON.parse(JSON.stringify(base()).replace('"preset":"oceano"', '"preset":"oceano","__proto__":{"polluto":true}'));
    const bu = creaBuilder(); ok(bu.importa(t));
    assert.equal(bu.leggi().tema.polluto, undefined);
    assert.equal({}.polluto, undefined);
  });

  it('fuzz: dopo qualunque importazione i comandi non lanciano e esporta() e stabile', () => {
    const forme = [null, undefined, 0, 'x', [], {}, { versione: 2 }, { versione: 2, corso: null }, { versione: 2, corso: { capitoli: 'x' } }, { versione: 3, corso: {} },
      { versione: 2, corso: { id: 'k', titolo: 1, capitoli: [] } }, { versione: 2, corso: corsoDemo(), tema: 'x' }, { versione: 2, corso: corsoDemo(), tema: { colori: null } }];
    for (const f of forme) {
      const bu = creaBuilder({ corso: corsoDemo() });
      const prima = bu.leggi();
      assert.doesNotThrow(() => bu.importa(f));
      const r = bu.importa(f);
      if (!r.ok) assert.equal(bu.leggi().contenuti, prima.contenuti);
    }
    // un file buono: importa, esporta, reimporta = stesso risultato, e i comandi funzionano
    const bu = creaBuilder(); ok(bu.importa({ versione: 2, corso: corsoDemo() }));
    const uno = JSON.stringify(bu.esporta());
    const bu2 = creaBuilder(); ok(bu2.importa(JSON.parse(uno)));
    assert.equal(JSON.stringify(bu2.esporta()), uno);
    stressa(bu2);
  });

  it('il tema importato e una copia normalizzata: niente riferimenti al file, colori in forma canonica, chiavi extra scartate', () => {
    const d = clona(base());
    d.tema = { ...T.temaPredefinito(), colori: { primario: '#ABC', sfondo: '#FFFFFF', testo: '#0F172A', accento: '#0E7490' }, pulsanti: { raggio: 8, stile: 'pieno', extra: 1 }, extra: { x: 1 } };
    const bu = creaBuilder(); ok(bu.importa(d));
    const t = bu.leggi().tema;
    assert.equal(t.colori.primario, '#aabbcc');
    assert.equal(t.colori.sfondo, '#ffffff');
    assert.equal(t.pulsanti.extra, undefined);
    assert.equal(t.extra, undefined);
    assert.notEqual(t, d.tema);
    assert.notEqual(t.colori, d.tema.colori);
    d.tema.colori.primario = '#000000'; d.corso.titolo = 'cambiato dopo';
    assert.equal(bu.leggi().tema.colori.primario, '#aabbcc', 'cambiare il file dopo non cambia lo stato');
    assert.notEqual(bu.leggi().contenuti.titolo, 'cambiato dopo');
    assert.ok(T.validaTema(t).ok);
  });
});

describe('cronologia: finestra di raggruppamento, limite e riferimento stabile', () => {
  const scrivi = (c, testo, gruppo, t) => c.registra({ testo }, { etichetta: 'Modifica', gruppo });
  it('con finestraMs una pausa lunga divide la digitazione: Ctrl+Z toglie solo l\'ultimo pezzo', () => {
    let adesso = 0;
    const c = creaCronologia({ testo: '' }, { finestraMs: 1500, ora: () => adesso });
    for (const [t, testo] of [[0, 'c'], [300, 'ci'], [600, 'cia'], [3000, 'ciao'], [3200, 'ciao a']]) { adesso = t; scrivi(c, testo, 'testo:b1'); }
    assert.equal(c.info().passi, 2, 'due passi: prima della pausa e dopo');
    assert.equal(c.annulla().valore.testo, 'cia');
    assert.equal(c.annulla().valore.testo, '');
    const senza = creaCronologia({ testo: '' }, { ora: () => adesso });
    for (const [t, testo] of [[0, 'c'], [3000, 'ciao']]) { adesso = t; scrivi(senza, testo, 'testo:b1'); }
    assert.equal(senza.info().passi, 1, 'senza finestra tutto in un solo passo (comportamento del nucleo)');
  });

  it('durataMaxMs: 10 s di digitazione continua (un tasto ogni 120 ms) sono piu passi, e un Ctrl+Z non svuota il campo', () => {
    let adesso = 0;
    const c = creaCronologia({ testo: '' }, { finestraMs: 1500, durataMaxMs: 4000, ora: () => adesso });
    let testo = '';
    for (adesso = 0; adesso <= 10000; adesso += 120) { testo += 'x'; scrivi(c, testo, 'testo:b1'); }
    assert.ok(c.info().passi >= 3, `passi: ${c.info().passi}`);
    const r = c.annulla();
    assert.ok(r.valore.testo.length > 0 && r.valore.testo.length < testo.length, 'un Ctrl+Z toglie solo l\'ultimo pezzo');
    const senzaTetto = creaCronologia({ testo: '' }, { finestraMs: 1500, ora: () => adesso });
    testo = '';
    for (adesso = 0; adesso <= 10000; adesso += 120) { testo += 'x'; scrivi(senzaTetto, testo, 'testo:b1'); }
    assert.equal(senzaTetto.info().passi, 1, 'senza tetto resta un passo solo (il difetto di prima)');
  });
  it('durataMaxMs arriva fino al builder: digitare nel paragrafo per 10 s e annullare lascia il testo scritto prima', () => {
    let adesso = 0;
    const bu = creaBuilder({ finestraMs: 1500, durataMaxMs: 4000, ora: () => adesso });
    const b = ok(bu.inserisciBlocco('paragrafo'));
    let testo = '';
    for (adesso = 1000; adesso <= 11000; adesso += 120) { testo += 'x'; ok(bu.modificaCampo(b.id, 'testo', testo)); }
    ok(bu.annulla());
    const dopo = bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi[0].testo;
    assert.ok(typeof dopo === 'string' && dopo.length > 0 && dopo.length < testo.length, `rimasti ${dopo?.length} su ${testo.length}`);
  });
  it('con la pila piena passoId cambia comunque a ogni passo (passi resta fermo)', () => {
    const c = creaCronologia({ n: 0 }, { limite: 5 });
    const visti = new Set();
    for (let i = 1; i <= 20; i++) { c.registra({ n: i }, { etichetta: 'x' }); visti.add(c.info().passoId); }
    assert.equal(c.info().passi, 5);
    assert.equal(visti.size, 20, '20 passi = 20 riferimenti diversi');
    const prima = c.info().passoId;
    c.annulla();
    assert.notEqual(c.info().passoId, prima);
    c.ripristina();
    assert.equal(c.info().passoId, prima, 'tornando allo stesso punto si ritrova lo stesso riferimento');
  });

  it('builder con limite 5: le modifiche al tema si contano e si annullano anche a pila piena', () => {
    const bu = creaBuilder({ limiteCronologia: 5 });
    const ids = [];
    for (const r of [8, 9, 10, 11, 12, 13, 14, 15]) { bu.chiudiGruppo(); ok(bu.modificaTema('pulsanti.raggio', r)); ids.push(bu.leggi().cronologia.passoId); }
    assert.equal(new Set(ids).size, ids.length, 'ogni modifica ha un riferimento nuovo');
    assert.equal(bu.leggi().tema.pulsanti.raggio, 15);
    ok(bu.annulla());
    assert.equal(bu.leggi().tema.pulsanti.raggio, 14);
  });
});

describe('indirizzi di immagini e video', () => {
  const img = (v) => indirizzoAmmesso(v, 'immagine'), vid = (v) => indirizzoAmmesso(v, 'video');
  it('ammessi: http, https, data:image (solo immagini), percorsi relativi, vuoto; demo: solo per il video', () => {
    for (const v of ['https://esempio.it/a.png', 'http://esempio.it/a.png', 'img/a.png', './a.png', '../a.png', '/a.png', 'a b.png', '', 'data:image/png;base64,AAAA']) assert.ok(img(v), v);
    for (const v of ['https://youtu.be/x', 'http://esempio.it/v.mp4', 'demo:video-dimostrativo', '']) assert.ok(vid(v), v);
  });
  it('rifiutati: javascript:, vbscript:, file:, data: non immagine, //host, \\\\host, caratteri di controllo, schemi nascosti', () => {
    for (const v of ['javascript:alert(1)', ' JavaScript:alert(1)', 'java\nscript:alert(1)', 'java\tscript:x', 'vbscript:x', 'file:///etc/passwd', 'data:text/html,<script>', 'data:', '//evil.example/a.png', '\\\\evil.example\\a', 'ftp://x/y', 'blob:https://x/y', 'about:blank', '\u0000https://x']) assert.equal(img(v), false, v);
    for (const v of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'data:text/html,x', 'file:///x', '//evil.example/v', 'demo2:x']) assert.equal(vid(v), false, v);
  });
  it('video: un indirizzo senza schema e rifiutato (coerente con "usa http o https"), anche dal nucleo', () => {
    for (const v of ['evil.com/x', 'video/v.mp4', './v.mp4', '/v.mp4', 'youtu.be/x']) assert.equal(vid(v), false, v);
    const bu = creaBuilder();
    const v = ok(bu.inserisciBlocco('video'));
    assert.match(no(bu.modificaCampo(v.id, 'url', 'evil.com/x')).errore, /usa http o https/);
  });
  it('il nucleo rifiuta il valore con un messaggio chiaro e il blocco resta com\'era', () => {
    const bu = creaBuilder();
    const i = ok(bu.inserisciBlocco('immagine')), v = ok(bu.inserisciBlocco('video'));
    const prima = bu.leggi().contenuti;
    assert.match(no(bu.modificaCampo(i.id, 'src', 'javascript:alert(1)')).errore, /Indirizzo non ammesso/);
    assert.match(no(bu.modificaCampo(v.id, 'url', 'javascript:alert(1)')).errore, /http o https/);
    assert.equal(bu.leggi().contenuti, prima);
    ok(bu.modificaCampo(i.id, 'src', 'https://esempio.it/a.png'));
    ok(bu.modificaCampo(v.id, 'url', 'https://youtu.be/x'));
  });
  it('un file importato con un indirizzo ostile e rifiutato', () => {
    const bu = creaBuilder(); const r = ok(bu.inserisciBlocco('immagine'));
    const d = clona(bu.esporta()); d.corso.capitoli[0].lezioni[0].blocchi[0].src = 'javascript:alert(1)';
    no(creaBuilder().importa(d));
    void r;
  });
});

describe('contratto tema -> CSS e pannello -> renderer (analisi dei file, senza browser)', () => {
  const leggiCartella = (cartella, ext, ricorsivo = false) => readdirSync(radice(cartella), { withFileTypes: true }).flatMap((e) => {
    const p = `${cartella}/${e.name}`;
    if (e.isDirectory()) return ricorsivo ? leggiCartella(p, ext, true) : [];
    return e.name.endsWith(ext) ? [[p, readFileSync(radice(p), 'utf8')]] : [];
  });
  const css = leggiCartella('app/stile', '.css').filter(([p]) => !p.endsWith('token.css')); // token.css ha solo i valori di riserva
  const js = leggiCartella('app/ui', '.js', true).filter(([p]) => !p.endsWith('tema-applica.js')); // tema-applica scrive tutto in modo generico
  const testoCss = css.map(([, t]) => t).join('\n'), testoJs = js.map(([, t]) => t).join('\n');
  const t0 = T.temaPredefinito();
  const impronta = (t) => ({ ...T.temaToCssVars(t), ...T.temaToAttributi(t) });
  const lettaVar = (v) => testoCss.includes(`var(${v}`) || testoJs.includes(v);
  const lettoAttr = (a) => testoCss.includes(`[${a}`) || testoJs.includes(a);
  const letto = (k) => (k.startsWith('--') ? lettaVar(k) : lettoAttr(k));

  it('ogni variabile CSS e ogni attributo data-tema-* prodotto dal tema e letto da una regola o da un componente', () => {
    for (const k of Object.keys(impronta(t0))) assert.ok(letto(k), `${k}: prodotto dal tema ma non letto da nessuna regola in app/stile ne da un componente`);
  });
  it('ogni opzione del tema cambia almeno una variabile o un attributo, e tutto cio che cambia e letto', () => {
    const ALT = { 'colori.primario': ['#b3411a', '#7dd3fc'], 'colori.sfondo': ['#fffaf5', '#0f172a'], 'colori.testo': ['#2b1a12', '#e2e8f0'], 'colori.accento': ['#0f766e', '#fbbf24'], 'pulsanti.raggio': [0, 20, 40], 'immagini.raggio': [0, 20, 40] };
    for (const [percorso, spec] of Object.entries(T.OPZIONI_TEMA)) {
      const valori = spec.tipo === 'scelta' ? spec.valori : ALT[percorso];
      const viste = valori.map((v) => impronta(T.modificaTema(t0, percorso, v).tema));
      const cambiate = Object.keys(viste[0]).filter((k) => viste.some((x) => x[k] !== viste[0][k]));
      assert.ok(cambiate.length > 0, `${percorso}: nessun effetto`);
      for (const k of cambiate) assert.ok(letto(k), `${percorso} cambia ${k}, che nessuno legge`);
    }
  });
  it('ogni variabile --tema-* usata dal CSS esiste nel tema (nessuna variabile inventata)', () => {
    const prodotte = new Set(Object.keys(impronta(t0)));
    for (const m of testoCss.matchAll(/var\((--tema-[a-z0-9-]+)/g)) assert.ok(prodotte.has(m[1]), `${m[1]} usata in CSS ma non prodotta da temaToCssVars`);
  });
  it('ogni campo del pannello proprieta e letto dal renderer (anteprima, componente di modifica o funzione pura del nucleo)', () => {
    const nucleo = readFileSync(radice('core/interazioni.js'), 'utf8') + readFileSync(radice('core/trasformazioni.js'), 'utf8');
    const anteprima = readFileSync(radice('app/ui/anteprima.js'), 'utf8');
    for (const tipo of ELENCO_TIPI) {
      let comp = '';
      try { comp = readFileSync(radice(`app/ui/blocchi/${tipo}.js`), 'utf8'); } catch { /* il componente puo vivere in un altro file */ }
      const sorgente = anteprima + comp + nucleo + readFileSync(radice('app/ui/blocchi/voci-titolo-testo.js'), 'utf8');
      for (const c of campiPannello(tipo)) assert.match(sorgente, new RegExp(`\\.${c.nome}\\b|['"]${c.nome}['"]`), `${tipo}.${c.nome}: il pannello lo mostra ma nessun renderer lo legge`);
    }
    assert.ok(TIPI.video.campi.url.pannello);
  });
});
