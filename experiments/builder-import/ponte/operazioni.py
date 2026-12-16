"""Operazioni sulla struttura di un corso importato: inserisci, sposta, duplica, elimina; voci e risposte.

Le forme sono quelle dell'importatore (crates/scorm/src/model.rs e rise.rs), così player ed export le conoscono già.
Gli id nuovi vengono dal `seme` mandato dal builder: riapplicare le stesse operazioni dà lo stesso corso,
quindi l'anteprima e il salvataggio coincidono.
"""
import copy, hashlib, html, json, math, re, uuid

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


class Rifiuto(Exception):
    """L'operazione non si può fare: il corso non va cambiato."""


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


def tutti_id(v):
    return {d["id"] for d in giro(v) if isinstance(d.get("id"), str)}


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

    def blocca(self, slide, eventi, cosa):
        var = self.id("var")
        nome = f"Slide {cosa} ({self.tr('aggiunta nel builder', 'added in the builder')})"
        self.corso.setdefault("variables", []).append({"id": var, "name": f"{nome} {var[-6:]}", "type": "boolean", "defaultValue": False})
        slide.setdefault("triggers", []).append({
            "id": self.id("trigger"), "name": self.tr("Blocca Avanti finché non è completata", "Lock Next until done"), "event": {"type": "slideStart"},
            "conditions": [{"variableId": var, "operator": "==", "value": False}], "actions": [{"type": "lockNavigation", "direction": "next"}]})
        for e in eventi:
            self.sblocca(slide, var, e)
        applica_blocchi(self.corso, slide)

    def sblocca(self, slide, var, evento):
        slide["triggers"].append({"id": self.id("trigger"), "name": self.tr("Sblocca Avanti", "Unlock Next"), "event": evento,
                                  "actions": [{"type": "unlockNavigation", "direction": "next"}, {"type": "setVariable", "variableId": var, "value": True}]})


def genere_blocco(slide, t):
    """Se `t` è un blocco di Avanti dell'importatore (o del builder): che cosa aspetta («quiz», «video», «audio»)."""
    if not any(a.get("type") == "lockNavigation" for a in t.get("actions", [])):
        return None
    eventi = [u["event"] for u in slide.get("triggers", []) if any(a.get("type") == "unlockNavigation" for a in u.get("actions", []))]
    if any(e.get("type") == "quizPass" for e in eventi):
        return "quiz"
    visti = {e.get("objectId") for e in eventi if e.get("type") == "mediaComplete"}
    if not visti:
        return None  # un blocco messo per altro, in Studio: non si tocca
    return "video" if any(d.get("type") == "video" and d.get("id") in visti for d in giro(slide)) else "audio"


def applica_blocchi(corso, slide):
    """I blocchi di Avanti seguono le proprietà del corso: spenti (`enabled: false`), non tolti, così tornano uguali.
    Navigazione libera li spegne tutti; quelli dei video valgono solo con la protezione «sempre» (su telefono ci
    pensa la protezione del player)."""
    nav = corso.get("navigation") or {}
    for t in slide.get("triggers", []):
        genere = genere_blocco(slide, t)
        if genere:
            acceso = nav.get("mode") != "free" and (genere != "video" or nav.get("videoGuard") == "always")
            if acceso != t.get("enabled", True):
                t["enabled"] = acceso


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
    """I trigger di un blocco (clic, cambio di stato: le carte che si girano) lo seguono quando cambia pagina.
    Quelli di fine video hanno `objectId` e li rifà `sistema_blocco`."""
    dove = {i: s for sc in corso["scenes"] for s in sc["slides"] for i in tutti_id(s.get("blocks", []))}
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            for t in list(s.get("triggers", [])):
                nuova = dove.get(t["event"].get("targetId"))
                if nuova is not None and nuova is not s:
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


