import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daHtml, aHtml, aggiungiVoce, dividi, spostaVoce, applica, parti, riepilogo, scriviPezzo, titoloInterazione, titoloVoce, togliVoce, valore, vista, vuoti, esempio, righeLezioni, titoloLezione } from './vista.mjs';

test('il giro HTML -> frammenti -> HTML è fedele solo per ciò che il builder sa mostrare', () => {
  for (const h of ['<p>uno</p>', '<p>a <strong>b</strong> <em>c</em></p>', '<p><a href="https://x.it/a?b=1&amp;c=2">x</a> &amp; &lt;y&gt;</p>']) assert.equal(aHtml(daHtml(h)), h);
  for (const h of ['<p>a</p><p>b</p>', '<p><u>a</u></p>', '<ul><li>a</li></ul>', '<p><a href="http://x">x</a></p>', '<p><strong>a</p>']) assert.equal(daHtml(h), null, h);
  assert.deepEqual(parti('<p>a</p><p><u>b</u></p>').map((p) => Boolean(p.frammenti)), [true, false]);
  assert.equal(parti('<ul><li><p>a</p></li></ul>').length, 1);
});

test('elenchi, tabelle e HTML non rappresentabile: ogni pezzo si cambia da solo e il resto resta byte per byte', () => {
  const html = '<p style="color:red">Sopra &quot;x&quot;</p><ul><li><p><strong>Uno:</strong>a</p></li><li>due<br>righe</li></ul><table><tbody><tr><td><p><span style="x">tre</span></p></td></tr></tbody></table><p></p>';
  const p = parti(html);
  assert.deepEqual(p.map((x) => x.tipo), ['paragrafo', 'voce', 'voce', 'cella', 'paragrafo']);
  assert.deepEqual(p.map((x) => x.perde), [[], [], [], ['colori e stili'], []]);
  // riscrivere un pezzo com'era restituisce la stringa di partenza (anche dove il giro non è identico: &quot;)
  for (const x of p.filter((x) => x.frammenti)) assert.equal(scriviPezzo(html, x.k, x.frammenti, html), html);
  const nuovo = scriviPezzo(html, p[1].k, [{ t: 'Nuovo' }], html);
  assert.equal(nuovo, html.replace('<strong>Uno:</strong>a', 'Nuovo'));
  const piu = aggiungiVoce(html, p[2].k);
  assert.equal(piu, html.replace('righe</li>', 'righe</li><li><p></p></li>'));
  assert.equal(togliVoce(piu, parti(piu)[3].k), html);
  assert.equal(togliVoce('<ul><li><p>sola</p></li></ul>', parti('<ul><li><p>sola</p></li></ul>')[0].k), null);
});

test('il titolo di una voce cambia livello, pulsanti, nomi e titolo ripetuto; quello dell\'interazione tutte le sue copie', () => {
  const c = structuredClone(corso), s = c.scenes[0].slides[1];
  s.blocks[0].children[1] = { id: 'row', type: 'container', a11y: { role: 'tablist', ariaLabel: 'Voci' }, children: [{ id: 'bt', type: 'button', name: 'Scheda: Voce una', label: { it: 'Voce una' }, a11y: { ariaLabel: 'Voce una' } }] };
  s.triggers = [{ id: 'tr', name: 'Mostra scheda: Voce una', event: { type: 'click', targetId: 'bt' }, actions: [{ type: 'showLayer', layerId: 'l1' }] }];
  const lungo = 'Un titolo nuovo decisamente più lungo di ventotto';
  const dopo = applica(c, titoloVoce(c, 's2', 'l1', lungo).map(([id, campo, d]) => ({ id, campo, prima: valore(c, id, campo), dopo: d })));
  const l = dopo.scenes[0].slides[1];
  assert.equal(l.layers[0].name, lungo);
  assert.equal(valore(dopo, 'bt', 'label/it'), `${lungo.slice(0, 27).trimEnd()}…`);
  assert.equal(valore(dopo, 'bt', 'name'), `Scheda: ${lungo}`);
  assert.equal(valore(dopo, 'tr', 'name'), `Mostra scheda: ${lungo}`);
  assert.equal(valore(dopo, 'x1', 'content/it'), `<p><strong>${lungo}</strong></p><p>corpo</p>`);
  // anche quando il testo lungo sta in un pannello che scorre
  const scorre = structuredClone(c), colonna = scorre.scenes[0].slides[1].layers[0].blocks[0];
  colonna.children[1] = { id: 'sp', type: 'scroll-panel', innerBlocks: [colonna.children[1]] };
  assert.ok(titoloVoce(scorre, 's2', 'l1', 'Nuovo').some(([id]) => id === 'x1'));
  assert.equal(vista(scorre).lezioni[0].pagine[1].voci[0].blocchi.length, 1);
  assert.deepEqual(titoloInterazione(c, 's2', 'Altro').map(([id, campo]) => `${id} ${campo}`), ['h content/it', 'h1 content/it', 'row a11y/ariaLabel', 's2 name']);
});

