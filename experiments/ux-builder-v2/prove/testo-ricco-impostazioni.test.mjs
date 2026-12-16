// Prove della seconda iterazione del nucleo: testo ricco, impostazioni dei blocchi, trasformazioni, salvataggio v2, tema.
// Avvio: node --test prove/
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core/contenuti.js';
import { TIPI, ELENCO_TIPI, creaBlocco, validaBlocco, campiPannello, tuttoIlTesto, testoPrincipale } from '../core/tipi-blocco.js';
import { trasformaBlocco, tabellaCompatibilita, tipiCompatibili } from '../core/trasformazioni.js';
import { linkValido, normalizza, formatta, formatoSelezione, testoSemplice, frammenti, dividiRighe, unisci, eTestoRicco } from '../core/testo-ricco.js';
import { ordineVoci, esitoQuiz, vociAperteIniziali, alternaVoce } from '../core/interazioni.js';
import * as T from '../core/tema.js';
import { creaBuilder } from '../core/stato.js';
import { corsoDemo } from '../core/demo-dati.js';

const ok = (r) => { assert.equal(r.ok, true, r.errore); return r; };
const no = (r) => { assert.equal(r.ok, false); assert.equal(typeof r.errore, 'string'); return r; };
const valido = (corso) => { const v = C.validaCorso(corso); assert.ok(v.ok, v.errori?.join('; ')); };
const unBlocco = (tipo, sov) => {
  const bu = creaBuilder();
  const r = ok(bu.inserisciBlocco(tipo));
  if (sov) for (const [k, v] of Object.entries(sov)) ok(bu.modificaCampo(r.id, k, v));
  return { bu, id: r.id, blocco: () => bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.find((b) => b.id === r.id) };
};
const G = (t) => ({ t, g: true });

describe('testo ricco: collegamenti', () => {
  it('ammessi solo http, https e mailto', () => {
    for (const u of ['http://a.it', 'https://esempio.it/p?x=1#y', 'HTTPS://ESEMPIO.IT', 'mailto:info@esempio.it']) assert.equal(linkValido(u), true, u);
  });
  it('schemi pericolosi e forme ostili rifiutati', () => {
    const cattivi = ['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'java\nscript:alert(1)', 'java\tscript:alert(1)', 'data:text/html,<b>x</b>', 'vbscript:x', 'file:///etc/passwd', 'ftp://a.it',
      'blob:https://a.it/x', '//a.it', 'a.it', '', 'https://', 'http://', 'mailto:', 'https://a b.it', 'https://a.it/"onmouseover="x', 'https://a.it/<script>', 'https://a.it/\u0000', 'https://' + 'a'.repeat(3000),
      null, undefined, 5, {}, [], true, ['https://a.it']];
    for (const u of cattivi) assert.equal(linkValido(u), false, String(u).slice(0, 40));
  });
});

describe('testo ricco: valori e normalizzazione', () => {
  it('stringa e testo senza formattazione; array di frammenti validi', () => {
    for (const v of ['', 'ciao', [], [{ t: 'a' }], [{ t: 'a', g: true, c: false, link: 'https://a.it' }]]) assert.equal(eTestoRicco(v), true);
  });
  it('rifiuta HTML mascherato, chiavi sconosciute e tipi sbagliati', () => {
    const cattivi = [null, undefined, 5, {}, [null], [5], ['x'], [{}], [{ t: 5 }], [{ t: 'a', g: 'si' }], [{ t: 'a', x: 1 }], [{ t: 'a', html: '<b>' }], [{ t: 'a', link: 'javascript:1' }], [{ t: 'a', link: 5 }],
      [{ t: 'a', __proto__: { g: true }, extra: 1 }], [[{ t: 'a' }]], { 0: { t: 'a' }, length: 1 }];
    for (const v of cattivi) assert.equal(eTestoRicco(v), false, JSON.stringify(v));
  });
  it('normalizza: toglie vuoti e marcature false, fonde adiacenti identici, stringa se non c\'e formattazione', () => {
    assert.equal(normalizza([]), ''); assert.equal(normalizza([{ t: '' }]), ''); assert.equal(normalizza('x'), 'x');
    assert.equal(normalizza([{ t: 'a' }, { t: 'b', g: false }, { t: 'c', c: false }]), 'abc');
    assert.deepEqual(normalizza([G('a'), G('b'), { t: 'c' }, { t: '', g: true }, { t: 'd' }]), [G('ab'), { t: 'cd' }]);
    assert.deepEqual(normalizza([{ t: 'a', link: 'https://a.it' }, { t: 'b', link: 'https://a.it' }, { t: 'c', link: 'https://b.it' }]), [{ t: 'ab', link: 'https://a.it' }, { t: 'c', link: 'https://b.it' }]);
    assert.deepEqual(normalizza([G('a')]), [G('a')]);
    const gia = normalizza([G('a'), { t: 'b' }]); assert.deepEqual(normalizza(gia), gia, 'idempotente');
  });
  it('testoSemplice, frammenti, righe', () => {
    assert.equal(testoSemplice([G('Ciao '), { t: 'mondo' }]), 'Ciao mondo'); assert.equal(testoSemplice('x'), 'x'); assert.equal(testoSemplice(''), '');
    assert.deepEqual(frammenti(''), []); assert.deepEqual(frammenti('x'), [{ t: 'x' }]);
    const r = dividiRighe([G('uno\ndue'), { t: '\ntre' }]);
    assert.deepEqual(r, [[G('uno')], [G('due')], 'tre']);
    assert.deepEqual(unisci(r), [G('uno'), { t: '\n' }, G('due'), { t: '\ntre' }], 'unisci e l\'inverso di dividiRighe');
    assert.deepEqual(dividiRighe(''), ['']);
  });
});

