// Prove del nucleo (nessuna interfaccia). Avvio: node --test prove/
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../core/contenuti.js';
import { TIPI, ELENCO_TIPI, CATEGORIE, creaBlocco, validaBlocco, cercaTipi, tuttoIlTesto, testoPrincipale } from '../core/tipi-blocco.js';
import { trasformaBlocco, trasformaBloccoNelCorso as trasformaBloccoNelCorsoDi, tipiCompatibili, tabellaCompatibilita } from '../core/trasformazioni.js';
import { creaCronologia } from '../core/cronologia.js';
import * as S from '../core/selezione.js';
import * as T from '../core/tema.js';
import { MODELLI, applicaModello, creaBlocchiModello } from '../core/modelli.js';
import { creaBuilder } from '../core/stato.js';
import { corsoDemo, generaCorso, generaLezione, titoloLungo, paragrafoEnorme } from '../core/demo-dati.js';
import { nuovoId } from '../core/id.js';
import { svgSegnaposto } from '../core/segnaposto.js';

// ---------- utilita ----------
const profondo = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(profondo); } return o; };
const MAX_MS = 100;
const tempi = [];
function misura(nome, fn) {
  const t0 = performance.now();
  const r = fn();
  const ms = performance.now() - t0;
  tempi.push([nome, ms]);
  assert.ok(ms < MAX_MS, `${nome}: ${ms.toFixed(1)} ms (limite ${MAX_MS})`);
  return r;
}
const valido = (corso) => { const v = C.validaCorso(corso); assert.ok(v.ok, v.errori?.join('; ')); };
const ok = (r) => { assert.equal(r.ok, true, r.errore); return r; };
const rifiutata = (r, prima) => { assert.equal(r.ok, false); assert.equal(typeof r.errore, 'string'); if (prima !== undefined) assert.equal(r.stato, prima); return r; };
// Corso con un capitolo e una lezione, piu un blocco di ogni tipo (per le prove sulle operazioni).
function corsoConTutti() {
  let s = C.nuovoCorso('Prova').stato;
  const lez = s.capitoli[0].lezioni[0].id;
  for (const t of ELENCO_TIPI) s = ok(C.inserisciBlocco(s, lez, undefined, t)).stato;
  return { s, lez, blocchi: () => C.trovaLezione(s, lez).lezione.blocchi };
}
const primo = (s, tipo) => C.lezioniPiatte(s).flatMap((x) => x.lezione.blocchi).find((b) => b.tipo === tipo);

// ---------- registro dei tipi ----------
describe('registro dei tipi di blocco', () => {
  it('ha esattamente i 12 tipi richiesti', () => {
    assert.deepEqual([...ELENCO_TIPI].sort(), ['avviso', 'elenco', 'fisarmonica', 'flashcard', 'immagine', 'immagine-testo', 'paragrafo', 'quiz', 'schede', 'separatore', 'titolo', 'video'].sort());
    for (const t of ELENCO_TIPI) assert.ok(CATEGORIE.some((c) => c.id === TIPI[t].categoria), `categoria di ${t}`);
  });
  it('crea blocchi validi, con id unici, per ogni tipo', () => {
    const visti = new Set();
    for (const t of ELENCO_TIPI) {
      const b = creaBlocco(t);
      assert.equal(b.tipo, t);
      const v = validaBlocco(b);
      assert.ok(v.ok, `${t}: ${v.errori}`);
      for (const id of [b.id, ...(b.voci ?? []).map((x) => x.id)]) { assert.ok(!visti.has(id)); visti.add(id); }
    }
  });
  it('rispetta i minimi: 3 schede, 3 sezioni, 2 carte, quiz con 3 risposte e una sola corretta', () => {
    assert.equal(creaBlocco('schede').voci.length, 3);
    assert.equal(creaBlocco('fisarmonica').voci.length, 3);
    assert.equal(creaBlocco('flashcard').voci.length, 2);
    const q = creaBlocco('quiz');
    assert.equal(q.voci.length, 3);
    assert.equal(q.voci.filter((v) => v.corretta).length, 1);
  });
  it('valida: rifiuta tipi e campi sbagliati senza lanciare', () => {
    for (const x of [null, undefined, 5, 'x', {}, { tipo: 'inesistente' }, { tipo: 'titolo' }, []]) assert.equal(validaBlocco(x).ok, false);
    assert.equal(validaBlocco({ ...creaBlocco('titolo'), livello: 9 }).ok, false);
    assert.equal(validaBlocco({ ...creaBlocco('paragrafo'), testo: 5 }).ok, false);
    assert.equal(validaBlocco({ ...creaBlocco('schede'), voci: [] }).ok, false);
    assert.equal(validaBlocco({ ...creaBlocco('schede'), voci: [null] }).ok, false);
    const q = creaBlocco('quiz');
    assert.equal(validaBlocco({ ...q, voci: q.voci.map((v) => ({ ...v, corretta: true })) }).ok, false, 'due corrette');
    const senza = validaBlocco({ ...q, voci: q.voci.map((v) => ({ ...v, corretta: false })) });
    assert.ok(senza.ok && senza.avvisi.some((a) => /corretta/i.test(a)), 'nessuna corretta = avviso');
    assert.equal(validaBlocco({ ...q, voci: [q.voci[0], q.voci[0]] }).ok, false, 'id voci duplicati');
  });
  it('segnala come avviso i campi richiesti vuoti', () => {
    assert.ok(validaBlocco(creaBlocco('paragrafo')).avvisi.length > 0);
    assert.equal(validaBlocco(creaBlocco('paragrafo', { testo: 'ciao' })).avvisi.length, 0);
  });
  it('crea con valori iniziali e rifiuta campi non ammessi', () => {
    assert.equal(creaBlocco('titolo', { testo: 'Ciao', livello: 1 }).livello, 1);
    assert.throws(() => creaBlocco('titolo', { colore: 'rosso' }), /non ammesso/);
  });
  it('testoPrincipale e tuttoIlTesto', () => {
    assert.equal(testoPrincipale(creaBlocco('titolo', { testo: 'T' })), 'T');
    assert.equal(testoPrincipale(null), '');
    assert.match(tuttoIlTesto(creaBlocco('quiz', { domanda: 'D?' })), /D\?/);
  });
  it('ricerca nella libreria: senza accenti, per parola chiave, query vuota = tutti', () => {
    assert.equal(cercaTipi('').length, 12);
    assert.ok(cercaTipi('faq').includes('fisarmonica'));
    assert.ok(cercaTipi('VERIFICA').includes('quiz'));
    assert.ok(cercaTipi('e').length > 0);
    assert.deepEqual(cercaTipi('zzzzqqq'), []);
    assert.ok(cercaTipi('pìù').length >= 0);
    assert.ok(cercaTipi('Fisarmonica').includes('fisarmonica'));
  });
  it('segnaposto: SVG data-URI senza rete, con testo escapato', () => {
    const u = svgSegnaposto('<script>"x"&', 3);
    assert.ok(u.startsWith('data:image/svg+xml'));
    assert.ok(!decodeURIComponent(u).includes('<script>'));
  });
});