// Un corso sintetico con le forme dell'importatore: una pagina, una slide a voci, un quiz.
const testo = (id, y, html) => ({ id, type: 'text', position: { x: 0, y }, content: { it: html } });
const scheda = { id: 'row', type: 'container', a11y: { role: 'tablist' }, children: [{ id: 'bt', type: 'button', label: { it: 'Uno' } }] };
const corso = {
  id: 'c',
  scenes: [{ id: 'sc', name: 'Lezione', slides: [
    { id: 's1', name: 'Titolo', type: 'content', blocks: [testo('t1', 48, '<p>Titolo</p>'), testo('t2', 200, '<p>x</p>'), { id: 'v', type: 'video', position: { y: 260 }, src: 'media/a.mp4' }] },
    { id: 's2', name: 'Voci', type: 'content', blocks: [{ id: 'p', type: 'container', children: [testo('h', 48, '<p>Voci</p>'), scheda] }],
      layers: [{ id: 'l1', name: 'Voce una', blocks: [{ id: 'p1', type: 'container', children: [testo('h1', 48, '<p>Voci</p>'), testo('x1', 248, '<p><strong>Voce una</strong></p><p>corpo</p>')] }] }] },
    { id: 's3', name: 'Domanda', type: 'quiz', blocks: [testo('q1', 48, '<p>Quale?</p>')],
      question: { type: 'multiple-choice', allowMultiple: false, points: 10, maxAttempts: 0, prompt: { it: 'Quale?' },
        choices: [{ id: 'o1', text: { it: 'A' }, correct: true }, { id: 'o2', text: { it: 'B' }, feedback: { it: 'no' }, correct: false }] } },
  ] }],
};

test('la vista riconosce titoli, voci col titolo completo e quiz; il titolo ripetuto non si modifica', () => {
  const origine = [{ lesson: 1, block: 2, type: 'interactive/stack', outcome: 'slide', slide: 's2', items: [] }, { lesson: 1, block: 3, type: 'gallery/carousel', outcome: 'lost' }];
  const [a, b, c] = vista(corso, origine).lezioni[0].pagine;
  assert.deepEqual(a.blocchi.map((x) => x.tipo), ['titolo', 'testo', 'video']);
  assert.equal(b.tipo, 'voci');
  assert.equal(b.origine.type, 'interactive/stack');
  assert.equal(b.voci[0].titolo, 'Voce una');
  assert.deepEqual(b.voci[0].blocchi[0].parti.map((p) => p.eco), [true, false]);
  assert.equal(c.domanda.copia.id, 'q1');
  assert.equal(c.risposte[1].feedback, 'feedback/it');
  assert.deepEqual(riepilogo(origine).map((r) => [r.tipo, r.stato, r.blocco]), [['Flashcard (pila)', 'modificabile', 2], ['Galleria', 'perso', 3]]);
});

test('le modifiche di prova cambiano il corpo della voce e la risposta corretta, e nient\'altro', () => {
  const m = esempio(corso);
  const nuovo = applica(corso, m);
  assert.equal(valore(nuovo, 'x1', 'content/it'), '<p><strong>Voce una</strong></p><p>corpo [modificato]</p>');
  assert.deepEqual([valore(nuovo, 'o1', 'correct'), valore(nuovo, 'o2', 'correct')], [false, true]);
  assert.equal(valore(corso, 'o1', 'correct'), true, 'l\'originale non cambia');
  assert.deepEqual(applica(corso, []), corso);
  assert.throws(() => applica(corso, [{ id: 't2', campo: 'content/it', prima: '<p>z</p>', dopo: '<p>y</p>' }]), /conflitto/);
});

