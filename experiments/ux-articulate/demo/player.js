// Anteprima corsista della demo. Modulo ES, nessuna dipendenza.
// Legge solo anteprima(stato) / stato.contenuti, si aggiorna con sottoscrivi: nessuna copia dei dati.
// Stato di interazione condiviso (scheda attiva, voce aperta, carta girata, punto aperto) = stato.sessione;
// il resto (visite, completamenti, quiz, video, timer) è locale al player e vive finché il player resta montato.
import { anteprima, sottoscrivi, impostaSessione, avvisoQuiz, MOLTIPLICATORE_DEMO } from "./stato.js";
import { urlImmagine } from "./dati.js";

const SOGLIA_COMPATTO = 640; // px di larghezza del player sotto i quali si usa il formato colonna
let contatore = 0;

const ICONE = {
  chevron: '<path d="M6 9l6 6 6-6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  sx: '<path d="M15 5l-7 7 7 7"/>',
  dx: '<path d="M9 5l7 7-7 7"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  lucchetto: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
};
const icona = (nome) => {
  const t = document.createElement("template");
  t.innerHTML = `<svg class="pl-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${ICONE[nome]}</svg>`;
  return t.content.firstChild;
};

const POSTER = `<svg class="pl-poster" viewBox="0 0 800 450" aria-hidden="true" focusable="false"><rect width="800" height="450" fill="#172033"/><rect x="110" y="120" width="580" height="250" rx="10" fill="#243557"/><rect x="150" y="160" width="160" height="90" rx="6" fill="#33497A"/><rect x="340" y="160" width="310" height="22" rx="6" fill="#33497A"/><rect x="340" y="200" width="240" height="22" rx="6" fill="#33497A"/><circle cx="400" cy="225" r="52" fill="#FFFFFF"/><path d="M384 197v56l48-28z" fill="#172033"/></svg>`;

// Elemento DOM da (tag, attributi, figli). I testi dell'utente passano sempre come testo, mai come HTML.
const h = (tag, attrs, ...figli) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...figli.flat().filter((f) => f != null && f !== false));
  return e;
};

const poster = () => {
  const t = document.createElement("template");
  t.innerHTML = POSTER;
  return t.content.firstChild;
};

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const testoDurata = (s) => (s % 60 === 0 ? `${s / 60} ${s === 60 ? "minuto" : "minuti"}` : s < 60 ? `${s} secondi` : fmt(s));
const messaggioAttesa = (r) =>
  `Attendi ancora ${fmt(r)}. Il tempo continua a scorrere anche se metti in pausa; non certifica che il video sia stato visto.`;

function rapportoImmagine(img) {
  const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(img?.svg ?? "");
  return m ? m[1] / m[2] : 16 / 9;
}

function caricaCss() {
  if (document.querySelector('link[href*="player.css"]')) return;
  document.head.append(h("link", { rel: "stylesheet", href: new URL("./player.css", import.meta.url).href }));
}

