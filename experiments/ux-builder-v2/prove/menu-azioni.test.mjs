// Menu delle azioni di una riga (risposte, schede, carte...) e pagina vuota: logica pura, senza DOM. Le regole del menu si confrontano con quelle VERE del nucleo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { vociDiUnaRiga, indiceDopoTasto, cercaPerIniziale, testoAnnuncio } from '../app/ui/menu-azioni-logica.js';
import { creaBuilder } from '../core/stato.js';
import { TIPI } from '../core/tipi-blocco.js';

const abil = (v) => Object.fromEntries(v.map((x) => [x.id, x.abilitata]));
const quiz = TIPI.quiz.voci;

test('le quattro voci, nell\'ordine: Duplica, Sposta su, Sposta giù, Elimina', () => {
  const v = vociDiUnaRiga({ indice: 1, totale: 3, spec: quiz });
  assert.deepEqual(v.map((x) => x.testo), ['Duplica', 'Sposta su', 'Sposta giù', 'Elimina']);
  assert.deepEqual(v.map((x) => x.id), ['dup', 'su', 'giu', 'elimina']);
  assert.ok(v.at(-1).pericolo, 'Elimina e segnata come pericolosa');
});

test('agli estremi la voce resta ma e disabilitata e dice perché', () => {
  const primo = vociDiUnaRiga({ indice: 0, totale: 3, spec: quiz }), ultimo = vociDiUnaRiga({ indice: 2, totale: 3, spec: quiz });
  assert.equal(abil(primo).su, false); assert.equal(primo[1].nota, 'È già la prima');
  assert.equal(abil(ultimo).giu, false); assert.equal(ultimo[2].nota, 'È già l\'ultima');
  assert.deepEqual(abil(vociDiUnaRiga({ indice: 1, totale: 3, spec: quiz })), { dup: true, su: true, giu: true, elimina: true });
});

test('minimo di voci: il quiz non scende sotto 2, le altre sotto 1; il motivo lo dice', () => {
  const q = vociDiUnaRiga({ indice: 0, totale: 2, spec: quiz });
  assert.equal(abil(q).elimina, false); assert.equal(q[3].nota, 'Servono almeno 2 risposte');
  const s = vociDiUnaRiga({ indice: 0, totale: 1, spec: TIPI.schede.voci });
  assert.equal(abil(s).elimina, false); assert.equal(s[3].nota, 'Servono almeno 1 scheda');
  assert.equal(abil(vociDiUnaRiga({ indice: 0, totale: 2, spec: TIPI.schede.voci })).elimina, true);
});

test('nel quiz Duplica avverte che la copia non è corretta; altrove no', () => {
  assert.equal(vociDiUnaRiga({ indice: 0, totale: 3, spec: quiz, copiaNonCorretta: true })[0].nota, 'La copia non è la risposta corretta');
  assert.equal(vociDiUnaRiga({ indice: 0, totale: 3, spec: TIPI.schede.voci })[0].nota, undefined);
});

// Un blocco con n voci, in un builder nuovo: { bu, id, vid(i) }.
function blocco(tipo, n) {
  const bu = creaBuilder(), id = bu.inserisciBlocco(tipo).id;
  const voci = () => bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi[0].voci;
  while (voci().length < n) bu.aggiungiVoce(id);
  while (voci().length > n) bu.rimuoviVoce(id, voci().at(-1).id);
  return { bu, id, voci, vid: (i) => voci()[i].id };
}

test('le voci abilitate coincidono con quello che il nucleo accetta davvero (tutti i tipi con voci, tutte le posizioni)', () => {
  for (const tipo of ['quiz', 'schede', 'fisarmonica', 'flashcard', 'elenco']) {
    const spec = TIPI[tipo].voci;
    for (const n of [spec.min, spec.min + 1, spec.min + 2]) {
      for (let i = 0; i < n; i++) {
        const a = abil(vociDiUnaRiga({ indice: i, totale: n, spec })), nome = `${tipo} ${i + 1}/${n}`;
        const x = blocco(tipo, n);
        assert.equal(x.bu.spostaVoce(x.id, x.vid(i), 'su').cambiato !== false, a.su, `${nome}: su`);
        const y = blocco(tipo, n);
        assert.equal(y.bu.spostaVoce(y.id, y.vid(i), 'giu').cambiato !== false, a.giu, `${nome}: giù`);
        const z = blocco(tipo, n);
        assert.equal(z.bu.rimuoviVoce(z.id, z.vid(i)).ok, a.elimina, `${nome}: elimina`);
        const d = blocco(tipo, n);
        assert.equal(d.bu.duplicaVoce(d.id, d.vid(i)).ok, a.dup, `${nome}: duplica`);
      }
    }
  }
});

test('nel nucleo la copia di una risposta non è mai la corretta e Elimina della corretta avvisa', () => {
  const x = blocco('quiz', 3), corretta = x.voci().findIndex((v) => v.corretta);
  const r = x.bu.duplicaVoce(x.id, x.vid(corretta));
  assert.equal(r.indice, corretta + 1);
  assert.equal(x.voci().filter((v) => v.corretta).length, 1);
  assert.equal(x.voci()[r.indice].corretta, false);
  const e = x.bu.rimuoviVoce(x.id, x.vid(corretta));
  assert.ok(e.avviso, 'il nucleo dice che manca la corretta');
  assert.match(testoAnnuncio('elimina', { nome: 'risposta', posizione: 1, totale: 3, avviso: e.avviso }), /Hai eliminato la risposta corretta/);
});