// ---------- corso, capitoli, lezioni ----------
describe('corso, capitoli, lezioni', () => {
  it('nuovo corso: un capitolo, una lezione vuota (pagina vuota)', () => {
    const r = ok(C.nuovoCorso());
    assert.equal(r.stato.capitoli.length, 1);
    assert.equal(r.stato.capitoli[0].lezioni[0].blocchi.length, 0);
    assert.equal(r.lezioneId, r.stato.capitoli[0].lezioni[0].id);
    valido(r.stato);
    assert.equal(C.nuovoCorso(5).ok, false);
  });
  it('rinomina corso, capitolo, lezione; invariato se uguale', () => {
    const s = profondo(C.nuovoCorso('A').stato);
    const cap = s.capitoli[0].id, lez = s.capitoli[0].lezioni[0].id;
    assert.equal(ok(C.rinominaCorso(s, 'B')).stato.titolo, 'B');
    assert.equal(ok(C.rinominaCapitolo(s, cap, 'Cap')).stato.capitoli[0].titolo, 'Cap');
    assert.equal(ok(C.rinominaLezione(s, lez, 'Lez')).stato.capitoli[0].lezioni[0].titolo, 'Lez');
    for (const r of [C.rinominaCorso(s, 'A'), C.rinominaCapitolo(s, cap, 'Capitolo 1'), C.rinominaLezione(s, lez, 'Lezione 1')]) { assert.equal(ok(r).cambiato, false); assert.equal(r.stato, s); }
    rifiutata(C.rinominaCorso(s, 5), s); rifiutata(C.rinominaCapitolo(s, 'no', 'x'), s); rifiutata(C.rinominaLezione(s, lez, null), s);
  });
  it('capitoli: aggiungi, sposta (su, giu, indice), elimina con vincolo di una lezione', () => {
    let s = profondo(C.nuovoCorso().stato);
    const r1 = ok(C.aggiungiCapitolo(s)); s = profondo(r1.stato);
    s = profondo(ok(C.aggiungiCapitolo(s, 'Terzo')).stato);
    const [a, b, c] = s.capitoli.map((x) => x.id);
    assert.deepEqual(ok(C.spostaCapitolo(s, c, 'su')).stato.capitoli.map((x) => x.id), [a, c, b]);
    assert.deepEqual(ok(C.spostaCapitolo(s, a, 'giu')).stato.capitoli.map((x) => x.id), [b, a, c]);
    assert.deepEqual(ok(C.spostaCapitolo(s, a, 2)).stato.capitoli.map((x) => x.id), [b, c, a]);
    assert.equal(ok(C.spostaCapitolo(s, a, 'su')).cambiato, false);
    rifiutata(C.spostaCapitolo(s, a, 7), s); rifiutata(C.spostaCapitolo(s, 'no', 0), s);
    // b e c sono vuoti: si eliminano; a ha l'unica lezione: non si puo eliminare
    const senzaB = ok(C.eliminaCapitolo(s, b)).stato;
    assert.equal(senzaB.capitoli.length, 2);
    rifiutata(C.eliminaCapitolo(senzaB, a), senzaB);
    valido(senzaB);
  });
  it('lezioni: aggiungi (fine, indice), duplica a fondo, sposta, elimina', () => {
    let s = profondo(C.nuovoCorso().stato);
    const cap = s.capitoli[0].id;
    s = profondo(ok(C.aggiungiLezione(s, cap, 'Seconda')).stato);
    s = profondo(ok(C.aggiungiLezione(s, cap, 'Prima', 0)).stato);
    assert.deepEqual(s.capitoli[0].lezioni.map((l) => l.titolo), ['Prima', 'Lezione 1', 'Seconda']);
    const [l0, l1, l2] = s.capitoli[0].lezioni.map((l) => l.id);
    s = profondo(ok(C.inserisciBlocco(s, l1, undefined, 'quiz')).stato);
    const dup = ok(C.duplicaLezione(s, l1));
    assert.equal(dup.indice, 2);
    const copia = C.trovaLezione(dup.stato, dup.id).lezione;
    assert.equal(copia.titolo, 'Lezione 1 (copia)');
    assert.equal(copia.blocchi.length, 1);
    assert.notEqual(copia.blocchi[0].id, C.trovaLezione(s, l1).lezione.blocchi[0].id, 'id nuovi');
    assert.notDeepEqual(copia.blocchi[0].voci.map((v) => v.id), C.trovaLezione(s, l1).lezione.blocchi[0].voci.map((v) => v.id));
    valido(dup.stato);
    assert.deepEqual(ok(C.spostaLezione(s, l0, 'giu')).stato.capitoli[0].lezioni.map((l) => l.id), [l1, l0, l2]);
    assert.deepEqual(ok(C.spostaLezione(s, l2, { capitoloId: cap, indice: 0 })).stato.capitoli[0].lezioni.map((l) => l.id), [l2, l0, l1]);
    assert.equal(ok(C.spostaLezione(s, l0, 'su')).cambiato, false);
    rifiutata(C.spostaLezione(s, l0, { capitoloId: cap, indice: 3 }), s);
    rifiutata(C.spostaLezione(s, l0, 'altrove'), s);
    const el = ok(C.eliminaLezione(s, l1));
    assert.equal(el.lezioneId, l2, 'vicina = la successiva');
    assert.equal(ok(C.eliminaLezione(s, l2)).lezioneId, l1, "l'ultima: la precedente");
  });
  it('lezioni tra capitoli: sposta attraversando il bordo e verso un capitolo vuoto', () => {
    let s = profondo(C.nuovoCorso().stato);
    s = profondo(ok(C.aggiungiCapitolo(s)).stato);
    const [c0, c1] = s.capitoli.map((c) => c.id);
    const l = s.capitoli[0].lezioni[0].id;
    const giu = ok(C.spostaLezione(s, l, 'giu')).stato;
    assert.equal(giu.capitoli[0].lezioni.length, 0);
    assert.equal(giu.capitoli[1].lezioni[0].id, l);
    assert.equal(ok(C.spostaLezione(giu, l, 'su')).stato.capitoli[0].lezioni[0].id, l);
    assert.equal(ok(C.spostaLezione(s, l, { capitoloId: c1, indice: 0 })).stato.capitoli[1].lezioni[0].id, l);
    valido(giu);
    // eliminare un capitolo seleziona una lezione esistente
    const r = ok(C.eliminaCapitolo(giu, c0));
    assert.ok(C.trovaLezione(r.stato, r.lezioneId));
    assert.equal(c1, r.stato.capitoli[0].id);
  });
  it("l'ultima lezione del corso non si elimina", () => {
    const s = C.nuovoCorso().stato;
    rifiutata(C.eliminaLezione(s, s.capitoli[0].lezioni[0].id), s);
  });
});

// ---------- blocchi ----------
describe('operazioni sui blocchi', () => {
  it('inserisci: in fondo, in mezzo, in testa; per ogni tipo; senza mutare lo stato precedente', () => {
    const s0 = profondo(C.nuovoCorso().stato);
    const lez = s0.capitoli[0].lezioni[0].id;
    let s = s0;
    for (const t of ELENCO_TIPI) s = profondo(ok(C.inserisciBlocco(s, lez, undefined, t)).stato);
    assert.equal(s0.capitoli[0].lezioni[0].blocchi.length, 0, 'stato iniziale intatto');
    assert.deepEqual(C.trovaLezione(s, lez).lezione.blocchi.map((b) => b.tipo), ELENCO_TIPI);
    const mezzo = ok(C.inserisciBlocco(s, lez, 3, 'separatore'));
    assert.equal(mezzo.indice, 3);
    assert.equal(C.trovaLezione(mezzo.stato, lez).lezione.blocchi[3].id, mezzo.id);
    assert.equal(C.trovaLezione(ok(C.inserisciBlocco(s, lez, 0, 'titolo')).stato, lez).lezione.blocchi[0].tipo, 'titolo');
    valido(s);
  });
  it('inserisci con valori iniziali; rifiuta id imposti, campi non ammessi e valori sbagliati', () => {
    const s = C.nuovoCorso().stato, lez = s.capitoli[0].lezioni[0].id;
    const r = ok(C.inserisciBlocco(s, lez, 0, 'paragrafo', { testo: 'Ciao' }));
    assert.equal(primo(r.stato, 'paragrafo').testo, 'Ciao');
    const conId = ok(C.inserisciBlocco(r.stato, lez, 0, 'paragrafo', { id: r.id, testo: 'x' }));
    assert.notEqual(conId.id, r.id, "l'id non si impone da fuori");
    valido(conId.stato);
    rifiutata(C.inserisciBlocco(s, lez, 0, 'paragrafo', { colore: 'rosso' }), s);
    rifiutata(C.inserisciBlocco(s, lez, 0, 'paragrafo', { testo: 5 }), s);
    rifiutata(C.inserisciBlocco(s, lez, 0, 'schede', { voci: [] }), s);
    rifiutata(C.inserisciBlocco(s, lez, 0, 'paragrafo', 'stringa'), s);
    rifiutata(C.inserisciBlocco(s, lez, 0, 'quiz', { voci: [{ corretta: true }, { corretta: true }] }), s);
  });
  it('duplica: copia subito dopo, id nuovi (anche delle voci), dati uguali', () => {
    const { s, lez } = corsoConTutti();
    for (const orig of C.trovaLezione(s, lez).lezione.blocchi) {
      const r = ok(C.duplicaBlocco(s, orig.id));
      const { blocco: copia, bi } = C.trovaBlocco(r.stato, r.id);
      assert.equal(bi, C.trovaBlocco(s, orig.id).bi + 1);
      assert.notEqual(copia.id, orig.id);
      const { id: _a, voci: va, ...ra } = orig; const { id: _b, voci: vb, ...rb } = copia;
      assert.deepEqual(rb, ra);
      assert.deepEqual((vb ?? []).map(({ id, ...v }) => v), (va ?? []).map(({ id, ...v }) => v));
      for (const v of vb ?? []) assert.ok(!va.some((x) => x.id === v.id));
      valido(r.stato);
    }
  });
  it('sposta: su, giu, indice, ai bordi non fa nulla (ok con avviso), indici sbagliati rifiutati', () => {
    const { s, lez, blocchi } = corsoConTutti();
    const ids = blocchi().map((b) => b.id);
    const ord = (r) => C.trovaLezione(r.stato, lez).lezione.blocchi.map((b) => b.id);
    assert.deepEqual(ord(ok(C.spostaBlocco(s, ids[1], 'su'))).slice(0, 2), [ids[1], ids[0]]);
    assert.deepEqual(ord(ok(C.spostaBlocco(s, ids[0], 'giu'))).slice(0, 2), [ids[1], ids[0]]);
    assert.equal(ord(ok(C.spostaBlocco(s, ids[0], 11)))[11], ids[0]);
    const bordo = ok(C.spostaBlocco(s, ids[0], 'su'));
    assert.equal(bordo.cambiato, false); assert.equal(bordo.stato, s); assert.equal(typeof bordo.avviso, 'string');
    assert.equal(ok(C.spostaBlocco(s, ids[11], 'giu')).cambiato, false);
    for (const d of [-1, 12, 1.5, '1', null, undefined, {}, NaN, 'altro']) rifiutata(C.spostaBlocco(s, ids[3], d), s);
  });
  it('elimina: uno alla volta fino a pagina vuota, poi si reinserisce', () => {
    let { s, lez } = corsoConTutti();
    const blocchi = () => C.trovaLezione(s, lez).lezione.blocchi;
    while (blocchi().length) { const r = ok(C.eliminaBlocco(s, blocchi().at(-1).id)); s = r.stato; assert.equal(r.lezioneId, lez); }
    assert.equal(blocchi().length, 0);
    s = C.nuovoCorso().stato; // pagina vuota
    const lez2 = s.capitoli[0].lezioni[0].id;
    const r = ok(C.inserisciBlocco(s, lez2, undefined, 'paragrafo'));
    assert.equal(C.trovaLezione(ok(C.eliminaBlocco(r.stato, r.id)).stato, lez2).lezione.blocchi.length, 0);
  });
  it('modifica campo: whitelist; id, tipo e voci non modificabili', () => {
    const { s } = corsoConTutti();
    const t = primo(s, 'titolo');
    assert.equal(primo(ok(C.modificaCampoBlocco(s, t.id, 'testo', 'Nuovo')).stato, 'titolo').testo, 'Nuovo');
    assert.equal(primo(ok(C.modificaCampoBlocco(s, t.id, 'livello', 3)).stato, 'titolo').livello, 3);
    for (const [campo, v] of [['id', 'x'], ['tipo', 'paragrafo'], ['voci', []], ['colore', 'rosso'], ['__proto__', {}], ['constructor', 'x'], [5, 'x'], ['livello', '2'], ['livello', 7], ['testo', 5], ['testo', null]]) {
      rifiutata(C.modificaCampoBlocco(s, t.id, campo, v), s);
    }
    assert.equal(ok(C.modificaCampoBlocco(s, t.id, 'testo', t.testo)).cambiato, false);
    rifiutata(C.modificaCampoBlocco(s, 'inesistente', 'testo', 'x'), s);
    const av = primo(s, 'avviso');
    rifiutata(C.modificaCampoBlocco(s, av.id, 'variante', 'rosso'), s);
    assert.equal(primo(ok(C.modificaCampoBlocco(s, av.id, 'variante', 'attenzione')).stato, 'avviso').variante, 'attenzione');
  });
});

