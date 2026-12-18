"""Operazioni sulla struttura di un corso importato: inserisci, sposta, duplica, elimina; voci e risposte.

Le forme sono quelle dell'importatore (crates/scorm/src/model.rs e rise.rs), così player ed export le conoscono già.
Gli id nuovi vengono dal `seme` mandato dal builder: riapplicare le stesse operazioni dà lo stesso corso,
quindi l'anteprima e il salvataggio coincidono.
"""
import copy, hashlib, html, json, math, re, uuid
from collections import Counter

# Come crates/scorm/src/model.rs e html.rs.
STAGE_W, STAGE_H, MARGIN = 1280.0, 720.0, 80.0
CONTENT_W = STAGE_W - 2 * MARGIN
TITLE_Y, TITLE_H, BODY_Y, BODY_END = 48.0, 90.0, 160.0, STAGE_H - 40.0
GAP, LINE_H, CHARS_PER_LINE = 16.0, 33.0, 95
TAB_H = 56.0
TAB_LABEL_MAX = 28
ASPETTO = ("fill", "icon", "style", "border", "shadow")  # ciò che dice se la voce è aperta o chiusa
MEDIA = ("video", "audio")
TIPI_PAGINA = ("pagina", "quiz", "schede", "fisarmonica", "flashcard")  # occupano sempre una pagina nuova
TIPI_BLOCCO = ("titolo", "paragrafo", "immagine", "immagine-testo", "video", "avviso", "elenco", "separatore")


# I campi del formato che contengono un id (crates/core/src/schema): solo questi si riscrivono in una copia.
RIFERIMENTI = {"id", "targetId", "objectId", "sourceId", "layerId", "slideId", "sceneId", "variableId", "compareVariableId", "cuePointId", "pathId",
               "questionId", "blockId", "inputBlockId", "correctBlockIds", "orderedBlockIds", "target", "ariaDescribedBy", "zone", "targetZone"}
LOCALE = re.compile(r"[a-zA-Z]{2,3}(?:-[a-zA-Z]{2,4})?(?:-[a-zA-Z]{2}|-[0-9]{3})?")
SALTI = ("goToSlide", "goToScene", "openLightbox")
EVENTO = ("targetId", "objectId", "sourceId", "layerId")  # su che cosa scatta un trigger
BERSAGLIO = ("targetId", "objectId", "layerId", "pathId")  # su che cosa agisce un comando (riproduci, mostra..)
COMANDI = {"playMedia": "riproduce", "pauseMedia": "mette in pausa", "showLayer": "mostra", "hideLayer": "nasconde",
           "toggleLayer": "mostra o nasconde", "moveAlongPath": "muove"}
GENERI = {"button": "il pulsante", "hotspot": "l'area cliccabile", "image": "l'immagine", "video": "il video", "audio": "l'audio", "text": "il testo",
          "shape": "la forma", "container": "il riquadro"}
# che cosa si può rispondere a un rifiuto, secondo il tipo di ciò che usa ciò che si elimina
SCELTE = {"collegamento": "destinazione", "comando": "rimuovi"}


class Rifiuto(Exception):
    """L'operazione non si può fare: il corso non va cambiato. `dettagli` (per il builder) dice chi usa ciò che si
    eliminava e che cosa si può scegliere; `tolti` sono gli id eliminati, se una scelta c'è."""

    def __init__(self, messaggio, riferimenti=(), tolti=()):
        super().__init__(messaggio)
        scelte = sorted({SCELTE.get(r["tipo"]) for r in riferimenti}, key=str)
        if None in scelte:  # c'è qualcosa a cui non si può rispondere
            scelte = []
        self.tolti = set(tolti) if scelte else set()
        self.dettagli = {"codice": "riferimenti", "scelte": [*scelte, "annulla"],
                         "riferimenti": list(riferimenti)} if riferimenti else {}


ALTRE = {}  # nome -> funzione(fabbrica, corso, op, media): le registra estensioni.py


def giro(v):
    """Tutti i dizionari sotto `v`."""
    if isinstance(v, dict):
        yield v
        for x in v.values():
            yield from giro(x)
    elif isinstance(v, list):
        for x in v:
            yield from giro(x)


def localizzato(d):
    """Un testo per lingua ({"it": ..}): l'indonesiano si chiama «id» ma non è un identificatore."""
    return all(LOCALE.fullmatch(k) for k in d)


def tutti_id(v):
    return {d["id"] for d in giro(v) if isinstance(d.get("id"), str) and not localizzato(d)}


def rimandi(v, chiave=None):
    """I valori sotto `v` che il formato legge come id."""
    if isinstance(v, dict):
        if not localizzato(v):
            for k, x in v.items():
                yield from rimandi(x, k)
    elif isinstance(v, list):
        for x in v:
            yield from rimandi(x, chiave)
    elif chiave in RIFERIMENTI and isinstance(v, str):
        yield v


def stringhe(v):
    if isinstance(v, str):
        yield v
    elif isinstance(v, dict):
        for k, x in v.items():
            yield k
            yield from stringhe(x)
    elif isinstance(v, list):
        for x in v:
            yield from stringhe(x)


