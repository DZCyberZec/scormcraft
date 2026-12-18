// Corso importato: le funzioni pure di core/importato.js su pulsanti di salto, «Avanti», regole importate.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vista, condizioneSalto, attesa, avantiMedia, attese, regole, riepilogo, completamentoInParole, risposteGiuste, commentiDaRivedere, scelteSpaiate } from '../core/importato.js';

const pulsante = (id, action) => ({ id, type: 'button', label: { it: 'Vai' }, ...(action && { action }) });
const slide = (id, blocks = [], triggers = []) => ({ id, name: id, type: 'content', blocks, triggers });
const salto = (bottone, meta, condizioni = []) => ({ event: { type: 'click', targetId: bottone }, conditions: condizioni, actions: [{ type: 'goToSlide', slideId: meta }] });
const corso = (slides, extra = {}) => ({ scenes: [{ id: 'presentation-1', name: 'P', slides: [] }, { id: 'scene-1', name: 'L', slides }], ...extra });

test('il pulsante che porta a una pagina si vede, sia con l\'azione sia con la regola al clic; gli altri di servizio no', () => {
  const c = corso([slide('a', [pulsante('con-azione', { type: 'goToSlide', target: 'b' }), pulsante('con-regola'), pulsante('invia', { type: 'submit' })], [salto('con-regola', 'c', [{ variableId: 'v' }])]), slide('b'), slide('c')]);
  const blocchi = vista(c).lezioni[1].pagine[0].blocchi;
  assert.deepEqual(blocchi.map((b) => [b.id, b.tipo, b.verso.pagina, Boolean(b.verso.seAperta)]), [['con-azione', 'collegamento', 'b', false], ['con-regola', 'collegamento', 'c', true]]);
});

test('condizioneSalto: pagina successiva = a pagina completata, più avanti = a pagina già raggiunta, senza condizione niente', () => {
  const c = corso([slide('a'), slide('b'), slide('c')]);
  assert.match(condizioneSalto(c, 'a', { pagina: 'b', seAperta: true }), /questa pagina è completata/);
  assert.match(condizioneSalto(c, 'a', { pagina: 'c', seAperta: true }), /già stata raggiunta/);
  assert.equal(condizioneSalto(c, 'a', { pagina: 'c' }), '');
});

const bloccata = (extra = []) => slide('a', [{ id: 'v', type: 'video' }, { id: 's', type: 'audio' }], [
  { event: { type: 'slideStart' }, actions: [{ type: 'lockNavigation' }] },
  { event: { type: 'mediaComplete', objectId: 's' }, actions: [{ type: 'unlockNavigation' }] }, ...extra]);

test('«Avanti»: aspetta ciò che i trigger chiedono; il video anche per la protezione «Sempre»', () => {
  const c = corso([bloccata()], { navigation: { videoGuard: 'off' } });
  assert.deepEqual([...attesa(c, c.scenes[1].slides[0]).media], ['s']);
  assert.equal(attesa(c, slide('z')), null);
  assert.match(avantiMedia(c, 's'), /resta bloccato finché questo audio/);
  assert.match(avantiMedia(c, 'v'), /non aspetta questo video/);
  c.navigation.videoGuard = 'always';
  assert.match(avantiMedia(c, 'v'), /aspetta questo video: conta l'intera durata/);
  c.navigation.videoGuard = 'mobile';
  assert.match(avantiMedia(c, 'v'), /Su telefono e tablet/);
  assert.deepEqual(attese(c), { video: 0, audio: 1, altro: 0 });
});

test('un trigger spento non blocca', () => {
  const s = bloccata();
  s.triggers[0].enabled = false;
  assert.equal(attesa(corso([s]), s), null);
});

test('regole importate: separate dai blocchi; il completamento si dice in parole', () => {
  const origine = [{ lesson: 1, block: 1, type: 'text', outcome: 'converted' }, { rule: 'completion', type: 'rule/completion' }];
  assert.equal(regole(origine).length, 1);
  assert.equal(riepilogo(origine).length, 1);
  assert.equal(completamentoInParole({ completion: { courseRules: [{ type: 'allSlides' }, { type: 'scoreAtLeast', minimum: 70 }], logicOperator: 'all' } }), 'tutte le pagine viste e punteggio di almeno 70%');
  assert.equal(completamentoInParole({}), 'tutte le pagine viste');
});

const domanda = (giuste, commenti, allowMultiple = false) => corso([{ id: 'q', question: { allowMultiple, choices: ['x', 'y'].map((id, i) => ({ id, correct: giuste.includes(id), ...(commenti[i] && { feedback: { it: commenti[i] } }) })) } }]);
const RISPOSTE = [{ id: 'x', feedback: 'feedback/it' }, { id: 'y', feedback: 'feedback/it' }];

test('commenti da rivedere: solo se le risposte corrette non sono quelle per cui erano scritti', () => {
  const prima = domanda(['x'], ['Giusto', 'No']), dopo = domanda(['y'], ['Giusto', 'No']);
  const appunto = { giuste: risposteGiuste(prima, RISPOSTE) };
  assert.equal(commentiDaRivedere(prima, RISPOSTE, appunto), false);
  assert.equal(commentiDaRivedere(dopo, RISPOSTE, appunto), true);
  assert.equal(commentiDaRivedere(dopo, RISPOSTE, undefined), false);
  assert.equal(commentiDaRivedere(domanda(['y'], []), RISPOSTE, appunto), false, 'senza commenti non c\'è niente da rivedere');
  // svuotati: quelli riscritti non avvisano, quelli rimessi da «Annulla» sì
  const svuotati = { ...appunto, vecchi: ['Giusto', 'No'] };
  assert.equal(commentiDaRivedere(domanda(['y'], ['Nuovo']), RISPOSTE, svuotati), false);
  assert.equal(commentiDaRivedere(dopo, RISPOSTE, svuotati), true);
});

test('dopo un conflitto una domanda a una sola risposta non resta con due corrette', () => {
  const mie = [{ id: 'y', campo: 'correct', prima: false, dopo: true }, { id: 'q', campo: 'name', dopo: 'z' }];
  assert.deepEqual(scelteSpaiate(domanda(['x', 'y'], []), mie), [mie[0]]);
  assert.deepEqual(scelteSpaiate(domanda(['y'], []), mie), []);
  assert.deepEqual(scelteSpaiate(domanda(['x', 'y'], [], true), mie), [], 'con più risposte due corrette vanno bene');
});
