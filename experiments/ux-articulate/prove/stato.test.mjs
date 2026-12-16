import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { creaDati, creaDatiScala, urlImmagine } from "../demo/dati.js";
import * as S from "../demo/stato.js";

const nuovo = () => S.creaStato(creaDati());
const blocchi = (s, p = "p4") => s.contenuti.pagine.find((x) => x.id === p).blocchi;
const blocco = (s, id) => S.trova(s.contenuti, id).nodo; // blocco o voce

// --- dati ---------------------------------------------------------------------
test("dati: corso, 12 pagine in 3 capitoli, pagina 4 completa", () => {
  const d = creaDati();
  assert.equal(d.corso.titolo, "Accoglienza in azienda");
  assert.equal(d.pagine.length, 12);
  assert.equal(d.capitoli.length, 3);
  assert.equal(d.capitoli[1].titolo, "Il primo giorno");
  const p4 = d.pagine[3];
  assert.equal(p4.id, "p4");
  assert.equal(p4.capitoloId, "c2");
  assert.deepEqual(p4.blocchi.map((b) => b.tipo),
    ["titolo", "immagine", "paragrafo", "schede", "fisarmonica", "flashcard", "immagine-punti", "quiz", "video"]);
  assert.deepEqual(p4.blocchi.find((b) => b.tipo === "schede").voci.map((v) => v.etichetta),
    ["Prima di arrivare", "All'ingresso", "A chi rivolgersi per ricevere il badge temporaneo"]);
  assert.equal(p4.blocchi.find((b) => b.tipo === "fisarmonica").voci.length, 3);
  assert.equal(p4.blocchi.find((b) => b.tipo === "flashcard").voci.length, 3);
  const quiz = p4.blocchi.find((b) => b.tipo === "quiz");
  assert.equal(quiz.domanda, "Dove ritiri il badge?");
  assert.equal(quiz.risposte.length, 4);
  assert.deepEqual(quiz.risposte.filter((r) => r.corretta).map((r) => r.testo), ["In reception"]);
  assert.equal(p4.blocchi.find((b) => b.tipo === "video").durataSec, 300);
});

test("dati: id unici, immagini risolvibili, punti in percentuale", () => {
  for (const d of [creaDati(), creaDatiScala(80)]) {
    const ids = [];
    const raccogli = (o) => {
      if (Array.isArray(o)) return o.forEach(raccogli);
      if (o && typeof o === "object") { if (o.id) ids.push(o.id); Object.values(o).forEach(raccogli); }
    };
    raccogli(d.pagine);
    assert.equal(new Set(ids).size, ids.length, "id duplicati");
    for (const b of d.pagine.flatMap((p) => p.blocchi).filter((b) => b.immagineId)) assert.ok(d.immagini[b.immagineId], b.immagineId);
    for (const p of d.pagine) assert.ok(d.capitoli.some((c) => c.id === p.capitoloId));
  }
  const punti = creaDati().pagine[3].blocchi.find((b) => b.tipo === "immagine-punti").punti;
  assert.deepEqual(punti.map((p) => p.numero), [1, 2, 3]);
  for (const p of punti) { assert.ok(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100); assert.ok(p.dettaglio.length > 10); }
  assert.match(urlImmagine(creaDati().immagini["img-ingresso"]), /^data:image\/svg\+xml/);
});

test("dati: ogni chiamata è indipendente; scala = 80 pagine", () => {
  const a = creaDati(); a.pagine[0].titolo = "X";
  assert.notEqual(creaDati().pagine[0].titolo, "X");
  const d = creaDatiScala(80);
  assert.equal(d.pagine.length, 80);
  assert.equal(d.pagine[3].blocchi.length, 9);
});