// ---------- voci ----------
describe('voci: schede, fisarmoniche, flashcard, elenchi, quiz', () => {
  const comuni = [['schede', 3, 1], ['fisarmonica', 3, 1], ['flashcard', 2, 1], ['elenco', 3, 1], ['quiz', 3, 2]];
  for (const [tipo, n, min] of comuni) {
    it(`${tipo}: aggiungi, duplica, sposta, modifica, rimuovi fino al minimo (${min})`, () => {
      let s = profondo(C.nuovoCorso().stato);
      const lez = s.capitoli[0].lezioni[0].id;
      const r = ok(C.inserisciBlocco(s, lez, undefined, tipo)); s = profondo(r.stato);
      const voci = () => C.trovaBlocco(s, r.id).blocco.voci;
      assert.equal(voci().length, n);
      const campo = Object.keys(TIPI[tipo].voci.campi)[0];
      const a = ok(C.aggiungiVoce(s, r.id)); s = profondo(a.stato);
      assert.equal(voci().length, n + 1); assert.equal(voci().at(-1).id, a.id);
      const inMezzo = ok(C.aggiungiVoce(s, r.id, 0)); assert.equal(C.trovaBlocco(inMezzo.stato, r.id).blocco.voci[0].id, inMezzo.id);
      const d = ok(C.duplicaVoce(s, r.id, voci()[0].id)); s = profondo(d.stato);
      assert.equal(voci()[1].id, d.id);
      if (tipo === 'quiz') assert.equal(voci()[1].corretta, false, 'la copia non e la corretta');
      assert.equal(voci().length, n + 2);
      const ids = voci().map((v) => v.id);
      assert.deepEqual(C.trovaBlocco(ok(C.spostaVoce(s, r.id, ids[0], 'giu')).stato, r.id).blocco.voci.map((v) => v.id).slice(0, 2), [ids[1], ids[0]]);
      assert.equal(ok(C.spostaVoce(s, r.id, ids[0], 'su')).cambiato, false);
      rifiutata(C.spostaVoce(s, r.id, ids[0], 99), s);
      s = profondo(ok(C.modificaVoce(s, r.id, ids[2], campo, 'Modificata')).stato);
      assert.equal(voci()[2][campo], 'Modificata');
      rifiutata(C.modificaVoce(s, r.id, ids[2], 'id', 'x'), s);
      rifiutata(C.modificaVoce(s, r.id, ids[2], campo, 5), s);
      rifiutata(C.modificaVoce(s, r.id, 'no', campo, 'x'), s);
      while (voci().length > min) s = profondo(ok(C.rimuoviVoce(s, r.id, voci().at(-1).id)).stato);
      rifiutata(C.rimuoviVoce(s, r.id, voci()[0].id), s);
      valido(s);
    });
  }
  it('i blocchi senza voci rifiutano le operazioni sulle voci', () => {
    const { s } = corsoConTutti();
    const p = primo(s, 'paragrafo');
    for (const r of [C.aggiungiVoce(s, p.id), C.duplicaVoce(s, p.id, 'x'), C.rimuoviVoce(s, p.id, 'x'), C.spostaVoce(s, p.id, 'x', 'su'), C.modificaVoce(s, p.id, 'x', 'testo', 'a')]) rifiutata(r, s);
  });
  it('quiz: una sola corretta, avviso se si elimina la corretta, impostaRispostaCorretta', () => {
    let s = profondo(C.nuovoCorso().stato);
    const r = ok(C.inserisciBlocco(s, s.capitoli[0].lezioni[0].id, undefined, 'quiz')); s = profondo(r.stato);
    const voci = () => C.trovaBlocco(s, r.id).blocco.voci;
    const corretta = voci().find((v) => v.corretta);
    const altra = voci().find((v) => !v.corretta);
    s = profondo(ok(C.impostaRispostaCorretta(s, r.id, altra.id)).stato);
    assert.deepEqual(voci().filter((v) => v.corretta).map((v) => v.id), [altra.id], 'una sola corretta');
    assert.equal(ok(C.impostaRispostaCorretta(s, r.id, altra.id)).cambiato, false);
    rifiutata(C.impostaRispostaCorretta(s, r.id, 'no'), s);
    rifiutata(C.impostaRispostaCorretta(s, primo(corsoConTutti().s, 'paragrafo').id, 'x'));
    const el = ok(C.rimuoviVoce(s, r.id, altra.id));
    assert.match(el.avviso, /corretta/i);
    assert.ok(el.stato !== s);
    assert.equal(validaBlocco(C.trovaBlocco(el.stato, r.id).blocco).avvisi.length > 0, true);
    // eliminare una risposta sbagliata: nessun avviso
    assert.equal(ok(C.rimuoviVoce(s, r.id, corretta.id)).avviso, undefined);
    // da 3 a 2 risposte si puo, a 1 no
    s = profondo(ok(C.rimuoviVoce(s, r.id, corretta.id)).stato);
    rifiutata(C.rimuoviVoce(s, r.id, voci()[0].id), s);
    // la corretta non si imposta con modificaVoce
    rifiutata(C.modificaVoce(s, r.id, voci()[0].id, 'corretta', true), s);
  });
});

// ---------- input ostili ----------
describe('input ostili: mai eccezioni, stato invariato, ok:false', () => {
  const garbage = [undefined, null, 0, -1, 1.5, NaN, 1e9, '', 'nope', '__proto__', 'constructor', {}, [], true, () => 1, { capitoloId: 'x', indice: 0 }];
  const demo = profondo(corsoDemo());
  const b = primo(demo, 'quiz');
  const lez = C.lezioniPiatte(demo)[0].lezione;
  const operazioni = Object.entries(C).filter(([n, f]) => typeof f === 'function' && !['trovaLezione', 'trovaBlocco', 'trovaCapitolo', 'lezioniPiatte', 'sostituisciLezione', 'sostituisciBlocco', 'totaleLezioni', 'nuovoCorso', 'validaCorso'].includes(n));
  it('ogni operazione con argomenti spazzatura restituisce {ok} e non lancia; se ok lo stato resta valido', () => {
    let chiamate = 0;
    for (const [nome, f] of operazioni) {
      for (const g of garbage) {
        for (const prefisso of [[], [lez.id], [b.id], [b.id, b.voci[0].id], [demo.capitoli[0].id]]) {
          const args = [...prefisso, g, g, g];
          let r;
          assert.doesNotThrow(() => { r = f(demo, ...args); }, `${nome}(${args.map(String)})`);
          chiamate++;
          assert.equal(typeof r.ok, 'boolean', nome);
          if (!r.ok) { assert.equal(r.stato, demo, nome); assert.equal(typeof r.errore, 'string'); } else valido(r.stato);
        }
      }
    }
    assert.ok(chiamate > 1000);
  });
  it('stato non valido in ingresso: rifiutato', () => {
    for (const bad of [null, undefined, 5, 'x', {}, { capitoli: 5 }, { capitoli: [null] }, { capitoli: [{ lezioni: [null] }] }]) {
      const senzaCapitoli = !Array.isArray(bad?.capitoli);
      for (const [nome, f] of operazioni) {
        let r;
        assert.doesNotThrow(() => { r = f(bad, 'a', 'b', 'c'); }, nome);
        assert.equal(typeof r.ok, 'boolean', nome);
        if (senzaCapitoli) assert.equal(r.ok, false, nome);
      }
      assert.equal(C.validaCorso(bad).ok, false);
    }
  });
  it('id inesistenti, campo non ammesso, indice fuori range: ok:false', () => {
    const s = demo;
    rifiutata(C.eliminaBlocco(s, 'fantasma'), s);
    rifiutata(C.duplicaBlocco(s, 'fantasma'), s);
    rifiutata(C.spostaBlocco(s, 'fantasma', 0), s);
    rifiutata(C.inserisciBlocco(s, 'fantasma', 0, 'titolo'), s);
    rifiutata(C.inserisciBlocco(s, lez.id, 0, 'tipo-finto'), s);
    rifiutata(C.inserisciBlocco(s, lez.id, 999, 'titolo'), s);
    rifiutata(C.inserisciBlocco(s, lez.id, -1, 'titolo'), s);
    rifiutata(C.modificaCampoBlocco(s, b.id, 'campoFinto', 'x'), s);
    rifiutata(C.aggiungiVoce(s, b.id, 99), s);
    rifiutata(C.aggiungiLezione(s, 'fantasma'), s);
    rifiutata(C.eliminaLezione(s, 'fantasma'), s);
    rifiutata(C.duplicaLezione(s, 'fantasma'), s);
    rifiutata(C.eliminaCapitolo(s, 'fantasma'), s);
  });
  it('il builder rifiuta tutto cio che e ostile senza lanciare e senza sporcare la cronologia', () => {
    const bu = creaBuilder({ corso: corsoDemo() });
    const prima = bu.leggi().contenuti;
    const idb = bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi[0].id;
    const prove = [
      () => bu.eliminaBlocco('x'), () => bu.modificaCampo(idb, 'colore', 'x'), () => bu.modificaCampo(idb, '__proto__', 'x'), () => bu.spostaBlocco(idb, 999),
      () => bu.inserisciBlocco('finto'), () => bu.inserisciBlocco('titolo', { indice: 999 }), () => bu.trasformaBlocco(idb, 'quiz'), () => bu.trasformaBlocco('x', 'paragrafo'),
      () => bu.apriLezione('x'), () => bu.seleziona('x'), () => bu.bloccoVicino('__proto__'), () => bu.bloccoVicino(undefined), () => bu.voceVicina('constructor'),
      () => bu.modificaTema('colori.finto', '#fff'), () => bu.modificaTema('colori.primario', 'rosso'), () => bu.modificaTema('pulsanti.raggio', 99), () => bu.modificaTema('__proto__', 1),
      () => bu.applicaPreset('finto'), () => bu.impostaUi('finto', true), () => bu.impostaUi('modalita', 'altro'), () => bu.importa(null), () => bu.importa({ versione: 1, corso: { capitoli: [null] } }),
      () => bu.importa({ versione: 1, corso: corsoDemo(), tema: { x: 1 } }), () => bu.nuovaLezioneDaModello('x', 'introduzione'), () => bu.applicaModello('x', 'introduzione'),
      () => bu.annulla(), () => bu.ripristina(),
    ];
    for (const p of prove) { let r; assert.doesNotThrow(() => { r = p(); }); assert.equal(r.ok, false); assert.equal(typeof r.errore, 'string'); }
    assert.equal(bu.leggi().contenuti, prima);
    assert.equal(bu.leggi().cronologia.passi, 0);
  });
});