describe('testo ricco: formattazione di una selezione', () => {
  it('grassetto su una parte: spezza il frammento', () => {
    assert.deepEqual(formatta('Ciao mondo', 5, 10, { grassetto: true }).valore, [{ t: 'Ciao ' }, G('mondo')]);
    assert.deepEqual(formatta('Ciao mondo', 2, 7, { corsivo: true }).valore, [{ t: 'Ci' }, { t: 'ao mo', c: true }, { t: 'ndo' }]);
  });
  it('selezione che attraversa piu frammenti, e che copre tutto', () => {
    const v = normalizza([G('abc'), { t: 'def' }, { t: 'ghi', c: true }]);
    const r = formatta(v, 1, 8, { grassetto: true }).valore; // da "bc" (grassetto) a "gh" (corsivo), passando per "def"
    assert.deepEqual(r, [G('abcdef'), { t: 'gh', g: true, c: true }, { t: 'i', c: true }]);
    assert.equal(testoSemplice(r), 'abcdefghi');
    assert.deepEqual(formatta(v, 0, 9, { grassetto: false }).valore, normalizza([{ t: 'abcdef' }, { t: 'ghi', c: true }]));
    assert.equal(formatta('abc', 0, 3, { grassetto: true, corsivo: true }).valore.length, 1);
  });
  it('togliere il grassetto e riapplicarlo ricompone i frammenti (normalizzazione)', () => {
    const g = formatta('abcdef', 0, 6, { grassetto: true }).valore;
    const mezzo = formatta(g, 2, 4, { grassetto: false }).valore;
    assert.deepEqual(mezzo, [G('ab'), { t: 'cd' }, G('ef')]);
    assert.deepEqual(formatta(mezzo, 2, 4, { grassetto: true }).valore, [G('abcdef')]);
    assert.equal(formatta(g, 0, 6, { grassetto: false }).valore, 'abcdef', 'torna stringa semplice');
  });
  it('collegamento: applicato, sostituito, rimosso; indirizzo ripulito dagli spazi', () => {
    const l = formatta('vai al sito ora', 7, 11, { link: '  https://esempio.it  ' }).valore;
    assert.deepEqual(l, [{ t: 'vai al ' }, { t: 'sito', link: 'https://esempio.it' }, { t: ' ora' }]);
    assert.deepEqual(formatta(l, 7, 11, { link: 'mailto:a@b.it' }).valore[1], { t: 'sito', link: 'mailto:a@b.it' });
    assert.equal(formatta(l, 0, 15, { link: null }).valore, 'vai al sito ora');
    assert.equal(formatta('abc', 0, 3, { link: null }).valore, 'abc', 'togliere un link che non c\'e e un no-op');
  });
  it('link non validi rifiutati, testo invariato', () => {
    for (const u of ['javascript:alert(1)', 'data:text/html,x', 'ftp://a.it', 'sito.it', '', '   ', 5, undefined, {}]) no(formatta('abcdef', 0, 3, { link: u }));
    no(formatta('abcdef', 0, 3, { grassetto: true, link: 'javascript:1' }));
  });
  it('selezioni e formati non validi', () => {
    for (const [da, a] of [[2, 2], [3, 1], [-1, 2], [0, 7], [0.5, 2], [0, 2.5], [NaN, 2], [0, NaN], [undefined, 2], ['0', '2'], [null, 2], [Infinity, 3], [0, Infinity]]) no(formatta('abcdef', da, a, { grassetto: true }));
    for (const f of [null, undefined, {}, [], 'grassetto', 5, { grassetto: 'si' }, { grassetto: 1 }, { corsivo: null }, { colore: 'rosso' }, { grassetto: true, html: '<b>' }, { __proto__: { grassetto: true } }]) no(formatta('abcdef', 0, 3, f));
    for (const v of [null, undefined, 5, [{ t: 1 }], {}]) no(formatta(v, 0, 1, { grassetto: true }));
  });
  it('mai a meta di una coppia surrogata (emoji)', () => {
    const v = 'a😀b'; // 😀 = indici 1-2
    for (const [da, a] of [[2, 3], [1, 2], [2, 4]]) {
      const r = formatta(v, da, a, { grassetto: true }).valore;
      assert.equal(testoSemplice(r), v);
      for (const f of frammenti(r)) assert.ok(!/^[\udc00-\udfff]/.test(f.t) && !/[\ud800-\udbff]$/.test(f.t), JSON.stringify(f));
    }
  });
  it('formatoSelezione: dice cosa e attivo (per i pulsanti della barra)', () => {
    const v = normalizza([G('ab'), { t: 'cd', c: true, link: 'https://a.it' }, { t: 'ef', link: 'https://b.it' }]);
    assert.deepEqual(formatoSelezione(v, 0, 2), { grassetto: true, corsivo: false, link: null });
    assert.deepEqual(formatoSelezione(v, 0, 4), { grassetto: false, corsivo: false, link: 'misto' });
    assert.deepEqual(formatoSelezione(v, 2, 4), { grassetto: false, corsivo: true, link: 'https://a.it' });
    assert.deepEqual(formatoSelezione(v, 2, 6).link, 'misto');
    for (const [da, a] of [[1, 1], [3, 2], [-1, 2], [0, 99], [NaN, 1]]) assert.equal(formatoSelezione(v, da, a), null);
    assert.equal(formatoSelezione(5, 0, 1), null);
  });
});