test("moduli senza dipendenze Node (girano nel browser)", () => {
  for (const f of ["dati.js", "stato.js"]) {
    const src = readFileSync(new URL(`../demo/${f}`, import.meta.url), "utf8");
    assert.doesNotMatch(src, /node:|require\(|process\.|from\s+["'](?!\.)/, f);
  }
});

// --- creaStato / anteprima ---------------------------------------------------------
test("creaStato: tre parti separate, dati di partenza non toccati", () => {
  const dati = creaDati();
  const copia = structuredClone(dati);
  const s = S.creaStato(dati);
  assert.deepEqual(Object.keys(s).slice(0, 3), ["contenuti", "preferenze", "sessione"]);
  assert.deepEqual(s.preferenze, { dispositivo: "desktop", modalita: "semplice", pannelli: { indice: true, proprieta: true } });
  assert.equal(s.sessione.paginaId, "p4");
  assert.equal(s.sessione.attesa, "disattivata");
  S.modificaTesto(s, "p4-titolo", "Altro");
  assert.deepEqual(dati, copia);
  assert.equal(S.creaStato(dati).contenuti.pagine[3].blocchi[0].testo, "Il primo giorno");
});

test("snapshot immutabili: lo snapshot vecchio non cambia", () => {
  const s = nuovo();
  const prima = s.contenuti;
  assert.throws(() => { "use strict"; prima.pagine[3].blocchi[0].testo = "x"; }, TypeError);
  S.modificaTesto(s, "p4-titolo", "Nuovo");
  assert.notEqual(s.contenuti, prima);
  assert.equal(prima.pagine[3].blocchi[0].testo, "Il primo giorno");
});

test("anteprima: legge la stessa sorgente, senza copie né ricreare i dati", () => {
  const s = nuovo();
  S.modificaTesto(s, "p4-fisa-2", "Tre righe\naggiunte\nqui", {});
  const a = S.anteprima(s);
  assert.equal(a.pagina.blocchi.find((b) => b.id === "p4-fisarmonica").voci[1].testo, "Tre righe\naggiunte\nqui");
  assert.equal(a.pagina, s.contenuti.pagine[3]);
  assert.equal(a.immagini, s.contenuti.immagini);
  assert.equal(a.dispositivo, "desktop");
  S.cambiaDispositivo(s, "smartphone");
  S.impostaAttesa(s, "tutti");
  assert.equal(S.anteprima(s).dispositivo, "smartphone");
  assert.equal(S.anteprima(s).attesa, "tutti");
  assert.equal(S.anteprima(s, "p1").pagina.id, "p1");
  assert.equal(S.anteprima(s, "zzz").pagina, null);
});

// --- selezione / sessione ----------------------------------------------------------
test("selezionaBlocco: seleziona, deseleziona, rifiuta id sconosciuti o non blocchi", () => {
  const s = nuovo();
  assert.deepEqual(S.selezionaBlocco(s, "p4-quiz"), { ok: true });
  assert.equal(s.sessione.selezioneId, "p4-quiz");
  assert.equal(S.selezionaBlocco(s, "nope").ok, false);
  assert.equal(S.selezionaBlocco(s, "p4-risp-1").ok, false);
  assert.equal(s.sessione.selezioneId, "p4-quiz");
  assert.equal(S.selezionaBlocco(s, "p7-testo").ok, true);
  assert.equal(s.sessione.paginaId, "p7");
  S.selezionaBlocco(s, null);
  assert.equal(s.sessione.selezioneId, null);
  assert.equal(s.cronologia.passato.length, 0, "la selezione non entra nella cronologia");
});

test("impostaSessione: scheda attiva, voce aperta, flashcard, punto; valida gli id", () => {
  const s = nuovo();
  assert.equal(S.impostaSessione(s, "schedaAttivaId", "p4-scheda-3").ok, true);
  assert.equal(S.impostaSessione(s, "voceApertaId", "p4-fisa-2").ok, true);
  assert.equal(S.impostaSessione(s, "flashcardGirataId", "p4-flash-1").ok, true);
  assert.equal(S.impostaSessione(s, "puntoApertoId", "p4-punto-2").ok, true);
  assert.equal(S.impostaSessione(s, "puntoApertoId", "boh").ok, false);
  assert.equal(S.impostaSessione(s, "attesa", "tutti").ok, false);
  assert.equal(S.impostaSessione(s, "paginaId", "p9").ok, true);
  assert.equal(S.impostaSessione(s, "paginaId", "p99").ok, false);
  assert.equal(s.sessione.schedaAttivaId, "p4-scheda-3");
  assert.equal(S.impostaSessione(s, "voceApertaId", null).ok, true);
  assert.equal(s.sessione.voceApertaId, null);
});

test("impostaAttesa: tre valori, altri rifiutati", () => {
  const s = nuovo();
  for (const v of ["smartphone-tablet", "tutti", "disattivata"]) {
    assert.equal(S.impostaAttesa(s, v).ok, true);
    assert.equal(s.sessione.attesa, v);
  }
  const r = S.impostaAttesa(s, "sempre");
  assert.equal(r.ok, false);
  assert.equal(s.sessione.attesa, "disattivata");
});

test("impostaAttesa: entra nella cronologia, si annulla e si ripristina; lo snapshot precedente non cambia", () => {
  const s = nuovo();
  const prima = s.contenuti;
  assert.equal(S.impostaAttesa(s, "tutti").ok, true);
  assert.equal(s.sessione.attesa, "tutti");
  assert.equal(S.anteprima(s).attesa, "tutti");
  assert.equal(prima.impostazioni, undefined); // snapshot immutabile
  assert.equal(S.puoAnnullare(s), true);
  assert.equal(S.impostaAttesa(s, "tutti").ok, true); // stesso valore: nessuna voce in più
  assert.equal(s.cronologia.passato.length, 1);
  S.impostaAttesa(s, "smartphone-tablet");
  S.annulla(s);
  assert.equal(s.sessione.attesa, "tutti");
  S.annulla(s);
  assert.equal(s.sessione.attesa, "disattivata");
  assert.equal(s.contenuti, prima);
  S.ripristina(s);
  S.ripristina(s);
  assert.equal(s.sessione.attesa, "smartphone-tablet");
});

test("preferenze: modalità e pannelli", () => {
  const s = nuovo();
  assert.equal(S.impostaModalita(s, "avanzata").ok, true);
  assert.equal(s.preferenze.modalita, "avanzata");
  assert.equal(S.impostaModalita(s, "esperta").ok, false);
  assert.equal(S.impostaPannello(s, "proprieta", false).ok, true);
  assert.equal(s.preferenze.pannelli.proprieta, false);
  assert.equal(s.preferenze.pannelli.indice, true);
  assert.equal(S.impostaPannello(s, "altro", true).ok, false);
});

// --- modifica testo ----------------------------------------------------------------
test("modificaTesto: blocco, voce e campi diversi", () => {
  const s = nuovo();
  assert.equal(S.modificaTesto(s, "p4-titolo", "Il primo giorno in sede").ok, true);
  assert.equal(blocco(s, "p4-titolo").testo, "Il primo giorno in sede");
  S.modificaTesto(s, "p4-scheda-2", "Testo scheda 2");
  assert.equal(blocco(s, "p4-scheda-2").testo, "Testo scheda 2");
  S.modificaTesto(s, "p4-flash-1", "Domanda nuova?", { campo: "domanda" });
  assert.equal(S.trova(s.contenuti, "p4-flash-1").nodo.domanda, "Domanda nuova?");
  S.modificaTesto(s, "p4-punto-1", "Dettaglio nuovo", { campo: "dettaglio" });
  assert.equal(S.trova(s.contenuti, "p4-punto-1").nodo.dettaglio, "Dettaglio nuovo");
  S.modificaTesto(s, "p4-quiz", "Dove si ritira il badge?", { campo: "domanda" });
  assert.equal(blocco(s, "p4-quiz").domanda, "Dove si ritira il badge?");
});

test("modificaTesto: errori e nessuna modifica = nessuna cronologia", () => {
  const s = nuovo();
  assert.equal(S.modificaTesto(s, "nope", "x").ok, false);
  assert.equal(S.modificaTesto(s, "p4-titolo", "x", { campo: "inesistente" }).ok, false);
  assert.equal(S.modificaTesto(s, "p4-titolo", 42).ok, false);
  assert.equal(S.modificaTesto(s, "p4-titolo", "Il primo giorno").ok, true);
  assert.equal(s.cronologia.passato.length, 0);
  assert.equal(S.puoAnnullare(s), false);
});

test("modificaTitoloScheda: cambia l'etichetta e conserva il testo", () => {
  const s = nuovo();
  S.modificaTesto(s, "p4-scheda-3", "Testo scritto dall'utente");
  assert.equal(S.modificaTitoloScheda(s, "p4-scheda-3", "Il badge").ok, true);
  const v = blocco(s, "p4-scheda-3");
  assert.equal(v.etichetta, "Il badge");
  assert.equal(v.testo, "Testo scritto dall'utente");
  assert.equal(S.modificaTitoloScheda(s, "p4-fisa-1", "no").ok, false);
  assert.equal(S.modificaTitoloScheda(s, "p4-schede", "no").ok, false);
  assert.equal(S.modificaTitoloScheda(s, "zzz", "no").ok, false);
});

// --- quiz --------------------------------------------------------------------------
test("modificaRispostaQuiz: cambia il testo, rifiuta risposte di altri quiz", () => {
  const s = nuovo();
  assert.equal(S.modificaRispostaQuiz(s, "p4-quiz", "p4-risp-2", "Nel parcheggio").ok, true);
  assert.equal(S.trova(s.contenuti, "p4-risp-2").nodo.testo, "Nel parcheggio");
  assert.equal(S.modificaRispostaQuiz(s, "p4-quiz", "p4-fisa-1", "x").ok, false);
  assert.equal(S.modificaRispostaQuiz(s, "p4-titolo", "p4-risp-2", "x").ok, false);
  assert.equal(S.modificaRispostaQuiz(s, "p4-quiz", "zzz", "x").ok, false);
});

test("impostaRispostaCorretta: una sola corretta; null = avviso 'Seleziona almeno una risposta corretta'", () => {
  const s = nuovo();
  assert.deepEqual(S.impostaRispostaCorretta(s, "p4-quiz", "p4-risp-3"), { ok: true });
  assert.deepEqual(blocco(s, "p4-quiz").risposte.map((r) => r.corretta), [false, false, true, false]);
  assert.deepEqual(S.impostaRispostaCorretta(s, "p4-quiz", "p4-risp-1"), { ok: true });
  const r = S.impostaRispostaCorretta(s, "p4-quiz", null);
  assert.equal(r.ok, true);
  assert.equal(r.avviso, "Seleziona almeno una risposta corretta");
  assert.equal(S.avvisoQuiz(s.contenuti, "p4-quiz"), "Seleziona almeno una risposta corretta");
  assert.ok(blocco(s, "p4-quiz").risposte.every((x) => !x.corretta));
  // modificare un testo senza corretta continua a segnalare l'avviso
  assert.equal(S.modificaRispostaQuiz(s, "p4-quiz", "p4-risp-2", "Altro").avviso, AVV);
  // correggere toglie l'avviso
  const ok = S.impostaRispostaCorretta(s, "p4-quiz", "p4-risp-1");
  assert.equal(ok.avviso, undefined);
  assert.equal(S.avvisoQuiz(s.contenuti, "p4-quiz"), null);
  assert.equal(S.impostaRispostaCorretta(s, "p4-quiz", "zzz").ok, false);
  assert.equal(S.impostaRispostaCorretta(s, "p4-titolo", "p4-risp-1").ok, false);
  assert.equal(S.avvisoQuiz(s.contenuti, "p4-titolo"), null);
});
const AVV = "Seleziona almeno una risposta corretta";

// --- struttura -----------------------------------------------------------------------
test("aggiungiRiga: dopo un blocco, in fondo, tipi non disponibili rifiutati", () => {
  const s = nuovo();
  const r = S.aggiungiRiga(s, "p4-titolo");
  assert.equal(r.ok, true);
  assert.equal(blocchi(s)[1].id, r.id);
  assert.equal(blocchi(s)[1].tipo, "paragrafo");
  assert.equal(s.sessione.selezioneId, r.id);
  const f = S.aggiungiRiga(s, null, "titolo");
  assert.equal(blocchi(s).at(-1).id, f.id);
  assert.notEqual(r.id, f.id);
  assert.equal(S.aggiungiRiga(s, "nope").ok, false);
  assert.equal(S.aggiungiRiga(s, "p4-titolo", "video").ok, false);
  assert.equal(S.aggiungiRiga(s, "p4-scheda-1").ok, false);
  assert.equal(S.modificaTesto(s, r.id, "scritto").ok, true);
});

test("spostaSu / spostaGiu: scambiano, rifiutano ai bordi", () => {
  const s = nuovo();
  const ordine = () => blocchi(s).map((b) => b.id);
  const base = ordine();
  assert.equal(S.spostaGiu(s, "p4-titolo").ok, true);
  assert.deepEqual(ordine().slice(0, 2), [base[1], base[0]]);
  assert.equal(S.spostaSu(s, "p4-titolo").ok, true);
  assert.deepEqual(ordine(), base);
  assert.equal(S.spostaSu(s, "p4-titolo").ok, false);
  assert.equal(S.spostaGiu(s, "p4-video").ok, false);
  assert.equal(S.spostaSu(s, "nope").ok, false);
  assert.equal(S.spostaSu(s, "p4-scheda-1").ok, false);
  assert.equal(s.cronologia.passato.length, 2);
});

test("duplica: copia sotto con id nuovi, contenuto identico, originale intatto", () => {
  const s = nuovo();
  S.modificaTitoloScheda(s, "p4-scheda-1", "Titolo scelto");
  const r = S.duplica(s, "p4-schede");
  assert.equal(r.ok, true);
  const orig = blocco(s, "p4-schede"), copia = blocco(s, r.id);
  assert.equal(blocchi(s).indexOf(copia), blocchi(s).indexOf(orig) + 1);
  assert.deepEqual(copia.voci.map((v) => [v.etichetta, v.testo]), orig.voci.map((v) => [v.etichetta, v.testo]));
  const ids = new Set([...orig.voci.map((v) => v.id), orig.id, ...copia.voci.map((v) => v.id), copia.id]);
  assert.equal(ids.size, 8);
  assert.equal(s.sessione.selezioneId, r.id);
  // duplicare un quiz mantiene la risposta corretta
  const q = blocco(s, S.duplica(s, "p4-quiz").id);
  assert.equal(q.risposte.find((x) => x.corretta).testo, "In reception");
  assert.equal(S.duplica(s, "nope").ok, false);
  // l'immagine resta un riferimento, non una copia
  assert.equal(blocco(s, S.duplica(s, "p4-immagine").id).immagineId, "img-ingresso");
});

test("rimuovi: toglie il blocco e azzera i riferimenti di sessione", () => {
  const s = nuovo();
  S.selezionaBlocco(s, "p4-fisarmonica");
  S.impostaSessione(s, "voceApertaId", "p4-fisa-2");
  assert.equal(S.rimuovi(s, "p4-fisarmonica").ok, true);
  assert.equal(blocchi(s).some((b) => b.id === "p4-fisarmonica"), false);
  assert.equal(s.sessione.selezioneId, null);
  assert.equal(s.sessione.voceApertaId, null);
  assert.equal(S.rimuovi(s, "p4-fisarmonica").ok, false);
  assert.equal(S.rimuovi(s, "p4-scheda-1").ok, false);
  S.annulla(s);
  assert.ok(blocco(s, "p4-fisarmonica"));
});

// --- dispositivo -----------------------------------------------------------------------
test("cambiaDispositivo: conserva contenuti, selezione e posizione, andata e ritorno", () => {
  const s = nuovo();
  S.modificaTesto(s, "p4-titolo", "Il primo giorno in sede");
  S.modificaTesto(s, "p4-fisa-2", "Testo lungo\ncon tre\nrighe in più");
  S.modificaRispostaQuiz(s, "p4-quiz", "p4-risp-2", "Nel parcheggio");
  S.selezionaBlocco(s, "p4-quiz");
  S.impostaSessione(s, "voceApertaId", "p4-fisa-2");
  S.impostaSessione(s, "schedaAttivaId", "p4-scheda-3");
  const contenuti = s.contenuti, sessione = s.sessione, passati = s.cronologia.passato.length;
  assert.equal(S.cambiaDispositivo(s, "smartphone").ok, true);
  assert.equal(s.preferenze.dispositivo, "smartphone");
  assert.equal(S.anteprima(s).pagina.blocchi[0].testo, "Il primo giorno in sede");
  assert.equal(S.cambiaDispositivo(s, "desktop").ok, true);
  assert.equal(s.contenuti, contenuti);
  assert.deepEqual(s.sessione, sessione);
  assert.equal(s.cronologia.passato.length, passati);
  assert.equal(S.cambiaDispositivo(s, "tablet").ok, false);
  assert.equal(s.preferenze.dispositivo, "desktop");
});

// --- annulla / ripristina -----------------------------------------------------------------
test("annulla/ripristina: 'Il primo giorno' -> 'Il primo giorno in sede' e ritorno", () => {
  const s = nuovo();
  assert.equal(S.annulla(s).ok, false);
  assert.equal(S.ripristina(s).ok, false);
  S.modificaTesto(s, "p4-titolo", "Il primo giorno in sede");
  assert.equal(S.puoAnnullare(s), true);
  assert.equal(S.annulla(s).ok, true);
  assert.equal(blocco(s, "p4-titolo").testo, "Il primo giorno");
  assert.equal(S.puoRipristinare(s), true);
  assert.equal(S.ripristina(s).ok, true);
  assert.equal(blocco(s, "p4-titolo").testo, "Il primo giorno in sede");
  assert.equal(S.ripristina(s).ok, false);
});

test("annulla/ripristina: più passi, e una nuova modifica svuota il ripristino", () => {
  const s = nuovo();
  S.modificaTesto(s, "p4-titolo", "A");
  S.modificaTesto(s, "p4-titolo", "B");
  S.annulla(s); S.annulla(s);
  assert.equal(blocco(s, "p4-titolo").testo, "Il primo giorno");
  S.ripristina(s);
  assert.equal(blocco(s, "p4-titolo").testo, "A");
  S.modificaTesto(s, "p4-titolo", "C");
  assert.equal(S.puoRipristinare(s), false);
  S.annulla(s);
  assert.equal(blocco(s, "p4-titolo").testo, "A");
});

test("annulla ripristina anche struttura e quiz; il dispositivo non è annullabile", () => {
  const s = nuovo();
  const prima = blocchi(s).map((b) => b.id);
  const d = S.duplica(s, "p4-schede");
  S.impostaRispostaCorretta(s, "p4-quiz", null);
  S.cambiaDispositivo(s, "smartphone");
  S.annulla(s);
  assert.equal(S.avvisoQuiz(s.contenuti, "p4-quiz"), null);
  assert.equal(s.preferenze.dispositivo, "smartphone");
  S.annulla(s);
  assert.deepEqual(blocchi(s).map((b) => b.id), prima);
  assert.equal(s.sessione.selezioneId, null, "la selezione sul blocco sparito è azzerata");
  S.ripristina(s);
  assert.ok(blocco(s, d.id));
});

test("cronologia limitata a 100 snapshot", () => {
  const s = nuovo();
  for (let i = 1; i <= 105; i++) S.modificaTesto(s, "p4-titolo", `v${i}`);
  assert.equal(s.cronologia.passato.length, 100);
  let n = 0;
  while (S.annulla(s).ok) n++;
  assert.equal(n, 100);
  assert.equal(blocco(s, "p4-titolo").testo, "v5");
});

// --- sottoscrivi / notifica ---------------------------------------------------------------------
test("sottoscrivi: notifica a ogni cambio, non su rifiuti o no-op, si può annullare l'iscrizione", () => {
  const s = nuovo();
  let n = 0, ultimo;
  const via = S.sottoscrivi(s, (st) => { n++; ultimo = st; });
  S.modificaTesto(s, "p4-titolo", "X");
  S.selezionaBlocco(s, "p4-titolo");
  S.cambiaDispositivo(s, "smartphone");
  S.impostaAttesa(s, "tutti");
  S.annulla(s);
  S.ripristina(s);
  assert.equal(n, 6);
  assert.equal(ultimo, s);
  S.modificaTesto(s, "nope", "x");
  S.cambiaDispositivo(s, "smartphone");
  S.modificaTesto(s, "p4-titolo", "X");
  assert.equal(n, 6);
  S.notifica(s);
  assert.equal(n, 7);
  via();
  S.modificaTesto(s, "p4-titolo", "Y");
  assert.equal(n, 7);
});

test("notifica: un ascoltatore che lancia non blocca gli altri", () => {
  const s = nuovo();
  let letto = false;
  const err = console.error; console.error = () => {};
  try {
    S.sottoscrivi(s, () => { throw new Error("rotto"); });
    S.sottoscrivi(s, () => { letto = true; });
    assert.equal(S.modificaTesto(s, "p4-titolo", "Z").ok, true);
  } finally { console.error = err; }
  assert.equal(letto, true);
});

// --- testi limite: nessuna perdita -----------------------------------------------------------------
test("testo triplicato, titolo di 80 caratteri, sequenza senza spazi: conservati integralmente", () => {
  const s = nuovo();
  const par = blocco(s, "p4-testo").testo;
  const triplo = `${par}\n\n${par}\n\n${par}`;
  const titolo80 = "Titolo molto lungo che occupa esattamente ottanta caratteri senza essere tagliato".slice(0, 80).padEnd(80, "x");
  assert.equal(titolo80.length, 80);
  const senzaSpazi = "A".repeat(300) + "https://esempio.it/" + "b".repeat(200);
  const finale = `  ${triplo}  `; // spazi iniziali e finali compresi

  S.modificaTesto(s, "p4-testo", finale);
  S.modificaTesto(s, "p4-titolo", titolo80);
  S.modificaTesto(s, "p4-fisa-1", senzaSpazi);
  S.modificaTitoloScheda(s, "p4-scheda-3", titolo80);
  S.modificaRispostaQuiz(s, "p4-quiz", "p4-risp-2", senzaSpazi);

  const verifica = (st) => {
    assert.equal(blocco(st, "p4-testo").testo, finale);
    assert.equal(blocco(st, "p4-titolo").testo, titolo80);
    assert.equal(blocco(st, "p4-fisa-1").testo, senzaSpazi);
    assert.equal(blocco(st, "p4-scheda-3").etichetta, titolo80);
    assert.equal(blocco(st, "p4-risp-2").testo, senzaSpazi);
  };
  verifica(s);
  S.cambiaDispositivo(s, "smartphone");
  verifica(s);
  assert.equal(S.anteprima(s).pagina.blocchi[0].testo, titolo80);
  const d = S.duplica(s, "p4-testo");
  assert.equal(blocco(s, d.id).testo, finale);
  S.rimuovi(s, d.id);
  S.annulla(s); S.annulla(s); // rimozione e duplicazione
  verifica(s);
  for (let i = 0; i < 3; i++) S.annulla(s);
  for (let i = 0; i < 3; i++) S.ripristina(s);
  verifica(s);
});

// --- scala ------------------------------------------------------------------------------------------
test("80 pagine: stato, modifica sull'ultima, selezione, annulla e tempi ragionevoli", () => {
  const dati = creaDatiScala(80);
  const t0 = performance.now();
  const s = S.creaStato(dati);
  assert.equal(s.contenuti.pagine.length, 80);
  assert.equal(s.contenuti.capitoli.length, 3 + 7);
  assert.equal(S.selezionaBlocco(s, "g80-testo").ok, true);
  assert.equal(s.sessione.paginaId, "g80");
  assert.equal(S.modificaTesto(s, "g80-titolo", "Titolo di prova").ok, true);
  assert.equal(S.anteprima(s, "g80").pagina.blocchi[0].testo, "Titolo di prova");
  assert.equal(S.anteprima(s, "p1").pagina.blocchi[0].testo, "Chi siamo");
  for (let i = 0; i < 100; i++) S.modificaTesto(s, "g80-testo", `r${i}`);
  assert.equal(s.cronologia.passato.length, 100);
  S.annulla(s);
  assert.equal(blocco(s, "g80-testo").testo, "r98");
  assert.equal(S.cambiaDispositivo(s, "smartphone").ok, true);
  assert.equal(blocco(s, "g80-testo").testo, "r98");
  const ms = performance.now() - t0;
  console.log(`  80 pagine: ${ms.toFixed(0)} ms per 100+ modifiche`);
  assert.ok(ms < 5000, `troppo lento: ${ms} ms`);
});

// --- correzioni della revisione --------------------------------------------------------
test("cambiare pagina (anche per Annulla) toglie la selezione di un blocco di un'altra pagina", () => {
  const s = nuovo();
  S.selezionaBlocco(s, "p4-quiz");
  assert.equal(S.impostaSessione(s, "paginaId", "p1").ok, true);
  assert.equal(s.sessione.selezioneId, null);
  // modifica sulla pagina 4, selezione di un blocco della pagina 1, Annulla: l'editor porta alla pagina 4
  S.impostaSessione(s, "paginaId", "p4");
  S.modificaTesto(s, "p4-titolo", "Titolo nuovo");
  S.selezionaBlocco(s, "p1-titolo");
  assert.equal(s.sessione.paginaId, "p1");
  S.annulla(s);
  S.impostaSessione(s, "paginaId", "p4");
  assert.equal(s.sessione.selezioneId, null);
  // sulla stessa pagina la selezione si conserva
  S.selezionaBlocco(s, "p4-quiz");
  S.modificaTesto(s, "p4-quiz", "Domanda?", { campo: "domanda" });
  S.annulla(s);
  assert.equal(s.sessione.selezioneId, "p4-quiz");
});

test("modificaTesto: solo campi di testo, solo se il valore attuale è una stringa", () => {
  const s = nuovo();
  const prima = s.contenuti, passati = s.cronologia.passato.length;
  for (const [id, campo] of [["p4-quiz", "id"], ["p4-quiz", "tipo"], ["p4-risp-1", "corretta"], ["p4-video", "durataSec"], ["p4-punto-1", "x"], ["p4-titolo", "constructor"]]) {
    const r = S.modificaTesto(s, id, "x", { campo });
    assert.equal(r.ok, false, `${id}.${campo}`);
    assert.ok(r.avviso);
  }
  assert.equal(S.modificaTesto(s, "p4-titolo", 5).ok, false);
  assert.equal(s.contenuti, prima);
  assert.equal(s.cronologia.passato.length, passati);
  assert.equal(S.modificaTesto(s, "p4-scheda-1", "Prima", { campo: "etichetta" }).ok, true);
  assert.equal(S.modificaTesto(s, "p4-fisa-1", "Voce", { campo: "titolo" }).ok, true);
});

test("creaStato: l'attesa dei contenuti passa nella sessione", () => {
  const d = creaDati();
  assert.equal(S.creaStato(d).sessione.attesa, "disattivata");
  d.impostazioni = { attesa: "tutti" };
  const s = S.creaStato(d);
  assert.equal(s.sessione.attesa, "tutti");
  assert.equal(S.anteprima(s).attesa, "tutti");
});

test("aggiungiRiga: senza pagina corrente rifiuta invece di lanciare", () => {
  const s = nuovo();
  s.sessione = { ...s.sessione, paginaId: "inesistente" };
  let r;
  assert.doesNotThrow(() => { r = S.aggiungiRiga(s, null, "paragrafo"); });
  assert.equal(r.ok, false);
  assert.ok(r.avviso);
  assert.equal(s.cronologia.passato.length, 0);
});