// ---------- trasformazioni ----------
describe('trasformazioni di tipo', () => {
  const tab = tabellaCompatibilita();
  it('tabella dei compatibili: testo, immagine, voci (+ elenco), quiz verso paragrafo/elenco; video e separatore nessuno', () => {
    const a = (t) => tab[t].map((x) => x.a).sort();
    assert.deepEqual(a('titolo'), ['avviso', 'elenco', 'paragrafo']);
    assert.deepEqual(a('paragrafo'), ['avviso', 'elenco', 'titolo']);
    assert.deepEqual(a('avviso'), ['elenco', 'paragrafo', 'titolo']);
    assert.deepEqual(a('elenco'), ['avviso', 'fisarmonica', 'flashcard', 'paragrafo', 'schede', 'titolo']);
    assert.deepEqual(a('immagine'), ['immagine-testo']);
    assert.deepEqual(a('immagine-testo'), ['immagine', 'paragrafo']);
    assert.deepEqual(a('schede'), ['elenco', 'fisarmonica', 'flashcard']);
    assert.deepEqual(a('fisarmonica'), ['elenco', 'flashcard', 'schede']);
    assert.deepEqual(a('flashcard'), ['elenco', 'fisarmonica', 'schede']);
    assert.deepEqual(a('quiz'), ['elenco', 'paragrafo']);
    for (const t of ['video', 'separatore']) assert.deepEqual(tab[t], []);
    // coerente con tipiCompatibili; la compatibilita NON e sempre simmetrica (quiz e immagine-testo -> paragrafo vanno solo in un verso)
    for (const da of ELENCO_TIPI) assert.deepEqual(tipiCompatibili(da), tab[da].map((x) => x.a));
    assert.ok(!tipiCompatibili('paragrafo').includes('quiz') && !tipiCompatibili('elenco').includes('quiz'));
    assert.ok(!tipiCompatibili('paragrafo').includes('immagine-testo'));
    assert.deepEqual(tipiCompatibili('finto'), []); assert.deepEqual(tipiCompatibili(null), []);
    assert.deepEqual(tipiCompatibili(creaBlocco('titolo')), tab.titolo.map((x) => x.a));
  });
  it('ogni coppia compatibile conserva id e testo; ogni coppia incompatibile e rifiutata', () => {
    for (const da of ELENCO_TIPI) {
      for (const a of ELENCO_TIPI) {
        const piena = creaBlocco(da, da === 'titolo' ? { testo: 'Un titolo', livello: 3 } : undefined);
        const b = Object.assign(piena, {}); // blocco con contenuto
        const conTesto = da === 'paragrafo' ? { ...b, testo: 'Riga uno\nRiga due' } : da === 'immagine' ? { ...b, alt: 'Alt', didascalia: 'Dida' } : da === 'immagine-testo' ? { ...b, alt: 'Alt', titolo: 'Tit', testo: 'Corpo', posizione: 'destra' } : da === 'avviso' ? { ...b, titolo: 'Att', testo: 'Corpo', variante: 'attenzione' } : da === 'elenco' ? { ...b, stile: 'numerato', voci: b.voci.map((v, i) => ({ ...v, testo: `Punto ${i}` })) } : da === 'schede' || da === 'fisarmonica' ? { ...b, voci: b.voci.map((v, i) => ({ ...v, titolo: `T${i}`, testo: `X${i}` })) } : da === 'flashcard' ? { ...b, voci: b.voci.map((v, i) => ({ ...v, fronte: `F${i}`, retro: `R${i}` })) } : b;
        const r = trasformaBlocco(conTesto, a);
        if (da === a) { assert.equal(r.ok, false); continue; }
        if (!tab[da].some((x) => x.a === a)) { assert.equal(r.ok, false, `${da} -> ${a}`); continue; }
        assert.equal(r.ok, true, `${da} -> ${a}: ${r.errore}`);
        assert.equal(r.blocco.id, conTesto.id, 'id conservato');
        assert.equal(r.blocco.tipo, a);
        assert.ok(validaBlocco(r.blocco).ok, `${da} -> ${a} valido`);
        // il testo scritto dall'utente sopravvive (a meno di spazi/ritorni a capo)
        const parole = (x) => tuttoIlTesto(x).split(/\s+/).filter(Boolean).filter((w) => !/^(Un|titolo|Dida)$/.test(w) || tuttoIlTesto(x).includes(w));
        const persoDichiarato = (w) => (da === 'immagine-testo' && a === 'paragrafo' && w === 'Alt'); // l'immagine e il suo testo alternativo non hanno posto in un paragrafo (dichiarato)
        for (const w of parole(conTesto)) assert.ok(persoDichiarato(w) || tuttoIlTesto(r.blocco).includes(w), `${da} -> ${a}: perso "${w}"`);
        assert.ok(Array.isArray(r.perdite));
        // la tabella dichiara in anticipo almeno cio che si perde davvero
        for (const p of r.perdite) assert.ok(tab[da].find((x) => x.a === a).perde.includes(p), `${da} -> ${a}: "${p}" non dichiarata`);
      }
    }
  });
  it('i dati delle voci si conservano (id, testi) tra schede, fisarmonica e flashcard', () => {
    const s = creaBlocco('schede', { voci: [{ titolo: 'A', testo: 'a' }, { titolo: 'B', testo: 'b' }] });
    const f = trasformaBlocco(s, 'flashcard').blocco;
    assert.deepEqual(f.voci.map(({ id, fronte, retro }) => [id, fronte, retro]), s.voci.map((v) => [v.id, v.titolo, v.testo]));
    const indietro = trasformaBlocco(f, 'schede').blocco;
    assert.deepEqual(indietro, s);
  });
  it('perdite dichiarate: dimensione titolo, tipo avviso, elenco numerato, ritorni a capo, posizione immagine', () => {
    assert.deepEqual(trasformaBlocco(creaBlocco('titolo', { testo: 'T', livello: 1 }), 'paragrafo').perdite, ['dimensione del titolo']);
    assert.deepEqual(trasformaBlocco(creaBlocco('titolo', { testo: 'T', livello: 2 }), 'paragrafo').perdite, []);
    assert.ok(trasformaBlocco(creaBlocco('avviso', { variante: 'importante', testo: 't' }), 'paragrafo').perdite.includes('tipo di avviso (colore e icona)'));
    assert.ok(trasformaBlocco(creaBlocco('elenco', { stile: 'numerato' }), 'paragrafo').perdite.includes("stile numerato dell'elenco"));
    assert.ok(trasformaBlocco(creaBlocco('paragrafo', { testo: 'a\nb' }), 'titolo').perdite.length > 0);
    assert.ok(trasformaBlocco(creaBlocco('immagine-testo', { posizione: 'destra' }), 'immagine').perdite.includes("posizione dell'immagine"));
    assert.equal(trasformaBlocco(creaBlocco('paragrafo', { testo: 'a\nb\nc' }), 'elenco').blocco.voci.length, 3);
    assert.equal(trasformaBlocco(creaBlocco('elenco'), 'paragrafo').ok, true);
  });
  it('sul corso: avviso con le perdite, stato aggiornato, posizione invariata; non lancia', () => {
    const { s, lez } = corsoConTutti();
    const av = primo(s, 'avviso');
    const i = C.trovaBlocco(s, av.id).bi;
    const s2 = ok(C.modificaCampoBlocco(s, av.id, 'variante', 'importante')).stato;
    const r = ok(trasformaBloccoNelCorsoDi(s2, av.id, 'paragrafo'));
    assert.match(r.avviso, /tipo di avviso/);
    assert.equal(C.trovaBlocco(r.stato, av.id).bi, i);
    assert.equal(C.trovaBlocco(r.stato, av.id).blocco.tipo, 'paragrafo');
    assert.equal(r.lezioneId, lez);
    valido(r.stato);
    assert.equal(trasformaBloccoNelCorsoDi(s, 'fantasma', 'paragrafo').ok, false);
    assert.equal(trasformaBloccoNelCorsoDi(null, 'x', 'paragrafo').ok, false);
    assert.equal(trasformaBloccoNelCorsoDi(s, av.id, 'quiz').ok, false);
    assert.equal(trasformaBloccoNelCorsoDi(s, av.id, 'finto').ok, false);
    assert.equal(trasformaBloccoNelCorsoDi(s, av.id, 'avviso').ok, false);
  });
});