describe('testo ricco nei blocchi: campi, comandi, annulla', () => {
  it('quali campi sono ricchi (e i titoli no)', () => {
    const ricchi = (tipo) => Object.entries(TIPI[tipo].campi).filter(([, s]) => s.tipo === 'testoRicco').map(([n]) => n);
    const vociRicche = (tipo) => Object.entries(TIPI[tipo].voci?.campi ?? {}).filter(([, s]) => s.tipo === 'testoRicco').map(([n]) => n);
    assert.deepEqual(ricchi('paragrafo'), ['testo']); assert.deepEqual(ricchi('avviso'), ['testo']); assert.deepEqual(ricchi('immagine-testo'), ['testo']);
    assert.deepEqual(vociRicche('elenco'), ['testo']); assert.deepEqual(vociRicche('schede'), ['testo']); assert.deepEqual(vociRicche('fisarmonica'), ['testo']);
    assert.deepEqual(vociRicche('flashcard'), ['fronte', 'retro']); assert.deepEqual(vociRicche('quiz'), ['testo']);
    assert.deepEqual(ricchi('titolo'), []); assert.equal(TIPI.titolo.campi.testo.tipo, 'testo');
    assert.equal(TIPI.schede.voci.campi.titolo.tipo, 'testo'); assert.equal(TIPI.quiz.campi.domanda.tipo, 'testo');
  });
  it('formattaSelezione sul paragrafo: stato aggiornato, un passo, annulla e ripristina', () => {
    const { bu, id, blocco } = unBlocco('paragrafo', { testo: 'Ciao a tutti' });
    bu.chiudiGruppo();
    const passi = bu.leggi().cronologia.passi;
    ok(bu.formattaSelezione(id, 'testo', 0, 4, { grassetto: true }));
    assert.deepEqual(blocco().testo, [G('Ciao'), { t: ' a tutti' }]);
    ok(bu.formattaSelezione(id, 'testo', 5, 6, { link: 'https://esempio.it' }));
    assert.equal(bu.leggi().cronologia.passi, passi + 2, 'un passo per comando');
    assert.equal(testoSemplice(blocco().testo), 'Ciao a tutti');
    ok(bu.annulla()); assert.deepEqual(blocco().testo, [G('Ciao'), { t: ' a tutti' }]);
    ok(bu.annulla()); assert.equal(blocco().testo, 'Ciao a tutti');
    ok(bu.ripristina()); ok(bu.ripristina());
    assert.deepEqual(blocco().testo[2], { t: 'a', link: 'https://esempio.it' });
    ok(bu.rimuoviLink(id, 'testo', 5, 6)); assert.deepEqual(blocco().testo, [G('Ciao'), { t: ' a tutti' }]);
    valido(bu.leggi().contenuti);
  });
  it('formattare cio che e gia formattato non crea passi (cambiato:false)', () => {
    const { bu, id } = unBlocco('paragrafo', { testo: 'abc' });
    ok(bu.formattaSelezione(id, 'testo', 0, 3, { grassetto: true }));
    const passi = bu.leggi().cronologia.passi;
    assert.equal(ok(bu.formattaSelezione(id, 'testo', 0, 3, { grassetto: true })).cambiato, false);
    assert.equal(ok(bu.rimuoviLink(id, 'testo', 0, 3)).cambiato, false);
    assert.equal(bu.leggi().cronologia.passi, passi);
  });
  it('formattare le voci: scheda, risposta del quiz, carta, voce di elenco (voceId)', () => {
    for (const [tipo, campo] of [['schede', 'testo'], ['fisarmonica', 'testo'], ['quiz', 'testo'], ['flashcard', 'retro'], ['flashcard', 'fronte'], ['elenco', 'testo']]) {
      const { bu, id, blocco } = unBlocco(tipo);
      const voce = blocco().voci[1];
      ok(bu.modificaVoce(id, voce.id, campo, 'Una voce'));
      ok(bu.formattaSelezione(id, campo, 2, 5, { corsivo: true }, voce.id));
      assert.deepEqual(blocco().voci[1][campo], [{ t: 'Un' }, { t: 'a v', c: true }, { t: 'oce' }], `${tipo}.${campo}`);
      assert.equal(blocco().voci[0][campo], '', 'le altre voci non cambiano');
      ok(bu.annulla()); assert.equal(blocco().voci[1][campo], 'Una voce');
    }
  });
  it('rifiuta campi senza formattazione (titoli), voci e campi inesistenti, id sbagliati', () => {
    const t = unBlocco('titolo', { testo: 'Titolo' });
    no(t.bu.formattaSelezione(t.id, 'testo', 0, 3, { grassetto: true }));
    const s = unBlocco('schede'); const v = s.blocco().voci[0];
    no(s.bu.formattaSelezione(s.id, 'titolo', 0, 1, { grassetto: true }, v.id)); // titolo di scheda: testo semplice
    no(s.bu.formattaSelezione(s.id, 'testo', 0, 1, { grassetto: true }, 'v-fantasma'));
    no(s.bu.formattaSelezione(s.id, 'finto', 0, 1, { grassetto: true }, v.id));
    no(s.bu.formattaSelezione('b-fantasma', 'testo', 0, 1, { grassetto: true }, v.id));
    const p = unBlocco('paragrafo', { testo: 'abc' });
    no(p.bu.formattaSelezione(p.id, 'testo', 0, 1, { grassetto: true }, 'v1')); // paragrafo senza voci
    for (const campo of [undefined, null, 5, {}, '__proto__', 'constructor', 'id', 'voci']) no(p.bu.formattaSelezione(p.id, campo, 0, 1, { grassetto: true }));
    for (const voceId of [{}, 5, '__proto__']) no(s.bu.formattaSelezione(s.id, 'testo', 0, 1, { grassetto: true }, voceId));
    no(C.formattaSelezione(null, 'x', 'testo', 0, 1, { grassetto: true }));
  });
  it('modificaCampo/modificaVoce accettano stringhe semplici e array; il valore salvato e canonico', () => {
    const { bu, id, blocco } = unBlocco('paragrafo');
    ok(bu.modificaCampo(id, 'testo', 'semplice')); assert.equal(blocco().testo, 'semplice');
    ok(bu.modificaCampo(id, 'testo', [{ t: 'a' }, { t: 'b', g: false }, G('c'), G('d')])); assert.deepEqual(blocco().testo, [{ t: 'ab' }, G('cd')]);
    ok(bu.modificaCampo(id, 'testo', [{ t: 'solo' }])); assert.equal(blocco().testo, 'solo');
    ok(bu.modificaCampo(id, 'testo', [])); assert.equal(blocco().testo, '');
    const prima = bu.leggi().contenuti;
    for (const x of [5, null, {}, [{ t: 5 }], [{ t: 'a', link: 'javascript:1' }], [{ t: 'a', html: '<b>' }]]) no(bu.modificaCampo(id, 'testo', x));
    assert.equal(bu.leggi().contenuti, prima);
    const q = unBlocco('quiz'); const r = q.blocco().voci[0];
    ok(q.bu.modificaVoce(q.id, r.id, 'testo', [G('Si')])); assert.deepEqual(q.blocco().voci[0].testo, [G('Si')]);
    no(q.bu.modificaVoce(q.id, r.id, 'testo', [{ t: 'x', link: 'data:x' }]));
    no(q.bu.modificaVoce(q.id, r.id, 'corretta', true));
  });
  it('scrittura ripetuta nello stesso campo ricco = un solo passo; la formattazione lo interrompe', () => {
    const { bu, id } = unBlocco('paragrafo'); bu.chiudiGruppo();
    const p0 = bu.leggi().cronologia.passi;
    for (const t of ['C', 'Ci', 'Cia', 'Ciao']) ok(bu.modificaCampo(id, 'testo', t));
    assert.equal(bu.leggi().cronologia.passi, p0 + 1);
    ok(bu.formattaSelezione(id, 'testo', 0, 4, { grassetto: true }));
    ok(bu.modificaCampo(id, 'testo', [G('Ciao'), { t: '!' }]));
    assert.equal(bu.leggi().cronologia.passi, p0 + 3);
    bu.annulla(); bu.annulla();
    assert.equal(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi[0].testo, 'Ciao');
  });
  it('ricerca e anteprime usano il testo semplice', () => {
    const { bu, id, blocco } = unBlocco('paragrafo', { testo: [G('Ciao '), { t: 'mondo' }] });
    assert.equal(testoPrincipale(blocco()), 'Ciao mondo'); assert.equal(typeof testoPrincipale(blocco()), 'string');
    assert.match(tuttoIlTesto(blocco()), /Ciao mondo/);
    const q = unBlocco('quiz'); ok(q.bu.modificaVoce(q.id, q.blocco().voci[0].id, 'testo', [G('Risposta'), { t: ' giusta' }]));
    assert.match(tuttoIlTesto(q.blocco()), /Risposta giusta/);
    for (const tipo of ELENCO_TIPI) assert.equal(typeof testoPrincipale(creaBlocco(tipo)), 'string');
    void bu; void id;
  });
  it('crea() normalizza i testi ricchi; blocco con testo ricco non valido rifiutato dalla validazione', () => {
    assert.deepEqual(creaBlocco('paragrafo', { testo: [G('a'), G('b')] }).testo, [G('ab')]);
    assert.deepEqual(creaBlocco('elenco', { voci: [{ testo: [G('x')] }] }).voci[0].testo, [G('x')]);
    assert.equal(validaBlocco({ ...creaBlocco('paragrafo'), testo: [{ t: 'a', link: 'javascript:1' }] }).ok, false);
    assert.equal(validaBlocco({ ...creaBlocco('paragrafo'), testo: 5 }).ok, false);
    assert.equal(validaBlocco(creaBlocco('paragrafo', { testo: [G('ok')] })).ok, true);
    assert.ok(validaBlocco(creaBlocco('paragrafo', { testo: [G('  ')] })).avvisi.length > 0, 'vuoto con soli spazi = da completare');
    assert.throws(() => creaBlocco('paragrafo', { colore: 'x' }));
  });
});

