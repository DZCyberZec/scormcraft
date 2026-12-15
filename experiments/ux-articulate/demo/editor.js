// Editor "Lezione continua" della demo. Modulo ES, nessuna dipendenza.
// Legge e scrive SOLO tramite stato.js: ogni modifica passa dalle sue funzioni (con annulla/ripristina).
// Il DOM della pagina si ricostruisce solo se cambia la struttura; per i testi si aggiorna sul posto,
// così un campo in modifica non perde focus né selezione.
import { creaDati, creaDatiScala, urlImmagine } from "./dati.js";
import * as S from "./stato.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const largo = matchMedia("(min-width: 1100px)");
const menoMoto = matchMedia("(prefers-reduced-motion: reduce)");
const PT = (() => { const d = document.createElement("div"); d.contentEditable = "plaintext-only"; return d.contentEditable === "plaintext-only" ? "plaintext-only" : "true"; })();

const NOMI = { titolo: "Titolo", immagine: "Immagine", paragrafo: "Paragrafo", schede: "Schede", fisarmonica: "Fisarmonica", flashcard: "Flashcard", "immagine-punti": "Immagine con punti", quiz: "Quiz", video: "Video" };
const ICONE = { schede: "schede", quiz: "quiz", video: "video" };
const ATTESE_ETICHETTE = { disattivata: "Disattivata", "smartphone-tablet": "Solo smartphone e tablet", tutti: "Tutti i dispositivi" };
const NON_DISP = "Non disponibile in questa demo";
const RIPARTE = " · Cambiando formato l'anteprima riparte da capo (attesa e quiz)";

let stato, annullaSub;
const ui = { origineAnteprima: null, vista: "editor", paginaProp: false, editTitolo: null, menu: null, cerca: "", capAperti: new Set(), scroll: 0, paginaSalvata: null, handle: null, token: 0, ignoraFocus: false, focusDopo: null, toast: 0 };
let ultimo = {};

// ---------- helper DOM ----------
function h(tag, attrs, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") e.className = v;
    else if (k === "checked" || k === "value") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...figli.flat().filter((x) => x != null && x !== false));
  return e;
}
function ico(nome, classe = "") {
  const s = document.createElementNS(NS, "svg"), u = document.createElementNS(NS, "use");
  s.setAttribute("class", "ico " + classe); s.setAttribute("aria-hidden", "true");
  u.setAttribute("href", "#i-" + nome); s.append(u);
  return s;
}
const nodo = (id) => S.trova(stato.contenuti, id);
const paginaCorrente = () => stato.contenuti.pagine.find((p) => p.id === stato.sessione.paginaId) ?? null;
const titoloPag = (p) => p.blocchi.find((b) => b.tipo === "titolo")?.testo || p.titolo; // l'indice segue il titolo modificato
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function avvisa(testo) {
  const t = $("#toast");
  t.textContent = testo; t.setAttribute("data-visibile", "");
  clearTimeout(ui.toast);
  ui.toast = setTimeout(() => t.removeAttribute("data-visibile"), 3500);
}
const esito = (r) => { if (!r.ok) avvisa(r.avviso); return r; };

// Campo di testo modificabile: salva a blur / Invio (campi a riga singola) / Ctrl-Invio, annulla con Esc.
function ce(tag, id, campo, testo, { linea = true, vuoto = "Scrivi qui", etichetta, classe = "", extra = {} } = {}) {
  const intest = /^h\d$/.test(tag);
  const e = h(tag, { class: "ce " + classe, contenteditable: PT, spellcheck: "false", "aria-label": etichetta, "data-vuoto": vuoto,
    "data-nodo": id, "data-campo": campo, "data-linea": linea ? "1" : null, "data-k": `ce:${id}:${campo}`,
    role: intest ? null : "textbox", "aria-multiline": intest || linea ? null : "true", ...extra });
  e.textContent = testo; e._salvato = testo;
  return e;
}
function salvaCampo(e) {
  const testo = e.textContent;
  if (testo === e._salvato) return;
  const q = e.closest(".blocco")?.dataset.tipo === "quiz" && e.closest(".blocco").dataset.id !== e.dataset.nodo ? e.closest(".blocco").dataset.id : null; // risposta del quiz
  const r = q ? S.modificaRispostaQuiz(stato, q, e.dataset.nodo, testo) : S.modificaTesto(stato, e.dataset.nodo, testo, { campo: e.dataset.campo });
  if (r.ok) e._salvato = testo; else { avvisa(r.avviso); e.textContent = e._salvato; }
}
function focusBlocco(id) {
  const b = $(`.blocco[data-id="${CSS.escape(id)}"]`);
  if (!b) return;
  ui.ignoraFocus = true; b.focus({ preventScroll: true }); ui.ignoraFocus = false;
}

// ---------- barra contestuale (un solo elemento, spostato sul blocco selezionato) ----------
const bBarra = (az, i, t, extra = "") => h("button", { type: "button", class: "bt ghost " + extra, "data-az": az, "data-k": "barra:" + az }, ico(i), h("span", { class: "et" }, t));
const barra = h("div", { class: "barra", role: "group", "aria-label": "Strumenti del blocco selezionato", hidden: true },
  h("span", { class: "tipo", id: "barra-tipo" }),
  bBarra("sposta-su", "su", "Sposta su"), bBarra("sposta-giu", "giu", "Sposta giù"), bBarra("duplica", "duplica", "Duplica"), bBarra("rimuovi", "cestino", "Rimuovi", "pericolo"));

// ---------- blocchi della pagina ----------
const involucro = (b, classe, figli, extra = {}) => h("div", { class: `blocco b-${b.tipo} ${classe}`, "data-id": b.id, "data-tipo": b.tipo, tabindex: "-1", ...extra }, figli);
const attiva = (b) => b.voci.find((v) => v.id === stato.sessione.schedaAttivaId) ?? b.voci[0];

