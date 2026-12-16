// Prove della logica del salvataggio locale (nessun DOM, nessun browser): app/ui/salvataggio-logica.js. Avvio: node --test prove/
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CHIAVE, CHIAVE_TENUTA, LIMITE, serializza, ripristina, leggiCopia, scrivi, leggi, motivo, oraBreve, nomeFile, tieniCopia, leggiCopiaTenuta, ripristinaDallaMemoria, eAltraScheda } from '../app/ui/salvataggio-logica.js';
import { creaBuilder } from '../core/stato.js';

// Memoria finta come window.localStorage; `rompi` simula quota piena o archivio bloccato.
const memoria = (rompi) => { const m = new Map(); return { m, getItem: (k) => { if (rompi === 'leggi') throw new Error('bloccato'); return m.has(k) ? m.get(k) : null; }, setItem: (k, v) => { if (rompi === 'quota') throw Object.assign(new Error('piena'), { name: 'QuotaExceededError' }); if (rompi === 'blocca') throw new Error('SecurityError'); m.set(k, v); } }; };

describe('salvataggio locale: giro completo con il nucleo', () => {
  it('scrivi -> leggi -> importa riporta lo stesso corso e tema', () => {
    const bu = creaBuilder();
    const b = bu.inserisciBlocco('paragrafo');
    bu.modificaCampo(b.id, 'testo', 'Ciao');
    const mem = memoria();
    assert.equal(scrivi(mem, bu.esporta(), 1000).ok, true);
    assert.ok(mem.m.has(CHIAVE));
    const r = leggi(mem);
    assert.equal(r.ok, true);
    assert.equal(r.salvatoIl, 1000);
    const bu2 = creaBuilder();
    assert.equal(bu2.importa(r.copia).ok, true);
    assert.deepEqual(bu2.esporta(), bu.esporta());
  });
  it('memoria vuota = nessun salvataggio (non e un errore)', () => {
    assert.deepEqual(leggi(memoria()), { ok: false, vuoto: true });
    assert.deepEqual(leggi(null), { ok: false, vuoto: true });
  });
});

describe('salvataggio locale: memoria che non funziona', () => {
  it('quota piena: esito con motivo, nessuna eccezione', () => {
    const r = scrivi(memoria('quota'), { x: 1 });
    assert.equal(r.ok, false);
    assert.match(r.errore, /pieno/);
  });
  it('archivio bloccato o assente: esito con motivo', () => {
    assert.match(scrivi(memoria('blocca'), {}).errore, /non permette/);
    assert.match(scrivi(null, {}).errore, /non permette/);
    assert.match(leggi(memoria('leggi')).errore, /non permette/);
  });
  it('motivo riconosce la quota anche dal codice numerico', () => {
    assert.match(motivo({ code: 22 }), /pieno/);
    assert.match(motivo({ code: 1014 }), /pieno/);
    assert.match(motivo(new Error('x')), /non permette/);
  });
});

describe('salvataggio locale: contenuto corrotto o ostile', () => {
  const rifiutato = (testo, re) => { const r = ripristina(testo); assert.equal(r.ok, false); assert.match(r.errore, re); };
  it('non e JSON, vuoto, non oggetto', () => {
    rifiutato('{non json', /JSON/);
    rifiutato('', /vuoto/);
    rifiutato('   ', /vuoto/);
    rifiutato('[1,2]', /corso/);
    rifiutato('"testo"', /corso/);
    rifiutato('null', /corso/);
    rifiutato(undefined, /vuoto/);
  });
  it('busta di un altro formato o versione sconosciuta', () => {
    rifiutato(JSON.stringify({ formato: 'altro', v: 1, copia: {} }), /questo editor/);
    rifiutato(serializza({ a: 1 }).replace('"v":1', '"v":2'), /più recente/);
    rifiutato(serializza({ a: 1 }).replace('"v":1', '"v":"uno"'), /non riconosciuta/);
  });
  it('copia mancante o di tipo sbagliato', () => {
    for (const copia of [null, 5, 'x', [1]]) rifiutato(JSON.stringify({ formato: 'scormcraft-ux-v2-salvataggio', v: 1, copia }), /incompleto/);
  });
  it('troppo grande: rifiutato senza analizzarlo', () => {
    rifiutato('x'.repeat(LIMITE + 1), /grande/);
  });
  it('__proto__ nel JSON viene scartato e non inquina nulla', () => {
    const r = leggiCopia('{"versione":2,"__proto__":{"admin":true},"corso":{"id":"k","__proto__":{"x":1}}}');
    assert.equal(r.ok, true);
    assert.equal(Object.getPrototypeOf(r.copia), Object.prototype);
    assert.equal(Object.hasOwn(r.copia, '__proto__'), false);
    assert.equal(Object.hasOwn(r.copia.corso, '__proto__'), false);
    assert.equal({}.admin, undefined);
  });
  it('un salvataggio corrotto in memoria: leggi() da un errore, mai un\'eccezione', () => {
    const mem = memoria(); mem.m.set(CHIAVE, '{"formato":"scormcraft-ux-v2-salvataggio","v":1,"copia":{"versione":2,');
    assert.equal(leggi(mem).ok, false);
  });
  it('contenuto ostile ma ben formato: lo ferma il nucleo e lo stato non cambia', () => {
    const bu = creaBuilder();
    const prima = bu.esporta();
    const r = leggiCopia(JSON.stringify({ versione: 2, corso: { id: 'k', titolo: 1, capitoli: 'x' } }));
    assert.equal(r.ok, true);
    assert.equal(bu.importa(r.copia).ok, false);
    assert.deepEqual(bu.esporta(), prima);
  });
});