describe('salvataggio versione 2 e migrazione dalla v1', () => {
  // Un salvataggio v1 vero: testi semplici, nessuna delle impostazioni introdotte dopo.
  const NUOVI = { quiz: ['mescola', 'messaggioGiusto', 'messaggioSbagliato', 'punti'], fisarmonica: ['apriPrima', 'numera', 'apertureMultiple'], schede: ['orientamento'], flashcard: ['mescola'], immagine: ['proporzione'] };
  function comeV1(corso) {
    const c = structuredClone(corso);
    for (const cap of c.capitoli) for (const l of cap.lezioni) for (const b of l.blocchi) for (const n of NUOVI[b.tipo] ?? []) delete b[n];
    return { versione: 1, corso: c, tema: T.temaPredefinito() };
  }
  it('esporta scrive versione 2', () => {
    assert.equal(creaBuilder().esporta().versione, 2);
    assert.equal(creaBuilder({ corso: corsoDemo() }).esporta().versione, 2);
  });
  it('un salvataggio v1 si importa: campi nuovi ai valori di partenza, testi invariati, corso valido', () => {
    const v1 = JSON.parse(JSON.stringify(comeV1(corsoDemo())));
    assert.equal(C.validaCorso(v1.corso).ok, false, 'prima della migrazione manca qualcosa');
    const bu = creaBuilder(); ok(bu.importa(v1));
    const corso = bu.leggi().contenuti; valido(corso);
    const originale = corsoDemo();
    let visti = 0;
    corso.capitoli.forEach((cap, ci) => cap.lezioni.forEach((l, li) => l.blocchi.forEach((b, bi) => {
      const o = originale.capitoli[ci].lezioni[li].blocchi[bi];
      assert.equal(tuttoIlTesto(b), tuttoIlTesto(o), 'testo identico');
      for (const n of NUOVI[b.tipo] ?? []) { assert.deepEqual(b[n], TIPI[b.tipo].campi[n].predefinito, `${b.tipo}.${n}`); visti++; }
      assert.deepEqual(b.voci?.map((v) => v.id), o.voci?.map((v) => v.id), 'id delle voci invariati');
    })));
    assert.ok(visti >= 5, 'la demo contiene i tipi con impostazioni nuove');
    assert.equal(bu.esporta().versione, 2);
    assert.equal(bu.leggi().cronologia.passi, 0);
  });
  it('v1 -> v2 -> v1 -> v2 e stabile; il v2 riesportato si reimporta identico', () => {
    const bu = creaBuilder(); ok(bu.importa(JSON.parse(JSON.stringify(comeV1(corsoDemo())))));
    const e1 = JSON.parse(JSON.stringify(bu.esporta()));
    const bu2 = creaBuilder(); ok(bu2.importa(e1));
    assert.deepEqual(bu2.esporta(), e1);
  });
  it('v2 con testo ricco: sopravvive al giro JSON; testi non canonici vengono normalizzati', () => {
    const bu = creaBuilder(); const r = ok(bu.inserisciBlocco('paragrafo'));
    ok(bu.modificaCampo(r.id, 'testo', 'Ciao mondo')); ok(bu.formattaSelezione(r.id, 'testo', 0, 4, { grassetto: true }));
    const json = JSON.parse(JSON.stringify(bu.esporta()));
    const bu2 = creaBuilder(); ok(bu2.importa(json)); assert.deepEqual(bu2.leggi().contenuti, bu.leggi().contenuti);
    json.corso.capitoli[0].lezioni[0].blocchi[0].testo = [{ t: 'a' }, { t: 'b', g: false }];
    const bu3 = creaBuilder(); ok(bu3.importa(json)); assert.equal(bu3.leggi().contenuti.capitoli[0].lezioni[0].blocchi[0].testo, 'ab');
  });
  it('dati ostili in importazione: rifiutati senza lanciare, stato invariato', () => {
    const base = JSON.parse(JSON.stringify(creaBuilder({ corso: corsoDemo() }).esporta()));
    const mod = (f) => { const c = structuredClone(base); f(c); return c; };
    const blocco = (c, tipo) => c.corso.capitoli.flatMap((x) => x.lezioni.flatMap((l) => l.blocchi)).find((b) => b.tipo === tipo);
    const cattivi = [
      null, undefined, 5, 'x', [], {}, { versione: 0 }, { versione: 3, corso: base.corso }, { versione: '2', corso: base.corso }, { versione: 2 }, { versione: 2, corso: null },
      { versione: 2, corso: { capitoli: 5 } }, { versione: 2, corso: { capitoli: [null] } }, { versione: 1, corso: { ...base.corso, capitoli: [{ id: 'c', titolo: 't', lezioni: [{ id: 'l', titolo: 't', blocchi: [null, 5, 'x'] }] }] } },
      mod((c) => { blocco(c, 'paragrafo').testo = [{ t: 'a', link: 'javascript:alert(1)' }]; }),
      mod((c) => { blocco(c, 'paragrafo').testo = [{ t: 'a', html: '<img onerror=x>' }]; }),
      mod((c) => { blocco(c, 'paragrafo').testo = { t: 'a' }; }),
      mod((c) => { blocco(c, 'quiz').punti = 101; }),
      mod((c) => { blocco(c, 'quiz').punti = '10'; }),
      mod((c) => { blocco(c, 'quiz').mescola = 'si'; }),
      mod((c) => { blocco(c, 'fisarmonica').numera = 1; }),
      mod((c) => { blocco(c, 'schede').orientamento = 'diagonale'; }),
      mod((c) => { blocco(c, 'immagine').proporzione = '21:9'; }),
      mod((c) => { blocco(c, 'avviso').variante = '__proto__'; }),
      mod((c) => { blocco(c, 'quiz').voci[0].testo = [null]; }),
    ];
    const bu = creaBuilder({ corso: corsoDemo() }); const prima = bu.leggi().contenuti;
    for (const x of cattivi) { let r; assert.doesNotThrow(() => { r = bu.importa(x); }, JSON.stringify(x)?.slice(0, 80)); assert.equal(r.ok, false, JSON.stringify(x)?.slice(0, 80)); }
    assert.equal(bu.leggi().contenuti, prima);
  });
});

