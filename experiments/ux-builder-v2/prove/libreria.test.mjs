// Ricerca della libreria e del comando "/" (logica pura, senza DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cercaVoci, raggruppa, doveVa, VOCE_MODELLO } from '../app/ui/libreria-ricerca.js';
import { ELENCO_TIPI, CATEGORIE } from '../core/tipi-blocco.js';

const ids = (q, o) => cercaVoci(q, o).map((v) => v.id);

test('senza ricerca: i 12 tipi nell\'ordine del registro; "Modello" solo se richiesto', () => {
  assert.deepEqual(ids(''), [...ELENCO_TIPI]);
  assert.equal(ELENCO_TIPI.length, 12);
  assert.deepEqual(ids('', { conModello: true }), [...ELENCO_TIPI, 'modello']);
});

test('i sinonimi trovano il blocco giusto (primo risultato)', () => {
  const atteso = { domanda: 'quiz', tab: 'schede', accordion: 'fisarmonica', faq: 'fisarmonica', lista: 'elenco', foto: 'immagine', carte: 'flashcard', callout: 'avviso', divisore: 'separatore', youtube: 'video', intestazione: 'titolo' };
  for (const [q, id] of Object.entries(atteso)) assert.equal(ids(q)[0], id, `"${q}" deve trovare ${id}`);
});

test('senza accenti, senza maiuscole, con spazi in piu', () => {
  assert.equal(ids('  QUIZ ')[0], 'quiz');
  assert.equal(ids('VERÌFICA')[0], 'quiz');
});

test('piu parole: devono corrispondere tutte', () => {
  assert.deepEqual(ids('risposta singola'), ['quiz']);
  assert.deepEqual(ids('quiz xyz'), []);
});

test('il nome pesa piu dei sinonimi: "immagine" mette prima Immagine e poi Immagine e testo', () => {
  assert.deepEqual(ids('immagine').slice(0, 2), ['immagine', 'immagine-testo']);
});

test('nessun risultato per parole sconosciute; "modello" e "template" trovano Modello solo nel comando "/"', () => {
  assert.deepEqual(ids('zzzz'), []);
  assert.deepEqual(ids('template'), []);
  assert.deepEqual(ids('template', { conModello: true }), ['modello']);
  assert.equal(ids('modello', { conModello: true })[0], 'modello');
});

test('filtro per categoria', () => {
  assert.deepEqual(ids('', { categoria: 'verifica' }), ['quiz']);
  assert.deepEqual(ids('', { categoria: 'interattivi' }), ['schede', 'fisarmonica', 'flashcard']);
  assert.deepEqual(ids('quiz', { categoria: 'testo' }), []);
});

test('raggruppa: ogni tipo in una sola categoria, nell\'ordine delle categorie, senza categorie vuote', () => {
  const g = raggruppa(cercaVoci(''));
  assert.deepEqual(g.map((x) => x.id), CATEGORIE.map((c) => c.id));
  assert.equal(g.flatMap((x) => x.voci).length, 12);
  assert.deepEqual(raggruppa(cercaVoci('quiz')).map((x) => x.id), ['verifica']);
  assert.deepEqual(raggruppa([]), []);
});

test('la voce Modello ha tutto cio che serve alla ricerca', () => {
  for (const k of ['id', 'nome', 'descrizione', 'categoria', 'icona']) assert.ok(VOCE_MODELLO[k], k);
  assert.ok(Array.isArray(VOCE_MODELLO.parole));
});

test('doveVa: frasi per ogni posizione', () => {
  assert.match(doveVa(0, 0), /primo blocco/);
  assert.match(doveVa(0, 5), /inizio/);
  assert.match(doveVa(5, 5), /in fondo/);
  assert.match(doveVa(undefined, 5), /in fondo/);
  assert.match(doveVa(2, 5), /tra il blocco 2 e il blocco 3/);
});