test('un commento svuotato toglie la chiave feedback, e si può riscrivere senza conflitti', () => {
  const scelta = (c) => c.scenes[0].slides[2].question.choices[1];
  const tolto = applica(corso, [{ id: 'o2', campo: 'feedback/it', prima: 'no', dopo: ' ' }]);
  assert.ok(!('feedback' in scelta(tolto)));
  assert.equal(valore(tolto, 'o2', 'feedback/it'), '');
  assert.deepEqual(scelta(applica(tolto, [{ id: 'o2', campo: 'feedback/it', prima: '', dopo: 'sì' }])).feedback, { it: 'sì' });
});

test('i campi obbligatori svuotati si segnalano col nome e il posto', () => {
  const vuotati = applica(corso, [
    { id: 'sc', campo: 'name', prima: 'Lezione', dopo: ' ' }, { id: 't2', campo: 'content/it', prima: '<p>x</p>', dopo: '<p></p>' },
    { id: 's3', campo: 'question/prompt/it', prima: 'Quale?', dopo: '' }, { id: 'o2', campo: 'feedback/it', prima: 'no', dopo: '' },
  ]);
  assert.deepEqual(vuoti(vuotati, corso).map((v) => v.messaggio.split(' è vuoto')[0]), [
    'Lezione 1: il campo «Titolo della lezione»', 'Lezione 1, pagina 1: il campo «Testo»', 'Lezione 1, pagina 3: il campo «Domanda»']);
  assert.deepEqual(vuoti(corso, corso), []);
});

test('presentazione: fuori dalle lezioni, con copertina, testi e righe che seguono il titolo della lezione', () => {
  const blocco = (id, type, altro) => ({ id, type, position: { x: 0, y: 0 }, size: { width: 800, height: 56 }, ...altro });
  const scritta = (id, html) => blocco(id, 'text', { content: { it: html } });
  const tasto = (id, label, action) => blocco(id, 'button', { name: `Lezione: ${label}`, label: { it: label }, action });
  const pagina = blocco('pg', 'container', { children: [blocco('col', 'container', { children: [
    blocco('fascia', 'container', { background: { kind: 'image', src: 'media/c.jpg' }, children: [{ ...scritta('t', '<p>Corso</p>'), style: { fontSize: 56 } }, tasto('via', 'INIZIA', { type: 'nextSlide' })] }),
    blocco('corpo', 'container', { children: [{ ...scritta('d', '<p>Descrizione</p>'), size: { width: 800, height: 49 } }, tasto('r1', 'Lezione', { type: 'nextSlide' }), scritta('r2', '<p><strong>Due</strong></p>')] }),
  ] })] });
  const due = { id: 'sc2', name: 'Due', slides: [{ id: 's9', name: 'x', type: 'content', blocks: [] }] };
  const c = { id: 'c', scenes: [{ id: 'presentation-1', name: 'Presentazione', slides: [{ id: 'p0', name: 'Corso', type: 'content', blocks: [pagina] }] }, ...structuredClone(corso).scenes, due] };
  const [prima] = vista(c).lezioni, p = prima.pagine[0];
  assert.deepEqual([prima.presentazione, p.tipo, p.sfondo.file, p.avvio.id, p.testi.map((x) => x.id), p.righe], [true, 'presentazione', 'background/src', 'via', ['d'], ['Lezione', 'Due']]);
  const righe = righeLezioni(c);
  assert.deepEqual([...righe], [['r1', 'sc'], ['r2', 'sc2']]);
  const cambia = (id, nome) => applica(c, titoloLezione(c, id, nome, righe).map(([i, campo, d]) => ({ id: i, campo, prima: valore(c, i, campo), dopo: d })));
  assert.deepEqual([valore(cambia('sc', 'Nuova'), 'r1', 'label/it'), valore(cambia('sc', 'Nuova'), 'r1', 'name')], ['Nuova', 'Lezione: Nuova']);
  assert.equal(valore(cambia('sc2', 'A & B'), 'r2', 'content/it'), '<p><strong>A &amp; B</strong></p>');
  const vuota = applica(c, [{ id: 'via', campo: 'label/it', prima: 'INIZIA', dopo: '' }]);
  assert.match(vuoti(vuota, c)[0].messaggio, /^Pagina di presentazione: il campo «Testo del pulsante di avvio»/);
});