describe('trasformazioni: ogni coppia di tipi', () => {
  const tab = tabellaCompatibilita();
  const formattato = (tipo) => { // blocco con testo e formattazione in ogni campo ricco
    const def = TIPI[tipo], b = creaBlocco(tipo);
    for (const [n, s] of Object.entries(def.campi)) {
      if (s.tipo === 'testoRicco') b[n] = [G('Forte '), { t: `${tipo}-${n}`, c: true, link: 'https://esempio.it' }];
      else if (s.tipo === 'testo' && !s.media && !s.impostazione) b[n] = `T-${tipo}-${n}`;
    }
    b.voci = b.voci?.map((v, i) => Object.fromEntries(Object.entries(v).map(([n, x]) => {
      const s = def.voci.campi[n];
      return [n, s?.tipo === 'testoRicco' ? [G(`voce${i}`), { t: ` ${n}`, c: true }] : s?.tipo === 'testo' ? `T${i}-${n}` : x];
    })));
    return b;
  };
  it('le coppie dichiarate funzionano davvero: id conservato, blocco valido, testo conservato, perdite dichiarate in tabella', () => {
    let n = 0;
    for (const da of ELENCO_TIPI) {
      for (const a of tab[da].map((x) => x.a)) {
        const b = formattato(da);
        const r = trasformaBlocco(b, a);
        assert.equal(r.ok, true, `${da} -> ${a}: ${r.errore}`);
        assert.equal(r.blocco.id, b.id); assert.equal(r.blocco.tipo, a);
        assert.equal(validaBlocco(r.blocco).errori.length, 0, `${da} -> ${a}: ${validaBlocco(r.blocco).errori}`);
        for (const p of r.perdite) assert.ok(tab[da].find((x) => x.a === a).perde.includes(p), `${da} -> ${a}: "${p}" non dichiarata in tabella`);
        // ogni parola scritta dall'utente si ritrova, a meno che sia tra le perdite (testo alternativo dell'immagine)
        const dopo = tuttoIlTesto(r.blocco);
        for (const w of tuttoIlTesto(b).split(/\s+/).filter(Boolean)) {
          if (da === 'immagine-testo' && a === 'paragrafo' && w.startsWith('T-immagine-testo-alt')) continue; // perdita dichiarata
          if (da === 'quiz' && w.startsWith('T-quiz-spiegazione')) continue; // perdita dichiarata
          assert.ok(dopo.includes(w), `${da} -> ${a}: perso "${w}"`);
        }
        n++;
      }
    }
    assert.equal(n, Object.values(tab).reduce((s, x) => s + x.length, 0));
    assert.ok(n >= 28, `coppie verificate: ${n}`);
  });
  it('le coppie non dichiarate sono rifiutate (e anche da se stessi), senza lanciare', () => {
    let rifiutate = 0;
    for (const da of ELENCO_TIPI) for (const a of ELENCO_TIPI) {
      const dich = tab[da].some((x) => x.a === a);
      assert.equal(tipiCompatibili(da).includes(a), dich);
      if (dich) continue;
      const r = trasformaBlocco(creaBlocco(da), a);
      assert.equal(r.ok, false, `${da} -> ${a} doveva essere rifiutata`); assert.equal(typeof r.errore, 'string');
      rifiutate++;
    }
    assert.equal(rifiutate, ELENCO_TIPI.length ** 2 - Object.values(tab).reduce((s, x) => s + x.length, 0));
  });
  it('il quiz si trasforma solo in paragrafo ed elenco: domanda e risposte conservate, risposta corretta persa e dichiarata', () => {
    const q = creaBlocco('quiz', { domanda: 'Capitale d\'Italia?', spiegazione: 'Roma e la capitale.', voci: [{ testo: [G('Roma')], corretta: true }, { testo: 'Milano' }, { testo: 'Napoli' }] });
    const e = trasformaBlocco(q, 'elenco');
    assert.deepEqual(e.blocco.voci.map((v) => testoSemplice(v.testo)), ['Capitale d\'Italia?', 'Roma', 'Milano', 'Napoli']);
    assert.deepEqual(e.blocco.voci[1].testo, [G('Roma')], 'la formattazione delle risposte resta');
    assert.ok(e.perdite.includes('risposta corretta') && e.perdite.includes('spiegazione del quiz'));
    const p = trasformaBlocco(q, 'paragrafo');
    assert.equal(testoSemplice(p.blocco.testo), 'Capitale d\'Italia?\nRoma\nMilano\nNapoli'); assert.ok(p.perdite.includes('risposta corretta'));
    for (const a of ['titolo', 'avviso', 'schede', 'fisarmonica', 'flashcard', 'immagine', 'immagine-testo', 'video', 'quiz', 'separatore']) assert.equal(trasformaBlocco(q, a).ok, false, a);
    assert.equal(trasformaBlocco(creaBlocco('paragrafo'), 'quiz').ok, false);
    assert.equal(trasformaBlocco(creaBlocco('elenco'), 'quiz').ok, false);
    // senza spiegazione e con impostazioni predefinite, non si dichiara cio che non c'e
    const nudo = trasformaBlocco(creaBlocco('quiz', { domanda: 'D?' }), 'elenco').perdite;
    assert.ok(!nudo.includes('spiegazione del quiz') && !nudo.some((x) => x.startsWith('impostazione')));
    const imp = trasformaBlocco(creaBlocco('quiz', { domanda: 'D?', punti: 50, mescola: true }), 'elenco').perdite;
    assert.ok(imp.includes('impostazione "Punti"') && imp.includes('impostazione "Mescola le risposte"') && !imp.includes('impostazione "Messaggio se la risposta e giusta"'));
  });
  it('immagine-testo: verso immagine conserva immagine (e testo come didascalia), verso paragrafo conserva il testo', () => {
    const it = creaBlocco('immagine-testo', { src: 'data:image/png;base64,AA', alt: 'Un gatto', titolo: 'Il gatto', testo: [G('Dorme'), { t: ' molto' }], posizione: 'destra' });
    const i = trasformaBlocco(it, 'immagine').blocco;
    assert.equal(i.src, it.src); assert.equal(i.alt, 'Un gatto'); assert.equal(i.didascalia, 'Il gatto\nDorme molto');
    const p = trasformaBlocco(it, 'paragrafo');
    assert.equal(testoSemplice(p.blocco.testo), 'Il gatto\nDorme molto'); assert.deepEqual(frammenti(p.blocco.testo).slice(-2), [G('Dorme'), { t: ' molto' }]);
    assert.ok(p.perdite.includes('immagine e testo alternativo'));
    assert.ok(trasformaBlocco(it, 'immagine').perdite.includes("posizione dell'immagine") && trasformaBlocco(it, 'immagine').perdite.includes('grassetto del testo'));
    assert.deepEqual(trasformaBlocco(i, 'immagine-testo').blocco.src, it.src);
  });
  it('fisarmonica <-> schede <-> flashcard <-> elenco: id e testi conservati, giro completo senza perdita', () => {
    const f = creaBlocco('fisarmonica', { voci: [{ titolo: 'A', testo: [G('uno')] }, { titolo: 'B', testo: 'due' }] });
    const s = trasformaBlocco(f, 'schede').blocco, k = trasformaBlocco(s, 'flashcard').blocco, f2 = trasformaBlocco(k, 'fisarmonica').blocco;
    assert.deepEqual(f2.voci, f.voci);
    const e = trasformaBlocco(f, 'elenco');
    assert.deepEqual(e.blocco.voci.map((v) => testoSemplice(v.testo)), ['A: uno', 'B: due']);
    assert.deepEqual(e.blocco.voci.map((v) => v.id), f.voci.map((v) => v.id));
    assert.ok(e.perdite.some((x) => /distinzione tra titolo e testo/.test(x)));
    // elenco -> voci: ogni voce diventa il titolo, il testo resta da scrivere; nessun dato perso
    const el = creaBlocco('elenco', { voci: [{ testo: 'Primo' }, { testo: 'Secondo' }] });
    for (const a of ['schede', 'fisarmonica']) { const r = trasformaBlocco(el, a).blocco; assert.deepEqual(r.voci.map((v) => v.titolo), ['Primo', 'Secondo']); assert.deepEqual(r.voci.map((v) => v.id), el.voci.map((v) => v.id)); }
    assert.deepEqual(trasformaBlocco(el, 'flashcard').blocco.voci.map((v) => v.fronte), ['Primo', 'Secondo']);
  });
  it('formattazione: si conserva dove il tipo di arrivo la supporta, si elenca tra le perdite dove no', () => {
    const p = creaBlocco('paragrafo', { testo: [G('forte'), { t: ' dolce', c: true, link: 'https://a.it' }] });
    for (const a of ['avviso', 'elenco']) { const r = trasformaBlocco(p, a); assert.deepEqual(r.perdite.filter((x) => /del testo/.test(x)), [], a); assert.deepEqual(frammenti(r.blocco.testo ?? r.blocco.voci[0].testo), [G('forte'), { t: ' dolce', c: true, link: 'https://a.it' }]); }
    const t = trasformaBlocco(p, 'titolo');
    assert.equal(t.blocco.testo, 'forte dolce'); assert.deepEqual(t.perdite.filter((x) => /del testo/.test(x)).sort(), ['collegamenti del testo', 'corsivo del testo', 'grassetto del testo']);
    assert.deepEqual(trasformaBlocco(creaBlocco('paragrafo', { testo: [G('solo grassetto')] }), 'titolo').perdite, ['grassetto del testo']);
    assert.deepEqual(trasformaBlocco(creaBlocco('paragrafo', { testo: 'semplice' }), 'titolo').perdite, [], 'niente da perdere = nessuna perdita');
    assert.deepEqual(tab.paragrafo.find((x) => x.a === 'titolo').perde.filter((x) => /del testo/.test(x)).sort(), ['collegamenti del testo', 'corsivo del testo', 'grassetto del testo']);
    assert.ok(!tab.paragrafo.find((x) => x.a === 'avviso').perde.some((x) => /del testo/.test(x)));
    assert.ok(tab['immagine-testo'].find((x) => x.a === 'immagine').perde.includes('grassetto del testo'));
    assert.ok(tab.flashcard.find((x) => x.a === 'schede').perde.includes('grassetto del testo'), 'il fronte della carta diventa un titolo semplice');
    // dal titolo (semplice) a un tipo ricco: niente formattazione, niente perdita
    assert.deepEqual(trasformaBlocco(creaBlocco('titolo', { testo: 'T' }), 'paragrafo').perdite, []);
  });
  it('le impostazioni modificate che non hanno posto nel nuovo tipo sono perdite dichiarate', () => {
    const s = trasformaBlocco(creaBlocco('fisarmonica', { numera: true, apriPrima: true }), 'schede');
    assert.deepEqual(s.perdite.sort(), ['impostazione "Apri la prima voce"', 'impostazione "Numera le voci"']);
    assert.deepEqual(trasformaBlocco(creaBlocco('fisarmonica'), 'schede').perdite, []);
    assert.ok(trasformaBlocco(creaBlocco('schede', { orientamento: 'verticale' }), 'flashcard').perdite.includes('impostazione "Orientamento"'));
    assert.ok(trasformaBlocco(creaBlocco('flashcard', { mescola: true }), 'schede').perdite.includes('impostazione "Mescola le carte"'));
    assert.ok(trasformaBlocco(creaBlocco('immagine', { proporzione: '1:1' }), 'immagine-testo').perdite.includes('impostazione "Proporzioni"'));
  });
  it('sul builder: avviso con le perdite, un solo annulla riporta tutto com\'era (anche la formattazione)', () => {
    const { bu, id, blocco } = unBlocco('paragrafo', { testo: 'ciao bello' });
    ok(bu.formattaSelezione(id, 'testo', 0, 4, { grassetto: true }));
    const prima = blocco();
    const r = ok(bu.trasformaBlocco(id, 'titolo'));
    assert.match(r.avviso, /grassetto del testo/); assert.equal(blocco().tipo, 'titolo');
    ok(bu.annulla()); assert.deepEqual(blocco(), prima);
    const q = unBlocco('quiz'); assert.equal(q.bu.trasformaBlocco(q.id, 'schede').ok, false);
    assert.equal(q.blocco().tipo, 'quiz');
    valido(bu.leggi().contenuti);
  });
  it('input ostili: blocchi malformati non lanciano', () => {
    for (const b of [null, undefined, 5, {}, { tipo: 'finto' }, { tipo: 'paragrafo' }, { tipo: 'quiz', voci: 5 }, { tipo: 'elenco', voci: [null] }, { tipo: 'schede', voci: [{}] }, { tipo: 'immagine-testo', testo: null }]) {
      for (const a of ELENCO_TIPI) { let r; assert.doesNotThrow(() => { r = trasformaBlocco(b, a); }); assert.equal(typeof r.ok, 'boolean'); }
    }
    for (const a of [null, undefined, 5, {}, '__proto__', 'constructor']) assert.equal(trasformaBlocco(creaBlocco('paragrafo'), a).ok, false);
  });
});