class Fabbrica:
    def __init__(self, seme, corso):
        if not isinstance(seme, str) or not re.fullmatch(r"[0-9a-z]{6,40}", seme):
            raise Rifiuto("Richiesta non valida.")
        self.seme, self.n, self.corso = seme, 0, corso
        self.lingua = corso["metadata"]["language"]
        self.colori = corso.get("theme", {}).get("colors", {})
        self.italiano = self.lingua.split("-")[0] == "it"

    def tr(self, it, en):
        return it if self.italiano else en

    def id(self, prefisso=""):
        self.n += 1
        u = str(uuid.UUID(bytes=hashlib.sha256(f"{self.seme}-{self.n}".encode()).digest()[:16], version=4))
        return f"{prefisso}-{u}" if prefisso else u

    def base(self, tipo, x, y, w, h, **altro):
        return {"id": self.id(tipo), "type": tipo, "position": {"x": x, "y": y}, "size": {"width": w, "height": h}, **altro}

    def testo(self, contenuto, h, titolo=False, font=None, w=CONTENT_W):
        stile = {"fontFamily": "var(--pd-font-heading)" if titolo else "var(--pd-font-body)", "fontSize": font or (40.0 if titolo else 22.0),
                 "fontWeight": "700" if titolo or font else "400", "color": self.colori.get("primary", "#333333") if titolo else "#333333"}
        if not titolo:
            stile["overflow"] = "expand-y"
        return self.base("text", MARGIN, 0.0, w, h, content={self.lingua: contenuto}, style=stile)

    def immagine(self, src, w, h):
        return self.base("image", (STAGE_W - w) / 2, 0.0, w, h, src=src, alt={self.lingua: ""}, fit="contain")

    def contenitore(self, figli, w, h, layout="column", **altro):
        return self.base("container", MARGIN, 0.0, w, h, layout=layout, cols=12, gutter=16.0, padding=0.0, children=figli, gap=GAP, **altro)

    def blocco(self, tipo, src):
        if tipo == "titolo":
            return self.testo("<p></p>", TITLE_H, titolo=True)
        if tipo == "paragrafo":
            return self.testo("<p></p>", LINE_H + GAP)
        if tipo == "elenco":
            return self.testo("<ul><li><p></p></li></ul>", LINE_H + GAP)
        if tipo == "immagine":
            return self.immagine(src, 640.0, 360.0)
        if tipo == "video":
            return self.base("video", (STAGE_W - 720) / 2, 0.0, 720.0, 405.0, src=src, provider="self-hosted", autoplay=False,
                             border={"width": 0.0, "color": "#000000", "style": "solid", "radius": 12.0})
        if tipo == "separatore":
            return self.base("shape", MARGIN, 0.0, CONTENT_W, 4.0, shape="rectangle", fill=self.colori.get("primary", "#666666"))
        if tipo == "avviso":
            lati = {"top": GAP, "right": GAP, "bottom": GAP, "left": GAP}
            return self.contenitore([self.testo("<p></p>", LINE_H + GAP, w=CONTENT_W - 2 * GAP)], CONTENT_W, LINE_H + 3 * GAP + 4, paddingSides=lati,
                                    background={"kind": "solid", "color": self.colori.get("surface", "#f0f4f8")},
                                    border={"width": 2.0, "color": self.colori.get("primary", "#333333"), "style": "solid", "radius": 12.0})
        if tipo == "immagine-testo":
            colonna = self.contenitore([self.testo("<p></p>", 50.0, font=28.0, w=584.0), self.testo("<p></p>", 100.0, w=584.0)], 584.0, 292.0)
            return self.contenitore([self.immagine(src, 520.0, 292.0), colonna], CONTENT_W, 292.0, layout="row", wrap=True)
        raise Rifiuto("Tipo di blocco non previsto qui.")

    # --- pagine intere ---

    def pagina_flusso(self, figli):
        """Il contenitore a colonna che fa da pagina (model.rs `page`): su un telefono si riadatta."""
        r = self.contenitore(figli, STAGE_W, STAGE_H, paddingSides={"top": TITLE_Y, "right": MARGIN, "bottom": 0.0, "left": MARGIN}, align="center")
        r["position"] = {"x": 0.0, "y": 0.0}
        return r

    def pagina(self, figli=None, nome=None):
        return {"id": self.id("slide"), "name": nome or self.tr("Nuova pagina", "New page"), "type": "content", "blocks": [self.pagina_flusso(figli or [])]}

    def quiz(self, bloccato):
        scelte = [{"id": self.id("opt"), "text": {self.lingua: ""}, "correct": i == 0} for i in range(2)]
        domanda = {"id": self.id(), "type": "multiple-choice", "prompt": {self.lingua: ""}, "points": 10.0, "maxAttempts": 0 if bloccato else 1,
                   "incorrectPoints": 0.0, "choices": scelte, "allowMultiple": False}
        return {"id": self.id("slide"), "name": self.tr("Nuova domanda", "New question"), "type": "quiz", "question": domanda}

    def segna(self, b, etichetta, aperta):
        """Nome e accessibilità del pulsante di una voce (model.rs `tab_name`)."""
        prefisso = self.tr("Scheda attiva: ", "Active tab: ") if aperta else self.tr("Scheda: ", "Tab: ")
        b.update(name=(prefisso + etichetta)[:255], a11y={"role": "tab", "selected": aperta, "ariaLabel": etichetta})

    def bottone(self, etichetta, aperta, w):
        """Il pulsante di una scheda, come lo fanno model.rs `tab_button` e rise.rs `Look::style`."""
        primario = self.colori.get("primary", "#285f9f")
        stile = {"fontFamily": "var(--pd-font-heading)", "fontSize": 22.0, "fontWeight": "700", "textAlign": "center", "verticalAlign": "center",
                 "color": primario if aperta else "#333333", "textTransform": "uppercase"}
        b = self.base("button", 0.0, 0.0, w, TAB_H, label={self.lingua: etichetta}, style=stile, fill="#ffffff" if aperta else "#f4f4f4",
                      flow={"width": "fill", "minWidth": min(w, 200.0), "minHeight": TAB_H}, border={"width": 1.0, "color": "#dddddd", "style": "solid", "radius": 0.0})
        if aperta:
            b["shadow"] = {"offsetX": 0, "offsetY": 4, "blur": 0, "spread": 0, "color": primario, "inset": True}
        self.segna(b, etichetta, aperta)
        return b

    def riga(self, bottoni, titolo):
        return self.base("container", 0.0, 0.0, CONTENT_W, TAB_H + GAP, layout="row", cols=12, gutter=16.0, padding=0.0, children=bottoni, gap=0.0,
                         paddingSides={"top": 0.0, "right": 0.0, "bottom": GAP, "left": 0.0}, wrap=True, a11y={"role": "tablist", "ariaLabel": titolo})

    def schede(self, titolo):
        nomi = [f"{self.tr('Voce', 'Item')} {i + 1}" for i in range(2)]
        w = CONTENT_W / len(nomi)
        intestazione = lambda: {**self.testo(f"<p>{html.escape(titolo, quote=False)}</p>", BODY_Y - TITLE_Y - GAP, titolo=True), "position": {"x": MARGIN, "y": TITLE_Y}}
        livelli = []
        for i, nome in enumerate(nomi):
            figli = [intestazione(), self.riga([self.bottone(n, j == i, w) for j, n in enumerate(nomi)], titolo), self.testo("<p></p>", LINE_H + GAP)]
            livelli.append({"id": self.id("layer"), "name": nome, "blocks": [self.pagina_flusso(figli)], "visible": i == 0, "hideOtherLayers": True, "hideBaseObjects": True})
        base = self.pagina_flusso([intestazione(), self.riga([self.bottone(n, False, w) for n in nomi], titolo)])
        slide = {"id": self.id("slide"), "name": titolo, "type": "content", "blocks": [base], "layers": livelli}
        self.collega_voci(slide)
        return slide

    def collega_voci(self, slide):
        """Un trigger «mostra livello» per ogni pulsante di voce non aperto, nella pagina e in ogni livello; nella
        fisarmonica l'intestazione aperta richiude il suo livello (model.rs `tabs_slide`)."""
        altri = [t for t in slide.get("triggers", []) if not any(a.get("type") in ("showLayer", "hideLayer") for a in t.get("actions", []))]
        fisarmonica = e_fisarmonica(slide)
        for k, liste in enumerate(righe(slide)):
            for j, b in enumerate(b for r in liste for b in r["children"]):
                if j != k - 1:
                    tipo, verbo = "showLayer", self.tr("Mostra scheda: ", "Show tab: ")
                elif fisarmonica:
                    tipo, verbo = "hideLayer", self.tr("Chiudi scheda: ", "Close tab: ")
                else:
                    continue
                altri.append({"id": self.id("trigger"), "name": (verbo + slide["layers"][j]["name"])[:255],
                              "event": {"type": "click", "targetId": b["id"]}, "actions": [{"type": tipo, "layerId": slide["layers"][j]["id"]}]})
        slide["triggers"] = altri

    # --- blocco di avanzamento, come rise.rs `rules` ---

    def blocca(self, slide, requisiti, cosa, fatto=None):
        """Tiene Avanti finché non sono fatti tutti i `requisiti` (ciascuno: eventi di cui ne basta uno). Con più di
        uno si contano quelli fatti; l'ordine conta, tutti i «segna» prima di tutti gli «apri»."""
        def nuova(coda, tipo="boolean", valore=False):
            var = self.id("var")
            nome = f"Slide {cosa} ({self.tr('aggiunta nel builder', 'added in the builder')}){coda}"
            self.corso.setdefault("variables", []).append({"id": var, "name": f"{nome} {var[-6:]}", "type": tipo, "defaultValue": valore})
            return var

        def metti(nome, evento, azioni, se=None):
            slide.setdefault("triggers", []).append({"id": self.id("trigger"), "name": nome, "event": dict(evento),
                                                     **({"conditions": [se]} if se else {}), "actions": azioni})

        vale = lambda var, operatore, valore: {"variableId": var, "operator": operatore, "value": valore}
        scrivi = lambda var, valore, **altro: {"type": "setVariable", "variableId": var, "value": valore, **altro}
        fatto = fatto or nuova("")
        metti(self.tr("Blocca Avanti finché non è completata", "Lock Next until done"), {"type": "slideStart"},
              [{"type": "lockNavigation", "direction": "next"}], vale(fatto, "==", False))
        tutti = None
        if len(requisiti) > 1:
            conta = nuova(self.tr(" conteggio", " count"), "number", 0)
            for eventi in requisiti:
                visto = nuova(self.tr(" visto", " seen"))
                for e in eventi:
                    metti(self.tr("Segna fatto", "Mark done"), e, [scrivi(visto, True), scrivi(conta, 1, operator="add")], vale(visto, "==", False))
            tutti = vale(conta, ">=", len(requisiti))
        for eventi in requisiti:
            for e in eventi:
                metti(self.tr("Sblocca Avanti", "Unlock Next"), e, [{"type": "unlockNavigation", "direction": "next"}, scrivi(fatto, True)], tutti)
        applica_blocchi(self.corso, slide)


def blocco_di(corso, slide):
    """Il blocco di Avanti dell'importatore o del builder: (variabile «fatto», i suoi trigger, i requisiti). None se
    la pagina non ne ha o se è fatto a modo suo (Studio): quello non si riscrive."""
    booleane = {v["id"] for v in corso.get("variables", []) if v.get("type") == "boolean"}
    triggers = slide.get("triggers", [])
    azione = lambda t, tipo: any(a.get("type") == tipo for a in t.get("actions", []))
    chiusura, fatto = next(((t, c["variableId"]) for t in triggers if azione(t, "lockNavigation")
                            for c in t.get("conditions", []) if c["variableId"] in booleane), (None, None))
    apri = [t for t in triggers if azione(t, "unlockNavigation")]
    if chiusura is None or not all(t["event"]["type"] in ("mediaComplete", "quizPass", "quizFail", "layerStart", "stateChange")
                                   and any(a.get("variableId") == fatto for a in t["actions"]) for t in apri):
        return None
    conteggi = {c["variableId"] for t in apri for c in t.get("conditions", [])}
    segna = [t for t in triggers if any(a.get("variableId") in conteggi and a.get("operator") == "add" for a in t.get("actions", []))]
    requisiti = {}
    for t in segna or apri:  # alternativi: i «segna» dello stesso «visto»; con uno solo, le risposte di una domanda
        e = t["event"]
        chiave = t["conditions"][0]["variableId"] if segna else "quiz" if e["type"].startswith("quiz") else json.dumps(e, sort_keys=True)
        requisiti.setdefault(chiave, []).append(e)
    return fatto, [chiusura, *segna, *apri], list(requisiti.values())


def interazioni(corso, slide):
    """I requisiti del blocco di una pagina che non sono video o audio."""
    blocco = blocco_di(corso, slide)
    return [r for r in blocco[2] if r[0]["type"] != "mediaComplete"] if blocco else []


def resta_li(corso, slide):
    """I trigger che non seguono un blocco che cambia pagina: quelli del blocco di Avanti, che si riscrive."""
    blocco = blocco_di(corso, slide)
    return [t for t in slide.get("triggers", []) if (blocco and t in blocco[1])
            or (t["event"]["type"] == "mediaComplete" and any(a.get("type") == "unlockNavigation" for a in t["actions"]))]


def esplorabili(corso, slide):
    """id -> evento di ciò che in una pagina si apre: le voci (livelli) e le carte che si girano (rise.rs `requirements`)."""
    fermi = resta_li(corso, slide)
    voci = {x["id"]: {"type": "layerStart", "layerId": x["id"]} for x in slide.get("layers", [])}
    carte = {t["event"]["targetId"]: dict(t["event"]) for t in slide.get("triggers", [])
             if t not in fermi and t["event"]["type"] == "stateChange" and t["event"].get("state") == "selected"}
    return {**voci, **carte}


def genere_blocco(slide, t):
    """Se `t` è un blocco di Avanti dell'importatore (o del builder): che cosa aspetta («quiz», «interazione», «video», «audio»)."""
    if not any(a.get("type") == "lockNavigation" for a in t.get("actions", [])):
        return None
    eventi = [u["event"] for u in slide.get("triggers", []) if any(a.get("type") == "unlockNavigation" for a in u.get("actions", []))]
    if any(e.get("type") == "quizPass" for e in eventi):
        return "quiz"
    if any(e.get("type") in ("layerStart", "stateChange") for e in eventi):
        return "interazione"
    visti = {e.get("objectId") for e in eventi if e.get("type") == "mediaComplete"}
    if not visti:
        return None  # un blocco messo per altro, in Studio: non si tocca
    return "video" if any(d.get("type") == "video" and d.get("id") in visti for d in giro(slide)) else "audio"