// ---------- cronologia ----------
describe('cronologia: annulla e ripristina', () => {
  it('la cronologia di base: registra, annulla, ripristina, nuovo passo taglia il ripristino', () => {
    const h = creaCronologia(0);
    assert.equal(h.info().puoAnnullare, false);
    assert.equal(h.annulla().ok, false);
    assert.equal(h.ripristina().ok, false);
    h.registra(1, { etichetta: 'a' }); h.registra(2, { etichetta: 'b' });
    assert.equal(h.info().etichettaAnnulla, 'b');
    assert.equal(h.annulla().valore, 1);
    assert.equal(h.info().etichettaRipristina, 'b');
    assert.equal(h.ripristina().valore, 2);
    h.annulla(); h.registra(9, { etichetta: 'c' });
    assert.equal(h.info().puoRipristinare, false);
    assert.equal(h.registra(9), false, 'stesso valore: nessun passo');
    assert.equal(h.corrente(), 9);
  });
  it('raggruppa la digitazione in un solo passo; chiudiGruppo e altri passi lo spezzano', () => {
    const h = creaCronologia('');
    for (const t of ['c', 'ci', 'cia', 'ciao']) h.registra(t, { gruppo: 'g' });
    assert.equal(h.info().passi, 1);
    assert.equal(h.annulla().valore, '');
    h.ripristina();
    h.chiudiGruppo(); h.registra('ciao!', { gruppo: 'g' });
    assert.equal(h.info().passi, 2);
    h.registra('altro', {}); h.registra('altro!', { gruppo: 'g' });
    assert.equal(h.info().passi, 4);
    // gruppo diverso: due passi; finestra di tempo scaduta: due passi
    const h2 = creaCronologia(0); h2.registra(1, { gruppo: 'a' }); h2.registra(2, { gruppo: 'b' });
    assert.equal(h2.info().passi, 2);
    let t = 0; const h3 = creaCronologia(0, { finestraMs: 1000, ora: () => t });
    h3.registra(1, { gruppo: 'a' }); t = 500; h3.registra(2, { gruppo: 'a' }); t = 5000; h3.registra(3, { gruppo: 'a' });
    assert.equal(h3.info().passi, 2);
  });
  it('limite di 200 passi', () => {
    const h = creaCronologia(0);
    for (let i = 1; i <= 350; i++) h.registra(i);
    assert.equal(h.info().passi, 200);
    let n = 0; while (h.annulla().ok) n++;
    assert.equal(n, 200);
    assert.equal(h.corrente(), 150);
    n = 0; while (h.ripristina().ok) n++;
    assert.equal(n, 200); assert.equal(h.corrente(), 350);
  });
  it('builder: limite 200 predefinito', () => {
    const bu = creaBuilder();
    const lez = bu.leggi().selezione.lezioneId;
    for (let i = 0; i < 230; i++) ok(bu.inserisciBlocco('separatore', { lezioneId: lez }));
    assert.equal(bu.leggi().cronologia.passi, 200);
    let n = 0; while (bu.annulla().ok) n++;
    assert.equal(n, 200);
    assert.equal(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.length, 30);
  });
  it('builder: ogni operazione e annullabile e ripristinabile e riporta esattamente lo stato di prima', () => {
    const bu = creaBuilder({ corso: corsoDemo() });
    const cap = bu.leggi().contenuti.capitoli[0].id;
    const lez = bu.leggi().contenuti.capitoli[0].lezioni[0].id;
    bu.apriLezione(lez);
    const blocco = () => C.trovaLezione(bu.leggi().contenuti, lez).lezione.blocchi;
    const quiz = () => blocco().find((b) => b.tipo === 'quiz');
    const operazioni = [
      () => bu.rinominaCorso('Altro nome'), () => bu.aggiungiCapitolo('Nuovo'), () => bu.rinominaCapitolo(cap, 'Rinominato'), () => bu.spostaCapitolo(cap, 'giu'),
      () => bu.aggiungiLezione(cap, 'Nuova'), () => bu.rinominaLezione(lez, 'Rin'), () => bu.duplicaLezione(lez), () => bu.spostaLezione(lez, 'giu'),
      () => bu.inserisciBlocco('quiz'), () => bu.duplicaBlocco(blocco()[2].id), () => bu.spostaBlocco(blocco()[2].id, 'su'), () => bu.eliminaBlocco(blocco().find((b) => b.tipo === 'separatore').id),
      () => bu.modificaCampo(blocco()[0].id, 'testo', 'Cambiato'), () => bu.trasformaBlocco(blocco().find((b) => b.tipo === 'paragrafo').id, 'avviso'),
      () => bu.aggiungiVoce(quiz().id), () => bu.duplicaVoce(quiz().id, quiz().voci[0].id), () => bu.spostaVoce(quiz().id, quiz().voci[0].id, 'giu'),
      () => bu.modificaVoce(quiz().id, quiz().voci[0].id, 'testo', 'Nuova risposta'), () => bu.impostaRispostaCorretta(quiz().id, quiz().voci.find((v) => !v.corretta).id), () => bu.rimuoviVoce(quiz().id, quiz().voci[2].id),
      () => bu.modificaTema('colori.primario', '#ff0000'), () => bu.applicaPreset('notte'), () => bu.applicaModello(lez, 'verifica', { modo: 'sostituisci' }), () => bu.nuovaLezioneDaModello(cap, 'introduzione'),
      () => bu.eliminaLezione(lez), () => bu.eliminaCapitolo(cap),
    ];
    const istantanee = [];
    for (const [i, op] of operazioni.entries()) {
      istantanee.push(bu.leggi());
      const r = op();
      assert.equal(r.ok, true, `operazione ${i}: ${r.errore}`);
      assert.ok(bu.leggi().contenuti !== istantanee.at(-1).contenuti || bu.leggi().tema !== istantanee.at(-1).tema, `operazione ${i} non ha cambiato nulla`);
      bu.chiudiGruppo();
      valido(bu.leggi().contenuti);
    }
    const finale = bu.leggi();
    for (let i = operazioni.length - 1; i >= 0; i--) {
      assert.equal(bu.annulla().ok, true);
      assert.equal(bu.leggi().contenuti, istantanee[i].contenuti, `annulla ${i}`);
      assert.equal(bu.leggi().tema, istantanee[i].tema);
      valido(bu.leggi().contenuti);
      const s = bu.leggi().selezione;
      assert.ok(!s.lezioneId || C.trovaLezione(bu.leggi().contenuti, s.lezioneId), `selezione dopo annulla ${i}`);
    }
    assert.equal(bu.leggi().cronologia.puoAnnullare, false);
    for (let i = 0; i < operazioni.length; i++) assert.equal(bu.ripristina().ok, true);
    assert.equal(bu.leggi().contenuti, finale.contenuti);
    assert.equal(bu.leggi().tema, finale.tema);
    assert.equal(bu.ripristina().ok, false);
  });
  it('builder: digitare in un campo = un solo annulla; uscire dal campo chiude il gruppo', () => {
    const bu = creaBuilder();
    const id = ok(bu.inserisciBlocco('paragrafo')).id;
    let t = '';
    for (const c of 'Buongiorno a tutti') { t += c; ok(bu.modificaCampo(id, 'testo', t)); }
    assert.equal(bu.leggi().cronologia.passi, 2);
    bu.chiudiGruppo();
    ok(bu.modificaCampo(id, 'testo', t + '!'));
    assert.equal(bu.leggi().cronologia.passi, 3);
    ok(bu.annulla());
    assert.equal(C.trovaBlocco(bu.leggi().contenuti, id).blocco.testo, 'Buongiorno a tutti');
    ok(bu.annulla());
    assert.equal(C.trovaBlocco(bu.leggi().contenuti, id).blocco.testo, '');
    // anche i titoli (rinomina) e le voci
    const q = ok(bu.inserisciBlocco('quiz')).id;
    const v = C.trovaBlocco(bu.leggi().contenuti, q).blocco.voci[0].id;
    const prima = bu.leggi().cronologia.passi;
    for (const x of ['a', 'ab', 'abc']) ok(bu.modificaVoce(q, v, 'testo', x));
    assert.equal(bu.leggi().cronologia.passi, prima + 1);
  });
  it('builder: il tema e annullabile come i contenuti', () => {
    const bu = creaBuilder();
    const t0 = bu.leggi().tema;
    ok(bu.modificaTema('colori.primario', '#ff0000'));
    ok(bu.annulla());
    assert.equal(bu.leggi().tema, t0);
    ok(bu.ripristina());
    assert.equal(bu.leggi().tema.colori.primario, '#ff0000');
  });
  it('builder: notifica gli ascoltatori a ogni cambio e non dopo il rifiuto', () => {
    const bu = creaBuilder();
    let n = 0; const off = bu.sottoscrivi(() => n++);
    ok(bu.inserisciBlocco('titolo')); assert.equal(n, 1);
    bu.eliminaBlocco('x'); assert.equal(n, 1);
    ok(bu.annulla()); assert.equal(n, 2);
    off(); ok(bu.ripristina()); assert.equal(n, 2);
  });
  it('builder: esporta e importa (JSON) senza perdere nulla, e azzera la cronologia', () => {
    const bu = creaBuilder({ corso: corsoDemo() });
    ok(bu.applicaPreset('foresta'));
    const json = JSON.parse(JSON.stringify(bu.esporta()));
    const bu2 = creaBuilder();
    ok(bu2.importa(json));
    assert.deepEqual(bu2.leggi().contenuti, bu.leggi().contenuti);
    assert.deepEqual(bu2.leggi().tema, bu.leggi().tema);
    assert.equal(bu2.leggi().cronologia.passi, 0);
    assert.equal(bu2.importa({ ...json, versione: 3 }).ok, false);
    assert.equal(bu2.importa({ ...json, versione: 1 }).ok, true, 'un salvataggio v1 si legge ancora');
    const rotto = structuredClone(json); rotto.corso.capitoli[0].lezioni[0].blocchi[0].tipo = 'finto';
    assert.equal(bu2.importa(rotto).ok, false);
  });
});