test('rinominare una voce di fisarmonica tocca solo i suoi pulsanti, anche quando non sono in posizione', () => {
  const titoli = ['Primo titolo di una voce lungo oltre ventotto caratteri', 'Seconda voce', 'Terza voce'];
  const tasto = (id, i, selected) => ({ id, type: 'button', name: `Scheda: ${titoli[i]}`, label: { it: titoli[i] }, a11y: { role: 'tab', selected, ariaLabel: titoli[i] } });
  const riga = (id, children) => ({ id, type: 'container', layout: 'column', a11y: { role: 'tablist', ariaLabel: 'Voci' }, children });
  const pulsanti = [];
  // nella pagina e in ogni livello le voci stanno al contrario: la posizione non dice quale sia la voce
  const righe = (dove, aperta) => riga(`riga-${dove}`, [2, 1, 0].map((i) => { pulsanti.push([`${dove}-${i}`, i]); return tasto(`${dove}-${i}`, i, i === aperta); }));
  const layers = titoli.map((name, k) => ({ id: `l${k}`, name, blocks: [righe(`l${k}`, k)] }));
  const triggers = [];
  for (const [dove, aperta] of [['b', -1], ['l0', 0], ['l1', 1], ['l2', 2]]) {
    for (const i of [0, 1, 2]) triggers.push({ id: `t-${dove}-${i}`, name: titoli[i], event: { type: 'click', targetId: `${dove}-${i}` }, actions: [{ type: i === aperta ? 'hideLayer' : 'showLayer', layerId: `l${i}` }] });
  }
  const c = { id: 'c', scenes: [{ id: 'sc', name: 'L', slides: [{ id: 's', name: 'S', type: 'content', blocks: [righe('b', -1)], layers, triggers }] }] };
  for (const [k, nuovo] of [[0, 'Un altro titolo lungo ben oltre i ventotto caratteri del taglio'], [1, 'Due']]) {
    const dopo = applica(c, titoloVoce(c, 's', `l${k}`, nuovo).map(([id, campo, d]) => ({ id, campo, prima: valore(c, id, campo), dopo: d })));
    for (const [id, i] of pulsanti) assert.deepEqual([valore(dopo, id, 'label/it'), valore(dopo, id, 'a11y/ariaLabel')], i === k ? [nuovo, nuovo] : [titoli[i], titoli[i]], `${k}: ${id}`);
  }
});

test('una pagina con testo su immagine non è la presentazione né una copertina, e sta nella sua lezione', () => {
  const sfondo = { id: 's0', name: 'Sopra', type: 'content', backgroundStack: { layers: [] }, blocks: [testo('t0', 200, '<p>Sopra la foto</p>')] };
  const c = { id: 'c', scenes: [{ id: 'presentation-1', name: 'Presentazione', slides: [{ id: 'p0', name: 'C', type: 'content', blocks: [] }] }, { id: 'sc', name: 'Lezione', slides: [sfondo] }] };
  const [p, l] = vista(c).lezioni;
  assert.deepEqual([p.presentazione, l.presentazione, l.pagine[0].tipo], [true, undefined, 'sfondo']);
  const vuoto = applica(c, [{ id: 't0', campo: 'content/it', prima: '<p>Sopra la foto</p>', dopo: '<p></p>' }]);
  assert.equal(vuoti(vuoto, c)[0].messaggio, 'Lezione 1, pagina 1: il campo «Testo» è vuoto. Scrivi qualcosa o usa Annulla.');
});

test('sposta una voce di elenco solo dentro il suo elenco', () => {
  const h = '<ul><li><p>a</p></li><li><p>b</p></li></ul><ul><li><p>c</p></li></ul>';
  const k = dividi(h).indexOf('a');
  assert.equal(spostaVoce(h, k, 'giu'), '<ul><li><p>b</p></li><li><p>a</p></li></ul><ul><li><p>c</p></li></ul>');
  assert.equal(spostaVoce(h, k, 'su'), null);
  assert.equal(spostaVoce(h, dividi(h).indexOf('b'), 'giu'), null);
});