def applica_blocchi(corso, slide):
    """I blocchi di Avanti seguono le proprietà del corso: spenti (`enabled: false`), non tolti, così tornano uguali.
    Navigazione libera li spegne tutti; i video si aspettano solo con la protezione «sempre» (su telefono ci pensa la
    protezione del player), e il resto della pagina (audio, carte, schede, domande) si aspetta comunque."""
    nav = corso.get("navigation") or {}
    libera, col_video = nav.get("mode") == "free", nav.get("videoGuard") == "always"

    def metti(t, acceso):
        if acceso != t.get("enabled", True):
            t["enabled"] = acceso

    for t in slide.get("triggers", []):
        genere = genere_blocco(slide, t)
        if genere:
            metti(t, not libera and (genere != "video" or col_video))
    blocco = blocco_di(corso, slide)
    if not blocco or not blocco[2]:
        return
    _, (chiusura, *altri), requisiti = blocco
    video = {d["id"] for d in giro(slide) if d.get("type") == "video"}
    fermi = [r for r in requisiti if not col_video and all(e.get("objectId") in video for e in r)]
    conta = len(requisiti) - len(fermi)
    metti(chiusura, not libera and conta > 0)
    spenti = [e for r in fermi for e in r] if conta else []
    for t in altri:
        metti(t, t["event"] not in spenti)  # un video che non si aspetta non deve nemmeno contare
        for c in t.get("conditions", []):
            if c.get("operator") == ">=":
                c["value"] = conta or len(requisiti)


def e_riga(d):
    return (d.get("a11y") or {}).get("role") == "tablist"


def righe(slide):
    """Le righe di pulsanti della pagina e di ogni livello, in ordine: una nelle schede; nella fisarmonica
    un livello ne ha due, sopra e sotto il contenuto."""
    out = []
    for dove in [slide, *slide.get("layers", [])]:
        liste = [d for d in giro(dove.get("blocks", [])) if e_riga(d)]
        if not liste:
            raise Rifiuto("Questa interazione non ha i pulsanti delle voci: si modifica in Studio.")
        out.append(liste)
    return out


def e_fisarmonica(slide):
    return righe(slide)[0][0].get("layout") == "column"


def lista_con_righe(dove):
    """La lista di blocchi in cui stanno le righe di pulsanti (la pagina, o il pannello che scorre)."""
    for d in giro(dove["blocks"]):
        for chiave in ("children", "innerBlocks"):
            if any(e_riga(x) for x in d.get(chiave, [])):
                return d[chiave], d
    raise Rifiuto("Questa interazione non ha i pulsanti delle voci: si modifica in Studio.")


def aspetto(b, da):
    """Dà a `b` l'aspetto del pulsante `da`, anche togliendo ciò che `da` non ha (l'ombra della scheda aperta)."""
    for k in ASPETTO:
        if k in da:
            b[k] = copy.deepcopy(da[k])
        else:
            b.pop(k, None)


def disponi(slide):
    """Larghezza dei pulsanti e altezza delle righe delle schede dopo una voce in più (model.rs `tabs_per_row`)."""
    rr = [liste[0] for liste in righe(slide)]
    lunghe = max(min(len(b["a11y"].get("ariaLabel", "").strip()), TAB_LABEL_MAX) for b in rr[0]["children"]) + 2
    n = len(rr[0]["children"])
    posto = math.ceil(lunghe / 2) * 12.0 + 16.0
    entrano = min(max(int((CONTENT_W + GAP) / (posto + GAP)), 1), n)
    per_riga = math.ceil(n / math.ceil(n / entrano))
    w = float(math.floor(CONTENT_W / per_riga))
    for riga in rr:
        for b in riga["children"]:
            b["size"]["width"] = w
            if "minWidth" in b.get("flow", {}):
                b["flow"]["minWidth"] = w if per_riga < n else min(w, 200.0)
        alta = TAB_H * math.ceil(n / per_riga) + riga.get("paddingSides", {}).get("bottom", 0.0)
        if alta > riga["size"]["height"]:
            riga["size"]["height"] = alta
            for dove in [slide, *slide["layers"]]:
                figli = dove["blocks"][0]["children"]
                if riga in figli and TITLE_Y + sum(x["size"]["height"] + GAP for x in figli) - GAP > STAGE_H:
                    raise Rifiuto("Non c'è posto per un'altra voce in questa pagina: si aggiunge in Studio.")


def fisarmonica_aggiungi(f, slide, etichetta):
    """Intestazione in fondo alla pagina e a ogni livello (sotto il suo contenuto) e un livello nuovo."""
    livelli = slide["layers"]
    modello = righe(slide)[0][0]
    aperto = next(b for r in righe(slide)[1] for b in r["children"] if (b.get("a11y") or {}).get("selected"))

    def intestazione(da):
        b = copia_con_id_nuovi(f, modello["children"][0])
        aspetto(b, da)
        b["label"] = {f.lingua: etichetta}
        f.segna(b, etichetta, False)
        return b

    chiusa = modello["children"][0]
    modello["children"].append(intestazione(chiusa))
    for livello in livelli:
        lista, contenitore = lista_con_righe(livello)
        sotto = [r for r in lista if e_riga(r)][1:]
        if sotto:
            sotto[-1]["children"].append(intestazione(chiusa))
        else:
            lista.append({**copia_con_id_nuovi(f, {**modello, "children": []}), "children": [intestazione(chiusa)]})
    pagina = livelli[-1]["blocks"][0]
    nuova_riga = copia_con_id_nuovi(f, modello)
    ultimo = nuova_riga["children"][-1]
    aspetto(ultimo, aperto)
    f.segna(ultimo, etichetta, True)
    titolo = copia_con_id_nuovi(f, lista_con_righe(livelli[0])[0][0])
    nuovo = {**livelli[-1], "id": f.id("layer"), "name": etichetta, "visible": False,
             "blocks": [{**pagina, "id": f.id("container"), "children": [titolo, nuova_riga, f.testo("<p></p>", LINE_H + GAP)]}]}
    livelli.append(nuovo)
    for dove in [slide, *livelli]:
        for r in (d for d in giro(dove["blocks"]) if e_riga(d)):
            r["size"]["height"] = TAB_H * len(r["children"])
        figli = dove["blocks"][0]["children"]  # il pannello che scorre, se c'è, ha già la sua altezza
        if TITLE_Y + sum(x["size"]["height"] + GAP for x in figli) > STAGE_H:
            raise Rifiuto("Non c'è posto per un'altra voce in questa pagina: si aggiunge in Studio.")
    return nuovo


def radice(slide):
    """La lista dei blocchi di una pagina e se è a flusso (un solo contenitore a colonna, che può scorrere) o posizionata."""
    bs = slide.setdefault("blocks", [])
    if len(bs) == 1 and bs[0].get("type") == "container" and bs[0].get("layout") == "column" and bs[0]["size"]["width"] == STAGE_W:
        figli = bs[0].setdefault("children", [])
        dentro = figli[0].get("innerBlocks", []) if len(figli) == 1 and figli[0].get("type") == "scroll-panel" else []
        if len(dentro) == 1 and dentro[0].get("layout") == "column":
            return dentro[0].setdefault("children", []), True
        return figli, True
    return bs, False


def scorre(slide):
    lista, flusso = radice(slide)
    return flusso and slide["blocks"][0]["children"] is not lista


def fai_scorrere(slide):
    """Una pagina a flusso più alta dello schermo mette i suoi blocchi in un pannello che scorre, come fa
    l'importatore (model.rs `scrolled`): sul computer scorre il pannello, sul telefono la pagina."""
    lista, flusso = radice(slide)
    if not flusso or scorre(slide) or TITLE_Y + sum(x["size"]["height"] + GAP for x in lista) - GAP <= BODY_END:
        return
    def nuovo(tipo, **altro):
        impronta = hashlib.sha256(f"{slide['id']}/{tipo}".encode()).digest()[:16]
        return {"id": f"{tipo.split('-')[0]}-{uuid.UUID(bytes=impronta, version=4)}", "type": tipo, "position": {"x": 0.0, "y": 0.0},
                "size": {"width": CONTENT_W, "height": STAGE_H - TITLE_Y}, **altro}
    colonna = nuovo("container", layout="column", cols=12, gutter=16.0, padding=0.0, children=lista, gap=GAP, align="center")
    pannello = nuovo("scroll-panel", innerBlocks=[colonna], scrollDirection="vertical", showScrollbar=True)
    pannello["size"]["width"] += 16.0  # la barra di scorrimento sta a fianco, non sopra il bordo dei riquadri
    slide["blocks"][0]["children"] = [pannello]


def componibile(slide):
    """Pagina di contenuto in cui si possono mettere blocchi: non quiz, non a voci o punti, non testo su immagine."""
    return slide.get("type") == "content" and not slide.get("layers") and not slide.get("backgroundStack")


def fondo(b):
    return b["position"]["y"] + b["size"]["height"]


def mettici(slide, b, i, nuovo=False):
    """Mette `b` in posizione `i` della pagina senza sovrapporre nulla. Una pagina a flusso lo accoglie sempre (se
    serve scorre); una posizionata restituisce False se non c'è posto, e niente cambia."""
    lista, flusso = radice(slide)
    h = b["size"]["height"]
    # come l'importatore: un'immagine o un video nuovo si stringe per stare nella pagina (chi si sposta resta com'è)
    restringi = nuovo and b["type"] in ("image", "video")
    if flusso:
        libero = BODY_END - TITLE_Y - sum(x["size"]["height"] + GAP for x in lista)
        y = 0.0
    else:
        ordinati = all(lista[k]["position"]["y"] >= fondo(lista[k - 1]) - 1 for k in range(1, len(lista)))
        if not ordinati and i < len(lista):
            return False
        if i:
            y = max(fondo(x) for x in lista[:i]) + GAP
        else:
            y = min((x["position"]["y"] for x in lista), default=TITLE_Y)
        dopo = lista[i:]
        ingombro = max((fondo(x) for x in dopo), default=0) - dopo[0]["position"]["y"] + GAP if dopo else 0
        libero = BODY_END - y - ingombro
        if h > libero and not (restringi and libero >= 240):
            return False
    if restringi and h > libero >= 240:
        nuova = math.floor(libero)
        b["size"] = {"width": round(b["size"]["width"] * nuova / h), "height": nuova}
        b["position"]["x"] = (STAGE_W - b["size"]["width"]) / 2
        h = nuova
    b["position"]["y"] = y
    if not flusso and i < len(lista):
        sposta = y + h + GAP - lista[i]["position"]["y"]
        if sposta > 0:
            for x in lista[i:]:
                x["position"]["y"] += sposta
    lista.insert(i, b)
    fai_scorrere(slide)
    return True