describe('impostazioni dei blocchi: campi registrati', () => {
  const HOSTILI = [undefined, null, 5, -1, 1.5, NaN, Infinity, '', 'x', '__proto__', {}, [], [{ t: 'x' }], true, false, () => 1];
  const CONTROLLI = ['testo', 'scelta', 'interruttore', 'numero'];
  it('campi attesi per i tipi dell\'interfaccia', () => {
    const nomi = (t) => campiPannello(t).map((c) => c.nome);
    for (const n of ['mescola', 'messaggioGiusto', 'messaggioSbagliato', 'punti']) assert.ok(nomi('quiz').includes(n), `quiz.${n}`);
    for (const n of ['apriPrima', 'numera', 'apertureMultiple']) assert.ok(nomi('fisarmonica').includes(n), `fisarmonica.${n}`);
    assert.deepEqual(nomi('schede'), ['orientamento']); assert.deepEqual(nomi('flashcard'), ['mescola']);
    assert.ok(nomi('video').includes('didascalia')); assert.ok(!nomi('video').some((n) => /auto|partenza/i.test(n)), 'nessuna partenza automatica');
    for (const n of ['alt', 'didascalia', 'proporzione']) assert.ok(nomi('immagine').includes(n));
    assert.deepEqual(nomi('avviso'), ['variante']); assert.deepEqual(nomi('elenco'), ['stile']); assert.deepEqual(nomi('separatore'), ['stile']);
    assert.deepEqual(nomi('paragrafo'), []);
    assert.deepEqual(campiPannello('finto'), []); assert.deepEqual(campiPannello(null), []); assert.deepEqual(campiPannello('__proto__'), []);
  });
  it('il pannello si costruisce solo dal registro: ogni voce ha controllo, etichetta italiana, default e valori ammessi coerenti', () => {
    for (const tipo of ELENCO_TIPI) for (const c of campiPannello(tipo)) {
      const dove = `${tipo}.${c.nome}`;
      assert.ok(CONTROLLI.includes(c.tipo), `${dove}: controllo ${c.tipo}`);
      assert.equal(typeof c.etichetta, 'string'); assert.ok(c.etichetta.length > 2, dove);
      assert.equal(typeof c.effetto, 'string'); assert.ok(c.effetto.length > 5, `${dove}: manca l'effetto documentato`);
      assert.ok(Object.hasOwn(TIPI[tipo].campi, c.nome), `${dove}: non e un campo registrato`);
      assert.deepEqual(creaBlocco(tipo)[c.nome], c.predefinito, `${dove}: il default del pannello e quello del blocco`);
      if (c.tipo === 'scelta') { assert.ok(c.valori.length >= 2 && c.valori.includes(c.predefinito), dove); assert.equal(new Set(c.valori).size, c.valori.length); }
      if (c.tipo === 'interruttore') assert.equal(typeof c.predefinito, 'boolean', dove);
      if (c.tipo === 'numero') assert.ok(Number.isInteger(c.min) && Number.isInteger(c.max) && c.min < c.max && c.predefinito >= c.min && c.predefinito <= c.max, dove);
      assert.ok(Object.isFrozen(c));
    }
    assert.ok(Object.isFrozen(campiPannello('quiz')));
  });
  it('ogni campo: i valori ammessi si applicano, i non ammessi sono rifiutati e lo stato resta lo stesso', () => {
    let provati = 0;
    for (const tipo of ELENCO_TIPI) for (const c of campiPannello(tipo)) {
      const { bu, id, blocco } = unBlocco(tipo);
      const ammessi = c.tipo === 'scelta' ? c.valori : c.tipo === 'interruttore' ? [true, false] : c.tipo === 'numero' ? [c.min, c.max, Math.round((c.min + c.max) / 2)] : tipo === 'video' && c.nome === 'url' ? ['https://esempio.it/v', ''] : ['Un testo', '', 'a'.repeat(5000)]; // l'indirizzo del video vuole uno schema
      for (const v of ammessi) { ok(bu.modificaCampo(id, c.nome, v)); assert.deepEqual(blocco()[c.nome], v, `${tipo}.${c.nome}=${v}`); valido(bu.leggi().contenuti); provati++; }
      const fuori = c.tipo === 'scelta' ? [...HOSTILI.filter((x) => !c.valori.includes(x)), 'valore-non-ammesso']
        : c.tipo === 'interruttore' ? HOSTILI.filter((x) => typeof x !== 'boolean').concat(['true', 'false', 0, 1])
          : c.tipo === 'numero' ? [...HOSTILI.filter((x) => !(Number.isInteger(x) && x >= c.min && x <= c.max)), c.min - 1, c.max + 1, String(c.min), '10']
            : HOSTILI.filter((x) => typeof x !== 'string');
      const prima = bu.leggi().contenuti;
      for (const v of fuori) { assert.equal(bu.modificaCampo(id, c.nome, v).ok, false, `${tipo}.${c.nome}=${String(v)}`); provati++; }
      assert.equal(bu.leggi().contenuti, prima);
      // annullabile
      ok(bu.modificaCampo(id, c.nome, ammessi[ammessi.length - 1])); bu.chiudiGruppo();
    }
    assert.ok(provati > 300, `valori provati: ${provati}`);
  });
  it('quiz: punti 0-100, estremi inclusi, default 10; messaggi con i testi di partenza', () => {
    const q = creaBlocco('quiz');
    assert.equal(q.punti, 10); assert.equal(q.mescola, false); assert.equal(q.messaggioGiusto, 'Risposta corretta!'); assert.equal(q.messaggioSbagliato, 'Risposta non corretta.');
    for (const p of [0, 100, 50]) assert.equal(validaBlocco({ ...q, punti: p }).ok, true);
    for (const p of [-1, 101, 1.5, '10', null, NaN]) assert.equal(validaBlocco({ ...q, punti: p }).ok, false, String(p));
    assert.doesNotMatch(tuttoIlTesto(q), /Risposta corretta|non corretta/, 'i messaggi sono impostazioni, non contenuto');
  });
  it('valori di partenza degli altri tipi', () => {
    const f = creaBlocco('fisarmonica'); assert.deepEqual([f.apriPrima, f.numera, f.apertureMultiple], [false, false, false]);
    assert.equal(creaBlocco('schede').orientamento, 'automatico'); assert.equal(creaBlocco('flashcard').mescola, false);
    assert.equal(creaBlocco('immagine').proporzione, 'tema'); assert.equal(creaBlocco('avviso').variante, 'info');
    assert.equal(creaBlocco('elenco').stile, 'puntato'); assert.equal(creaBlocco('separatore').stile, 'linea'); assert.equal(creaBlocco('titolo').livello, 2);
    assert.equal(creaBlocco('video').didascalia, '');
  });
  it('immagine: il testo alternativo e obbligatorio, se manca c\'e un avviso chiaro (anche per immagine e testo)', () => {
    for (const tipo of ['immagine', 'immagine-testo']) {
      const v = validaBlocco(creaBlocco(tipo));
      assert.ok(v.avvisi.some((a) => /testo alternativo/.test(a)), tipo);
      assert.equal(validaBlocco(creaBlocco(tipo, { alt: 'Un cane' })).avvisi.some((a) => /testo alternativo/.test(a)), false);
      assert.equal(validaBlocco(creaBlocco(tipo, { alt: '   ' })).avvisi.some((a) => /testo alternativo/.test(a)), true, 'solo spazi = manca');
    }
    assert.equal(TIPI.immagine.campi.alt.richiesto, true);
  });
  it('un campo di un altro tipo non si puo impostare (niente impostazioni inventate)', () => {
    const { bu, id } = unBlocco('paragrafo');
    for (const n of ['mescola', 'punti', 'numera', 'orientamento', 'proporzione', 'autoplay', 'partenzaAutomatica', 'tipo', 'id', 'voci']) assert.equal(bu.modificaCampo(id, n, true).ok, false, n);
    const v = unBlocco('video');
    for (const n of ['autoplay', 'partenzaAutomatica', 'avvioAutomatico']) assert.equal(v.bu.modificaCampo(v.id, n, true).ok, false, n);
  });
  it('mescola (quiz e flashcard): ordine deterministico per seme, permutazione; spento = ordine originale', () => {
    for (const tipo of ['quiz', 'flashcard']) {
      const spento = creaBlocco(tipo, { voci: Array.from({ length: 8 }, () => ({})) });
      assert.deepEqual(ordineVoci(spento, 7), [0, 1, 2, 3, 4, 5, 6, 7]);
      const acceso = { ...spento, mescola: true };
      const a = ordineVoci(acceso, 7);
      assert.deepEqual([...a].sort((x, y) => x - y), [0, 1, 2, 3, 4, 5, 6, 7]);
      assert.deepEqual(ordineVoci(acceso, 7), a, 'stesso seme, stesso ordine');
      const ordini = new Set(Array.from({ length: 30 }, (_, s) => ordineVoci(acceso, s).join()));
      assert.ok(ordini.size > 10, 'semi diversi, ordini diversi');
    }
    for (const x of [null, undefined, {}, { mescola: true }, { mescola: true, voci: [] }, { mescola: 'si', voci: [{}, {}] }]) assert.doesNotThrow(() => ordineVoci(x, NaN));
    assert.deepEqual(ordineVoci({ mescola: true, voci: [{}] }, 1), [0]);
    for (const seme of [undefined, null, NaN, -5, 1.5, 'x', 2 ** 40]) assert.equal(ordineVoci({ mescola: true, voci: [{}, {}, {}, {}] }, seme).length, 4);
  });
  it('esitoQuiz: punti solo se giusta, messaggio e spiegazione scelti dalle impostazioni', () => {
    const q = creaBlocco('quiz', { domanda: 'D', spiegazione: 'Perche si', punti: 25, messaggioGiusto: 'Bravo!', messaggioSbagliato: '' });
    const [giusta, sbagliata] = [q.voci[0], q.voci[1]];
    assert.deepEqual(esitoQuiz(q, giusta.id), { ok: true, corretta: true, punti: 25, messaggio: 'Bravo!', spiegazione: 'Perche si', rispostaCorrettaId: giusta.id });
    const e = esitoQuiz(q, sbagliata.id); assert.equal(e.corretta, false); assert.equal(e.punti, 0); assert.equal(e.messaggio, '');
    assert.equal(esitoQuiz({ ...q, punti: 0 }, giusta.id).punti, 0);
    for (const [b, id] of [[null, 'x'], [creaBlocco('paragrafo'), 'x'], [q, 'fantasma'], [q, undefined], [{ tipo: 'quiz' }, 'x'], [q, '__proto__']]) assert.equal(esitoQuiz(b, id).ok, false);
  });
  it('fisarmonica: apri la prima voce e piu voci aperte', () => {
    const f = creaBlocco('fisarmonica'); const [a, b, c] = f.voci.map((v) => v.id);
    assert.deepEqual(vociAperteIniziali(f), []); assert.deepEqual(vociAperteIniziali({ ...f, apriPrima: true }), [a]);
    assert.deepEqual(vociAperteIniziali({ ...f, apriPrima: true, voci: [] }), []); assert.deepEqual(vociAperteIniziali(creaBlocco('schede')), []);
    assert.deepEqual(alternaVoce(f, [], a), [a]); assert.deepEqual(alternaVoce(f, [a], b), [b], 'una sola aperta');
    assert.deepEqual(alternaVoce(f, [a], a), []);
    const m = { ...f, apertureMultiple: true };
    assert.deepEqual(alternaVoce(m, [a], b), [a, b]); assert.deepEqual(alternaVoce(m, [a, b], a), [b]); assert.deepEqual(alternaVoce(m, [a, b], c), [a, b, c]);
    assert.deepEqual(alternaVoce(m, [a], 'fantasma'), [a]); assert.deepEqual(alternaVoce(null, [a], a), [a]);
  });
  it('proporzione dell\'immagine: del blocco, oppure del tema', () => {
    const t = T.temaPredefinito();
    assert.equal(T.proporzioneImmagine(t, 'tema'), '16 / 9'); assert.equal(T.proporzioneImmagine(t), '16 / 9');
    assert.equal(T.proporzioneImmagine(t, '1:1'), '1 / 1'); assert.equal(T.proporzioneImmagine(t, 'originale'), 'auto');
    const t2 = T.modificaTema(t, 'immagini.proporzione', '4:3').tema;
    assert.equal(T.proporzioneImmagine(t2, 'tema'), '4 / 3'); assert.equal(T.proporzioneImmagine(t2, '16:9'), '16 / 9');
    for (const v of ['21:9', null, '__proto__', 'constructor', {}]) assert.equal(T.proporzioneImmagine(t, v), '16 / 9', String(v));
    for (const v of TIPI.immagine.campi.proporzione.valori) assert.ok(T.proporzioneImmagine(t, v));
  });
  it('duplicaVoce delle risposte del quiz: nuovo id, mai corretta, subito dopo l\'originale', () => {
    const { bu, id, blocco } = unBlocco('quiz');
    const [giusta, altra] = blocco().voci;
    ok(bu.modificaVoce(id, giusta.id, 'testo', [G('Roma')]));
    const r = ok(bu.duplicaVoce(id, giusta.id));
    const q = blocco();
    assert.equal(q.voci.length, 4); assert.equal(q.voci[1].id, r.id); assert.notEqual(r.id, giusta.id);
    assert.deepEqual(q.voci[1].testo, [G('Roma')]); assert.equal(q.voci[1].corretta, false); assert.equal(q.voci[0].corretta, true);
    assert.equal(q.voci.filter((v) => v.corretta).length, 1);
    assert.equal(new Set(q.voci.map((v) => v.id)).size, 4);
    assert.equal(bu.leggi().selezione.voceId, r.id, 'la copia e selezionata');
    ok(bu.duplicaVoce(id, altra.id)); assert.equal(blocco().voci.filter((v) => v.corretta).length, 1);
    ok(bu.annulla()); ok(bu.annulla()); assert.equal(blocco().voci.length, 3);
    no(bu.duplicaVoce(id, 'fantasma')); no(bu.duplicaVoce('fantasma', giusta.id)); no(bu.duplicaVoce(id, undefined));
    valido(bu.leggi().contenuti);
  });
});