def sistema_blocco(f, slide, gated):
    """Dopo che i video di una pagina sono cambiati: nessuna pagina resta chiusa per sempre, i video nuovi contano."""
    media = media_di(slide)
    vecchie = set(stringhe(slide.get("triggers", [])))
    triggers = [t for t in slide.get("triggers", []) if t["event"].get("type") != "mediaComplete" or t["event"].get("objectId") in media]
    slide["triggers"] = triggers
    chiusura = next((t for t in triggers if any(a.get("type") == "lockNavigation" for a in t["actions"])), None)
    var = next((c.get("variableId") for c in (chiusura or {}).get("conditions", [])), None)
    if media and gated:
        nuovi = [{"type": "mediaComplete", "objectId": m} for m in sorted(media - {t["event"].get("objectId") for t in triggers})]
        if chiusura is None:
            f.blocca(slide, nuovi, f.tr("video guardato", "video watched"))
            if any(d.get("type") == "video" and d.get("id") in media for d in giro(slide)):
                f.corso.setdefault("navigation", {})["videoGuard"] = "always"
        elif var:
            for e in nuovi:
                f.sblocca(slide, var, e)
    elif not media and chiusura is not None and not any(a.get("type") == "unlockNavigation" for t in triggers for a in t["actions"]):
        slide["triggers"] = [t for t in triggers if t is not chiusura]
    scarta_variabili(f.corso, {s for s in vecchie if s.startswith("var-")})


def togli_riferimenti(corso, tolti):
    """Dopo aver rimosso `tolti` (un sottoalbero): via i trigger che li riguardavano e rifiuto se resta un altro uso."""
    ids = tutti_id(tolti)
    candidate = {s for s in stringhe(tolti) if s.startswith("var-")}
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            if "triggers" not in s:
                continue
            tenuti = []
            for t in s["triggers"]:
                if {t["event"].get("targetId"), t["event"].get("objectId")} & ids:
                    candidate.update(x for x in stringhe(t) if x.startswith("var-"))
                    continue
                azioni = [a for a in t["actions"] if not (ids & set(stringhe(a)))]
                if azioni:
                    tenuti.append({**t, "actions": azioni} if len(azioni) != len(t["actions"]) else t)
                else:
                    candidate.update(x for x in stringhe(t) if x.startswith("var-"))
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
    """Una copia di `v` (blocco o pagina) con id nuovi ovunque, riferimenti interni compresi."""
    mappa = {}
    for vecchio in sorted(tutti_id(v)):
        m = re.match(r"([a-z]+)-", vecchio)
        mappa[vecchio] = f.id(m[1] if m else "")
    variabili = [x for x in f.corso.get("variables", []) if x["id"] in set(stringhe(v))]
    for x in variabili:
        mappa[x["id"]] = f.id("var")
    rifai = lambda o: mappa.get(o, o) if isinstance(o, str) else {k: rifai(x) for k, x in o.items()} if isinstance(o, dict) else [rifai(x) for x in o] if isinstance(o, list) else o
    for x in variabili:
        f.corso["variables"].append({**x, "id": mappa[x["id"]], "name": f"{x.get('name', 'var')} {mappa[x['id']][-6:]}"[:255]})
    return rifai(copy.deepcopy(v))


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


def applica(corso, op, media):
    """Applica l'operazione a `corso` (che cambia). Restituisce {"nuovo": id, "avviso": testo}; solleva Rifiuto."""
    nome = op.get("op")
    gated = bloccato(corso)
    f = Fabbrica(op.get("seme", "000000"), corso)
    prima = {s["id"]: media_di(s) for sc in corso["scenes"] for s in sc["slides"]}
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
                f.blocca(nuova, [{"type": "quizPass"}], f.tr("domanda superata", "question passed"))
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
            suoi = [t for t in s.get("triggers", []) if t["event"].get("targetId") in tutti_id(originale)]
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
        if (corso.get("scoring") or {}).get("mode") == "graded" and not corso.get("questionPools") and not any(s["type"] == "quiz" for x in corso["scenes"] for s in x["slides"]):
            esito["avviso"] = "Non restano domande: il corso non avrà più un punteggio, solo il completamento."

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
    elif nome in ALTRE:
        esito = ALTRE[nome](f, corso, op, media)
    else:
        raise Rifiuto("Operazione non prevista.")

    porta_trigger(corso)
    riaggancia(corso, {prime[sc["id"]]: sc["slides"][0]["id"] for sc in corso["scenes"] if sc["id"] in prime})
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            if s["type"] == "content" and media_di(s) != prima.get(s["id"], set()):
                sistema_blocco(f, s, gated)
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