const RENDER = {
  titolo: (b) => involucro(b, "", ce("h2", b.id, "testo", b.testo, { etichetta: "Titolo della pagina", vuoto: "Scrivi il titolo" })),
  paragrafo: (b) => involucro(b, "", ce("p", b.id, "testo", b.testo, { linea: false, etichetta: "Paragrafo", vuoto: "Scrivi il paragrafo" })),
  immagine(b) {
    const img = stato.contenuti.immagini[b.immagineId];
    return involucro(b, "", [
      h("img", { src: urlImmagine(img), alt: img.alt }),
      ce("p", b.id, "didascalia", b.didascalia, { classe: "didascalia-img", etichetta: "Didascalia dell'immagine", vuoto: "Scrivi la didascalia" }),
    ], { tabindex: "0", role: "group", "aria-label": "Immagine: " + img.alt });
  },
  schede(b) {
    const a = attiva(b);
    return involucro(b, "", [
      h("div", { class: "schede", role: "tablist", "aria-label": "Schede" }, b.voci.map((v) =>
        h("button", { type: "button", class: "scheda", role: "tab", id: "tab-" + v.id, "aria-controls": v === a ? "pan-" + v.id : null, "aria-selected": String(v === a),
          tabindex: v === a ? "0" : "-1", "data-az": "scheda", "data-id": v.id, "data-k": "tab:" + v.id, "data-nodo": v.id, "data-campo": "etichetta", "data-t": v.etichetta }, v.etichetta))),
      h("div", { class: "scheda-corpo", role: "tabpanel", id: "pan-" + a.id, "aria-labelledby": "tab-" + a.id },
        ce("p", a.id, "testo", a.testo, { linea: false, etichetta: "Testo della scheda: " + a.etichetta, vuoto: "Scrivi il testo della scheda" })),
    ]);
  },
  fisarmonica(b) {
    return involucro(b, "", h("div", { class: "fisa" }, b.voci.flatMap((v) => {
      const aperta = stato.sessione.voceApertaId === v.id;
      return [
        h("h3", {}, h("button", { type: "button", class: "fisa-testa", "aria-expanded": String(aperta), "aria-controls": aperta ? "fb-" + v.id : null, "data-az": "fisa", "data-id": v.id, "data-k": "fisa:" + v.id },
          h("span", { "data-nodo": v.id, "data-campo": "titolo" }, v.titolo), ico("chevron", "chev"))),
        aperta && h("div", { class: "fisa-corpo", id: "fb-" + v.id }, ce("p", v.id, "testo", v.testo, { linea: false, etichetta: "Testo della voce: " + v.titolo, vuoto: "Scrivi il testo della voce" })),
      ];
    })));
  },
  flashcard: (b) => involucro(b, "", [
    h("p", { class: "tipo-blocco" }, ico("blocco"), "Flashcard · domanda e risposta"),
    h("div", { class: "fc-griglia" }, b.voci.map((v, i) => h("div", { class: "fc" },
      h("small", {}, `Domanda ${i + 1}`), ce("p", v.id, "domanda", v.domanda, { classe: "d", linea: false, etichetta: `Domanda ${i + 1}`, vuoto: "Scrivi la domanda" }),
      h("small", {}, "Risposta"), ce("p", v.id, "risposta", v.risposta, { linea: false, etichetta: `Risposta ${i + 1}`, vuoto: "Scrivi la risposta" })))),
  ]),
  "immagine-punti"(b) {
    const img = stato.contenuti.immagini[b.immagineId];
    return involucro(b, "", [
      h("p", { class: "tipo-blocco" }, ico("blocco"), "Immagine con punti numerati"),
      h("div", { class: "mappa" }, h("img", { src: urlImmagine(img), alt: img.alt }),
        b.punti.map((p) => h("i", { "aria-hidden": "true", style: `left:${p.x}%;top:${p.y}%` }, String(p.numero)))),
      h("ol", { class: "punti-lista", "aria-label": "Punti dell'immagine" }, b.punti.map((p) => h("li", {},
        h("b", { "aria-hidden": "true" }, String(p.numero)),
        ce("span", p.id, "titolo", p.titolo, { classe: "t", etichetta: `Titolo del punto ${p.numero}`, vuoto: "Scrivi il titolo" }),
        ce("span", p.id, "dettaglio", p.dettaglio, { classe: "dt", linea: false, etichetta: `Dettaglio del punto ${p.numero}`, vuoto: "Scrivi il dettaglio" })))),
    ]);
  },
  quiz(b) {
    return involucro(b, "", [
      h("p", { class: "tipo-blocco" }, ico("quiz"), "Quiz · una sola risposta corretta"),
      ce("h3", b.id, "domanda", b.domanda, { classe: "domanda", etichetta: "Domanda", vuoto: "Scrivi la domanda" }),
      h("ul", { class: "risposte", "aria-label": "Risposte" }, b.risposte.map((r, i) => h("li", {},
        ce("span", r.id, "testo", r.testo, { classe: "risp", etichetta: `Risposta ${i + 1}`, vuoto: "Scrivi la risposta", extra: { id: "risp-" + r.id } }),
        h("label", { class: "corretta", "data-ok": r.corretta ? "" : null },
          h("input", { type: "radio", name: "corretta-" + b.id, "data-quiz": b.id, "data-risp": r.id, checked: r.corretta, "aria-describedby": "risp-" + r.id }), "Segna come corretta")))),
      h("p", { class: "avviso", role: "alert", "data-avviso": b.id }, S.avvisoQuiz(stato.contenuti, b.id) ?? ""),
      h("p", { class: "punti" }, "Punti", h("strong", {}, "1"), "per la risposta corretta (fisso in questa demo)"),
    ]);
  },
  video: (b) => involucro(b, "", [
    h("p", { class: "tipo-blocco" }, ico("video"), "Video dimostrativo"),
    h("div", { class: "poster", role: "img", "aria-label": "Anteprima del video" }, h("span", { class: "play" }, ico("video")), h("span", { class: "durata" }, durata(b.durataSec))),
    h("div", { class: "didascalia" }, ce("p", b.id, "titolo", b.titolo, { etichetta: "Titolo del video", vuoto: "Scrivi il titolo del video" }),
      h("span", { class: "attesa-stato", "data-attesa": "" }, "Attesa prima di proseguire: " + ATTESE_ETICHETTE[stato.sessione.attesa].toLowerCase())),
    ce("p", b.id, "descrizione", b.descrizione, { classe: "sottotitolo", etichetta: "Descrizione del video", vuoto: "Scrivi una descrizione" }),
  ]),
};
const durata = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