def togli(slide, i):
    lista, flusso = radice(slide)
    b = lista.pop(i)
    if not flusso and i < len(lista):  # ciò che stava sotto risale
        su = lista[i]["position"]["y"] - b["position"]["y"]
        if su > 0:
            for x in lista[i:]:
                x["position"]["y"] -= su
    return b


def bloccato(corso):
    """Il corso ferma chi non finisce video e domande (navigazione «restricted» di Rise)."""
    nav = corso.get("navigation") or {}
    if any(a.get("type") == "lockNavigation" for d in giro(corso["scenes"]) for a in (d.get("actions") or []) if isinstance(a, dict)):
        return True
    return nav.get("mode") == "linear" and nav.get("allowSkip") is False and nav.get("videoGuard") == "always"


def presentazione(sc):
    """La pagina di presentazione è una scena a sé (rise.rs `present`): fuori dalle operazioni sulla struttura."""
    return sc["id"].startswith("presentation-")


def riaggancia(corso, mappa):
    """Le righe dell'elenco lezioni che puntavano a una prima pagina seguono quella nuova (`mappa`: vecchia -> nuova)."""
    for sc in corso["scenes"]:
        if presentazione(sc):
            for d in giro(sc["slides"]):
                a = d.get("action")
                if isinstance(a, dict) and a.get("type") == "goToSlide" and a.get("target") in mappa:
                    a["target"] = mappa[a["target"]]


def porta_trigger(corso):
    """I trigger di un blocco (clic, cambio di stato: le carte che si girano) lo seguono quando cambia pagina."""
    dove = {i: s for sc in corso["scenes"] for s in sc["slides"] for i in tutti_id(s.get("blocks", []))}
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            fermi = resta_li(corso, s)
            for t in list(s.get("triggers", [])):
                nuova = dove.get(t["event"].get("targetId") or t["event"].get("objectId"))
                if nuova is not None and nuova is not s and t not in fermi:
                    s["triggers"].remove(t)
                    nuova.setdefault("triggers", []).append(t)


def media_di(slide):
    """Video e audio che chi apre la pagina incontra (rise.rs `media_shown`): non quelli nascosti, come il retro di
    una carta; dei livelli solo quello aperto."""
    def giu(blocchi):
        for d in blocchi:
            if d.get("initialState") == "hidden" or d.get("visible") is False:
                continue
            if d.get("type") in MEDIA:
                yield d["id"]
            yield from giu(d.get("children") or [])
            yield from giu(d.get("innerBlocks") or [])

    aperti = [x for x in slide.get("layers", []) if x.get("visible") is True]
    return set(giu([*slide.get("blocks", []), *(b for x in aperti for b in x.get("blocks", []))]))


def usate(corso):
    return set(stringhe({k: v for k, v in corso.items() if k != "variables"}))


def scarta_variabili(corso, candidate):
    """Toglie le variabili in `candidate` che non usa più nessuno."""
    morte = candidate - usate(corso)
    if morte and "variables" in corso:
        corso["variables"] = [v for v in corso["variables"] if v.get("id") not in morte]


def sistema_blocco(f, slide, requisiti, gated):
    """Quando cambia ciò che la pagina aspetta, il blocco di Avanti si riscrive intero (`requisiti`: le interazioni;
    video e audio si leggono dalla pagina): un pezzo lasciato a metà la terrebbe chiusa per sempre."""
    media = media_di(slide)
    qui = tutti_id([slide.get("blocks", []), slide.get("layers", [])])
    triggers = [t for t in slide.get("triggers", []) if t["event"].get("type") != "mediaComplete" or t["event"].get("objectId") in qui]
    blocco = blocco_di(f.corso, slide)
    if blocco:
        fatto, suoi, _ = blocco
    else:
        fatto, suoi = None, [t for t in triggers if any(a.get("type") == "lockNavigation" for a in t["actions"])]
        if suoi and any(a.get("type") == "unlockNavigation" for t in triggers for a in t["actions"]):
            slide["triggers"] = triggers
            return  # fatto in Studio e qualcosa lo apre ancora: non si tocca
    slide["triggers"] = [t for t in triggers if t not in suoi]
    tutti = [*requisiti, *([{"type": "mediaComplete", "objectId": m}] for m in sorted(media))]
    if gated and tutti:
        f.blocca(slide, tutti, f.tr("pagina completata", "page done") if requisiti else f.tr("video guardato", "video watched"), fatto)
        if not suoi and any(d.get("type") == "video" and d.get("id") in media for d in giro(slide)):
            f.corso.setdefault("navigation", {})["videoGuard"] = "always"
    scarta_variabili(f.corso, set(rimandi(suoi)) & {v["id"] for v in f.corso.get("variables", [])})


def sistema_blocchi(f, prima, gated):
    """`prima`: id pagina -> (video e audio, interazioni richieste, voci e carte) prima dell'operazione. Le interazioni
    seguono la carta o la voce dove è finita; se è stata eliminata, non si aspettano più; dove si aspettavano tutte,
    si aspettano anche quelle nuove."""
    pagine = [s for sc in f.corso["scenes"] for s in sc["slides"]]
    dove = {i: s["id"] for s in pagine for i in tutti_id([s.get("blocks", []), s.get("layers", [])])}
    attese, gia = {}, {k for _, _, aperte in prima.values() for k in aperte}
    for sid, (_, requisiti, _) in prima.items():
        for r in requisiti:
            oggetto = r[0].get("targetId") or r[0].get("layerId")
            attese.setdefault(dove.get(oggetto) if oggetto else sid, []).append(r)
    for s in pagine:
        if s["type"] != "content":
            continue
        media, requisiti, aperte = prima.get(s["id"], (set(), None, set()))
        ora = attese.get(s["id"], [])
        if requisiti is None:  # pagina nuova: se è una copia ha già le sue
            cambiata, ora = s["id"] in attese, [*interazioni(f.corso, s), *ora]
        else:
            if aperte and aperte <= {r[0].get("targetId") or r[0].get("layerId") for r in requisiti}:
                ora = [*ora, *([e] for k, e in esplorabili(f.corso, s).items() if k not in gia)]
            cambiata = ora != requisiti
        if cambiata or media_di(s) != media:
            sistema_blocco(f, s, ora, gated)


def usi(corso, tolti, ids):
    """Chi, fra ciò che resta, porta a una pagina o lezione che sta in `tolti` (collegamento) o agisce su un suo
    blocco o livello (comando): detto con nomi che si leggono."""
    lingua, out = corso["metadata"]["language"], []
    nomi = {d["id"]: nome_oggetto(d, None, lingua) if "position" in d else f"il livello «{d['name']}»" if "blocks" in d and "type" not in d else d["name"]
            for d in giro(tolti) if isinstance(d.get("id"), str) and ("position" in d or isinstance(d.get("name"), str))}
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            blocchi = {d["id"]: d for d in giro([s.get("blocks", []), s.get("layers", [])]) if "position" in d and "id" in d}
            trovati = [(b["id"], None, b["action"], b["action"].get("target")) for b in blocchi.values() if (b.get("action") or {}).get("type") == "goToSlide"]
            for t in s.get("triggers", []):
                if not {t["event"].get(k) for k in EVENTO} & ids:  # chi se ne va insieme a ciò che si elimina non conta
                    da = t["event"].get("targetId") or t["event"].get("objectId")
                    trovati += [(da, t, a, next((a[k] for k in ("slideId", "sceneId") if a["type"] in SALTI and k in a),
                                                next((a[k] for k in BERSAGLIO if a.get(k) in ids), None))) for a in t["actions"]]
            for da, t, azione, verso in trovati:
                if verso not in ids:
                    continue
                tipo = "collegamento" if azione["type"] in SALTI else "comando"
                verbo = "porta a" if tipo == "collegamento" else COMANDI.get(azione["type"]) or (
                    {"hidden": "nasconde", "normal": "mostra"}.get(azione.get("state"), "cambia"))
                out.append({"tipo": tipo, "sostituibile": tipo == "collegamento", "lezione": sc.get("name", ""), "pagina": s["id"],
                            "nomePagina": s.get("name", ""), "oggetto": da, "nomeOggetto": nome_oggetto(blocchi.get(da), t, lingua),
                            "verbo": verbo, "verso": verso, "nomeVerso": nomi.get(verso, "un elemento")})
    return out


def nome_oggetto(b, t, lingua):
    if b is None:
        return f"la regola «{t['name']}»" if t and t.get("name") else "una regola automatica"
    testo = next((x[lingua] for x in (b.get("label"), b.get("content"), b.get("alt")) if isinstance(x, dict) and x.get(lingua)), b.get("name") or "")
    testo = " ".join(html.unescape(re.sub(r"<[^>]+>", " ", testo)).split())[:60]
    return GENERI.get(b.get("type"), "l'elemento") + (f" «{testo}»" if testo else "")