// ---------- selezione ----------
describe('selezione coerente dopo ogni operazione', () => {
  const coerente = (bu, nome) => {
    const { contenuti, selezione: s } = bu.leggi();
    assert.ok(s.lezioneId === null ? C.totaleLezioni(contenuti) === 0 : C.trovaLezione(contenuti, s.lezioneId), `${nome}: lezione`);
    if (s.bloccoId) {
      const p = C.trovaBlocco(contenuti, s.bloccoId);
      assert.ok(p, `${nome}: blocco`);
      assert.equal(p.lezione.id, s.lezioneId, `${nome}: blocco nella lezione aperta`);
      if (s.voceId) assert.ok(p.blocco.voci?.some((v) => v.id === s.voceId), `${nome}: voce`);
    } else assert.equal(s.voceId, null);
  };
  it('parte sulla prima lezione, nessun blocco', () => {
    const bu = creaBuilder({ corso: corsoDemo() });
    assert.deepEqual(bu.leggi().selezione, { lezioneId: bu.leggi().contenuti.capitoli[0].lezioni[0].id, bloccoId: null, voceId: null });
  });
  it('inserisci seleziona il nuovo blocco, dopo quello selezionato; elimina seleziona il vicino', () => {
    const bu = creaBuilder();
    const a = ok(bu.inserisciBlocco('titolo')).id;
    const b = ok(bu.inserisciBlocco('paragrafo')).id;
    assert.equal(bu.leggi().selezione.bloccoId, b);
    seleziona(bu, a);
    const c = ok(bu.inserisciBlocco('quiz')).id;
    assert.deepEqual(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.map((x) => x.id), [a, c, b]);
    assert.equal(bu.leggi().selezione.bloccoId, c);
    ok(bu.eliminaBlocco(c));
    assert.equal(bu.leggi().selezione.bloccoId, b, 'il blocco che prende il suo posto');
    coerente(bu, 'elimina');
    ok(bu.eliminaBlocco(b));
    assert.equal(bu.leggi().selezione.bloccoId, a, "l'ultimo: il precedente");
    ok(bu.eliminaBlocco(a));
    assert.equal(bu.leggi().selezione.bloccoId, null, 'pagina vuota: nessun blocco');
    coerente(bu, 'ultimo');
  });
  it('eliminare un blocco non selezionato non sposta la selezione', () => {
    const bu = creaBuilder();
    const a = ok(bu.inserisciBlocco('titolo')).id, b = ok(bu.inserisciBlocco('paragrafo')).id;
    ok(bu.eliminaBlocco(a));
    assert.equal(bu.leggi().selezione.bloccoId, b);
  });
  it('duplica seleziona la copia; voci: aggiungi/duplica selezionano la nuova; rimuovi non lascia voci fantasma', () => {
    const bu = creaBuilder();
    const q = ok(bu.inserisciBlocco('quiz')).id;
    const d = ok(bu.duplicaBlocco(q));
    assert.equal(bu.leggi().selezione.bloccoId, d.id);
    const v = ok(bu.aggiungiVoce(q));
    assert.deepEqual([bu.leggi().selezione.bloccoId, bu.leggi().selezione.voceId], [q, v.id]);
    const v2 = ok(bu.duplicaVoce(q, v.id));
    assert.equal(bu.leggi().selezione.voceId, v2.id);
    ok(bu.rimuoviVoce(q, v2.id));
    coerente(bu, 'rimuoviVoce');
    assert.ok(bu.leggi().selezione.voceId, 'una voce vicina');
  });
  it('lezioni: aprire, aggiungere, duplicare, eliminare la lezione aperta', () => {
    const bu = creaBuilder({ corso: corsoDemo() });
    const cap = bu.leggi().contenuti.capitoli[0];
    const nuova = ok(bu.aggiungiLezione(cap.id, 'Mia'));
    assert.equal(bu.leggi().selezione.lezioneId, nuova.id); assert.equal(bu.leggi().selezione.bloccoId, null);
    const copia = ok(bu.duplicaLezione(cap.lezioni[0].id));
    assert.equal(bu.leggi().selezione.lezioneId, copia.id);
    ok(bu.eliminaLezione(copia.id));
    assert.ok(bu.leggi().selezione.lezioneId && bu.leggi().selezione.lezioneId !== copia.id);
    coerente(bu, 'elimina lezione');
    assert.equal(bu.apriLezione('x').ok, false);
    ok(bu.apriLezione(cap.lezioni[1].id));
    assert.equal(bu.leggi().selezione.lezioneId, cap.lezioni[1].id);
    ok(bu.eliminaCapitolo(cap.id));
    coerente(bu, 'elimina capitolo');
  });
  it('trasforma e sposta mantengono il blocco selezionato', () => {
    const bu = creaBuilder();
    const p = ok(bu.inserisciBlocco('paragrafo')).id;
    ok(bu.inserisciBlocco('titolo')); ok(bu.seleziona(p));
    ok(bu.trasformaBlocco(p, 'avviso')); assert.equal(bu.leggi().selezione.bloccoId, p);
    ok(bu.spostaBlocco(p, 'giu')); assert.equal(bu.leggi().selezione.bloccoId, p);
    coerente(bu, 'trasforma');
  });
  it('navigazione da tastiera: bloccoVicino e voceVicina, ai bordi resta fermo', () => {
    const bu = creaBuilder({ corso: corsoDemo() });
    const bl = bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi;
    ok(bu.bloccoVicino('giu')); assert.equal(bu.leggi().selezione.bloccoId, bl[0].id);
    ok(bu.bloccoVicino('giu')); assert.equal(bu.leggi().selezione.bloccoId, bl[1].id);
    ok(bu.bloccoVicino('su')); ok(bu.bloccoVicino('su')); assert.equal(bu.leggi().selezione.bloccoId, bl[0].id);
    ok(bu.bloccoVicino('ultimo')); assert.equal(bu.leggi().selezione.bloccoId, bl.at(-1).id);
    ok(bu.bloccoVicino('giu')); assert.equal(bu.leggi().selezione.bloccoId, bl.at(-1).id);
    ok(bu.bloccoVicino('primo')); assert.equal(bu.leggi().selezione.bloccoId, bl[0].id);
    assert.equal(bu.bloccoVicino('di lato').ok, false);
    const q = bl.at(-1);
    ok(bu.seleziona(q.id)); ok(bu.voceVicina('giu')); assert.equal(bu.leggi().selezione.voceId, q.voci[0].id);
    ok(bu.voceVicina('giu')); ok(bu.voceVicina('su')); assert.equal(bu.leggi().selezione.voceId, q.voci[0].id);
    ok(bu.seleziona(q.id, q.voci[2].id)); assert.equal(bu.leggi().selezione.voceId, q.voci[2].id);
    assert.equal(bu.seleziona(q.id, 'no').ok, false);
    ok(bu.deseleziona()); assert.equal(bu.leggi().selezione.bloccoId, null); assert.ok(bu.leggi().selezione.lezioneId);
    ok(bu.seleziona(bl[0].id)); assert.equal(bu.voceVicina('giu').ok, false);
    coerente(bu, 'navigazione');
  });
  it('riconcilia: mai selezioni che puntano a elementi inesistenti, anche con selezioni sporche', () => {
    const corso = corsoDemo();
    for (const sporca of [{ lezioneId: 'x', bloccoId: 'y', voceId: 'z' }, { lezioneId: null, bloccoId: 'y', voceId: null }, S.selezioneVuota()]) {
      const r = S.riconcilia(sporca, corso, { indice: 99 });
      assert.ok(C.trovaLezione(corso, r.lezioneId)); assert.equal(r.bloccoId, null);
    }
    assert.deepEqual(S.riconcilia(S.selezioneVuota(), { capitoli: [] }), S.selezioneVuota());
  });
  it('la selezione resta valida durante una sequenza lunga e disordinata di operazioni e annullamenti', () => {
    const bu = creaBuilder({ corso: corsoDemo() });
    let seme = 7; const rnd = (n) => { seme = (seme * 16807) % 2147483647; return seme % n; };
    for (let i = 0; i < 400; i++) {
      const { contenuti, selezione } = bu.leggi();
      const lezioni = C.lezioniPiatte(contenuti), blocchi = lezioni.flatMap((x) => x.lezione.blocchi);
      const bId = blocchi.length ? blocchi[rnd(blocchi.length)].id : 'x', lId = lezioni[rnd(lezioni.length)].lezione.id;
      [() => bu.inserisciBlocco(ELENCO_TIPI[rnd(12)], { lezioneId: selezione.lezioneId }), () => bu.eliminaBlocco(bId), () => bu.duplicaBlocco(bId), () => bu.spostaBlocco(bId, rnd(2) ? 'su' : 'giu'),
        () => bu.seleziona(bId), () => bu.apriLezione(lId), () => bu.eliminaLezione(lId), () => bu.duplicaLezione(lId), () => bu.annulla(), () => bu.ripristina(), () => bu.annulla(),
        () => bu.trasformaBlocco(bId, ELENCO_TIPI[rnd(12)]), () => bu.eliminaCapitolo(contenuti.capitoli[rnd(contenuti.capitoli.length)].id), () => bu.aggiungiLezione(contenuti.capitoli[0].id),
        () => bu.bloccoVicino('giu'), () => bu.voceVicina('su')][rnd(16)]();
      coerente(bu, `passo ${i}`);
      valido(bu.leggi().contenuti);
    }
  });
});
function seleziona(bu, id) { ok(bu.seleziona(id)); }