function renderPagina() {
  const pag = paginaCorrente(), art = $("#pagina");
  barra.remove(); art.replaceChildren();
  if (!pag) { art.append(h("p", { class: "vuota" }, "Nessuna pagina.")); return; }
  const c = stato.contenuti, n = c.pagine.indexOf(pag) + 1, cap = c.capitoli.findIndex((x) => x.id === pag.capitoloId) + 1;
  const eMenu = (dopo) => ui.menu === dopo;
  art.setAttribute("aria-label", `Pagina ${n} di ${c.pagine.length}: ${titoloPag(pag)}`);
  art.append(h("div", { class: "colonna" },
    h("div", { class: "percorso" },
      h("p", {}, h("span", { class: "marca-corso", "aria-hidden": "true" }), `Capitolo ${cap} · Pagina ${n} di ${c.pagine.length}`),
      h("button", { type: "button", class: "bt sec", "data-az": "prop", id: "btn-prop", "aria-controls": "proprieta", "aria-expanded": "false" }, ico("pannello"), "Proprietà")),
    h("nav", { class: "ordine", "aria-label": "Ordine di lettura" }, h("h2", {}, "Ordine di lettura"),
      h("ol", {}, pag.blocchi.map((b) => h("li", {}, h("button", { type: "button", "data-az": "chip", "data-id": b.id, "data-k": "chip:" + b.id }, NOMI[b.tipo] ?? b.tipo)))),
      h("p", { class: "nota" }, "Segue l'ordine dei blocchi nella pagina. Per cambiarlo usa Sposta su e Sposta giù.")),
    h("div", { class: "spazio" }),
    pag.blocchi.flatMap((b) => [
      (RENDER[b.tipo] ?? ((x) => involucro(x, "", h("p", {}, NOMI[x.tipo] ?? x.tipo))))(b),
      h("div", { class: "inserisci", "data-aperto": eMenu(b.id) ? "" : null },
        h("button", { type: "button", class: "aggiungi", "data-az": "ins", "data-dopo": b.id, "data-k": "ins:" + b.id, "aria-expanded": String(eMenu(b.id)) }, ico("piu"), "Aggiungi contenuto"),
        eMenu(b.id) && menuAggiungi(b.id)),
    ])));
}
function menuAggiungi(dopo) {
  const voce = (tipo, t, ok) => h("button", { type: "button", "data-az": ok ? "ins-tipo" : null, "data-nd": ok ? null : "1", "data-tipo": tipo, "data-dopo": dopo, "aria-disabled": ok ? null : "true", "data-k": "menu:" + tipo }, t, !ok && h("span", { class: "nd" }, "non disponibile in questa demo"));
  return h("div", { class: "menu-aggiungi", role: "group", "aria-label": "Tipo di contenuto da aggiungere" },
    voce("paragrafo", "Paragrafo", true), voce("titolo", "Titolo", true),
    ["immagine", "schede", "fisarmonica", "quiz", "video"].map((t) => voce(t, NOMI[t], false)));
}

// Aggiornamento sul posto dei testi (nessuna ricostruzione): rispetta il campo in modifica.
function aggiornaTesti() {
  for (const e of $$("#pagina [data-nodo]")) {
    const t = S.trova(stato.contenuti, e.dataset.nodo), v = t?.nodo[e.dataset.campo];
    if (typeof v !== "string") continue;
    if (e.classList.contains("ce")) {
      if (e === document.activeElement && e.textContent !== e._salvato) continue; // testo non ancora salvato: non toccarlo
      if (e.textContent !== v) e.textContent = v;
      e._salvato = v;
    } else {
      if (e.textContent !== v) e.textContent = v;
      if (e.dataset.t !== undefined) e.dataset.t = v;
    }
  }
  for (const r of $$("#pagina input[data-risp]")) {
    const ok = !!nodo(r.dataset.risp)?.nodo.corretta;
    r.checked = ok; r.closest("label").toggleAttribute("data-ok", ok);
  }
  for (const a of $$("#pagina [data-avviso]")) a.textContent = S.avvisoQuiz(stato.contenuti, a.dataset.avviso) ?? "";
}