def togli_riferimenti(corso, tolti):
    """Dopo aver rimosso `tolti` (un sottoalbero): via i trigger che scattavano su di lui e rifiuto se resta un altro uso."""
    ids = tutti_id(tolti)
    trovati = usi(corso, tolti, ids)  # niente si toglie in silenzio a chi resta
    if trovati:
        salti = trovati[0]["tipo"] == "collegamento"
        porta = lambda r: f"«{r['nomeVerso']}»" if salti else r["nomeVerso"]
        frasi = "; ".join(f"nella pagina «{r['nomePagina']}» (lezione «{r['lezione']}») {r['nomeOggetto']} {r['verbo']} {porta(r)}" for r in trovati[:3])
        altri = f"; e altri {len(trovati) - 3}" if len(trovati) > 3 else ""
        che_fare = "Scegli un'altra destinazione" if salti else "Elimina anche il comando"
        raise Rifiuto(f"Non si può eliminare senza una scelta: {frasi}{altri}. {che_fare} oppure annulla.", trovati, ids)
    candidate = {s for s in stringhe(tolti) if s.startswith("var-")}
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            if "triggers" not in s:
                continue
            tenuti = []
            for t in s["triggers"]:
                if {t["event"].get(k) for k in EVENTO} & ids:
                    candidate.update(x for x in stringhe(t) if x.startswith("var-"))
                else:
                    tenuti.append(t)
            s["triggers"] = tenuti
    if ids & set(stringhe(corso)):
        raise Rifiuto("Non si può eliminare: un'altra pagina o una regola del corso lo usa (salti, condizioni, completamento). Modificalo in Studio.")
    scarta_variabili(corso, candidate)


def trova_pagina(corso, oid):
    """(scena, indice pagina, indice blocco o None) per l'id di una pagina o di un suo blocco."""
    for sc in corso["scenes"]:
        for n, s in enumerate(sc["slides"]):
            if presentazione(sc):
                if oid in tutti_id(s):
                    raise Rifiuto("La pagina di presentazione è staccata dal corso: lì si cambiano solo testi e immagini.")
                continue
            if s["id"] == oid:
                return sc, n, None
            if componibile(s):
                for i, b in enumerate(radice(s)[0]):
                    if b["id"] == oid:
                        return sc, n, i
    raise Rifiuto("Il blocco o la pagina non c'è più: ricarica il corso.")


def elimina_pagina(corso, sc, n):
    if len(sc["slides"]) == 1:
        raise Rifiuto("È l'unica pagina della lezione: non si può eliminare.")
    porta_trigger(corso)  # un blocco appena spostato altrove si porta i suoi, prima che la pagina sparisca
    tolta = sc["slides"].pop(n)
    if n == 0:
        riaggancia(corso, {tolta["id"]: sc["slides"][0]["id"]})
    togli_riferimenti(corso, tolta)


def copia_con_id_nuovi(f, v):
    """Una copia di `v` (blocco, pagina o lezione) con id nuovi e i riferimenti interni che la seguono. Cambiano solo
    i campi che il formato legge come id: testi, etichette, indirizzi e file restano; ciò che sta fuori resta quello."""
    mappa = {}
    for vecchio in sorted(tutti_id(v)):
        m = re.match(r"([a-z]+)-", vecchio)
        mappa[vecchio] = f.id(m[1] if m else "")
    # le variabili di chi si copia si copiano; quelle che usa anche il resto del corso restano condivise
    qui, ovunque = Counter(rimandi(v)), Counter(rimandi({k: x for k, x in f.corso.items() if k != "variables"}))
    variabili = [x for x in f.corso.get("variables", []) if qui[x["id"]] and qui[x["id"]] >= ovunque[x["id"]]]
    for x in variabili:
        mappa[x["id"]] = f.id("var")

    def rifai(o, chiave=None):
        if isinstance(o, dict):
            return copy.deepcopy(o) if localizzato(o) else {k: rifai(x, k) for k, x in o.items()}
        if isinstance(o, list):
            return [rifai(x, chiave) for x in o]
        return mappa.get(o, o) if chiave in RIFERIMENTI and isinstance(o, str) else o

    for x in variabili:
        f.corso["variables"].append({**x, "id": mappa[x["id"]], "name": f"{x.get('name', 'var')} {mappa[x['id']][-6:]}"[:255]})
    return rifai(v)


def nome_seguito(f, slide, coda):
    """Il nome di una pagina nata accanto a `slide`."""
    base = re.sub(r" \((?:segue|inizio|continued|start)\)$", "", slide.get("name") or "") or f.tr("Pagina", "Page")
    return f"{base[:240]} ({coda})"


def inserisci_blocco(f, sc, n, i, b, restringi=True):
    """Blocco nuovo in posizione `i` della pagina `n`. Nelle pagine a flusso entra lì; altrimenti, se non ci sta,
    in una pagina nuova dove passa solo ciò che lo segue."""
    s = sc["slides"][n]
    if componibile(s):
        lunga = scorre(s)
        if mettici(s, b, i, restringi):
            return "La pagina ora è più lunga dello schermo: chi studia la scorre per vederla tutta." if scorre(s) and not lunga else None
        lista, _ = radice(s)
        if i == 0 and lista:
            nuova = f.pagina(nome=nome_seguito(f, s, f.tr("inizio", "start")))
            sc["slides"].insert(n, nuova)
            mettici(nuova, b, 0)
            return f"Non c'era posto in questa pagina: il blocco è nella pagina nuova «{nuova['name']}», subito prima."
        nuova = f.pagina(nome=nome_seguito(f, s, f.tr("segue", "continued")))
        sc["slides"].insert(n + 1, nuova)
        mettici(nuova, b, 0)
        dietro = bool(lista[i:])
        dividi(f, sc, n, i, n + 1)
        return f"Non c'era posto in questa pagina: il blocco è nella pagina nuova «{nuova['name']}», subito dopo" + (", insieme a ciò che lo seguiva." if dietro else ".")
    k = n if i == 0 else n + 1
    nuova = f.pagina(nome=nome_seguito(f, s, f.tr("inizio", "start") if i == 0 else f.tr("segue", "continued")))
    sc["slides"].insert(k, nuova)
    mettici(nuova, b, 0)
    return f"Qui non si possono mettere blocchi: è nella pagina nuova «{nuova['name']}», " + ("subito prima." if k == n else "subito dopo.")


def dividi(f, sc, n, i, dopo):
    """I blocchi dalla posizione `i` della pagina `n` passano dopo la pagina `dopo`, nello stesso ordine.
    Restituisce il nome della pagina dove sono finiti (None se non ce n'erano)."""
    origine = sc["slides"][n]
    lista, _ = radice(origine)
    resto = lista[i:]
    if not resto:
        return None
    del lista[i:]
    meta = sc["slides"][dopo]
    for b in resto:
        if not (componibile(meta) and mettici(meta, b, len(radice(meta)[0]))):
            meta = f.pagina(nome=nome_seguito(f, origine, f.tr("segue", "continued")))
            dopo += 1
            sc["slides"].insert(dopo, meta)
            mettici(meta, b, 0)
    return meta["name"]


def scritte(corso):
    """Le variabili che qualcosa nel corso può cambiare."""
    return {d["variableId"] for d in giro(corso) if d.get("type") in ("setVariable", "slider", "dial") and d.get("variableId")}


def domande(corso):
    """Qualcosa dà punti: senza, il corso non ha un punteggio (crates/player `score`)."""
    pozzi = [q for p in corso.get("questionPools", []) for q in p.get("questions", [])]
    return any(q.get("points", 0) > 0 for q in pozzi) or any(
        s.get("freeformInteraction") or (s["type"] == "quiz" and s["question"].get("points", 0) > 0) for sc in corso["scenes"] for s in sc["slides"])


def chiede_soglia(origine):
    """In Rise il corso restava «incompleto» sotto la soglia del suo quiz (rise.rs `completion`)."""
    return any(o.get("rule") == "tracking" and o.get("mode") == "quiz" and str(o.get("reporting")).endswith("incomplete") for o in origine)


def azzera_fuori_dal_quiz(prima, corso, origine):
    """Rise dà punti solo alle domande del quiz che registra il corso (rise.rs `completion`): una domanda nuova in
    un'altra lezione nasce da 0, o entrerebbe nella soglia e «Riprova» tornerebbe lì. True se ne ha azzerate."""
    if not any(o.get("rule") == "quiz" and o.get("tracked") and o.get("applied") for o in origine):
        return False
    quiz = lambda sc: [s["question"] for s in sc["slides"] if s["type"] == "quiz"]
    # la lezione del quiz finale: quella con la pagina del punteggio; tolta quella, quelle con domande che contano
    esami = {sc["id"] for sc in prima["scenes"] if any(s["type"] == "results" for s in sc["slides"])} \
        or {sc["id"] for sc in prima["scenes"] if any(q.get("points", 0) > 0 for q in quiz(sc))}
    if not esami:
        return False
    vecchie = {q["id"] for sc in prima["scenes"] for q in quiz(sc)}
    nuove = [q for sc in corso["scenes"] if sc["id"] not in esami for q in quiz(sc) if q["id"] not in vecchie and q.get("points", 0) > 0]
    for q in nuove:
        q["points"] = 0.0
    return bool(nuove)


def controlla_completamento(prima, corso):
    """Rifiuta se, tolto qualcosa, il corso aspetterebbe per sempre: troppe poche pagine, o una condizione su una
    variabile che nessuno cambia più."""
    quante = lambda c: sum(len(sc["slides"]) for sc in c["scenes"])
    motivi = []
    for r in (corso.get("completion") or {}).get("courseRules", []):
        if r.get("type") == "slidesVisited" and quante(corso) < r["minimum"] <= quante(prima):
            motivi.append(f"il completamento chiede di vedere {r['minimum']} pagine e ne resterebbero {quante(corso)}")
    perse = scritte(prima) - scritte(corso)
    if perse:
        scrivevano = {s["id"] for sc in prima["scenes"] for s in sc["slides"] if scritte(s) & perse}
        altrove = [s for sc in corso["scenes"] for s in sc["slides"] if s["id"] not in scrivevano]  # lì leggere e scrivere vanno insieme
        if perse & set(rimandi([corso.get("completion"), corso.get("branchingPaths"), altrove])):
            motivi.append("il completamento o una condizione del corso aspetta qualcosa che succede solo in ciò che elimini")
    if motivi:
        raise Rifiuto(f"Non si può eliminare: {'; '.join(motivi)}. Annulla, oppure cambia prima la regola in Studio.",
                      [{"tipo": "completamento", "sostituibile": False, "motivo": m} for m in motivi])