// ---------- tema ----------
describe('tema e design token', () => {
  const t0 = profondo(T.temaPredefinito());
  it('il tema predefinito e valido, con contrasti WCAG AA superati', () => {
    const v = T.validaTema(t0);
    assert.ok(v.ok, v.errori.join()); assert.deepEqual(v.avvisi, []);
    for (const c of v.contrasti) assert.ok(c.superato, c.nome);
  });
  it('contrasto WCAG: valori noti', () => {
    assert.equal(Math.round(T.contrasto('#000000', '#ffffff')), 21);
    assert.equal(T.contrasto('#ffffff', '#ffffff'), 1);
    assert.ok(Math.abs(T.contrasto('#767676', '#ffffff') - 4.54) < 0.05);
    assert.equal(T.contrasto('#fff', '#000'), T.contrasto('#000000', '#ffffff'), 'abbreviato');
    assert.equal(T.normalizzaColore('#ABC'), '#aabbcc');
    for (const x of ['rosso', '#12', '#gggggg', 5, null, undefined, '#1234567']) assert.equal(T.normalizzaColore(x), null);
  });
  it('tutti i preset sono validi e applicabili, e cambiano i colori', () => {
    for (const id of Object.keys(T.PRESET)) {
      const r = T.applicaPreset(t0, id);
      assert.ok(r.ok && r.tema.preset === id, id);
      const v = T.validaTema(r.tema);
      assert.ok(v.ok && v.avvisi.length === 0, `${id}: ${v.avvisi}`);
      assert.deepEqual(r.tema.colori, T.PRESET[id].colori);
      assert.equal(r.tema.tipografia, t0.tipografia, 'il resto non cambia');
    }
    assert.equal(T.applicaPreset(t0, 'finto').ok, false);
    assert.equal(T.applicaPreset(t0, '__proto__').ok, false);
  });
  it('ogni impostazione ha un effetto reale sulle variabili CSS o sugli attributi', () => {
    const base = T.temaToCssVars(t0), attr0 = T.temaToAttributi(t0);
    const alt = { 'colori.primario': '#b3411a', 'colori.sfondo': '#fffaf5', 'colori.testo': '#2b1a12', 'colori.accento': '#0f766e', 'pulsanti.raggio': 30, 'immagini.raggio': 0 };
    for (const [percorso, spec] of Object.entries(T.OPZIONI_TEMA)) {
      const valori = spec.tipo === 'scelta' ? spec.valori : [alt[percorso]];
      let cambiato = false;
      for (const v of valori) {
        const r = T.modificaTema(t0, percorso, v);
        assert.ok(r.ok, `${percorso}=${v}`);
        const css = T.temaToCssVars(r.tema), attr = T.temaToAttributi(r.tema);
        if (JSON.stringify(css) !== JSON.stringify(base) || JSON.stringify(attr) !== JSON.stringify(attr0)) cambiato = true;
        for (const [k, x] of Object.entries(css)) assert.ok(typeof x === 'string' && x !== '' && !x.includes('undefined') && !x.includes('NaN'), `${percorso}=${v}: ${k}=${x}`);
      }
      assert.ok(cambiato, `${percorso} non ha alcun effetto`);
    }
  });
  it('temaToCssVars: variabili complete e con valori attesi', () => {
    const v = T.temaToCssVars(t0);
    assert.equal(v['--tema-primario'], '#1d4ed8');
    assert.equal(v['--tema-pulsante-raggio'], '8px');
    assert.equal(v['--tema-font-base'], '17px');
    assert.equal(v['--tema-spazio-blocchi'], '20px');
    assert.equal(v['--tema-immagine-proporzione'], '16 / 9');
    assert.equal(v['--tema-durata'], '200ms');
    assert.equal(T.temaToCssVars(T.modificaTema(t0, 'interazioni.animazioni', 'ridotte').tema)['--tema-durata'], '0ms');
    assert.equal(T.temaToCssVars(T.modificaTema(t0, 'pulsanti.stile', 'contorno').tema)['--tema-pulsante-sfondo'], 'transparent');
    assert.equal(T.temaToCssVars(T.modificaTema(t0, 'immagini.proporzione', 'originale').tema)['--tema-immagine-proporzione'], 'auto');
    assert.ok(Number.parseFloat(v['--tema-font-h1']) > Number.parseFloat(v['--tema-font-h2']) && Number.parseFloat(v['--tema-font-h2']) > Number.parseFloat(v['--tema-font-h3']) && Number.parseFloat(v['--tema-font-h3']) > Number.parseFloat(v['--tema-font-base']));
    for (const [k, x] of Object.entries(v)) assert.match(k, /^--tema-/);
    for (const k of ['--tema-su-primario', '--tema-pulsante-testo']) assert.match(v[k], /^#[0-9a-f]{6}$/);
    for (const k of ['--tema-superficie', '--tema-bordo', '--tema-testo-attenuato']) assert.match(v[k], /^#[0-9a-f]{6}$/, k);
  });
  it('colori abbreviati e maiuscoli si normalizzano; tema importato con colori abbreviati non rompe i token', () => {
    assert.equal(T.modificaTema(t0, 'colori.primario', '#F00').tema.colori.primario, '#ff0000');
    const sporco = structuredClone(t0); sporco.colori.sfondo = '#FFF'; sporco.colori.testo = '#000';
    const v = T.temaToCssVars(sporco);
    for (const k of ['--tema-superficie', '--tema-bordo', '--tema-testo-attenuato']) assert.match(v[k], /^#[0-9a-f]{6}$/, k);
  });
  it('modifica: rifiuta percorsi e valori non ammessi senza lanciare; non muta il tema', () => {
    for (const [p, v] of [['colori.finto', '#fff'], ['colori', '#fff'], ['', 1], [null, 1], ['__proto__', {}], ['constructor', 1], ['colori.primario', 'blu'], ['colori.primario', 5], ['pulsanti.raggio', -1], ['pulsanti.raggio', 41], ['pulsanti.raggio', 1.5], ['pulsanti.raggio', '8'], ['tipografia.famiglia', 'comic'], ['spaziatura', 'enorme'], ['immagini.ombra', null]]) {
      const r = T.modificaTema(t0, p, v);
      assert.equal(r.ok, false, `${p}=${v}`); assert.equal(r.tema, t0);
    }
    assert.equal(T.modificaTema(t0, 'spaziatura', 'standard').cambiato, false);
    assert.equal(T.modificaTema(t0, 'colori.primario', t0.colori.primario).tema, t0);
    assert.equal(T.modificaTema(t0, 'colori.primario', '#ff0000').tema.preset, 'personalizzato');
    assert.equal(t0.colori.primario, '#1d4ed8');
  });
  it('contrasto insufficiente: la modifica passa ma con avviso', () => {
    const r = T.modificaTema(t0, 'colori.testo', '#fafafa');
    assert.ok(r.ok && /Testo su sfondo/.test(r.avviso));
    const v = T.validaTema(r.tema); assert.ok(v.ok && v.avvisi.length > 0);
    const bu = creaBuilder(); assert.match(ok(bu.modificaTema('colori.testo', '#fafafa')).avviso, /contrasto/);
  });
  it('valida: tema incompleto o sporco rifiutato senza lanciare', () => {
    for (const x of [{}, null, undefined, 5, { colori: {} }, { ...t0, spaziatura: 'x' }]) assert.equal(T.validaTema(x).ok, false);
  });
  it('builder: modificare il tema cambia la vista; trascinare un cursore = un solo passo annullabile; i preset un passo', () => {
    const bu = creaBuilder();
    const prima = bu.leggi().cronologia.passi;
    for (const r of [4, 6, 10, 20]) ok(bu.modificaTema('pulsanti.raggio', r));
    assert.equal(bu.leggi().cronologia.passi, prima + 1);
    assert.equal(bu.leggi().tema.pulsanti.raggio, 20);
    ok(bu.applicaPreset('notte')); ok(bu.applicaPreset('foresta'));
    assert.equal(bu.leggi().cronologia.passi, prima + 3);
    assert.equal(bu.modificaTema('pulsanti.raggio', 20).ok, true);
  });
});

// ---------- modelli di lezione ----------
describe('modelli di lezione', () => {
  it('ci sono i 5 modelli richiesti', () => {
    assert.deepEqual(MODELLI.map((m) => m.nome), ['Introduzione', 'Lezione teorica', 'Lezione con video', 'Caso pratico', 'Verifica finale']);
    for (const m of MODELLI) { assert.ok(m.descrizione.length > 10); assert.ok(m.tipi.length >= 6, m.id); }
  });
  it('ogni modello produce blocchi validi (senza campi richiesti vuoti), con id nuovi a ogni chiamata', () => {
    for (const m of MODELLI) {
      const a = creaBlocchiModello(m.id), b = creaBlocchiModello(m.id);
      assert.deepEqual(a.map((x) => x.tipo), m.tipi);
      for (const x of a) { const v = validaBlocco(x); assert.ok(v.ok, `${m.id}/${x.tipo}: ${v.errori}`); assert.deepEqual(v.avvisi, [], `${m.id}/${x.tipo}: ${v.avvisi}`); }
      assert.ok(a.every((x, i) => x.id !== b[i].id));
    }
    assert.equal(creaBlocchiModello('finto'), null);
  });
  it('i modelli usano i tipi attesi (video con video, verifica con quiz, caso pratico con quiz e fisarmonica...)', () => {
    const tipi = (id) => MODELLI.find((m) => m.id === id).tipi;
    assert.ok(tipi('video').includes('video')); assert.ok(tipi('verifica').filter((t) => t === 'quiz').length >= 3);
    assert.ok(tipi('caso-pratico').includes('quiz')); assert.ok(tipi('teorica').includes('schede')); assert.ok(tipi('introduzione').includes('elenco'));
  });
  it('applicaModello: aggiunge in fondo oppure sostituisce; non muta lo stato; lezione resta valida', () => {
    for (const m of MODELLI) {
      const s = profondo(C.nuovoCorso().stato), lez = s.capitoli[0].lezioni[0].id;
      const r = ok(applicaModello(s, lez, m.id));
      assert.equal(C.trovaLezione(r.stato, lez).lezione.blocchi.length, m.tipi.length);
      assert.equal(r.ids.length, m.tipi.length);
      valido(r.stato);
      // aggiungi su lezione non vuota: i blocchi esistenti restano
      const r2 = ok(applicaModello(r.stato, lez, m.id));
      assert.equal(C.trovaLezione(r2.stato, lez).lezione.blocchi.length, m.tipi.length * 2);
      valido(r2.stato);
      const r3 = ok(applicaModello(r2.stato, lez, m.id, { modo: 'sostituisci' }));
      assert.equal(C.trovaLezione(r3.stato, lez).lezione.blocchi.length, m.tipi.length);
      assert.match(r3.avviso, /Sostituiti/);
      valido(r3.stato);
    }
    const s = C.nuovoCorso().stato, lez = s.capitoli[0].lezioni[0].id;
    rifiutata(applicaModello(s, lez, 'finto'), s); rifiutata(applicaModello(s, 'x', 'verifica'), s); rifiutata(applicaModello(null, lez, 'verifica'));
    rifiutata(applicaModello(s, lez, 'verifica', { modo: 'altro' }), s);
  });
  it('builder: nuovaLezioneDaModello e un solo passo annullabile e seleziona la nuova lezione', () => {
    for (const m of MODELLI) {
      const bu = creaBuilder();
      const cap = bu.leggi().contenuti.capitoli[0].id;
      const r = ok(bu.nuovaLezioneDaModello(cap, m.id));
      assert.equal(bu.leggi().cronologia.passi, 1);
      assert.equal(bu.leggi().selezione.lezioneId, r.id);
      const l = C.trovaLezione(bu.leggi().contenuti, r.id).lezione;
      assert.equal(l.titolo, m.nome); assert.equal(l.blocchi.length, m.tipi.length);
      ok(bu.annulla());
      assert.equal(C.totaleLezioni(bu.leggi().contenuti), 1);
      assert.ok(C.trovaLezione(bu.leggi().contenuti, bu.leggi().selezione.lezioneId));
    }
    const bu = creaBuilder();
    assert.equal(bu.nuovaLezioneDaModello(bu.leggi().contenuti.capitoli[0].id, 'finto').ok, false);
    assert.equal(C.totaleLezioni(bu.leggi().contenuti), 1, 'nessuna lezione orfana');
    assert.equal(bu.leggi().cronologia.passi, 0);
  });
});

// ---------- dati demo e generatori ----------
describe('dati demo e generatori', () => {
  it('il corso demo e valido, ha un esempio di ogni tipo, una lezione vuota, ed e deterministico', () => {
    const d = corsoDemo(); valido(d);
    assert.deepEqual(d, corsoDemo());
    const tipi = new Set(C.lezioniPiatte(d).flatMap((x) => x.lezione.blocchi.map((b) => b.tipo)));
    assert.equal(tipi.size, 12);
    assert.ok(C.lezioniPiatte(d).some((x) => x.lezione.blocchi.length === 0));
  });
  it('generaLezione(n): n blocchi validi che ciclano su tutti i tipi; generaCorso(n): n lezioni', () => {
    for (const n of [0, 1, 12, 30, 31]) { const l = generaLezione(n); assert.equal(l.blocchi.length, n); for (const b of l.blocchi) assert.ok(validaBlocco(b).ok); }
    assert.equal(new Set(generaLezione(30).blocchi.map((b) => b.tipo)).size, 12);
    for (const n of [1, 7, 10, 100]) { const c = generaCorso(n); assert.equal(C.totaleLezioni(c), n); valido(c); }
    assert.equal(generaCorso(100).capitoli.length, 10);
  });
  it('titolo e paragrafo giganti', () => {
    assert.equal(titoloLungo(5000).length, 5000); assert.equal(paragrafoEnorme(200000).length, 200000);
    const l = generaLezione(12, { caratteriTitolo: 5000, caratteriParagrafo: 200000 });
    assert.equal(l.blocchi[0].testo.length, 5000); assert.equal(l.blocchi[1].testo.length, 200000);
    assert.equal(l.titolo.length, 5000);
  });
  it('gli id generati sono unici su centinaia di migliaia di chiamate', () => {
    const s = new Set(); for (let i = 0; i < 200000; i++) s.add(nuovoId('b'));
    assert.equal(s.size, 200000);
  });
});

// ---------- scenari di carico (tempi stampati) ----------
describe('scenari di carico', () => {
  it('pagina vuota: tutto funziona e si reinserisce', () => {
    const bu = creaBuilder();
    assert.equal(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.length, 0);
    ok(bu.bloccoVicino('giu')); assert.equal(bu.leggi().selezione.bloccoId, null);
    assert.equal(bu.annulla().ok, false);
    ok(bu.inserisciBlocco('titolo')); ok(bu.eliminaBlocco(bu.leggi().selezione.bloccoId));
    assert.equal(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.length, 0);
    ok(bu.inserisciBlocco('paragrafo'));
  });
  it('lezione da zero completa: titolo, testo, immagine, video, fisarmonica, schede, flashcard, quiz; modifica, riordino, duplica, elimina, annulla/ripristina', () => {
    const bu = creaBuilder();
    const tutti = ['titolo', 'paragrafo', 'immagine', 'video', 'fisarmonica', 'schede', 'flashcard', 'quiz'];
    const ids = tutti.map((t) => ok(bu.inserisciBlocco(t)).id);
    const lez = () => bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi;
    assert.deepEqual(lez().map((b) => b.tipo), tutti);
    ok(bu.modificaCampo(ids[0], 'testo', 'Titolo della lezione'));
    ok(bu.modificaCampo(ids[1], 'testo', 'Un testo.'));
    ok(bu.modificaCampo(ids[2], 'alt', 'Descrizione'));
    ok(bu.modificaCampo(ids[3], 'url', 'https://example.com/v'));
    ok(bu.spostaBlocco(ids[7], 'su')); ok(bu.duplicaBlocco(ids[4])); ok(bu.eliminaBlocco(ids[5]));
    const q = ids[7];
    ok(bu.modificaCampo(q, 'domanda', 'Quanto fa 2+2?'));
    const vq = () => C.trovaBlocco(bu.leggi().contenuti, q).blocco.voci;
    ok(bu.modificaVoce(q, vq()[0].id, 'testo', '4')); ok(bu.modificaVoce(q, vq()[1].id, 'testo', '5')); ok(bu.aggiungiVoce(q));
    ok(bu.impostaRispostaCorretta(q, vq()[0].id));
    valido(bu.leggi().contenuti);
    const n = lez().length;
    while (bu.annulla().ok); assert.equal(lez().length, 0);
    while (bu.ripristina().ok); assert.equal(lez().length, n);
    valido(bu.leggi().contenuti);
  });
  it('30 blocchi in una lezione: ogni operazione sotto 100 ms', () => {
    const l = generaLezione(30);
    const corso = { id: 'k', titolo: 'Carico', capitoli: [{ id: 'c', titolo: 'C', lezioni: [l] }] };
    valido(corso);
    const bu = creaBuilder({ corso });
    const ids = () => bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.map((b) => b.id);
    const q = l.blocchi.find((b) => b.tipo === 'quiz');
    misura('30 blocchi: inserisci', () => ok(bu.inserisciBlocco('paragrafo', { indice: 15 })));
    misura('30 blocchi: duplica', () => ok(bu.duplicaBlocco(ids()[10])));
    misura('30 blocchi: sposta', () => ok(bu.spostaBlocco(ids()[3], 20)));
    misura('30 blocchi: modifica campo', () => ok(bu.modificaCampo(ids()[1], 'testo', 'x')));
    misura('30 blocchi: aggiungi voce', () => ok(bu.aggiungiVoce(q.id)));
    misura('30 blocchi: trasforma', () => ok(bu.trasformaBlocco(l.blocchi[1].id, 'avviso')));
    misura('30 blocchi: seleziona', () => ok(bu.seleziona(ids()[29])));
    misura('30 blocchi: elimina', () => ok(bu.eliminaBlocco(ids()[0])));
    misura('30 blocchi: annulla', () => ok(bu.annulla()));
    misura('30 blocchi: ripristina', () => ok(bu.ripristina()));
    misura('30 blocchi: valida corso', () => valido(bu.leggi().contenuti));
    misura('30 blocchi: tema', () => ok(bu.modificaTema('colori.primario', '#123456')));
    misura('30 blocchi: modello', () => ok(bu.applicaModello(l.id, 'teorica')));
    assert.ok(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.length > 30);
  });
  it('corso con 100 lezioni: ogni operazione sotto 100 ms', () => {
    const corso = misura('100 lezioni: generaCorso', () => generaCorso(100));
    valido(corso);
    const bu = creaBuilder({ corso });
    const c = bu.leggi().contenuti.capitoli;
    const ultima = c.at(-1).lezioni.at(-1);
    misura('100 lezioni: apri', () => ok(bu.apriLezione(ultima.id)));
    misura('100 lezioni: inserisci blocco', () => ok(bu.inserisciBlocco('quiz')));
    misura('100 lezioni: modifica campo', () => ok(bu.modificaCampo(bu.leggi().selezione.bloccoId, 'domanda', 'Nuova?')));
    misura('100 lezioni: duplica lezione', () => ok(bu.duplicaLezione(c[5].lezioni[3].id)));
    misura('100 lezioni: sposta lezione', () => ok(bu.spostaLezione(c[0].lezioni[0].id, { capitoloId: c[9].id, indice: 5 })));
    misura('100 lezioni: rinomina lezione', () => ok(bu.rinominaLezione(c[2].lezioni[2].id, 'Altro')));
    misura('100 lezioni: nuova da modello', () => ok(bu.nuovaLezioneDaModello(c[4].id, 'verifica')));
    misura('100 lezioni: elimina lezione', () => ok(bu.eliminaLezione(c[1].lezioni[1].id)));
    misura('100 lezioni: aggiungi capitolo', () => ok(bu.aggiungiCapitolo()));
    misura('100 lezioni: annulla', () => ok(bu.annulla()));
    misura('100 lezioni: ripristina', () => ok(bu.ripristina()));
    misura('100 lezioni: valida corso', () => valido(bu.leggi().contenuti));
    misura('100 lezioni: esporta + importa JSON', () => ok(creaBuilder().importa(JSON.parse(JSON.stringify(bu.esporta())))));
    misura('100 lezioni: elimina capitolo', () => ok(bu.eliminaCapitolo(bu.leggi().contenuti.capitoli[3].id)));
    valido(bu.leggi().contenuti);
    // 200 operazioni di fila
    const t0 = performance.now();
    for (let i = 0; i < 200; i++) ok(bu.inserisciBlocco('separatore', { lezioneId: ultima.id }));
    const medio = (performance.now() - t0) / 200;
    tempi.push(['100 lezioni: inserisci (media su 200)', medio]);
    assert.ok(medio < MAX_MS);
  });
  it('titolo di 5000 caratteri (corso, capitolo, lezione, blocco, voce) e paragrafo enorme (200000 caratteri)', () => {
    const lungo = titoloLungo(5000), enorme = paragrafoEnorme(200000);
    const bu = creaBuilder();
    const cap = bu.leggi().contenuti.capitoli[0].id, lez = bu.leggi().contenuti.capitoli[0].lezioni[0].id;
    misura('titolo 5000: corso', () => ok(bu.rinominaCorso(lungo)));
    misura('titolo 5000: capitolo', () => ok(bu.rinominaCapitolo(cap, lungo)));
    misura('titolo 5000: lezione', () => ok(bu.rinominaLezione(lez, lungo)));
    const t = ok(bu.inserisciBlocco('titolo')).id;
    misura('titolo 5000: blocco', () => ok(bu.modificaCampo(t, 'testo', lungo)));
    const p = ok(bu.inserisciBlocco('paragrafo')).id;
    misura('paragrafo enorme: modifica', () => ok(bu.modificaCampo(p, 'testo', enorme)));
    misura('paragrafo enorme: duplica', () => ok(bu.duplicaBlocco(p)));
    misura('paragrafo enorme: trasforma in avviso', () => ok(bu.trasformaBlocco(p, 'avviso')));
    misura('paragrafo enorme: trasforma in titolo', () => ok(bu.trasformaBlocco(p, 'titolo')));
    misura('paragrafo enorme: sposta', () => ok(bu.spostaBlocco(p, 'su')));
    misura('paragrafo enorme: annulla', () => ok(bu.annulla()));
    misura('paragrafo enorme: valida corso', () => valido(bu.leggi().contenuti));
    const q = ok(bu.inserisciBlocco('quiz')).id;
    const v = C.trovaBlocco(bu.leggi().contenuti, q).blocco.voci[0].id;
    misura('titolo 5000: risposta del quiz', () => ok(bu.modificaVoce(q, v, 'testo', lungo)));
    misura('titolo 5000: duplica il quiz', () => ok(bu.duplicaBlocco(q)));
    assert.equal(bu.leggi().contenuti.titolo.length, 5000);
    misura('titolo 5000: esporta e importa', () => ok(creaBuilder().importa(JSON.parse(JSON.stringify(bu.esporta())))));
    const r = trasformaBlocco(creaBlocco('paragrafo', { testo: enorme }), 'elenco');
    assert.equal(r.ok, true);
    // il paragrafo e un'unica riga lunghissima: il titolo non perde caratteri se non ci sono ritorni a capo
    assert.equal(trasformaBlocco(creaBlocco('paragrafo', { testo: enorme }), 'titolo').blocco.testo.length, 200000);
  });
  it('tempi (riepilogo)', () => {
    const peggiore = tempi.reduce((a, b) => (b[1] > a[1] ? b : a), ['-', 0]);
    console.log('\n  --- tempi misurati (ms) ---');
    for (const [n, ms] of tempi) console.log(`  ${ms.toFixed(2).padStart(8)}  ${n}`);
    console.log(`  Peggiore: ${peggiore[0]} = ${peggiore[1].toFixed(2)} ms (limite ${MAX_MS} ms)\n`);
    assert.ok(tempi.length > 30);
  });
});