describe('tema: ogni opzione ha effetto reale', () => {
  const t0 = T.temaPredefinito();
  const impronta = (t) => JSON.stringify([T.temaToCssVars(t), T.temaToAttributi(t)]);
  const ALT = { 'colori.primario': ['#b3411a', '#7dd3fc'], 'colori.sfondo': ['#fffaf5', '#0f172a'], 'colori.testo': ['#2b1a12', '#e2e8f0'], 'colori.accento': ['#0f766e', '#fbbf24'], 'pulsanti.raggio': [0, 20, 40], 'immagini.raggio': [0, 20, 40] };
  it('ogni foglia del tema ha un\'opzione, e ogni opzione cambia variabili CSS o attributi', () => {
    const foglie = []; const visita = (o, p) => { for (const [k, v] of Object.entries(o)) { const q = p ? `${p}.${k}` : k; if (v && typeof v === 'object') visita(v, q); else if (q !== 'preset') foglie.push(q); } }; visita(t0, '');
    assert.deepEqual(foglie.sort(), Object.keys(T.OPZIONI_TEMA).sort(), 'nessuna impostazione senza opzione, nessuna opzione senza impostazione');
  });
  it('ogni valore ammesso produce un risultato diverso dagli altri (nessun valore morto)', () => {
    for (const [percorso, spec] of Object.entries(T.OPZIONI_TEMA)) {
      const valori = spec.tipo === 'scelta' ? spec.valori : ALT[percorso];
      assert.ok(valori?.length >= 2, percorso);
      const viste = new Set(valori.map((v) => impronta(T.modificaTema(t0, percorso, v).tema)));
      assert.equal(viste.size, valori.length, `${percorso}: valori con lo stesso effetto`);
    }
  });
  it('gli attributi e le variabili elencati sono quelli documentati', () => {
    assert.deepEqual(Object.keys(T.temaToAttributi(t0)).sort(), ['data-tema-animazioni', 'data-tema-fisarmonica', 'data-tema-schede']);
    const v = T.temaToCssVars(t0);
    assert.equal(T.temaToAttributi(T.modificaTema(t0, 'interazioni.schede', 'pillole').tema)['data-tema-schede'], 'pillole');
    assert.equal(T.temaToAttributi(T.modificaTema(t0, 'interazioni.fisarmonica', 'riquadri').tema)['data-tema-fisarmonica'], 'riquadri');
    assert.equal(T.temaToCssVars(T.modificaTema(t0, 'tipografia.famiglia', 'serif').tema)['--tema-font'].startsWith("'Iowan"), true);
    assert.notEqual(T.temaToCssVars(T.modificaTema(t0, 'immagini.ombra', 'marcata').tema)['--tema-immagine-ombra'], v['--tema-immagine-ombra']);
  });
});