def ridirigi(corso, tolti, destinazione):
    """I salti verso `tolti` vanno a `destinazione`."""
    scene = corso["scenes"]
    if destinazione not in {s["id"] for sc in scene if not presentazione(sc) for s in sc["slides"]} - tolti:
        return False
    prime = {sc["slides"][0]["id"] for sc in scene}
    for sc in scene:
        salta = prime if presentazione(sc) else ()  # le righe dell'elenco lezioni seguono da sole
        for d in giro(sc["slides"]):
            tipo = d.get("type")
            chiave = "target" if tipo == "goToSlide" and "target" in d else {"goToSlide": "slideId", "openLightbox": "slideId", "goToScene": "sceneId"}.get(tipo)
            if chiave and d.get(chiave) in tolti and d[chiave] not in salta:
                if tipo == "goToScene":  # al posto di una lezione si sceglie una pagina precisa
                    d.clear()
                    d.update(type="goToSlide", slideId=destinazione)
                else:
                    d[chiave] = destinazione
    return True


def togli_comandi(corso, tolti):
    """Via le sole azioni che agivano su `tolti`; il resto del trigger (e l'oggetto che lo ha) rimane."""
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            for t in s.get("triggers", []):
                t["actions"] = [a for a in t["actions"] if not {a.get(k) for k in BERSAGLIO} & tolti]
            if "triggers" in s:
                s["triggers"] = [t for t in s["triggers"] if t["actions"]]


def pagine_lezioni(corso):
    """Le pagine dove un pulsante può portare, nell'ordine del corso."""
    return [s for sc in corso["scenes"] if not presentazione(sc) for s in sc["slides"]]


def pulsanti(corso):
    for s in pagine_lezioni(corso):
        for d in giro(s):
            if d.get("type") == "button":
                yield s, d


def arrivo(t):
    """La variabile che un trigger segna all'arrivo sulla pagina («lezione raggiunta»), o None."""
    a = t["actions"]
    if t["event"].get("type") == "slideStart" and not t.get("conditions") and len(a) == 1 and a[0].get("type") == "setVariable" \
            and a[0].get("value") is True and a[0].get("operator") in (None, "set"):
        return a[0]["variableId"]
    return None


def salto(corso, slide, b):
    """Il pulsante che porta a una pagina: (trigger al clic o None, pagina). None se non ci porta, o se la sua regola
    non è quella dell'importatore o del builder (fatta in Studio: non si riscrive)."""
    azione = b.get("action") or {}
    clic = [t for t in slide.get("triggers", []) if t["event"].get("type") == "click" and t["event"].get("targetId") == b["id"]
            and any(a.get("type") in ("goToSlide", "goToScene") for a in t["actions"])]
    if not clic:
        return (None, azione["target"]) if azione.get("type") == "goToSlide" and azione.get("target") else None
    t, condizioni = clic[0], clic[0].get("conditions", [])
    if azione or len(clic) > 1 or len(t["actions"]) != 1 or t["actions"][0]["type"] != "goToSlide" or len(condizioni) > 1:
        return None
    for c in condizioni:  # «raggiunta» o il «fatto» di un blocco di Avanti: nessun altro la scrive
        scrive = [x for s in pagine_lezioni(corso) for x in s.get("triggers", [])
                  if any(a.get("variableId") == c["variableId"] and a.get("type") == "setVariable" for a in x["actions"])]
        if (c.get("operator"), c.get("value")) != ("==", True) or not all(
                arrivo(x) == c["variableId"] or any(a.get("type") == "unlockNavigation" for a in x["actions"]) for x in scrive):
            return None
    return t, t["actions"][0]["slideId"]


def segno(f, corso, meta):
    """La variabile «ci si è arrivati» della pagina `meta`: quella che c'è già, o una nuova."""
    for t in meta.get("triggers", []):
        if arrivo(t) and any(c["variableId"] == arrivo(t) for s in pagine_lezioni(corso)
                             for x in s.get("triggers", []) if x["event"].get("type") == "click" for c in x.get("conditions", [])):
            return arrivo(t)
    var = f.id("var")
    nome = f"{f.tr('Pagina raggiunta', 'Page reached')} {var[-6:]}"
    corso.setdefault("variables", []).append({"id": var, "name": nome, "type": "boolean", "defaultValue": False})
    meta.setdefault("triggers", []).append({"id": f.id("trigger"), "name": nome, "event": {"type": "slideStart"},
                                            "actions": [{"type": "setVariable", "variableId": var, "value": True}]})
    return var


def scarta_segno(corso, var):
    """Via una «raggiunta» che nessun pulsante legge più, con ciò che la segnava."""
    tolti = []
    for s in pagine_lezioni(corso):
        for t in [t for t in s.get("triggers", []) if arrivo(t) == var]:
            tolti.append((s, s["triggers"].index(t), t))
            s["triggers"].remove(t)
    if var in usate(corso):
        for s, i, t in reversed(tolti):
            s["triggers"].insert(i, t)
    else:
        scarta_variabili(corso, {var})


def porta_pulsante(f, corso, pagina, b, meta):
    """Il pulsante porta a `meta` come lo scriverebbe l'importatore (rise.rs `hold_jumps`): con la navigazione
    ristretta in avanti si apre solo a pagina completata (la successiva) o a pagina già raggiunta (più avanti)."""
    trovato, vecchia = salto(corso, pagina, b), None
    if trovato and trovato[0]:
        pagina["triggers"].remove(trovato[0])
        vecchia = next((c["variableId"] for c in trovato[0].get("conditions", [])), None)
    b.pop("action", None)
    pagine = pagine_lezioni(corso)
    qui, la = (next(i for i, s in enumerate(pagine) if s["id"] == x) for x in (pagina["id"], meta))
    var = None
    if (corso.get("navigation") or {}).get("mode", "linear") != "free" and la > qui:
        if la == qui + 1:
            blocco = blocco_di(corso, pagina)
            var = blocco[0] if blocco else None
        else:
            var = segno(f, corso, pagine[la])
    if var is None:
        b["action"] = {"type": "goToSlide", "target": meta}
    else:
        pagina.setdefault("triggers", []).append(
            {"id": f.id("trigger"), "name": f.tr("Vai alla pagina, se aperta", "Go to the page, if open"),
             "event": {"type": "click", "targetId": b["id"]}, "conditions": [{"variableId": var, "operator": "==", "value": True}],
             "actions": [{"type": "goToSlide", "slideId": meta}]})
    if vecchia and vecchia != var:
        scarta_segno(corso, vecchia)
    return var


def stato_pulsanti(corso):
    """id pulsante -> ciò che decide la forma del suo salto: (pagina, arrivo, è la successiva, la pagina ha un blocco,
    la navigazione è libera)."""
    libera = (corso.get("navigation") or {}).get("mode") == "free"
    pagine = pagine_lezioni(corso)
    posto = {s["id"]: i for i, s in enumerate(pagine)}
    out = {}
    for s, b in pulsanti(corso):
        t = salto(corso, s, b)
        if t and t[1] in posto:
            out[b["id"]] = (s["id"], t[1], posto[t[1]] == posto[s["id"]] + 1, blocco_di(corso, s) is not None, libera)
    return out


def riallinea_pulsanti(f, prima, corso):
    """Dopo un'operazione: i salti il cui arrivo, posto o condizione è cambiato si riscrivono; gli altri non si toccano."""
    era, perse = stato_pulsanti(prima), scritte(prima) - scritte(corso)
    ora = stato_pulsanti(corso)
    for s, b in list(pulsanti(corso)):
        k = b["id"]
        if k in era and k in ora:
            t = salto(corso, s, b)[0]
            if era[k] != ora[k] or any(c["variableId"] in perse for c in (t or {}).get("conditions", [])):
                porta_pulsante(f, corso, s, b, ora[k][1])


def separati(prima, corso):
    """I comandi (riproduci, mostra...) che ora agiscono su qualcosa di un'altra pagina: (pagina, scena, trigger, azione).
    Il core li rifiuta: un comando funziona solo nella sua pagina."""
    def fuori(c):
        dove = {i: s["id"] for sc in c["scenes"] for s in sc["slides"] for i in tutti_id([s.get("blocks", []), s.get("layers", [])])}
        for sc in c["scenes"]:
            for s in sc["slides"]:
                for t in s.get("triggers", []):
                    for a in t["actions"]:
                        for k in BERSAGLIO:
                            if dove.get(a.get(k), s["id"]) != s["id"]:
                                yield (t["id"], a[k]), (sc, s, t, a, a[k])

    gia = {k for k, _ in fuori(prima)}
    return [v for k, v in fuori(corso) if k not in gia]


def rifiuta_separati(corso, rotti):
    lingua = corso["metadata"]["language"]
    oggetti = {d["id"]: d for d in giro(corso["scenes"]) if "position" in d and "id" in d}
    out = []
    for sc, s, t, a, verso in rotti:
        da = t["event"].get("targetId") or t["event"].get("objectId")
        out.append({"tipo": "comando", "sostituibile": False, "lezione": sc.get("name", ""), "pagina": s["id"], "nomePagina": s.get("name", ""),
                    "oggetto": da, "nomeOggetto": nome_oggetto(oggetti.get(da), t, lingua),
                    "verbo": COMANDI.get(a["type"]) or {"hidden": "nasconde", "normal": "mostra"}.get(a.get("state"), "cambia"),
                    "verso": verso, "nomeVerso": nome_oggetto(oggetti.get(verso), None, lingua)})
    frasi = "; ".join(f"nella pagina «{r['nomePagina']}» (lezione «{r['lezione']}») {r['nomeOggetto']} {r['verbo']} {r['nomeVerso']}" for r in out[:3])
    altri = f"; e altri {len(out) - 3}" if len(out) > 3 else ""
    raise Rifiuto(f"Non si può spostare senza una scelta: {frasi}{altri}. Finirebbero in pagine diverse, e un comando funziona solo "
                  "su ciò che sta nella stessa pagina. Togli il comando oppure annulla.", out)