export function montaPlayer(contenitore, stato, opzioni = {}) {
  caricaCss();
  const uid = `pl${++contatore}-`;
  let paginaId = opzioni.paginaId ?? stato.sessione.paginaId;
  let compatto = false;
  let veloce = true;
  let focoPendente = null;
  let originePunto = "punto-"; // da dove si è aperto il dettaglio ("punto-" immagine, "el-" elenco): Esc rimette il focus lì
  let animaId = null;
  let bloccato = false; // icona di "Avanti" mostrata ora: lucchetto o freccia
  let ultimoTick = Date.now();
  const visitate = new Set();
  const completate = new Set();
  const quiz = new Map(); // idQuiz -> { sel, esito }
  const video = new Map(); // idVideo -> { pos, play }
  const ingresso = new Map(); // idPagina -> ms di arrivo (parte l'attesa)

  // --- guscio fisso (testata, pagina, navigazione, dialogo): non si ricrea a ogni modifica ---
  const colonna = h("div", { class: "pl-colonna" });
  const principale = h("main", { class: "pl-pagina", tabindex: "-1" }, colonna);
  const annuncio = h("div", { class: "pl-solo-sr", role: "status", "aria-live": "polite" });
  const prec = h("button", { type: "button", class: "pl-btn", onclick: () => naviga(-1) }, icona("sx"), h("span", {}, "Precedente"));
  const avanti = h("button", { type: "button", class: "pl-btn pl-btn--primario", onclick: clicAvanti }, h("span", {}, "Avanti"), icona("dx"));
  const statoNav = h("p", { class: "pl-attesa-nav", id: uid + "att", hidden: true });
  const dd = h("p", { id: uid + "dd", class: "pl-dd" });
  const dlg = h("dialog", { class: "pl-dialogo", "aria-labelledby": uid + "dt", "aria-describedby": uid + "dd" },
    h("h2", { id: uid + "dt" }, "Prima di proseguire"), dd,
    h("button", { type: "button", class: "pl-btn pl-btn--primario", autofocus: true, onclick: () => dlg.close() }, "Ho capito"));
  const nomeCorso = h("p", { class: "pl-corso" });
  const root = h("div", { class: "pl" },
    h("header", { class: "pl-testata" }, nomeCorso,
      opzioni.onEsci && h("button", { type: "button", class: "pl-btn", onclick: () => opzioni.onEsci() }, icona("x"), h("span", {}, "Esci", h("span", { class: "pl-extra" }, " dall'anteprima")))),
    principale,
    h("footer", { class: "pl-nav" }, statoNav, h("div", { class: "pl-nav-bt" }, prec, avanti)),
    annuncio, dlg);

  const annuncia = (t) => { annuncio.textContent = ""; setTimeout(() => { annuncio.textContent = t; }, 50); };

  // --- lettura ---
  function ant() {
    let a = anteprima(stato, paginaId);
    if (!a.pagina) { paginaId = stato.contenuti.pagine[0]?.id ?? null; a = anteprima(stato, paginaId); }
    return a;
  }
  const dispositivo = (a) => opzioni.dispositivo ?? a.dispositivo;
  const sess = () => stato.sessione;

  // --- attesa prima di proseguire: tempo reale dalla durata dei video della pagina ---
  const attesaAttiva = (a) => a.attesa === "tutti" || (a.attesa === "smartphone-tablet" && dispositivo(a) === "smartphone");
  function restante() {
    const a = ant();
    if (!a.pagina) return 0;
    const attiva = attesaAttiva(a);
    const tot = a.pagina.blocchi.filter((b) => b.tipo === "video").reduce((s, b) => s + (b.durataSec || 0), 0);
    if (!attiva || !tot) { ingresso.delete(paginaId); return 0; }
    if (!ingresso.has(paginaId)) ingresso.set(paginaId, Date.now()); // il conto parte quando l'attesa diventa attiva
    const necessario = tot / (veloce ? MOLTIPLICATORE_DEMO : 1);
    return Math.max(0, Math.ceil(necessario - (Date.now() - ingresso.get(paginaId)) / 1000));
  }

  function clicAvanti() {
    const r = restante();
    if (r > 0) { dd.textContent = messaggioAttesa(r); dlg.showModal(); } else naviga(1);
  }

  function naviga(d) {
    const p = stato.contenuti.pagine;
    const i = p.findIndex((x) => x.id === paginaId) + d;
    if (i >= 0 && i < p.length) vai(p[i].id);
  }

  function vai(id) {
    if (!stato.contenuti.pagine.some((p) => p.id === id)) return;
    paginaId = id;
    render();
    principale.scrollTop = 0;
    principale.focus({ preventScroll: true });
  }

  function aggiornaNav() {
    const p = stato.contenuti.pagine;
    const i = p.findIndex((x) => x.id === paginaId);
    const r = restante();
    prec.disabled = i <= 0;
    avanti.disabled = i >= p.length - 1;
    avanti.classList.toggle("pl-bloccato", r > 0);
    if (r > 0) { avanti.setAttribute("aria-disabled", "true"); avanti.setAttribute("aria-describedby", uid + "att"); }
    else { avanti.removeAttribute("aria-disabled"); avanti.removeAttribute("aria-describedby"); }
    if (bloccato !== r > 0) { bloccato = r > 0; avanti.querySelector(".pl-ico").replaceWith(icona(bloccato ? "lucchetto" : "dx")); } // non a ogni tick
    statoNav.hidden = r <= 0;
    statoNav.textContent = r > 0 ? `Attendi ancora ${fmt(r)}.` : "";
    if (dlg.open) dd.textContent = r > 0 ? messaggioAttesa(r) : "Il tempo è trascorso: ora puoi proseguire.";
  }

  // --- blocchi ---
  const chiave = (k) => ({ "data-foc": k });

  function bloccoTitolo(b, primo) {
    return h(primo ? "h1" : "h2", { class: "pl-titolo" }, b.testo);
  }

  function bloccoImmagine(b, a) {
    const img = a.immagini[b.immagineId];
    return h("figure", { class: "pl-figura" },
      img && h("img", { class: "pl-img", src: urlImmagine(img), alt: img.alt, style: `aspect-ratio:${rapportoImmagine(img)}` }),
      b.didascalia && h("figcaption", {}, b.didascalia));
  }

  function bloccoSchede(b) {
    if (!b.voci.length) return null;
    const attiva = b.voci.find((v) => v.id === sess().schedaAttivaId) ?? b.voci[0];
    visitate.add(attiva.id);
    const scegli = (id) => { if (sess().schedaAttivaId !== id) { focoPendente = "tab-" + id; impostaSessione(stato, "schedaAttivaId", id); } }; // senza cambio non c'è render: il focus non resta prenotato
    const tasti = (e) => {
      const orizz = lista.getAttribute("aria-orientation") === "horizontal";
      const ids = b.voci.map((v) => v.id);
      const i = ids.indexOf(attiva.id);
      const passo = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: orizz ? 0 : 1, ArrowUp: orizz ? 0 : -1 }[e.key];
      let n;
      if (e.key === "Home") n = 0; else if (e.key === "End") n = ids.length - 1;
      else if (passo) n = (i + passo + ids.length) % ids.length; else return;
      e.preventDefault();
      scegli(ids[n]);
    };
    const lista = h("div", { class: "pl-tablist", role: "tablist", "aria-label": "Schede", "aria-orientation": "horizontal", onkeydown: tasti },
      b.voci.map((v) => {
        const attivo = v.id === attiva.id;
        const fatta = completate.has(v.id);
        return h("button", {
          type: "button", role: "tab", id: uid + "tab-" + v.id, class: "pl-tab", "aria-selected": String(attivo),
          "aria-controls": uid + "pan-" + v.id, tabindex: attivo ? "0" : "-1", ...chiave("tab-" + v.id), onclick: () => scegli(v.id),
        },
          h("span", { class: "pl-tab-testo" }, v.etichetta),
          fatta ? h("span", { class: "pl-tab-seg pl-tab-seg--fatta" }, icona("check"), h("span", { class: "pl-solo-sr" }, "completata"))
            : visitate.has(v.id) && !attivo ? h("span", { class: "pl-tab-seg pl-tab-seg--vista" }, h("span", { class: "pl-puntino", "aria-hidden": "true" }), h("span", { class: "pl-solo-sr" }, "visitata"))
              : null);
      }));
    const pannelli = b.voci.map((v) => {
      const fatta = completate.has(v.id);
      return h("div", { role: "tabpanel", id: uid + "pan-" + v.id, "aria-labelledby": uid + "tab-" + v.id, tabindex: "0", hidden: v.id !== attiva.id, class: "pl-pannello" },
        h("p", { class: "pl-testo" }, v.testo),
        h("button", { type: "button", class: "pl-btn", "aria-pressed": String(fatta), ...chiave("fatta-" + v.id),
          onclick: () => { fatta ? completate.delete(v.id) : completate.add(v.id); annuncia(fatta ? "Scheda non più completata" : "Scheda completata"); render(); } },
        fatta ? icona("check") : null, h("span", {}, fatta ? "Completata" : "Segna come completata")));
    });
    return h("section", { class: "pl-schede" }, lista, pannelli);
  }

  function bloccoFisarmonica(b) {
    return h("div", { class: "pl-fisa" }, b.voci.map((v) => {
      const aperta = sess().voceApertaId === v.id;
      return h("div", { class: "pl-fisa-voce" },
        h("h2", { class: "pl-fisa-h" },
          h("button", { type: "button", id: uid + "fb-" + v.id, class: "pl-fisa-btn", "aria-expanded": String(aperta), "aria-controls": uid + "fc-" + v.id,
            ...chiave("fisa-" + v.id), onclick: () => impostaSessione(stato, "voceApertaId", aperta ? null : v.id) },
          h("span", {}, v.titolo), icona("chevron"))),
        h("div", { id: uid + "fc-" + v.id, role: "region", "aria-labelledby": uid + "fb-" + v.id, hidden: !aperta, class: "pl-fisa-corpo" },
          h("p", { class: "pl-testo" }, v.testo)));
    }));
  }

  function bloccoFlashcard(b) {
    const n = b.voci.length;
    return h("ul", { class: "pl-flash", "aria-label": "Flashcard" }, b.voci.map((v, i) => {
      const girata = sess().flashcardGirataId === v.id;
      const gira = () => {
        animaId = v.id;
        impostaSessione(stato, "flashcardGirataId", girata ? null : v.id);
        annuncia(girata ? `Domanda: ${v.domanda}` : `Risposta: ${v.risposta}`);
      };
      return h("li", { class: "pl-card" + (animaId === v.id ? " pl-anima" : "") },
        h("p", { class: "pl-card-cont" }, `Carta ${i + 1} di ${n}`),
        h("p", { class: "pl-card-lato" }, girata ? "Risposta" : "Domanda"),
        h("p", { class: "pl-card-testo" }, girata ? v.risposta : v.domanda),
        h("button", { type: "button", class: "pl-btn", ...chiave("flash-" + v.id), onclick: gira }, girata ? "Torna alla domanda" : "Mostra risposta"));
    }));
  }

  function bloccoPunti(b, a) {
    const img = a.immagini[b.immagineId];
    const aperto = b.punti.find((p) => p.id === sess().puntoApertoId) ?? null;
    const chiudi = (p) => { focoPendente = originePunto + p.id; impostaSessione(stato, "puntoApertoId", null); };
    const apri = (p, origine) => {
      if (aperto?.id === p.id) { originePunto = origine; chiudi(p); }
      else { originePunto = origine; focoPendente = "det-" + p.id; impostaSessione(stato, "puntoApertoId", p.id); }
    };
    const dett = aperto && h("div", { class: "pl-dett" + (compatto ? " pl-dett--sotto" : ""), role: "dialog", "aria-modal": "false",
      "aria-labelledby": uid + "dt-" + aperto.id, id: uid + "det-" + aperto.id, tabindex: "-1", ...chiave("det-" + aperto.id) },
    h("h3", { id: uid + "dt-" + aperto.id }, `${aperto.numero}. ${aperto.titolo}`),
    h("p", {}, aperto.dettaglio),
    h("button", { type: "button", class: "pl-btn", onclick: () => chiudi(aperto) }, icona("x"), h("span", {}, "Chiudi")));
    const stage = h("div", { class: "pl-stage" },
      img && h("img", { class: "pl-img", src: urlImmagine(img), alt: img.alt, style: `aspect-ratio:${rapportoImmagine(img)}` }),
      b.punti.map((p) => h("button", { type: "button", class: "pl-punto", "aria-label": `Punto ${p.numero}: ${p.titolo}`, "aria-expanded": String(aperto?.id === p.id),
        "aria-controls": aperto?.id === p.id ? uid + "det-" + p.id : null, "data-x": p.x, "data-y": p.y, ...chiave("punto-" + p.id), onclick: () => apri(p, "punto-") },
      h("span", { class: "pl-punto-n", "aria-hidden": "true" }, p.numero))),
      !compatto && dett);
    return h("section", { class: "pl-punti", "aria-label": "Immagine con punti numerati" },
      stage, compatto && dett,
      h("ol", { class: "pl-elenco" }, b.punti.map((p) => h("li", {},
        h("button", { type: "button", class: "pl-el-btn", "aria-expanded": String(aperto?.id === p.id), ...chiave("el-" + p.id), onclick: () => apri(p, "el-") },
          h("span", { class: "pl-el-n", "aria-hidden": "true" }, p.numero), h("span", {}, p.titolo))))));
  }

  function bloccoQuiz(b) {
    const q = quiz.get(b.id) ?? { sel: null, esito: null };
    if (!b.risposte.some((r) => r.id === q.sel)) q.sel = null;
    quiz.set(b.id, q);
    const controlla = () => {
      let esito;
      if (q.sel === null) esito = { tipo: "info", testo: "Seleziona una risposta prima di controllare." };
      else if (avvisoQuiz(stato.contenuti, b.id)) esito = { tipo: "info", testo: "Questo quiz non ha una risposta corretta impostata." };
      else if (b.risposte.find((r) => r.id === q.sel).corretta) esito = { tipo: "giusto", testo: "Giusto. Risposta corretta." };
      else esito = { tipo: "sbagliato", testo: "Sbagliato. Puoi riprovare quante volte vuoi." };
      q.esito = esito;
      annuncia(esito.testo);
      render();
    };
    return h("fieldset", { class: "pl-quiz" },
      h("legend", { class: "pl-domanda" }, b.domanda),
      b.risposte.map((r) => h("label", { class: "pl-risp" },
        h("input", { type: "radio", name: uid + "q-" + b.id, value: r.id, checked: q.sel === r.id, ...chiave("risp-" + r.id),
          onchange: () => { q.sel = r.id; q.esito = null; render(); } }),
        h("span", {}, r.testo))),
      h("button", { type: "button", class: "pl-btn pl-btn--primario", ...chiave("controlla-" + b.id), onclick: controlla }, "Controlla"),
      q.esito && h("p", { class: `pl-feedback pl-feedback--${q.esito.tipo}` },
        q.esito.tipo === "giusto" ? icona("check") : q.esito.tipo === "sbagliato" ? icona("x") : null, h("span", {}, q.esito.testo)));
  }

  function bloccoVideo(b, a) {
    const v = video.get(b.id) ?? { pos: 0, play: false };
    video.set(b.id, v);
    const fine = v.pos >= b.durataSec;
    const tocca = () => {
      if (fine) v.pos = 0;
      v.play = !v.play;
      ultimoTick = Date.now();
      render();
    };
    const demo = `Demo veloce: ${testoDurata(b.durataSec)} diventano ${Math.round(b.durataSec / MOLTIPLICATORE_DEMO)} secondi`;
    return h("section", { class: "pl-video", "data-video": b.id, "aria-label": `Video: ${b.titolo}` },
      h("h2", { class: "pl-video-t" }, b.titolo),
      h("div", { class: "pl-poster-w" }, poster()),
      h("div", { class: "pl-video-ctrl" },
        h("button", { type: "button", class: "pl-btn pl-btn--primario", ...chiave("video-" + b.id), onclick: tocca },
          icona(v.play ? "pausa" : "play"), h("span", {}, v.play ? "Pausa" : fine ? "Rivedi" : v.pos > 0 ? "Riprendi" : "Riproduci")),
        h("div", { class: "pl-prog", role: "progressbar", "aria-label": "Avanzamento del video (simulato)", "aria-valuemin": "0", "aria-valuemax": String(b.durataSec) },
          h("div", { class: "pl-prog-riemp" })),
        h("p", { class: "pl-tempo" })),
      b.descrizione && h("p", { class: "pl-nota" }, b.descrizione),
      h("p", { class: "pl-nota" }, "Simulazione: non c'è nessun file video."),
      attesaAttiva(a) && h("p", { class: "pl-nota" }, `Con l'attesa attiva, «Avanti» si sblocca dopo ${testoDurata(Math.round(b.durataSec / (veloce ? MOLTIPLICATORE_DEMO : 1)))} reali dall'arrivo su questa pagina, anche se il video è in pausa.`),
      h("label", { class: "pl-demo" },
        h("input", { type: "checkbox", checked: veloce, ...chiave("veloce"), onchange: (e) => { veloce = e.target.checked; render(); } }),
        h("span", {}, demo)));
  }

  function aggiornaVideo() {
    for (const el of root.querySelectorAll("[data-video]")) {
      const id = el.dataset.video;
      const v = video.get(id);
      const durata = Number(el.querySelector(".pl-prog").getAttribute("aria-valuemax"));
      if (!v) continue;
      const pos = Math.min(v.pos, durata);
      const prog = el.querySelector(".pl-prog");
      prog.setAttribute("aria-valuenow", String(Math.floor(pos)));
      prog.setAttribute("aria-valuetext", `${fmt(pos)} di ${fmt(durata)}`);
      el.querySelector(".pl-prog-riemp").style.width = `${durata ? (pos / durata) * 100 : 0}%`;
      el.querySelector(".pl-tempo").textContent = `${fmt(pos)} / ${fmt(durata)}`;
    }
  }

  function tick() {
    const ora = Date.now();
    const dt = (ora - ultimoTick) / 1000;
    ultimoTick = ora;
    let finito = false;
    for (const el of root.querySelectorAll("[data-video]")) {
      const v = video.get(el.dataset.video);
      const durata = Number(el.querySelector(".pl-prog").getAttribute("aria-valuemax"));
      if (!v?.play) continue;
      v.pos = Math.min(durata, v.pos + dt * (veloce ? MOLTIPLICATORE_DEMO : 1));
      if (v.pos >= durata) { v.play = false; finito = true; }
    }
    if (finito) render(); else { aggiornaVideo(); aggiornaNav(); }
  }

  // --- disegno ---
  function render() {
    const a = ant();
    root.dataset.dispositivo = dispositivo(a);
    root.classList.toggle("pl--compatto", compatto);
    root.style.setProperty("--marca", a.corso.coloreMarca || "#0F766E");
    nomeCorso.textContent = a.corso.titolo;
    const attivo = root.contains(document.activeElement) ? document.activeElement.closest("[data-foc]")?.dataset.foc : null;
    const scorrimento = principale.scrollTop;
    const pagine = stato.contenuti.pagine;
    const cap = a.capitoli.find((c) => c.id === a.pagina?.capitoloId);
    const primoTitolo = a.pagina?.blocchi.find((b) => b.tipo === "titolo");
    principale.setAttribute("aria-label", primoTitolo?.testo || a.pagina?.titolo || "Pagina");
    const rendere = { titolo: (b) => bloccoTitolo(b, b === primoTitolo), immagine: bloccoImmagine, paragrafo: (b) => h("p", { class: "pl-testo" }, b.testo),
      schede: bloccoSchede, fisarmonica: bloccoFisarmonica, flashcard: bloccoFlashcard, "immagine-punti": bloccoPunti, quiz: bloccoQuiz, video: bloccoVideo };
    colonna.replaceChildren(
      h("p", { class: "pl-posizione" }, `${cap ? cap.titolo + " · " : ""}Pagina ${pagine.findIndex((p) => p.id === paginaId) + 1} di ${pagine.length}`),
      ...(a.pagina?.blocchi ?? []).map((b) => rendere[b.tipo]?.(b, a)).filter(Boolean));
    if (!a.pagina) colonna.append(h("p", { class: "pl-testo" }, "Nessuna pagina da mostrare."));
    animaId = null;
    layout();
    principale.scrollTop = scorrimento;
    const k = focoPendente ?? attivo;
    const el = k && colonna.querySelector(`[data-foc="${CSS.escape(k)}"]`);
    if (el) el.focus({ preventScroll: !focoPendente });
    focoPendente = null;
    aggiornaVideo();
    aggiornaNav();
  }

  // Schede: lista verticale se i titoli non stanno in 2 righe; punti e dettaglio ancorati all'immagine realmente disegnata.
  function layout() {
    for (const lista of colonna.querySelectorAll(".pl-tablist")) {
      lista.classList.remove("pl-verticale");
      lista.setAttribute("aria-orientation", "horizontal");
      // Misure in px di layout (offsetHeight/offsetWidth), non scalati dal transform della cornice dell'editor.
      // Parola spezzata = la parola più larga (in grassetto) non sta nello spazio del testo: larghezza della scheda
      // meno il padding e meno 28 px sempre riservati al segno visitata/completata (così il verso non cambia navigando).
      const testi = [...lista.querySelectorAll(".pl-tab-testo")];
      const righe = testi.map((t) => t.offsetHeight / parseFloat(getComputedStyle(t).lineHeight));
      const sonda = h("span", { style: "position:absolute;visibility:hidden;white-space:nowrap;font-weight:600" });
      const spezzata = testi.some((t) => {
        const cs = getComputedStyle(t.parentElement);
        const libero = t.parentElement.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 28;
        const parole = t.textContent.split(/\s+/);
        t.append(sonda);
        const troppo = parole.some((w) => { sonda.textContent = w; return sonda.offsetWidth > libero; });
        sonda.remove();
        return troppo;
      });
      if (lista.scrollWidth > lista.clientWidth + 1 || spezzata || Math.max(...righe) > 2.2) {
        lista.classList.add("pl-verticale");
        lista.setAttribute("aria-orientation", "vertical");
      }
    }
    for (const stage of colonna.querySelectorAll(".pl-stage")) {
      const img = stage.querySelector("img");
      if (!img || !img.clientWidth) continue;
      const r = Number.parseFloat(img.style.aspectRatio) || 16 / 9;
      let w = img.clientWidth; let hh = w / r;
      if (hh > img.clientHeight) { hh = img.clientHeight; w = hh * r; } // object-fit: contain: bande ai lati
      const ox = img.offsetLeft + (img.clientWidth - w) / 2;
      const oy = img.offsetTop + (img.clientHeight - hh) / 2;
      let aperto = null;
      for (const p of stage.querySelectorAll(".pl-punto")) {
        const x = ox + (Number(p.dataset.x) / 100) * w;
        const y = oy + (Number(p.dataset.y) / 100) * hh;
        p.style.left = `${x}px`; p.style.top = `${y}px`;
        if (p.getAttribute("aria-expanded") === "true") aperto = { x, y };
      }
      const dett = stage.querySelector(".pl-dett");
      if (dett && aperto) {
        const largo = Math.min(300, stage.clientWidth - 16);
        dett.style.width = `${largo}px`;
        dett.style.left = `${Math.max(8, Math.min(aperto.x - largo / 2, stage.clientWidth - largo - 8))}px`;
        const sotto = aperto.y < stage.clientHeight / 2;
        dett.style.top = `${Math.max(0, sotto ? aperto.y + 32 : aperto.y - 32 - dett.offsetHeight)}px`;
      }
    }
  }

  // --- avvio ---
  root.addEventListener("keydown", (e) => {
    const id = sess().puntoApertoId;
    if (e.key === "Escape" && id && e.target.closest?.(".pl-punti")) {
      e.preventDefault();
      focoPendente = originePunto + id;
      impostaSessione(stato, "puntoApertoId", null);
    }
  });
  contenitore.replaceChildren(root);
  const ro = new ResizeObserver(() => {
    const c = dispositivo(ant()) === "smartphone" || root.clientWidth < SOGLIA_COMPATTO;
    if (c !== compatto) { compatto = c; render(); } else layout();
  });
  compatto = dispositivo(ant()) === "smartphone" || root.clientWidth < SOGLIA_COMPATTO;
  render();
  ro.observe(root); ro.observe(colonna);
  const annullaSottoscrizione = sottoscrivi(stato, () => render());
  const timer = setInterval(tick, 250);

  return {
    vaiA: vai,
    destroy() {
      clearInterval(timer); ro.disconnect(); annullaSottoscrizione();
      if (dlg.open) dlg.close();
      root.remove();
    },
  };
}