// ---------- selezione ----------
function seleziona(id) {
  if (stato.sessione.selezioneId === id) return;
  ui.paginaProp = false; ui.editTitolo = null;
  S.selezionaBlocco(stato, id);
  if (largo.matches) S.impostaPannello(stato, "proprieta", true); // sotto 1100 px (anche zoom 200%) il pannello copre la pagina: si apre solo con "Proprietà"
  else S.impostaPannello(stato, "indice", false);
}
function deseleziona() {
  ui.paginaProp = false; ui.editTitolo = null;
  S.selezionaBlocco(stato, null);
  S.impostaPannello(stato, "proprieta", false);
}
function aggiornaSelezione() {
  const id = stato.sessione.selezioneId, pag = paginaCorrente();
  $$(".blocco[data-selezionato]").forEach((b) => b.removeAttribute("data-selezionato"));
  const el = id && $(`.blocco[data-id="${CSS.escape(id)}"]`);
  if (!el) { barra.remove(); barra.hidden = true; }
  else {
    el.setAttribute("data-selezionato", "");
    if (barra.parentNode !== el) el.prepend(barra);
    barra.hidden = false;
    const i = pag.blocchi.findIndex((b) => b.id === id);
    $("#barra-tipo").textContent = NOMI[el.dataset.tipo] ?? "";
    $('[data-az="sposta-su"]', barra).setAttribute("aria-disabled", String(i === 0));
    $('[data-az="sposta-giu"]', barra).setAttribute("aria-disabled", String(i === pag.blocchi.length - 1));
  }
  $$(".ordine button").forEach((b) => { if (b.dataset.id === id) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
  const att = $("[data-attesa]");
  if (att) att.textContent = "Attesa prima di proseguire: " + ATTESE_ETICHETTE[stato.sessione.attesa].toLowerCase();
}

// ---------- pannello proprietà ----------
const nomeBlocco = (b) => NOMI[b.tipo] ?? b.tipo;
function renderPannello() {
  const pr = $("#proprieta"), s = stato.sessione, sel = s.selezioneId ? nodo(s.selezioneId) : null, b = sel?.blocco;
  const pag = paginaCorrente(), n = stato.contenuti.pagine.indexOf(pag) + 1;
  pr.replaceChildren(...[
    h("div", { class: "pr-testa" }, ico(ICONE[b?.tipo] ?? "blocco"),
      h("div", {}, h("h2", { id: "pr-titolo" }, b ? nomeBlocco(b) : "Pagina"), h("p", {}, b ? `Selezionato nella pagina ${n}` : `Pagina ${n}`)),
      h("button", { type: "button", class: "ib", "data-az": "chiudi-prop", "aria-label": "Chiudi le proprietà" }, ico("chiudi"))),
    b && sezioneBlocco(b),
    h("section", {},
      h("h3", {}, "Tipo di pagina"),
      h("ul", { class: "tipi" },
        h("li", { class: "tipo-pag", "data-attivo": "" }, h("strong", {}, "Pagina adattabile (questa pagina)"), h("span", {}, "Come in Rise: i blocchi scorrono uno sotto l'altro.")),
        h("li", { class: "tipo-pag" }, h("strong", {}, "Diapositiva libera"), h("span", {}, "Come in Storyline: ogni elemento ha la sua posizione. Non disponibile in questa demo."))),
      h("p", { class: "aiuto" }, ico("info"), "Cambiare tipo riorganizza gli elementi: in questa demo non viene simulato.")),
    stato.preferenze.modalita === "avanzata" && h("section", {},
      h("h3", {}, "Impostazioni avanzate (illustrative)"),
      h("div", { class: "avanzate" }, ["Trigger", "Livelli", "Variabili", "Linea del tempo"].map((t) =>
        h("button", { type: "button", "aria-disabled": "true", "data-nd": "1" }, t, h("span", { class: "nd" }, "non disponibile in questa demo"))))),
    h("p", { class: "pr-piede" }, stato.preferenze.modalita === "avanzata" ? "Modalità Avanzata: solo illustrativa." : "Altre impostazioni: modalità Avanzata (solo illustrativa).")].filter(Boolean));
}
function sezioneBlocco(b) {
  const s = stato.sessione;
  if (b.tipo === "schede" || b.tipo === "fisarmonica") {
    const sch = b.tipo === "schede", a = sch ? attiva(b) : b.voci.find((v) => v.id === s.voceApertaId);
    const campoT = sch ? "etichetta" : "titolo", mod = ui.editTitolo?.id === a?.id ? ui.editTitolo : null;
    return h("section", {},
      h("h3", {}, `${sch ? "Schede" : "Voci"} (${b.voci.length})`),
      h("ol", { class: "voci" }, b.voci.map((v, i) => h("li", {}, h("button", { type: "button", "aria-pressed": String(v === a), "data-az": sch ? "scheda" : "fisa", "data-id": v.id, "data-k": "pv:" + v.id,
        "aria-label": `${sch ? "Mostra la scheda" : "Apri o chiudi la voce"}: ${v[campoT]}` }, h("b", { "aria-hidden": "true" }, String(i + 1)), h("span", {}, v[campoT]))))),
      mod ? h("div", {}, h("label", { class: "campo", for: "in-titolo" }, sch ? "Titolo della scheda" : "Titolo della voce"),
        h("input", { type: "text", id: "in-titolo", value: a[campoT], "data-k": "in-titolo", autocomplete: "off" }),
        h("div", { class: "riga-azioni" }, h("button", { type: "button", class: "bt prim", "data-az": "applica-titolo", "data-k": "applica" }, "Applica"), h("button", { type: "button", class: "bt sec", "data-az": "annulla-titolo" }, "Annulla")))
        : h("div", { class: "riga-azioni" },
          h("button", { type: "button", class: "bt sec", "data-az": "mod-titolo", "data-k": "mod-titolo", "aria-disabled": a ? null : "true" }, ico("matita"), "Modifica titolo"),
          sch && h("button", { type: "button", class: "bt ghost pericolo", "aria-disabled": "true", "data-nd": "1" }, ico("cestino"), "Rimuovi scheda", h("span", { class: "nd" }, "non disponibile in questa demo"))),
      !a && h("p", { class: "aiuto" }, "Apri una voce per modificarne il titolo."),
      sch ? h("p", { class: "aiuto" }, "Selezionare una scheda ne mostra il contenuto. Modifica titolo cambia solo l'etichetta.")
        : h("p", { class: "aiuto" }, "Il testo della voce aperta si scrive direttamente nella pagina."));
  }
  if (b.tipo === "quiz") {
    const av = S.avvisoQuiz(stato.contenuti, b.id), c = b.risposte.some((r) => r.corretta);
    return h("section", {},
      h("h3", {}, "Domanda e risposte"),
      h("p", { class: "aiuto" }, "Scrivi domanda e risposte direttamente nella pagina. Con «Segna come corretta» scegli la risposta giusta."),
      h("p", { class: "avviso", role: "status" }, av ?? ""),
      h("div", { class: "riga-azioni" },
        h("button", { type: "button", class: "bt sec", "data-az": "nessuna-corretta", "data-k": "nessuna", "aria-disabled": c ? null : "true" }, "Togli la risposta corretta"),
        h("button", { type: "button", class: "bt sec", "aria-disabled": "true", "data-nd": "1" }, ico("piu"), "Aggiungi risposta", h("span", { class: "nd" }, "non disponibile in questa demo"))),
      h("h3", {}, "Punteggio"), h("p", { class: "aiuto" }, "1 punto per la risposta corretta. Il punteggio non si modifica in questa demo."));
  }
  if (b.tipo === "video") {
    return h("section", {},
      h("h3", { id: "h-att" }, "Attesa prima di proseguire"),
      h("dl", { class: "ambito" }, h("dt", {}, "Ambito"), h("dd", {}, "Intero corso")),
      h("fieldset", { class: "opzioni" }, h("legend", {}, "Dispositivi con attesa"),
        S.ATTESE.map((v) => h("label", { class: "opz" }, h("input", { type: "radio", name: "attesa", value: v, checked: s.attesa === v, "data-k": "att:" + v }), ATTESE_ETICHETTE[v]))),
      h("p", { class: "aiuto" }, ico("info"), "Il timer continua in pausa e non attesta la visione. Non cambia le regole di completamento."),
      h("p", { class: "aiuto esempio" }, `Esempio: il video dura ${durata(b.durataSec)} (minuti:secondi), quindi l'attesa è di ${durata(b.durataSec)}. Con la demo veloce dell'anteprima diventa ${Math.round(b.durataSec / S.MOLTIPLICATORE_DEMO)} secondi.`));
  }
  return h("section", {}, h("h3", {}, "Contenuto"), h("p", { class: "aiuto" }, "Modifica direttamente nella pagina. In Semplice non compaiono impostazioni tecniche."));
}

// ---------- indice ----------
function renderIndice() {
  const c = stato.contenuti, q = norm(ui.cerca.trim()), cur = stato.sessione.paginaId;
  let tot = 0;
  const caps = c.capitoli.map((cap, ci) => {
    const tutte = c.pagine.filter((p) => p.capitoloId === cap.id);
    const capOk = q && norm(cap.titolo).includes(q);
    const viste = tutte.filter((p) => !q || capOk || norm(titoloPag(p) + " " + p.tipo).includes(q));
    tot += viste.length;
    if (!viste.length) return null;
    const aperto = q ? true : ui.capAperti.has(cap.id);
    const d = h("details", { class: "cap", "data-cap": cap.id, open: aperto },
      h("summary", {}, ico("chevron"), `${ci + 1}. ${cap.titolo}`),
      h("ul", {}, viste.map((p) => h("li", {}, h("a", { href: "#" + p.id, "data-az": "pagina", "data-id": p.id, "data-k": "pg:" + p.id, "aria-current": p.id === cur ? "page" : null },
        h("span", { class: "t" }, titoloPag(p)), h("span", { class: "k" }, `${p.tipo} · pagina ${c.pagine.indexOf(p) + 1}`))))));
    return d;
  });
  $("#elenco").replaceChildren(...caps.filter(Boolean));
  $("#esito-ricerca").textContent = q ? (tot ? `${tot} ${tot === 1 ? "pagina trovata" : "pagine trovate"}` : "Nessuna pagina trovata") : "";
}

// ---------- aggiornamento generale ----------
const sigPagina = (p) => !p ? "" : p.id + "|" + p.blocchi.map((b) => `${b.id}:${b.tipo}[${(b.voci ?? b.risposte ?? b.punti ?? []).map((v) => v.id).join(",")}]`).join(";");
function aggiorna() {
  if (!stato) return;
  const c = stato.contenuti, s = stato.sessione, p = stato.preferenze, pag = paginaCorrente();
  const foc = ui.focusDopo ?? (document.activeElement?.dataset?.k ?? null);
  const sigP = [sigPagina(pag), s.schedaAttivaId, s.voceApertaId, ui.menu].join("#");
  if (sigP !== ultimo.sigP) { ui.menuFocus = ui.menu && ui.menu !== ultimo.menu; renderPagina(); }
  else if (c !== ultimo.c) aggiornaTesti();
  aggiornaSelezione();

  const sel = s.selezioneId ? nodo(s.selezioneId)?.blocco : null;
  const sigPan = JSON.stringify([s.selezioneId, s.schedaAttivaId, s.voceApertaId, s.attesa, p.modalita, ui.editTitolo, !!ui.paginaProp, sel && [sel.voci?.map((v) => v.etichetta ?? v.titolo), S.avvisoQuiz(c, sel.id)], s.paginaId]);
  if (sigPan !== ultimo.sigPan) renderPannello();
  const sigInd = [ui.cerca, s.paginaId, c.pagine.map((x) => x.id + titoloPag(x)).join("|"), c.capitoli.length].join("#");
  if (sigInd !== ultimo.sigInd) renderIndice();

  // intestazione
  const marca = (el, v) => el.setAttribute("aria-pressed", String(v));
  $$('[data-az="modo"]').forEach((b) => marca(b, b.dataset.v === p.modalita));
  $("#nota-avanzata").hidden = p.modalita !== "avanzata";
  $$('[data-az="disp"]').forEach((b) => marca(b, ui.vista === "editor" ? b.dataset.v === "desktop" : b.dataset.v === p.dispositivo));
  marca($("#btn-anteprima"), ui.vista === "anteprima");
  $("#btn-annulla").setAttribute("aria-disabled", String(!S.puoAnnullare(stato)));
  $("#btn-ripristina").setAttribute("aria-disabled", String(!S.puoRipristinare(stato)));
  $("#nome-corso").textContent = c.corso.titolo;
  document.documentElement.style.setProperty("--marca", c.corso.coloreMarca);

  // pannelli e viste
  const ed = ui.vista === "editor", pv = ed && p.pannelli.proprieta && (!!s.selezioneId || ui.paginaProp);
  $("#proprieta").hidden = !pv;
  $("#indice").hidden = !(ed && p.pannelli.indice);
  $("#corpo").hidden = !ed; $("#anteprima").hidden = ed;
  $("#btn-indice").setAttribute("aria-expanded", String(ed && p.pannelli.indice));
  $("#btn-indice").disabled = !ed;
  const bp = $("#btn-prop"); if (bp) bp.setAttribute("aria-expanded", String(pv));

  ultimo = { c, sigP, sigPan, sigInd, menu: ui.menu };
  // ripristina il focus perso con la ricostruzione
  if (foc && (ui.focusDopo || !document.activeElement || document.activeElement === document.body)) {
    const e = $$("[data-k]").find((x) => x.dataset.k === foc && !x.closest("[hidden]"));
    if (e) { ui.ignoraFocus = true; e.focus({ preventScroll: true }); ui.ignoraFocus = false; }
  }
  ui.focusDopo = null;
  if (ui.menuFocus) { ui.menuFocus = false; $(".menu-aggiungi button")?.focus(); }
}

// ---------- anteprima corsista ----------
async function apriAnteprima(da) {
  if (ui.vista === "anteprima") return;
  ui.origineAnteprima = da ?? $("#btn-anteprima");
  ui.scroll = $("#contenuto").scrollTop; ui.paginaSalvata = stato.sessione.paginaId;
  ui.vista = "anteprima"; ui.menu = null;
  aggiorna();
  await montaAnteprima();
  $("#btn-torna").focus();
}
async function montaAnteprima() {
  smonta();
  const tk = ++ui.token, disp = stato.preferenze.dispositivo, schermo = $("#ap-schermo");
  $("#ap-cornice").dataset.disp = disp;
  schermo.replaceChildren();
  $("#ap-info").textContent = disp === "smartphone" ? "Anteprima del corsista · Smartphone 390×844" + RIPARTE : "Anteprima del corsista · Desktop" + RIPARTE;
  scalaTelefono();
  try {
    const { montaPlayer } = await import("./player.js");
    if (tk !== ui.token) return;
    ui.handle = montaPlayer(schermo, stato, { paginaId: stato.sessione.paginaId, dispositivo: disp, onEsci: tornaEditor });
  } catch (err) {
    console.error(err);
    schermo.replaceChildren(h("p", { class: "ap-mancante" }, "L'anteprima del corsista non si è caricata (player.js). Torna all'editor: le modifiche restano in questa sessione."));
  }
}
function smonta() { try { ui.handle?.destroy?.(); } catch (e) { console.error(e); } ui.handle = null; ++ui.token; }
function scalaTelefono() {
  const cn = $("#ap-cornice"), info = $("#ap-info");
  if (cn.dataset.disp !== "smartphone") { cn.style.transform = ""; cn.style.marginBottom = ""; return; }
  const k = Math.max(0.55, Math.min(1, ($("#ap-area").clientHeight - 36) / 844));
  cn.style.transform = k < 1 ? `scale(${k})` : "";
  cn.style.marginBottom = k < 1 ? `${(k - 1) * 844}px` : "";
  cn.style.marginTop = "10px";
  if (k < 1) info.textContent = `Anteprima del corsista · Smartphone 390×844 (mostrato al ${Math.round(k * 100)}%)` + RIPARTE;
}
function tornaEditor() {
  if (ui.vista !== "anteprima") return;
  smonta();
  S.cambiaDispositivo(stato, "desktop"); // l'editor è la vista desktop
  ui.vista = "editor";
  aggiorna();
  const m = $("#contenuto");
  if (ui.paginaSalvata === stato.sessione.paginaId) m.scrollTop = ui.scroll;
  else $(".blocco[data-selezionato]")?.scrollIntoView({ block: "nearest" });
  (ui.origineAnteprima?.isConnected ? ui.origineAnteprima : $("#btn-anteprima")).focus(); // dove l'hai aperta: Anteprima o Smartphone
}

// ---------- esportazione simulata ----------
let apriDa = null;
function apriEsporta() {
  const c = stato.contenuti, avvisi = [];
  c.pagine.forEach((p, i) => p.blocchi.filter((b) => b.tipo === "quiz").forEach((q) => {
    if (S.avvisoQuiz(c, q.id)) avvisi.push(`Pagina ${i + 1} «${titoloPag(p)}»: il quiz «${q.domanda}» non ha nessuna risposta corretta.`);
  }));
  const att = stato.sessione.attesa;
  if (att !== "disattivata" && c.pagine.some((p) => p.blocchi.some((b) => b.tipo === "video")))
    avvisi.push(`Attesa prima di proseguire attiva (${ATTESE_ETICHETTE[att].toLowerCase()}): il timer continua in pausa e non attesta la visione.`);
  const dd = (t, v) => [h("dt", {}, t), h("dd", {}, v)];
  $("#riepilogo").replaceChildren(...dd("Formato", "SCORM 1.2"), ...dd("Corso", c.corso.titolo), ...dd("Pagine", String(c.pagine.length)), ...dd("Capitoli", String(c.capitoli.length)), ...dd("Pacchetto", "Nessuno: è una simulazione"));
  $("#avvisi-export").replaceChildren(...(avvisi.length ? avvisi.map((t) => h("li", {}, t)) : [h("li", { class: "ok" }, "Nessun avviso.")]));
  apriDa = document.activeElement;
  $("#dialogo").showModal();
  $("#dlg-chiudi").focus();
}
$("#dialogo").addEventListener("close", () => { apriDa?.focus(); apriDa = null; });
$("#dlg-scala").addEventListener("close", () => $("#btn-scala").focus());
for (const d of $$("dialog")) d.addEventListener("keydown", (e) => {
  if (e.key !== "Tab") return;
  const f = $$("input:not([disabled]), button:not([disabled])", d), a = document.activeElement;
  if (e.shiftKey && a === f[0]) { e.preventDefault(); f.at(-1).focus(); }
  else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); }
});

