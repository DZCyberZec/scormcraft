// Indice: altezze delle righe (una o due linee), offset cumulati e ricerca binaria (logica pura, senza DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALTEZZA, ALTEZZA_2, altezzaRiga, calcolaOffset, rigaDaY, intervalloVisibile } from '../app/ui/navigazione-modello.js';

const misura = (t) => t.length * 7; // misura finta: 7 px a carattere
const lez = (titolo) => ({ t: 'lez', l: { titolo } });
const cap = (titolo) => ({ t: 'cap', c: { titolo } });
const L = { cap: 200, lez: 200 }; // 200 px di testo = 28 caratteri a 7 px (meno il margine di sicurezza)

test('titolo corto: una linea; lungo: due; vuoto: "Senza titolo" a una linea', () => {
  assert.equal(altezzaRiga(lez('Introduzione'), 200, misura), ALTEZZA);
  assert.equal(altezzaRiga(lez('Procedure operative standard per la gestione degli incidenti'), 200, misura), ALTEZZA_2);
  assert.equal(altezzaRiga(lez('   '), 200, misura), ALTEZZA);
  assert.equal(altezzaRiga(cap('x'.repeat(100)), 200, misura), ALTEZZA_2);
});

test('margine di sicurezza: un titolo che entra per un soffio va su due linee', () => {
  assert.equal(altezzaRiga(lez('x'.repeat(28)), 200, misura), ALTEZZA_2); // 196 px misurati, 207 con il margine
  assert.equal(altezzaRiga(lez('x'.repeat(26)), 200, misura), ALTEZZA);   // 182 -> 193
});

test('titolo da 5000 caratteri: due linee senza misurarlo; corso e "nuova" restano a 40', () => {
  let chiamate = 0;
  assert.equal(altezzaRiga(lez('a'.repeat(5000)), 200, (t) => { chiamate++; return t.length; }), ALTEZZA_2);
  assert.equal(chiamate, 0);
  assert.equal(altezzaRiga({ t: 'corso', corso: { titolo: 'x'.repeat(500) } }, 200, misura), ALTEZZA);
  assert.equal(altezzaRiga({ t: 'nuova' }, 200, misura), ALTEZZA);
});

test('offset cumulati: prefix sum con altezze miste; vuoto = [0]', () => {
  const righe = [{ t: 'corso', corso: { titolo: 'C' } }, cap('Capitolo'), lez('x'.repeat(60)), lez('breve'), { t: 'nuova' }];
  assert.deepEqual(calcolaOffset(righe, L, misura), [0, 40, 80, 136, 176, 216]);
  assert.deepEqual(calcolaOffset([], L, misura), [0]);
  assert.deepEqual(calcolaOffset(righe, {}, misura).at(-1), 40 * 5); // senza larghezze (albero nascosto): tutto a una linea
});

test('riga da y: bordi, dentro una riga alta, fuori intervallo', () => {
  const o = [0, 40, 96, 136, 176];
  assert.equal(rigaDaY(o, 0), 0);
  assert.equal(rigaDaY(o, 39.9), 0);
  assert.equal(rigaDaY(o, 40), 1);
  assert.equal(rigaDaY(o, 95), 1);
  assert.equal(rigaDaY(o, 96), 2);
  assert.equal(rigaDaY(o, 175), 3);
  assert.equal(rigaDaY(o, -50), 0);
  assert.equal(rigaDaY(o, 9999), 3);
  assert.equal(rigaDaY([0], 10), 0);
});

test('riga <-> y su 2000 righe miste: ogni y torna alla propria riga', () => {
  const righe = Array.from({ length: 2000 }, (_, i) => lez(i % 3 ? 'breve' : 'x'.repeat(80)));
  const o = calcolaOffset(righe, L, misura);
  for (let k = 0; k < righe.length; k++) { assert.equal(rigaDaY(o, o[k]), k); assert.equal(rigaDaY(o, o[k + 1] - 0.01), k); }
});

test('intervallo visibile: finestra, margine, bordi', () => {
  const o = [0, 40, 96, 136, 176, 216, 256];
  assert.deepEqual(intervalloVisibile(o, 0, 100, 0), [0, 3]);   // y 0..99: righe 0,1,2
  assert.deepEqual(intervalloVisibile(o, 100, 60, 1), [1, 5]);  // y 100..159: righe 2,3 + 1 per lato
  assert.deepEqual(intervalloVisibile(o, 9999, 100, 2), [3, 6]);
  assert.deepEqual(intervalloVisibile([0], 0, 100, 6), [0, 0]);
});