describe('salvataggio locale: ora e nome del file', () => {
  it('oraBreve: due cifre', () => {
    assert.equal(oraBreve(new Date(2026, 11, 15, 14, 32).getTime()), '14:32');
    assert.equal(oraBreve(new Date(2026, 0, 2, 3, 4).getTime()), '03:04');
  });
  it('nomeFile: senza accenti, senza simboli, con data, mai vuoto', () => {
    const d = new Date(2026, 11, 5).getTime();
    assert.equal(nomeFile('Il mio Corso: Sicurezza è già qui!', d), 'il-mio-corso-sicurezza-e-gia-qui-2026-12-05.json');
    assert.equal(nomeFile('???', d), 'corso-2026-12-05.json');
    assert.equal(nomeFile(undefined, d), 'corso-2026-12-05.json');
    assert.ok(nomeFile('a'.repeat(500), d).length < 60);
    assert.equal(nomeFile('../../etc/passwd', d), 'etc-passwd-2026-12-05.json');
  });
});

describe('salvataggio locale: un salvataggio che non si ripristina non si perde (revisione finale, punto 1)', () => {
  const con = (grezzo, rompi) => { const m = memoria(rompi); m.m.set(CHIAVE, grezzo); return m; };
  const casi = {
    'JSON rovinato': '{"formato":"scormcraft-ux-v2-salvataggio","v":1,"copia":{"vers',
    'versione piu recente': JSON.stringify({ formato: 'scormcraft-ux-v2-salvataggio', v: 2, salvatoIl: 1, copia: { versione: 2, corso: {} } }),
    'corso non valido': JSON.stringify({ formato: 'scormcraft-ux-v2-salvataggio', v: 1, salvatoIl: 1, copia: { versione: 2, corso: { estraneo: 1 } } }),
  };
  for (const [nome, grezzo] of Object.entries(casi)) {
    it(`${nome}: il testo grezzo va sotto la chiave di quarantena e il corso in uso non cambia`, () => {
      const bu = creaBuilder(), prima = bu.leggi().contenuti, mem = con(grezzo);
      const r = ripristinaDallaMemoria(mem, bu.importa);
      assert.equal(r.esito, 'non-ripristinato');
      assert.equal(r.copiaTenuta, true);
      assert.equal(mem.m.get(CHIAVE_TENUTA), grezzo, 'copia identica byte per byte');
      assert.equal(leggiCopiaTenuta(mem), grezzo);
      assert.equal(bu.leggi().contenuti, prima);
      // il primo salvataggio automatico sovrascrive la chiave principale, ma la copia resta
      assert.equal(scrivi(mem, bu.esporta(), 5).ok, true);
      assert.notEqual(mem.m.get(CHIAVE), grezzo);
      assert.equal(mem.m.get(CHIAVE_TENUTA), grezzo);
    });
  }
  it('copia non tenibile (quota piena sulla chiave di quarantena): copiaTenuta false, chi chiama non deve salvare', () => {
    const mem = con(casi['JSON rovinato']);
    const setItem = mem.setItem; mem.setItem = (k, v) => { if (k === CHIAVE_TENUTA) throw Object.assign(new Error('piena'), { name: 'QuotaExceededError' }); return setItem(k, v); };
    const r = ripristinaDallaMemoria(mem, creaBuilder().importa);
    assert.equal(r.esito, 'non-ripristinato');
    assert.equal(r.copiaTenuta, false);
    assert.equal(mem.m.get(CHIAVE), casi['JSON rovinato'], 'il salvato non e toccato');
  });
  it('memoria illeggibile: nessuna copia possibile (copiaTenuta false)', () => {
    assert.equal(ripristinaDallaMemoria(memoria('leggi'), creaBuilder().importa).copiaTenuta, false);
  });
  it('salvataggio valido: ripristinato, nessuna quarantena; memoria vuota: esito vuoto', () => {
    const bu = creaBuilder(), mem = memoria();
    assert.equal(ripristinaDallaMemoria(mem, bu.importa).esito, 'vuoto');
    scrivi(mem, bu.esporta(), 7);
    const r = ripristinaDallaMemoria(mem, creaBuilder().importa);
    assert.deepEqual([r.esito, r.salvatoIl], ['ripristinato', 7]);
    assert.equal(mem.m.has(CHIAVE_TENUTA), false);
  });
  it('tieniCopia / leggiCopiaTenuta: senza memoria o con testo non valido non lanciano', () => {
    assert.equal(tieniCopia(null, 'x').ok, false);
    assert.equal(tieniCopia(memoria(), undefined).ok, false);
    assert.equal(leggiCopiaTenuta(null), null);
    assert.equal(leggiCopiaTenuta(memoria('leggi')), null);
  });
});

describe('salvataggio locale: due schede (revisione finale, punto 2)', () => {
  it('conta solo un evento storage di un\'altra scheda sulla chiave del salvataggio, con un valore nuovo', () => {
    assert.equal(eAltraScheda({ key: CHIAVE, newValue: '{}' }), true);
    assert.equal(eAltraScheda({ key: CHIAVE, newValue: null }), false, 'cancellazione: non e un salvataggio');
    assert.equal(eAltraScheda({ key: CHIAVE_TENUTA, newValue: 'x' }), false);
    assert.equal(eAltraScheda({ key: 'altro', newValue: 'x' }), false);
    assert.equal(eAltraScheda({ key: null, newValue: null }), false, 'localStorage.clear()');
    assert.equal(eAltraScheda(undefined), false);
  });
});