test('tasti del menu: frecce con giro, Inizio, Fine; altri tasti no', () => {
  assert.equal(indiceDopoTasto('ArrowDown', 0, 4), 1);
  assert.equal(indiceDopoTasto('ArrowDown', 3, 4), 0);
  assert.equal(indiceDopoTasto('ArrowUp', 0, 4), 3);
  assert.equal(indiceDopoTasto('ArrowUp', -1, 4), 3, 'da fuori (indice -1) Freccia su va all\'ultima');
  assert.equal(indiceDopoTasto('Home', 2, 4), 0);
  assert.equal(indiceDopoTasto('End', 1, 4), 3);
  for (const t of ['Enter', 'Escape', 'a', 'Tab']) assert.equal(indiceDopoTasto(t, 1, 4), -1);
  assert.equal(indiceDopoTasto('ArrowDown', 0, 0), -1);
});

test('ricerca per iniziale: una lettera passa alla prossima, piu lettere cercano il prefisso, senza accenti', () => {
  const t = ['Duplica', 'Sposta su', 'Sposta giù', 'Elimina'];
  assert.equal(cercaPerIniziale(t, 'e', 0), 3);
  assert.equal(cercaPerIniziale(t, 'd', 3), 0, 'giro');
  assert.equal(cercaPerIniziale(t, 's', 0), 1);
  assert.equal(cercaPerIniziale(t, 's', 1), 2, 'la stessa lettera di nuovo = la prossima');
  assert.equal(cercaPerIniziale(t, 'ss', 1), 2, '"ss" = ancora la prossima con la s');
  assert.equal(cercaPerIniziale(t, 'sposta g', 1), 2);
  assert.equal(cercaPerIniziale(t, 'SPOSTA GIU', 0), 2, 'maiuscole e accenti ignorati');
  assert.equal(cercaPerIniziale(t, 'z', 0), -1);
  assert.equal(cercaPerIniziale(t, '', 0), -1);
});

test('annunci: spostata, duplicata (con la nota sul quiz), eliminata, con l\'avviso del nucleo', () => {
  assert.equal(testoAnnuncio('su', { nome: 'risposta', posizione: 1, totale: 3 }), 'Risposta spostata: ora è in posizione 1 di 3.');
  assert.equal(testoAnnuncio('giu', { nome: 'scheda', posizione: 3, totale: 3 }), 'Scheda spostata: ora è in posizione 3 di 3.');
  assert.equal(testoAnnuncio('dup', { nome: 'risposta', posizione: 2, totale: 4, copiaNonCorretta: true }), 'Risposta duplicata: la copia è in posizione 2 di 4 e non è quella corretta.');
  assert.equal(testoAnnuncio('dup', { nome: 'carta', posizione: 2, totale: 4 }), 'Carta duplicata: la copia è in posizione 2 di 4.');
  assert.equal(testoAnnuncio('elimina', { nome: 'risposta', posizione: 1, totale: 2 }), 'Risposta eliminata. Ne restano 2.');
  assert.equal(testoAnnuncio('elimina', { nome: 'voce', posizione: 1, totale: 1 }), 'Voce eliminata. Ne resta 1.');
  assert.equal(testoAnnuncio('elimina', { nome: 'risposta', posizione: 1, totale: 2, avviso: 'Hai eliminato la risposta corretta: scegline un\'altra' }), 'Risposta eliminata. Ne restano 2. Hai eliminato la risposta corretta: scegline un\'altra.');
  assert.equal(testoAnnuncio('boh', { nome: 'x', posizione: 1, totale: 1 }), '');
});

test('pagina vuota: il primo paragrafo nasce già scritto, in un solo passo di cronologia', () => {
  const bu = creaBuilder();
  const prima = bu.leggi().cronologia.passi;
  const r = bu.inserisciBlocco('paragrafo', { indice: 0, valori: { testo: 'C' } });
  assert.ok(r.ok);
  const l = bu.leggi().contenuti.capitoli[0].lezioni[0];
  assert.equal(l.blocchi.length, 1);
  assert.equal(l.blocchi[0].tipo, 'paragrafo');
  assert.equal(l.blocchi[0].testo, 'C');
  assert.equal(bu.leggi().cronologia.passi, prima + 1, 'un solo passo, non due');
  assert.equal(bu.leggi().selezione.bloccoId, r.id, 'il nuovo blocco è selezionato');
  assert.equal(bu.annulla().ok, true);
  assert.equal(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.length, 0, 'un Annulla toglie il blocco');
});

test('pagina vuota: valori non ammessi sono rifiutati dal nucleo, senza blocco a metà', () => {
  const bu = creaBuilder();
  const r = bu.inserisciBlocco('paragrafo', { indice: 0, valori: { testo: 5 } });
  assert.equal(r.ok, false);
  assert.equal(bu.leggi().contenuti.capitoli[0].lezioni[0].blocchi.length, 0);
});