def applica(corso, op, media, origine=()):
    """Applica l'operazione a `corso` (che cambia). Restituisce {"nuovo": id, "avviso": testo}. Se solleva, il corso
    è identico a prima. Risposte a un rifiuto: `op["destinazione"]`, la pagina dove portare i collegamenti verso ciò che
    si elimina; `op["comandi"] = "rimuovi"`, via anche i comandi che agivano su di lui o che uno spostamento separa.
    `origine`: origine.json dell'importatore, per ciò che Rise chiedeva e il corso da solo non dice."""
    prima = copy.deepcopy(corso)

    def prova():
        partenza = copy.deepcopy(corso)  # con le risposte già date
        try:
            esito = _applica(corso, op, media)
            riallinea_pulsanti(Fabbrica(f"{op.get('seme', '000000')}porta", corso), prima, corso)
            rotti = separati(prima, corso)
            if rotti and op.get("comandi") != "rimuovi":
                rifiuta_separati(corso, rotti)
            for _, pagina, t, azione, _ in rotti:
                t["actions"] = [a for a in t["actions"] if a is not azione]
                if not t["actions"]:
                    pagina["triggers"] = [x for x in pagina["triggers"] if x is not t]
            controlla_completamento(prima, corso)
        except BaseException:
            corso.clear()
            corso.update(partenza)
            raise
        if op.get("op") in ("inserisci", "modello") and azzera_fuori_dal_quiz(prima, corso, origine):
            esito["avviso"] = esito.get("avviso", "").replace(" con 10 punti", "") + (
                " La domanda nuova vale 0 punti: il corso è registrato dal quiz finale e contano solo le sue domande (i punti si cambiano nel pannello).")
        if domande(prima) and not domande(corso):
            # senza punti non c'è punteggio: una soglia rimasta lascerebbe il corso «non completato» per sempre
            completamento = corso.get("completion") or {}
            regole = completamento.get("courseRules", [])
            if any(r.get("type") == "scoreAtLeast" for r in regole):
                completamento["courseRules"] = [r for r in regole if r.get("type") != "scoreAtLeast"] or [{"type": "allSlides"}]
            if (corso.get("scoring") or {}).get("mode", "graded") == "graded":
                esito["avviso"] = "Non restano domande che danno punti: il corso non avrà più un punteggio, solo il completamento, senza minimo da raggiungere."
        elif domande(corso) and not domande(prima) and chiede_soglia(origine):
            completamento = corso.setdefault("completion", {"courseRules": [{"type": "allSlides"}], "logicOperator": "all"})
            if not any(r.get("type") == "scoreAtLeast" for r in completamento["courseRules"]):
                soglia = corso.get("scoring", {}).get("passingScore", 80.0)
                completamento["courseRules"].append({"type": "scoreAtLeast", "minimum": soglia})
                esito["avviso"] = " ".join(filter(None, [esito.get("avviso"), f"Torna il punteggio minimo: come in Rise, il corso si completa solo raggiungendo almeno il {soglia:g}%."]))
        return esito

    date = set()
    try:
        while True:
            try:
                return prova()
            except Rifiuto as e:
                scelte = e.dettagli.get("scelte", [])
                if "rimuovi" in scelte and op.get("comandi") == "rimuovi" and "rimuovi" not in date:
                    togli_comandi(corso, e.tolti)
                    date.add("rimuovi")
                elif "destinazione" in scelte and op.get("destinazione") and "destinazione" not in date:
                    if not ridirigi(corso, e.tolti, op["destinazione"]):
                        raise Rifiuto("La destinazione scelta non è valida: scegli una pagina che resta nel corso.", e.dettagli["riferimenti"], e.tolti)
                    date.add("destinazione")
                elif "destinazione" in scelte and not op.get("destinazione"):
                    corso.clear()
                    corso.update(copy.deepcopy(prima))
                    raise con_destinazioni(e, corso, op, media)
                else:
                    raise
    except BaseException:
        corso.clear()
        corso.update(prima)
        raise


def con_destinazioni(rifiuto, corso, op, media):
    """Il rifiuto propone solo le pagine con cui l'operazione riesce davvero (`destinazioni`); se non ce n'è nessuna,
    dice perché e non fa scegliere. shortcut: una prova intera per pagina; se i corsi arrivano a centinaia di pagine,
    provare solo finché serve."""
    buone, motivo = [], None
    for s in pagine_lezioni(corso):
        if s["id"] in rifiuto.tolti:
            continue
        try:
            applica(copy.deepcopy(corso), {**op, "destinazione": s["id"]}, media)
        except Rifiuto as e:
            if e.dettagli.get("scelte", [])[:1] != ["rimuovi"]:  # restano solo i comandi: la destinazione va bene
                motivo = e
                continue
        buone.append(s["id"])
    if buone:
        rifiuto.dettagli["destinazioni"] = buone
        return rifiuto
    perche = str(motivo) if motivo else "Non resta nessuna pagina dove portare i collegamenti."
    nuovo = Rifiuto(f"Nessuna pagina del corso va bene come nuova destinazione, e non ho cambiato niente. {perche}",
                    [*rifiuto.dettagli["riferimenti"], *(motivo.dettagli.get("riferimenti", []) if motivo else [])])
    nuovo.dettagli["scelte"] = ["annulla"]
    return nuovo