// ---------- avvio ----------
function avvia(dati) {
  smonta(); annullaSub?.();
  stato = S.creaStato(dati);
  if (S.trova(stato.contenuti, "p4-fisa-2")) S.impostaSessione(stato, "voceApertaId", "p4-fisa-2");
  S.impostaPannello(stato, "proprieta", false);
  S.impostaPannello(stato, "indice", largo.matches);
  Object.assign(ui, { vista: "editor", paginaProp: false, editTitolo: null, menu: null, cerca: "" });
  ui.capAperti = new Set([paginaCorrente()?.capitoloId]);
  ultimo = {};
  $("#cerca").value = "";
  annullaSub = S.sottoscrivi(stato, aggiorna);
  window.__stato = stato; // solo per le prove nel browser
  aggiorna();
}

// ---------- eventi ----------
const SOLO_TESTO = (el) => el.matches?.("input[type=text], input[type=search], textarea");
document.addEventListener("focusin", (e) => {
  if (ui.ignoraFocus || ui.vista !== "editor") return;
  const b = e.target.closest?.(".blocco");
  if (b) seleziona(b.dataset.id);
});
document.addEventListener("focusout", (e) => { if (e.target.classList?.contains("ce")) salvaCampo(e.target); });
document.addEventListener("paste", (e) => {
  const t = e.target.closest?.(".ce");
  if (!t) return;
  e.preventDefault();
  let txt = e.clipboardData.getData("text/plain");
  if (t.dataset.linea) txt = txt.replace(/\s*\n\s*/g, " ");
  document.execCommand("insertText", false, txt);
});
document.addEventListener("keydown", (e) => {
  const t = e.target, mod = e.metaKey || e.ctrlKey, k = e.key;
  // annulla / ripristina dell'applicazione (nel campo con testo non salvato vale l'annulla del browser)
  if (mod && !e.altKey && "zZyY".includes(k) && k.length === 1) {
    if ((t.classList?.contains("ce") && t.textContent !== t._salvato) || SOLO_TESTO(t)) return;
    e.preventDefault();
    const ripri = k === "y" || k === "Y" || e.shiftKey;
    if (ripri ? S.puoRipristinare(stato) : S.puoAnnullare(stato)) cronologia(ripri);
    return;
  }
  if (t.classList?.contains("ce")) {
    const b = t.closest(".blocco");
    if (k === "Escape") { e.preventDefault(); e.stopPropagation(); t.textContent = t._salvato; if (b) focusBlocco(b.dataset.id); return; }
    if (k === "Enter" && (t.dataset.linea || mod)) { e.preventDefault(); if (b) focusBlocco(b.dataset.id); return; }
    return;
  }
  if (t.id === "in-titolo") {
    if (k === "Enter") { e.preventDefault(); applicaTitolo(); }
    else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); annullaTitolo(); }
    return;
  }
  if (t.classList?.contains("scheda") && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(k)) {
    e.preventDefault();
    const voci = $$(".scheda", t.closest(".schede")), i = voci.indexOf(t);
    const n = k === "Home" ? 0 : k === "End" ? voci.length - 1 : (i + (k === "ArrowRight" || k === "ArrowDown" ? 1 : -1) + voci.length) % voci.length;
    if (stato.sessione.schedaAttivaId !== voci[n].dataset.id) { ui.focusDopo = "tab:" + voci[n].dataset.id; S.impostaSessione(stato, "schedaAttivaId", voci[n].dataset.id); } // senza cambio non c'è aggiorna(): il focus non resta prenotato
    return;
  }
  if (k === "Escape") escape(e);
});
function escape(e) {
  if (e.target.closest?.("dialog")) return;
  if (ui.menu) { const d = ui.menu; ui.menu = null; ui.focusDopo = "ins:" + d; aggiorna(); return; }
  const p = stato.preferenze.pannelli;
  if (!largo.matches && p.indice && ui.vista === "editor" && $("#indice").contains(e.target)) { S.impostaPannello(stato, "indice", false); $("#btn-indice").focus(); return; }
  if (ui.vista !== "editor") return;
  if (stato.sessione.selezioneId || ui.paginaProp) {
    const id = stato.sessione.selezioneId, daPannello = $("#proprieta").contains(e.target);
    deseleziona();
    if (id) focusBlocco(id); else if (daPannello) $("#btn-prop")?.focus();
  }
}
document.addEventListener("click", (e) => {
  const t = e.target;
  if (ui.menu && !t.closest(".menu-aggiungi, .aggiungi")) { ui.menu = null; aggiorna(); }
  const nd = t.closest("[data-nd]");
  if (nd) { avvisa(NON_DISP + "."); return; }
  const a = t.closest("[data-az]");
  if (!a) {
    if (t.closest("#contenuto") && !t.closest(".blocco, .inserisci, .ordine, .percorso") && stato.sessione.selezioneId) deseleziona();
    return;
  }
  if (a.getAttribute("aria-disabled") === "true") { if (a.dataset.az === "annulla" || a.dataset.az === "ripristina") avvisa(a.dataset.az === "annulla" ? "Niente da annullare" : "Niente da ripristinare"); else avvisa(a.dataset.az === "sposta-su" ? "Il blocco è già il primo" : a.dataset.az === "sposta-giu" ? "Il blocco è già l'ultimo" : NON_DISP + "."); return; }
  azione(a, e);
});
const sel = () => stato.sessione.selezioneId;
// Annulla/Ripristina: porta in vista il primo blocco che è cambiato e lo nomina nell'avviso.
function cronologia(ripri) {
  if (ui.vista !== "editor") return; // dall'anteprima corsista non si modifica il corso
  const prima = stato.contenuti, impronta = (b, i) => i + JSON.stringify(b); // anche la posizione: Sposta su/giù cambia solo quella
  const blocchi = (c) => c.pagine.flatMap((p) => p.blocchi.map((b, i) => [b, impronta(b, i)]));
  const vecchi = new Map(blocchi(prima).map(([b, f]) => [b.id, f]));
  (ripri ? S.ripristina : S.annulla)(stato);
  let tocco = blocchi(stato.contenuti).find(([b, f]) => vecchi.get(b.id) !== f)?.[0];
  if (!tocco && prima.impostazioni?.attesa !== stato.contenuti.impostazioni?.attesa) tocco = paginaCorrente()?.blocchi.find((b) => b.tipo === "video");
  const t = tocco && S.trova(stato.contenuti, tocco.id);
  if (t && t.pagina.id !== stato.sessione.paginaId) S.impostaSessione(stato, "paginaId", t.pagina.id);
  if (tocco && ui.vista === "editor") $(`.blocco[data-id="${CSS.escape(tocco.id)}"]`)?.scrollIntoView({ block: "center", behavior: menoMoto.matches ? "auto" : "smooth" });
  avvisa((ripri ? "Ripristinato" : "Annullato") + (tocco ? `: ${NOMI[tocco.tipo] ?? tocco.tipo}` : ""));
}
function azione(a, e) {
  const id = a.dataset.id, pag = paginaCorrente();
  switch (a.dataset.az) {
    case "indice": S.impostaPannello(stato, "indice", !stato.preferenze.pannelli.indice); if (!largo.matches && stato.preferenze.pannelli.indice) S.impostaPannello(stato, "proprieta", false); break;
    case "chiudi-indice": S.impostaPannello(stato, "indice", false); $("#btn-indice").focus(); break;
    case "prop":
      if (ui.vista !== "editor") break;
      if (!stato.preferenze.pannelli.proprieta || (!sel() && !ui.paginaProp)) { ui.paginaProp = !sel(); S.impostaPannello(stato, "proprieta", true); if (!largo.matches) S.impostaPannello(stato, "indice", false); aggiorna(); }
      else { S.impostaPannello(stato, "proprieta", false); ui.paginaProp = false; }
      break;
    case "chiudi-prop": ui.paginaProp = false; S.impostaPannello(stato, "proprieta", false); $("#btn-prop")?.focus(); break;
    case "annulla": cronologia(false); break;
    case "ripristina": cronologia(true); break;
    case "modo": S.impostaModalita(stato, a.dataset.v); break;
    case "disp":
      if (a.dataset.v === "smartphone") { S.cambiaDispositivo(stato, "smartphone"); ui.vista === "editor" ? apriAnteprima(a) : montaAnteprima(); }
      else if (ui.vista === "anteprima") { S.cambiaDispositivo(stato, "desktop"); montaAnteprima(); }
      break;
    case "anteprima": apriAnteprima(a); break;
    case "torna": tornaEditor(); break;
    case "esporta": apriEsporta(); break;
    case "chiudi-dialogo": $("#dialogo").close(); break;
    case "scala": $("#dlg-scala").showModal(); $("#dlg-scala-no").focus(); break;
    case "scala-si": $("#dlg-scala").close(); avvia(creaDatiScala(80)); avvisa("Caricate 80 pagine di prova"); break;
    case "scala-no": $("#dlg-scala").close(); break;
    case "pagina": e.preventDefault(); vaiAPagina(id); break;
    case "chip": { const b = $(`.blocco[data-id="${CSS.escape(id)}"]`); seleziona(id); b?.scrollIntoView({ block: "center", behavior: menoMoto.matches ? "auto" : "smooth" }); focusBlocco(id); break; }
    case "sposta-su": case "sposta-giu": case "duplica": case "rimuovi": bloccoAzione(a.dataset.az); break;
    case "ins": ui.menu = ui.menu === a.dataset.dopo ? null : a.dataset.dopo; aggiorna(); if (!ui.menu) $(`[data-k="ins:${a.dataset.dopo}"]`)?.focus(); break;
    case "ins-tipo": { ui.menu = null; const r = esito(S.aggiungiRiga(stato, a.dataset.dopo, a.dataset.tipo)); if (r.ok) { const f = $(`.blocco[data-id="${CSS.escape(r.id)}"] .ce`); f?.focus(); getSelection().selectAllChildren(f); } break; }
    case "scheda": if (stato.sessione.schedaAttivaId !== id) { ui.focusDopo = a.dataset.k; S.impostaSessione(stato, "schedaAttivaId", id); } break;
    case "fisa": ui.focusDopo = a.dataset.k; S.impostaSessione(stato, "voceApertaId", stato.sessione.voceApertaId === id ? null : id); break;
    case "mod-titolo": {
      const sch = nodo(sel())?.blocco, v = sch?.tipo === "schede" ? attiva(sch) : sch?.voci?.find((x) => x.id === stato.sessione.voceApertaId);
      if (!v) break;
      ui.editTitolo = { id: v.id, sch: sch.tipo === "schede" }; aggiorna(); $("#in-titolo")?.focus(); $("#in-titolo")?.select(); break;
    }
    case "applica-titolo": applicaTitolo(); break;
    case "annulla-titolo": annullaTitolo(); break;
    case "nessuna-corretta": esito(S.impostaRispostaCorretta(stato, sel(), null)); break;
  }
}
function applicaTitolo() {
  const et = ui.editTitolo, v = $("#in-titolo")?.value;
  if (!et || v == null) return;
  const r = et.sch ? S.modificaTitoloScheda(stato, et.id, v) : S.modificaTesto(stato, et.id, v, { campo: "titolo" });
  if (!esito(r).ok) return;
  ui.editTitolo = null; ui.focusDopo = "mod-titolo"; aggiorna();
  avvisa("Titolo aggiornato");
}
function annullaTitolo() { ui.editTitolo = null; ui.focusDopo = "mod-titolo"; aggiorna(); }
function vaiAPagina(id) {
  ui.menu = null; ui.editTitolo = null; ui.paginaProp = false;
  S.selezionaBlocco(stato, null); S.impostaPannello(stato, "proprieta", false);
  S.impostaSessione(stato, "paginaId", id);
  ui.capAperti.add(paginaCorrente().capitoloId);
  $("#contenuto").scrollTop = 0;
  if (!largo.matches) { S.impostaPannello(stato, "indice", false); $("#contenuto").focus(); }
}
function bloccoAzione(az) {
  const id = sel(), pag = paginaCorrente(), i = pag.blocchi.findIndex((b) => b.id === id);
  if (az === "sposta-su") { if (esito(S.spostaSu(stato, id)).ok) avvisa("Blocco spostato su"); }
  else if (az === "sposta-giu") { if (esito(S.spostaGiu(stato, id)).ok) avvisa("Blocco spostato giù"); }
  else if (az === "duplica") { const r = esito(S.duplica(stato, id)); if (r.ok) { focusBlocco(r.id); $(`.blocco[data-id="${CSS.escape(r.id)}"]`)?.scrollIntoView({ block: "nearest" }); avvisa("Blocco duplicato"); } }
  else {
    const vicino = pag.blocchi[i + 1]?.id ?? pag.blocchi[i - 1]?.id;
    if (esito(S.rimuovi(stato, id)).ok) { avvisa("Blocco rimosso. Puoi annullare."); deseleziona(); if (vicino) focusBlocco(vicino); }
  }
  $(".blocco[data-selezionato]")?.scrollIntoView({ block: "nearest" });
}
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.risp) { const r = esito(S.impostaRispostaCorretta(stato, t.dataset.quiz, t.dataset.risp)); if (r.avviso) avvisa(r.avviso); }
  else if (t.name === "attesa") S.impostaAttesa(stato, t.value);
});
$("#cerca").addEventListener("input", (e) => { ui.cerca = e.target.value; aggiorna(); });
$("#cerca").addEventListener("keydown", (e) => { if (e.key === "Escape" && e.target.value) { e.stopPropagation(); e.target.value = ""; ui.cerca = ""; aggiorna(); } });
document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (d.matches?.("details[data-cap]") && !ui.cerca.trim()) d.open ? ui.capAperti.add(d.dataset.cap) : ui.capAperti.delete(d.dataset.cap);
}, true);
largo.addEventListener("change", () => { if (stato) { S.impostaPannello(stato, "indice", largo.matches); if (!largo.matches) S.impostaPannello(stato, "proprieta", false); } });
let rid; addEventListener("resize", () => { clearTimeout(rid); rid = setTimeout(() => ui.vista === "anteprima" && scalaTelefono(), 100); });

avvia(creaDati());
if (new URLSearchParams(location.search).get("scala")) avvia(creaDatiScala(80));