def _applica(corso, op, media):
    nome = op.get("op")
    gated = bloccato(corso)
    f = Fabbrica(op.get("seme", "000000"), corso)
    prima = {s["id"]: (media_di(s), interazioni(corso, s), set(esplorabili(corso, s))) for sc in corso["scenes"] for s in sc["slides"]}
    prime = {sc["id"]: sc["slides"][0]["id"] for sc in corso["scenes"] if not presentazione(sc)}
    esito = {}

    if nome == "inserisci":
        tipo, dopo = op.get("tipo"), op.get("dopo") or ""
        sc, n, _ = trova_pagina(corso, op.get("pagina"))
        s = sc["slides"][n]
        i = 0
        if dopo == s["id"]:  # «dopo questa pagina»
            i = len(radice(s)[0]) if componibile(s) else 1
        elif dopo:
            i = (next((k + 1 for k, b in enumerate(radice(s)[0]) if b["id"] == dopo), None) if componibile(s) else 1)
            if i is None:
                raise Rifiuto("Il blocco di riferimento non c'è più: ricarica il corso.")
        if tipo in TIPI_PAGINA:
            if tipo == "flashcard":
                import estensioni  # qui: estensioni importa questo modulo
                nuova = estensioni.flashcard(f, "Flashcard", [(f.tr(f"Fronte {i}", f"Front {i}"), f.tr(f"Retro {i}", f"Back {i}")) for i in (1, 2)])
            else:
                nuova = f.quiz(gated) if tipo == "quiz" else f.pagina() if tipo == "pagina" else f.schede(f.tr("Fisarmonica" if tipo == "fisarmonica" else "Schede", "Accordion" if tipo == "fisarmonica" else "Tabs"))
            # una pagina vuota (lezione nuova) non resta bianca nel corso: ne prende il posto, con lo stesso id
            vuota = tipo != "pagina" and componibile(s) and not radice(s)[0]
            if vuota:
                nuova["id"] = s["id"]
            if tipo == "quiz" and gated:
                f.blocca(nuova, [[{"type": "quizPass"}]], f.tr("domanda superata", "question passed"))
            k = n if vuota or (i == 0 and not (componibile(s) and not radice(s)[0])) else n + 1
            if vuota:
                sc["slides"][n] = nuova
            else:
                sc["slides"].insert(k, nuova)
            seguito = None
            if componibile(s) and dopo and i < len(radice(s)[0]):
                seguito = dividi(f, sc, n, i, k)  # ciò che stava dopo il punto scelto resta dopo la pagina nuova
            esito = {"nuovo": nuova["id"], "avviso": {"quiz": "Domanda aggiunta come pagina nuova, con 10 punti. La prima risposta è segnata come corretta: cambiala se serve.",
                                                      "schede": "Aggiunta una pagina nuova con un pulsante per voce.",
                                                      "fisarmonica": "Nel corso importato la fisarmonica è una pagina nuova con un pulsante per voce.",
                                                      "flashcard": "Aggiunta una pagina di carte: ogni carta si gira con un clic.",
                                                      "pagina": "Aggiunta una pagina vuota."}[tipo]}
            if seguito:
                esito["avviso"] += f" Ciò che stava sotto è ora nella pagina «{seguito}», dopo quella nuova."
        else:
            if tipo not in TIPI_BLOCCO:
                raise Rifiuto("Tipo di blocco non previsto qui.")
            src = op.get("src")
            if tipo in ("immagine", "video", "immagine-testo"):
                estensioni = ("mp4", "m4v", "webm", "ogv", "mov") if tipo == "video" else ("png", "jpg", "jpeg", "gif", "webp", "svg")
                if src not in media or src.rsplit(".", 1)[-1] not in estensioni:
                    raise Rifiuto("Manca il file del blocco.")
            b = f.blocco(tipo, src)
            esito = {"nuovo": b["id"], "avviso": inserisci_blocco(f, sc, n, i, b)}

    elif nome == "sposta":
        su = op.get("verso") == "su"
        sc, n, i = trova_pagina(corso, op.get("id"))
        slides, s = sc["slides"], sc["slides"][n]
        m = n - 1 if su else n + 1
        lista = radice(s)[0] if i is not None else None
        if i is not None and 0 <= (j := i - 1 if su else i + 1) < len(lista):
            a, b = sorted((i, j))
            primo, secondo = lista[a], lista[b]
            if not radice(s)[1]:  # posizionata: si scambiano le altezze, lo spazio fra i due resta
                y, spazio = primo["position"]["y"], secondo["position"]["y"] - fondo(primo)
                secondo["position"]["y"] = y
                primo["position"]["y"] = y + secondo["size"]["height"] + spazio
            lista[a], lista[b] = secondo, primo
        else:
            if not 0 <= m < len(slides):
                raise Rifiuto("È già in cima alla lezione." if su else "È già in fondo alla lezione.")
            vicina = slides[m]
            solo = i is not None and len(lista) == 1
            intatta = copy.deepcopy(s.get("blocks"))
            b = None if i is None else togli(s, i)
            if b is not None and componibile(vicina) and mettici(vicina, b, len(radice(vicina)[0]) if su else 0):
                esito["avviso"] = "Spostato nella pagina " + ("precedente." if su else "successiva.")
                if solo:
                    elimina_pagina(corso, sc, n)
            else:
                if i is None or solo:  # la pagina intera cambia posto con la vicina
                    if i is not None:
                        s["blocks"] = intatta
                    slides[n], slides[m] = vicina, s
                else:
                    nuova = f.pagina(nome=nome_seguito(f, vicina, f.tr("inizio", "start") if su else f.tr("segue", "continued")))
                    slides.insert(m if su else m + 1, nuova)
                    mettici(nuova, b, 0)
                    esito["avviso"] = "Spostato in una pagina nuova " + ("prima" if su else "dopo") + " della pagina vicina."
        esito["nuovo"] = op.get("id")

    elif nome == "duplica":
        sc, n, i = trova_pagina(corso, op.get("id"))
        if i is None:
            copia = copia_con_id_nuovi(f, sc["slides"][n])
            sc["slides"].insert(n + 1, copia)
            esito = {"nuovo": copia["id"]}
        else:
            s, originale = sc["slides"][n], radice(sc["slides"][n])[0][i]
            dentro, fermi = tutti_id(originale), resta_li(corso, s)  # gli sblocchi del blocco nuovo li fa `sistema_blocchi`
            suoi = [t for t in s.get("triggers", []) if {t["event"].get(k) for k in ("targetId", "objectId", "sourceId")} & dentro and t not in fermi]
            copie = copia_con_id_nuovi(f, {"blocco": originale, "triggers": suoi})
            copia = copie["blocco"]
            s.setdefault("triggers", []).extend(copie["triggers"])
            esito = {"nuovo": copia["id"], "avviso": inserisci_blocco(f, sc, n, i + 1, copia, restringi=False)}

    elif nome == "elimina":
        sc, n, i = trova_pagina(corso, op.get("id"))
        if i is None or (len(radice(sc["slides"][n])[0]) == 1 and len(sc["slides"]) > 1):
            elimina_pagina(corso, sc, n)
        else:
            togli_riferimenti(corso, togli(sc["slides"][n], i))

    elif nome in ("voce-aggiungi", "voce-elimina"):
        sc, n, _ = trova_pagina(corso, op.get("pagina"))
        s = sc["slides"][n]
        livelli = s.get("layers") or []
        rr = righe(s) if livelli else []
        if not livelli or any(sum(len(r["children"]) for r in liste) != len(livelli) for liste in rr):
            raise Rifiuto("Le voci di questa interazione si aggiungono e tolgono in Studio.")
        if nome == "voce-aggiungi":
            if len(livelli) >= 12:
                raise Rifiuto("Al massimo 12 voci.")
            etichetta = f"{f.tr('Voce', 'Item')} {len(livelli) + 1}"
        if nome == "voce-aggiungi" and e_fisarmonica(s):
            esito = {"nuovo": fisarmonica_aggiungi(f, s, etichetta)["id"]}
        elif nome == "voce-aggiungi":
            colonna = livelli[-1]["blocks"][0]["children"]
            k = next(k for k, b in enumerate(colonna) if (b.get("a11y") or {}).get("role") == "tablist")
            nuovo_livello = {**livelli[-1], "id": f.id("layer"), "name": etichetta, "visible": False,
                             "blocks": [{**livelli[-1]["blocks"][0], "id": f.id("container"),
                                         "children": [*copia_con_id_nuovi(f, colonna[:k + 1]), f.testo("<p></p>", LINE_H + GAP)]}]}
            livelli.append(nuovo_livello)
            rr = [liste[0] for liste in righe(s)]
            # l'aspetto si copia dai pulsanti che ci sono (importatore o Studio): quelli delle altre voci non si ridipingono
            chiusa = copy.deepcopy(rr[0]["children"][0])
            aperta = copy.deepcopy(next(b for b in rr[1]["children"] if b["a11y"].get("selected")))
            for riga in rr:
                b = copia_con_id_nuovi(f, riga["children"][0])
                aspetto(b, chiusa)
                b["label"] = {f.lingua: etichetta}
                f.segna(b, etichetta, False)
                riga["children"].append(b)
            for b in rr[-1]["children"]:  # il livello nuovo è la copia dell'ultimo: lì si chiude la sua scheda e si apre la nuova
                if b["a11y"].get("selected"):
                    aspetto(b, chiusa)
                    f.segna(b, b["a11y"]["ariaLabel"], False)
            aspetto(rr[-1]["children"][-1], aperta)
            f.segna(rr[-1]["children"][-1], etichetta, True)
            disponi(s)
            esito = {"nuovo": nuovo_livello["id"]}
        else:
            k = next((k for k, x in enumerate(livelli) if x["id"] == op.get("voce")), None)
            if k is None or len(livelli) < 2:
                raise Rifiuto("Serve almeno una voce.")
            tutte, dovi = righe(s), [s, *livelli]
            tolti = [livelli.pop(k)]
            for n_dove, (liste, dove) in enumerate(zip(tutte, dovi)):
                if n_dove == k + 1:  # il livello della voce se ne va intero
                    continue
                posti = [(r, j) for r in liste for j in range(len(r["children"]))]
                r, j = posti[k]
                tolti.append(r["children"].pop(j))
                if not r["children"]:  # nella fisarmonica la riga sotto il contenuto può restare vuota
                    lista_con_righe(dove)[0].remove(r)
            livelli[0]["visible"] = True
        f.collega_voci(s)
        if nome == "voce-elimina":
            togli_riferimenti(corso, tolti)

    elif nome in ("risposta-aggiungi", "risposta-elimina"):
        sc, n, _ = trova_pagina(corso, op.get("pagina"))
        s = sc["slides"][n]
        q = s.get("question") or {}
        if q.get("type") != "multiple-choice":
            raise Rifiuto("Le risposte di questa domanda si modificano in Studio.")
        scelte, caselle = q["choices"], (q.get("placement") or {}).get("choices")
        invia = next((b for b in s.get("blocks", []) if (b.get("action") or {}).get("type") == "submit"), None)
        if nome == "risposta-aggiungi":
            if len(scelte) >= 10:
                raise Rifiuto("Al massimo 10 risposte.")
            if caselle:
                ultima = caselle[-1]
                y = ultima["position"]["y"] + ultima["size"]["height"] + 12
                passo = 48.0 + 12
                if (fondo(invia) if invia else y - 12) + passo > BODY_END:
                    raise Rifiuto("In questa pagina non c'è posto per un'altra risposta.")
                caselle.append({"position": {"x": ultima["position"]["x"], "y": y}, "size": {"width": ultima["size"]["width"], "height": 48.0}})
                if invia:
                    invia["position"]["y"] += passo
            da = next((c for c in scelte if c["id"] == op.get("da")), {})  # «duplica»: stesso testo e commento
            scelte.append({**copy.deepcopy(da), "id": f.id("opt"), "text": copy.deepcopy(da.get("text") or {f.lingua: ""}), "correct": False})
            esito = {"nuovo": scelte[-1]["id"]}
        else:
            k = next((k for k, c in enumerate(scelte) if c["id"] == op.get("scelta")), None)
            if k is None or len(scelte) < 3:
                raise Rifiuto("Servono almeno due risposte.")
            if scelte[k].get("correct") and sum(bool(c.get("correct")) for c in scelte) == 1:
                raise Rifiuto("È la risposta corretta: prima segna corretta un'altra.")
            tolta = scelte.pop(k)
            if caselle and k < len(caselle):
                casella = caselle.pop(k)
                passo = casella["size"]["height"] + 12
                for c in caselle[k:]:
                    c["position"]["y"] -= passo
                if invia:
                    invia["position"]["y"] -= passo
            togli_riferimenti(corso, tolta)
    elif nome == "pulsante-destinazione":
        s, b = next(((s, b) for s, b in pulsanti(corso) if b["id"] == op.get("id")), (None, None))
        if s is None or not salto(corso, s, b):
            raise Rifiuto("Questo pulsante non porta a una pagina, o ha regole più complesse: cambialo in Studio.")
        meta = op.get("destinazione")
        if meta not in {x["id"] for x in pagine_lezioni(corso)}:
            raise Rifiuto("Scegli una pagina del corso.")
        var = porta_pulsante(f, corso, s, b, meta)
        esito = {"nuovo": b["id"]}
        if var:
            blocco = blocco_di(corso, s)
            esito["avviso"] = ("Il pulsante si apre quando questa pagina è completata." if blocco and blocco[0] == var
                               else "Il corso non lascia saltare avanti: il pulsante porta lì solo quando quella pagina è già stata raggiunta.")
    elif nome in ALTRE:
        esito = ALTRE[nome](f, corso, op, media)
    else:
        raise Rifiuto("Operazione non prevista.")

    porta_trigger(corso)
    riaggancia(corso, {prime[sc["id"]]: sc["slides"][0]["id"] for sc in corso["scenes"] if sc["id"] in prime})
    sistema_blocchi(f, prima, gated)
    return esito


def stima(contenuto):
    """L'altezza che serve a un testo, come fa l'importatore: righe da 95 caratteri di 33 px."""
    pezzi = [html.unescape(re.sub(r"<[^>]+>", "", p)) for p in re.split(r"</p>|</li>|<br>", contenuto)]
    return sum(max(1, math.ceil(len(p) / CHARS_PER_LINE)) for p in pezzi if p) * LINE_H + GAP


def assesta(corso, blocco_id, prima, dopo):
    """Un testo più lungo in una pagina posizionata spinge in giù ciò che sta sotto. True se la pagina trabocca."""
    delta = stima(dopo) - stima(prima)
    if delta <= 0:
        return False
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            if not componibile(s):
                continue
            lista, flusso = radice(s)
            for i, unita in enumerate(lista):
                if any(d.get("id") == blocco_id for d in giro(unita)):
                    unita["size"]["height"] += delta
                    if flusso:
                        fai_scorrere(s)
                        return False
                    for x in lista[i + 1:]:
                        x["position"]["y"] += delta
                    return max(fondo(x) for x in lista) > STAGE_H
    return False
