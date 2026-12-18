"""Le altre operazioni di `operazioni.applica`: proprietà (corso, pagina, blocco, domanda), tema, lezioni,
modelli, spostamenti di blocchi, voci e risposte, «trasforma in».

Ci sono solo proprietà che lo schema ha e che il player applica (PARITA.md dice dove). Tutti i valori sono stringhe.
"""
import copy, html, json, math, re

import operazioni as o
from operazioni import BODY_END, CONTENT_W, GAP, MARGIN, STAGE_H, STAGE_W, TITLE_Y, Rifiuto, giro, radice

LINGUE = {}  # le riempie ponte.py
ICONE = ("", "download", "document", "external-link", "play", "info", "chevron-right")
CARATTERI = ("Arial", "Georgia", "Verdana", "system-ui")  # oltre ai caratteri che il corso si porta dietro
AZIONI_PULSANTE = ("submit", "openUrl", "nextSlide", "goToSlide")  # non le linguette delle voci né le carte
DIMENSIONI = {"piccola": 360.0, "media": 640.0, "grande": 960.0}
VARIANTI = {"info": "primary", "suggerimento": "success", "attenzione": "warning", "importante": "error"}


def scelta(v, ammessi):
    if v not in ammessi:
        raise Rifiuto("Valore non ammesso.")
    return v


def intero(v, da, a):
    if not re.fullmatch(r"\d{1,5}", v or "") or not da <= int(v) <= a:
        raise Rifiuto(f"Scrivi un numero intero da {da} a {a}.")
    return int(v)


def colore(v):
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", v or ""):
        raise Rifiuto("Colore non valido.")
    return v.lower()


def testo_breve(v, massimo=255):
    if not v.strip() or len(v) > massimo:
        raise Rifiuto("Il testo non può essere vuoto né troppo lungo.")
    return v


def quiz_slides(corso):
    return [s for sc in corso["scenes"] for s in sc["slides"] if s.get("type") == "quiz"]


def chiusa_da_domanda(s):
    """La pagina si sblocca solo con la risposta giusta: con i tentativi limitati chi sbaglia resta fermo per sempre.
    Se la apre anche quella sbagliata, basta rispondere."""
    triggers = s.get("triggers", [])
    return (any(t["event"].get("type") == "quizPass" for t in triggers)
            and not any(t["event"].get("type") == "quizFail" and any(a.get("type") == "unlockNavigation" for a in t["actions"]) for t in triggers))


def aspetta_video(s):
    """La pagina ha un blocco di Avanti che aspetta un video, da solo o insieme a carte, schede o domande."""
    attesi = {t["event"].get("objectId") for t in s.get("triggers", [])
              if t["event"].get("type") == "mediaComplete" and any(a.get("type") == "unlockNavigation" for a in t["actions"])}
    return (any(o.genere_blocco(s, t) for t in s.get("triggers", []))
            and any(d.get("type") == "video" and d.get("id") in attesi for d in giro(s)))


def tentativi(corso, slides, v):
    n = intero(v, 0, 10)
    if n and any(chiusa_da_domanda(s) for s in slides):
        raise Rifiuto("Questo corso non fa andare avanti finché la risposta non è giusta: i tentativi devono restare illimitati (0).")
    for s in slides:
        s["question"]["maxAttempts"] = n
    return n


def rinomina_lingua(v, da, a):
    """Le scritte del corso passano dalla chiave `da` alla chiave `a` (i sottotitoli restano: sono lingue di tracce)."""
    if isinstance(v, list):
        for x in v:
            rinomina_lingua(x, da, a)
    elif isinstance(v, dict):
        if da in v and all(isinstance(x, str) for x in v.values()) and all(re.fullmatch(r"[a-z]{2}(-[A-Za-z]+)?", k) for k in v):
            v[a] = v.pop(da)
            return
        for k, x in v.items():
            if k not in ("captions", "voiceover"):
                rinomina_lingua(x, da, a)


def blocchi_di_avanti(corso):
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            o.applica_blocchi(corso, s)


def del_corso(f, corso, nome, v):
    nav = corso.setdefault("navigation", {})
    punteggio = corso.setdefault("scoring", {})
    if nome == "titolo":
        corso["metadata"].setdefault("title", {})[f.lingua] = testo_breve(v)
    elif nome == "lingua":
        scelta(v, LINGUE)
        if v != f.lingua:
            rinomina_lingua(corso, f.lingua, v)
            corso["metadata"]["language"] = v
            if corso["metadata"].get("supportedLocales"):
                corso["metadata"]["supportedLocales"] = list(dict.fromkeys(v if x == f.lingua else x for x in corso["metadata"]["supportedLocales"]))
    elif nome == "navigazione":
        scelta(v, ("free", "linear", "locked"))
        video_tenuti = any(aspetta_video(s) for sc in corso["scenes"] for s in sc["slides"])
        era = nav.get("mode")
        nav["mode"], nav["allowSkip"] = v, v == "free"
        avviso = None
        if video_tenuti:  # la protezione del player terrebbe fermi i video anche in navigazione libera
            if v == "free" and nav.get("videoGuard", "off") != "off":
                nav["videoGuard"] = "off"
                avviso = "Navigazione libera: si va avanti senza aspettare video e domande. Ho spento anche la protezione dei video."
            elif era == "free" and v != "free" and nav.get("videoGuard", "off") == "off":
                nav["videoGuard"] = "always"
                avviso = "Tornano le attese su video e domande, con la protezione dei video «Sempre»."
        blocchi_di_avanti(corso)
        return avviso
    elif nome in ("indietro", "indice"):
        nav["allowBack" if nome == "indietro" else "showMenu"] = scelta(v, ("si", "no")) == "si"
    elif nome == "video":
        nav["videoGuard"] = scelta(v, ("off", "mobile", "always"))
        blocchi_di_avanti(corso)
    elif nome == "punteggio":
        # la soglia sta anche nella regola «punteggio almeno» e nella pagina del punteggio (rise.rs): cambiano insieme,
        # tranne dove Studio ne ha messa una diversa
        era, soglia = punteggio.get("passingScore"), float(intero(v, 0, 100))
        punteggio["passingScore"] = soglia
        for r in (corso.get("completion") or {}).get("courseRules", []):
            if r.get("type") == "scoreAtLeast" and r.get("minimum") == era:
                r["minimum"] = soglia
        for s in (s for sc in corso["scenes"] for s in sc["slides"]):
            if s.get("type") == "results" and s.get("passingScore") == era:
                s["passingScore"] = soglia
    elif nome == "tentativi":
        punteggio["maxAttempts"] = tentativi(corso, quiz_slides(corso), v)
    elif nome == "completamento":
        tipo, _, n = v.partition(":")
        regola = {"type": "allSlides"} if scelta(tipo, ("pagine", "viste")) == "pagine" else {"type": "percentViewed", "minimum": float(intero(n, 1, 100))}
        superare = [r for r in (corso.get("completion") or {}).get("courseRules", []) if r.get("type") == "scoreAtLeast"]
        corso["completion"] = {"courseRules": [regola, *superare], "logicOperator": "all"}
    else:
        raise Rifiuto("Proprietà non prevista.")


def della_pagina(f, corso, s, nome, v):
    if nome == "menu":
        s["showInMenu"] = scelta(v, ("si", "no")) == "si"
    elif nome == "sfondo":
        if s.get("backgroundStack"):
            raise Rifiuto("Lo sfondo di questa pagina è composto: si cambia in Studio.")
        if v:
            s["background"] = {**(s.get("background") or {}), "color": colore(v)}
        else:
            s.pop("background", None)
    elif nome == "aperta" and s.get("layers"):
        s["layers"][0]["visible"] = scelta(v, ("si", "no")) == "si"
    elif s.get("type") == "quiz" and nome == "punti":
        s["question"]["points"] = float(intero(v, 0, 100))
    elif s.get("type") == "quiz" and nome == "tentativi":
        tentativi(corso, [s], v)
    elif s.get("type") == "quiz" and nome in ("giusto", "sbagliato"):
        q, chiave = s["question"], "correct" if nome == "giusto" else "incorrect"
        commenti = q.get("feedback") or {}
        if v.strip():
            commenti[chiave] = {**(commenti.get(chiave) or {}), f.lingua: testo_breve(v, 2000)}
        else:
            commenti.pop(chiave, None)
        if commenti:
            q["feedback"] = commenti
        else:
            q.pop("feedback", None)
    else:
        raise Rifiuto("Proprietà non prevista.")


def posto_del_blocco(corso, oid):
    """(pagina, blocco, lista, indice, a flusso) di un blocco in cima a una pagina; None se sta più dentro."""
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            if o.componibile(s):
                lista, flusso = radice(s)
                for i, b in enumerate(lista):
                    if b["id"] == oid:
                        return s, b, lista, i, flusso
    return None


def oggetto(corso, oid):
    trovati = [d for d in giro(corso["scenes"]) if d.get("id") == oid and "position" in d and "type" in d]
    if len(trovati) != 1:
        raise Rifiuto("Il blocco non c'è più: ricarica il corso.")
    return trovati[0]


def sposta_in_basso(lista, i, delta, flusso):
    if not flusso and delta:
        for x in lista[i + 1:]:
            x["position"]["y"] += delta


def ridimensiona(corso, oid, larghezza):
    posto = posto_del_blocco(corso, oid)
    if posto is None:
        raise Rifiuto("La dimensione di questo blocco si cambia in Studio.")
    _, b, lista, i, flusso = posto
    w0, h0 = b["size"]["width"], b["size"]["height"]
    occupato = TITLE_Y + sum(x["size"]["height"] + GAP for x in lista) if flusso else max(o.fondo(x) for x in lista)
    massimo = larghezza * h0 / w0 if flusso else max(h0 + BODY_END - occupato, h0)  # a flusso la pagina scorre
    w, h = larghezza, round(larghezza * h0 / w0)
    avviso = None
    if h > massimo:
        w, h = round(larghezza * massimo / h), math.floor(massimo)
        avviso = "Nella pagina non c'è posto per la dimensione piena: l'ho ingrandito fin dove ci sta."
    centro = b["position"]["x"] + w0 / 2
    b["size"] = {"width": w, "height": h}
    b["position"]["x"] = min(max(centro - w / 2, 0), STAGE_W - w)
    for k in ("width", "height", "maxWidth", "maxHeight", "minWidth", "minHeight"):
        (b.get("flow") or {}).pop(k, None)
    sposta_in_basso(lista, i, h - h0, flusso)
    o.fai_scorrere(posto[0])
    return avviso


def mescola(c, con_bianco=0.9):
    return "#" + "".join(f"{round(int(c[i:i + 2], 16) * (1 - con_bianco) + 255 * con_bianco):02x}" for i in (1, 3, 5))


def stile_pulsante(f, b, v):
    primario = f.colori.get("primary", "#285f9f")
    pieno = scelta(v, ("pieno", "contorno")) == "pieno"
    b["fill"] = primario if pieno else "#ffffff"
    b.setdefault("style", {})["color"] = "#ffffff" if pieno else primario
    if pieno:
        b.pop("border", None)
    else:
        b["border"] = {"width": 2.0, "color": primario, "style": "solid", "radius": (b.get("border") or {}).get("radius", 6.0)}


def pulsante_vero(b):
    return b.get("type") == "button" and (b.get("action") or {}).get("type") in AZIONI_PULSANTE


def del_blocco(f, corso, b, nome, v):
    tipo = b.get("type")
    if nome == "livello" and tipo == "text":
        b.setdefault("style", {}).update(fontSize={"1": 48.0, "2": 40.0, "3": 32.0}[scelta(v, ("1", "2", "3"))], fontWeight="700",
                                         fontFamily="var(--pd-font-heading)")
    elif nome == "allinea" and tipo in ("image", "video"):
        a = scelta(v, ("sinistra", "centro", "destra"))
        b["position"]["x"] = {"sinistra": MARGIN, "centro": (STAGE_W - b["size"]["width"]) / 2, "destra": STAGE_W - MARGIN - b["size"]["width"]}[a]
        b.setdefault("flow", {})["alignSelf"] = {"sinistra": "start", "centro": "center", "destra": "end"}[a]
    elif nome == "dimensione" and tipo in ("image", "video"):
        return ridimensiona(corso, b["id"], DIMENSIONI[scelta(v, DIMENSIONI)])
    elif nome == "ritaglio" and tipo == "image":
        b["fit"] = scelta(v, ("contain", "cover"))
    elif nome == "posizione" and tipo == "container" and b.get("layout") == "row":
        figli = b["children"]
        immagine = next((i for i, x in enumerate(figli) if x["type"] == "image"), None)
        if immagine is None or len(figli) != 2:
            raise Rifiuto("Questo blocco non ha immagine e testo affiancati.")
        if (immagine == 0) != (scelta(v, ("sinistra", "destra")) == "sinistra"):
            figli.reverse()
    elif nome == "variante" and tipo == "container" and b.get("border"):
        ruolo = VARIANTI[scelta(v, VARIANTI)]
        c = f.colori.get(ruolo, "#333333")
        b["border"]["color"] = c
        b["background"] = {"kind": "solid", "color": f.colori.get("surface", "#f0f4f8") if v == "info" else mescola(c)}
    elif nome == "elenco" and tipo == "text":
        nuovo, vecchio = ("ol", "ul") if scelta(v, ("puntato", "numerato")) == "numerato" else ("ul", "ol")
        b["content"] = {k: re.sub(rf"<(/?){vecchio}\b", rf"<\g<1>{nuovo}", x) for k, x in b["content"].items()}
    elif nome == "separatore" and tipo == "shape":
        b["opacity"] = 1.0 if scelta(v, ("linea", "spazio")) == "linea" else 0.0
    elif nome == "stile" and pulsante_vero(b):
        stile_pulsante(f, b, v)
    elif nome == "icona" and pulsante_vero(b):
        if scelta(v, ICONE):
            b["icon"] = v
        else:
            b.pop("icon", None)
    elif nome == "sottotitoli" and tipo == "video":
        if not v:
            b.pop("captions", None)
        elif v.endswith(".vtt") and v in f.media:
            b["captions"] = {**(b.get("captions") or {}), f.lingua: v}
        else:
            raise Rifiuto("Serve un file di sottotitoli .vtt.")
    else:
        raise Rifiuto("Proprietà non prevista per questo blocco.")


def proprieta(f, corso, op, media):
    oid, nome, v = op.get("id"), op.get("nome"), op.get("valore", "")
    f.media = media
    avviso = None
    if oid == "corso":
        avviso = del_corso(f, corso, nome, v)
    else:
        s = next((s for sc in corso["scenes"] for s in sc["slides"] if s["id"] == oid), None)
        if s is not None:
            della_pagina(f, corso, s, nome, v)
        else:
            avviso = del_blocco(f, corso, oggetto(corso, oid), nome, v)
    return {"avviso": avviso}


# --- tema ---

def sostituisci_colore(corso, vecchio, nuovo):
    for d in giro([corso["scenes"], corso.get("slideMasters", [])]):
        for k in ("color", "fill", "value"):  # "value": le tinte dello sfondo composto
            if isinstance(d.get(k), str) and d[k].lower() == vecchio.lower():
                d[k] = nuovo


def famiglie(corso):
    fonti = corso.get("fonts") or {}
    mie = corso.get("theme", {}).get("fonts", {})
    return {x.get("family") for x in (fonti.values() if isinstance(fonti, dict) else fonti)} | {mie.get("heading"), mie.get("body"), *CARATTERI}


def tema(f, corso, op, media):
    nome, v = op.get("nome"), op.get("valore", "")
    t = corso.get("theme")
    if not t:
        raise Rifiuto("Questo corso non ha un tema: si cambia in Studio.")
    colori = t.setdefault("colors", {})
    blocchi = [d for d in giro(corso["scenes"]) if "position" in d and "type" in d]
    if nome in ("primary", "text", "surface", "background"):
        nuovo, vecchio = colore(v), colori.get(nome, "")
        if nome in ("primary", "text", "surface") and vecchio and nuovo != vecchio.lower():
            # I colori sono scritti dentro i blocchi: due ruoli con lo stesso colore poi non si separano più.
            if any(colori.get(k, "").lower() == nuovo for k in ("primary", "text", "surface", "background") if k != nome):
                raise Rifiuto("Quel colore è già usato dal tema per altro: scegline uno un po' diverso.")
            sostituisci_colore(corso, vecchio, nuovo)
            if nome == "primary" and colori.get("accent", "").lower() == vecchio.lower():
                colori["accent"] = nuovo
        colori[nome] = nuovo
    elif nome in ("heading", "body"):
        t.setdefault("fonts", {})[nome] = scelta(v, famiglie(corso))
    elif nome == "angoli":
        r = float(intero(v, 0, 48))
        for b in blocchi:
            if b["type"] == "image":
                b["border"] = {"width": 0.0, "color": "#000000", "style": "solid", **(b.get("border") or {}), "radius": r}
    elif nome == "ombra":
        forza = {"nessuna": 0, "leggera": 1, "marcata": 2}[scelta(v, ("nessuna", "leggera", "marcata"))]
        for b in blocchi:
            if b["type"] == "image":
                if forza:
                    b["shadow"] = {"offsetX": 0.0, "offsetY": 4.0 * forza, "blur": 12.0 * forza, "spread": 0.0, "color": "#00000055"}
                else:
                    b.pop("shadow", None)
    elif nome == "pulsanti":
        for b in blocchi:
            if pulsante_vero(b):
                stile_pulsante(f, b, v)
    else:
        raise Rifiuto("Impostazione del tema non prevista.")
    return {}


# --- lezioni ---

def righe_elenco(corso):
    """(lista, righe) dell'elenco lezioni nella presentazione, come core/importato.js `righeLezioni`."""
    scena = next((sc for sc in corso["scenes"] if o.presentazione(sc)), None)
    if scena is None:
        return None, []
    for d in giro(scena["slides"][0].get("blocks", [])):
        figli = d.get("children") or []
        if len(figli) == 2 and figli[0].get("background"):
            corpo = figli[1].get("children") or []
            break
    else:
        return None, []
    lingua = corso["metadata"]["language"]
    riga = lambda b: b["type"] == "button" or (b["size"]["height"] == 56 and re.fullmatch(r"<p><strong>[^<]*</strong></p>", b.get("content", {}).get(lingua, "")))
    lezioni = [sc for sc in corso["scenes"] if sc is not scena]
    righe = []
    for i, sc in enumerate(lezioni):
        for b in corpo:
            if b in righe or not riga(b):
                continue
            a = b.get("action") or {}
            if (b["type"] == "button" and (a.get("type") == "goToSlide" and a.get("target") == sc["slides"][0]["id"] or i == 0 and a.get("type") == "nextSlide")) \
                    or (b["type"] == "text" and html.unescape(re.sub(r"<[^>]+>", "", b["content"][lingua])) == sc["name"]):
                righe.append(b)
                break
    # Se non si riconosce una riga per lezione, l'elenco non si tocca.
    return (corpo, righe) if len(righe) == len(lezioni) else (None, [])


def riscrivi_elenco(f, lezioni, righe):
    for i, (sc, b) in enumerate(zip(lezioni, righe)):
        if b["type"] == "button":
            b["action"] = {"type": "nextSlide"} if i == 0 else {"type": "goToSlide", "target": sc["slides"][0]["id"]}
            b["label"] = {f.lingua: sc["name"][:200]}
            b["name"] = f"{f.tr('Lezione', 'Lesson')}: {sc['name']}"[:255]
        else:
            b["content"] = {f.lingua: f"<p><strong>{html.escape(sc['name'], quote=False)}</strong></p>"}


def lezione(f, corso, op, media):
    nome = op["op"]
    corpo, righe = righe_elenco(corso)
    scene = corso["scenes"]
    lezioni = [sc for sc in scene if not o.presentazione(sc)]
    k = next((k for k, sc in enumerate(lezioni) if sc["id"] == op.get("id")), None)
    if k is None:
        raise Rifiuto("La lezione non c'è più: ricarica il corso.")
    sc = lezioni[k]
    esito, tolta = {}, None
    if nome in ("lezione-aggiungi", "lezione-duplica"):
        if nome == "lezione-aggiungi":
            nuova = {"id": f.id("scene"), "name": f.tr("Nuova lezione", "New lesson"), "slides": [f.pagina()]}
        else:
            nuova = o.copia_con_id_nuovi(f, sc)
            nuova["name"] = f"{sc['name']} ({f.tr('copia', 'copy')})"[:255]
        scene.insert(scene.index(sc) + 1, nuova)
        lezioni.insert(k + 1, nuova)
        if righe:
            riga = o.copia_con_id_nuovi(f, righe[k])
            corpo.insert(corpo.index(righe[k]) + 1, riga)
            righe.insert(k + 1, riga)
        esito = {"nuovo": nuova["id"]}
    elif nome == "lezione-elimina":
        if len(lezioni) == 1:
            raise Rifiuto("È l'unica lezione: non si può eliminare.")
        o.porta_trigger(corso)
        scene.remove(sc)
        lezioni.pop(k)
        if righe:
            corpo.remove(righe.pop(k))
        tolta = sc
        esito = {"nuovo": lezioni[min(k, len(lezioni) - 1)]["id"]}
    else:
        j = k - 1 if op.get("verso") == "su" else k + 1
        if not 0 <= j < len(lezioni):
            raise Rifiuto("La lezione è già in quella posizione.")
        a, b = scene.index(sc), scene.index(lezioni[j])
        scene[a], scene[b] = scene[b], scene[a]
        lezioni[k], lezioni[j] = lezioni[j], lezioni[k]
        esito = {"nuovo": sc["id"]}
    if righe:
        riscrivi_elenco(f, lezioni, righe)
    if tolta is not None:
        o.togli_riferimenti(corso, tolta)
    return esito


# --- blocchi: spostamento libero e «trasforma in» ---

def sposta_a(f, corso, op, media):
    sc, n, i = o.trova_pagina(corso, op.get("id"))
    sc2, n2, _ = o.trova_pagina(corso, op.get("pagina"))
    origine, meta, dopo = sc["slides"][n], sc2["slides"][n2], op.get("dopo") or ""
    if i is None or not o.componibile(meta) or dopo == op.get("id"):
        raise Rifiuto("Qui non si può spostare.")
    b = o.togli(origine, i)
    lista = radice(meta)[0]
    j = next((k + 1 for k, x in enumerate(lista) if x["id"] == dopo), None) if dopo else 0
    if j is None:
        raise Rifiuto("Il blocco di riferimento non c'è più: ricarica il corso.")
    avviso = o.inserisci_blocco(f, sc2, n2, j, b, restringi=False)
    if not radice(origine)[0] and len(sc["slides"]) > 1:
        o.elimina_pagina(corso, sc, sc["slides"].index(origine))
    return {"nuovo": b["id"], "avviso": avviso}


def paragrafi(contenuto):
    """Il testo in riga (con grassetto, corsivo, collegamenti) di ogni paragrafo o voce."""
    pezzi = [re.sub(r"</?(?:ul|ol|li|p|h[1-6]|div|table|tbody|tr|td|th|blockquote)\b[^>]*>", "", p) for p in re.split(r"</p>|</li>", contenuto)]
    return [p for p in pezzi if p.strip()] or [""]


def trasforma(f, corso, op, media):
    posto = posto_del_blocco(corso, op.get("id"))
    a = scelta(op.get("in"), ("titolo", "paragrafo", "elenco", "avviso"))
    if posto is None:
        raise Rifiuto("Questo blocco non si può trasformare.")
    s, b, lista, i, flusso = posto
    testi = [d for d in giro([b]) if d.get("type") == "text"]
    if b["type"] not in ("text", "container") or not testi or any(d.get("type") in ("image", "video", "button") for d in giro([b])):
        raise Rifiuto("Questo blocco non si può trasformare.")
    pezzi = [p for t in testi for p in paragrafi(t["content"].get(f.lingua, ""))]
    corpo = "".join(f"<p>{p}</p>" for p in pezzi)
    if a == "titolo":
        nuovo = f.testo(f"<p>{'<br>'.join(pezzi)}</p>", max(o.TITLE_H, o.stima(corpo)), titolo=True)
    elif a == "elenco":
        nuovo = f.testo("<ul>" + "".join(f"<li><p>{p}</p></li>" for p in pezzi) + "</ul>", o.stima(corpo))
    elif a == "paragrafo":
        nuovo = f.testo(corpo, o.stima(corpo))
    else:
        nuovo = f.blocco("avviso", None)
        interno = nuovo["children"][0]
        interno["content"] = {f.lingua: corpo}
        interno["size"]["height"] = o.stima(corpo)
        nuovo["size"]["height"] = interno["size"]["height"] + 2 * GAP + 4
    nuovo["id"] = b["id"]  # le regole del corso che puntano al blocco restano
    nuovo["position"] = {"x": MARGIN, "y": b["position"]["y"]}
    sposta_in_basso(lista, i, nuovo["size"]["height"] - b["size"]["height"], flusso)
    lista[i] = nuovo
    avviso = None
    o.fai_scorrere(s)
    if not flusso and max(o.fondo(x) for x in lista) > STAGE_H:
        avviso = "Il blocco trasformato è più alto: controlla in anteprima che la pagina non trabocchi."
    return {"nuovo": nuovo["id"], "avviso": avviso}


# --- voci e risposte: ordine ---

def risposta_sposta(f, corso, op, media):
    sc, n, _ = o.trova_pagina(corso, op.get("pagina"))
    scelte = (sc["slides"][n].get("question") or {}).get("choices") or []
    k = next((k for k, c in enumerate(scelte) if c["id"] == op.get("scelta")), None)
    j = None if k is None else (k - 1 if op.get("verso") == "su" else k + 1)
    if j is None or not 0 <= j < len(scelte):
        raise Rifiuto("La risposta è già in quella posizione.")
    scelte[k], scelte[j] = scelte[j], scelte[k]  # le caselle sulla pagina restano: cambia chi ci sta
    return {"nuovo": op.get("scelta")}


def voce_sposta(f, corso, op, media):
    sc, n, _ = o.trova_pagina(corso, op.get("pagina"))
    s = sc["slides"][n]
    livelli = s.get("layers") or []
    rr = o.righe(s) if livelli else []
    if not livelli or any(sum(len(r["children"]) for r in liste) != len(livelli) for liste in rr):
        raise Rifiuto("Le voci di questa interazione si riordinano in Studio.")
    k = next((k for k, x in enumerate(livelli) if x["id"] == op.get("voce")), None)
    j = None if k is None else (k - 1 if op.get("verso") == "su" else k + 1)
    if j is None or not 0 <= j < len(livelli):
        raise Rifiuto("La voce è già in quella posizione.")
    fisarmonica = o.e_fisarmonica(s)
    posti = [[b for r in liste for b in r["children"]] for liste in rr]
    aperto = livelli[0].get("visible")
    livelli[k], livelli[j] = livelli[j], livelli[k]
    livelli[0]["visible"], livelli[max(k, j)]["visible"] = aperto, False
    for b in posti:
        b[k], b[j] = b[j], b[k]
    # i livelli si sono scambiati di posto: il loro elenco di pulsanti li segue
    posti[k + 1], posti[j + 1] = posti[j + 1], posti[k + 1]
    for n_dove, dove in enumerate([s, *livelli]):
        liste = [d for d in giro(dove["blocks"]) if o.e_riga(d)]
        tutti = posti[n_dove]
        if not fisarmonica or n_dove == 0:
            resta = list(tutti)
            for r in liste:
                r["children"], resta = resta[:len(r["children"])], resta[len(r["children"]):]
            continue
        sopra, sotto = tutti[:n_dove], tutti[n_dove:]  # nella fisarmonica il contenuto sta sotto la sua intestazione
        lista = o.lista_con_righe(dove)[0]
        liste[0]["children"] = sopra
        if sotto and len(liste) > 1:
            liste[1]["children"] = sotto
        elif sotto:
            lista.append({**o.copia_con_id_nuovi(f, {**liste[0], "children": []}), "children": sotto})
        elif len(liste) > 1:
            lista.remove(liste[1])
        for r in (d for d in giro(dove["blocks"]) if o.e_riga(d)):
            r["size"]["height"] = o.TAB_H * len(r["children"])
    f.collega_voci(s)
    return {"nuovo": op.get("voce")}


# --- flashcard e modelli ---

def flashcard(f, titolo, coppie):
    """Una pagina di carte affiancate, ciascuna col fronte finché non la si clicca (model.rs `cards_slide`)."""
    w, h = math.floor((CONTENT_W - (min(len(coppie), 4) - 1) * GAP) / min(len(coppie), 4)), 320.0
    primario = f.colori.get("primary", "#285f9f")
    carte, triggers = [], []
    for i, (fronte, retro) in enumerate(coppie):
        facce = [f.testo(f"<p>{html.escape(t, quote=False)}</p>", h - 120, w=w - 32) for t in (fronte, retro)]
        for x in facce:
            x["position"] = {"x": 16.0, "y": 16.0}
        davanti, dietro = facce
        dietro["initialState"] = "hidden"
        gira = f.base("button", 0.0, h - o.TAB_H, w, o.TAB_H, label={f.lingua: f"↻ {f.tr('Gira carta', 'Flip card')} {i + 1}"},
                      style={"fontFamily": "var(--pd-font-heading)", "fontSize": 18.0, "fontWeight": "700", "textAlign": "center", "verticalAlign": "center", "color": primario},
                      fill="#f4f4f4", states=[{"name": "selected", "overrides": {"label": {f.lingua: f"↻ {f.tr('Torna al fronte', 'Back to the front')}"}}}])
        for stato, mostra, nascondi in (("selected", dietro, davanti), ("normal", davanti, dietro)):
            triggers.append({"id": f.id("trigger"), "name": f"{f.tr('Gira carta', 'Flip card')} {i + 1}: {stato}",
                             "event": {"type": "stateChange", "targetId": gira["id"], "state": stato},
                             "actions": [{"type": "setState", "targetId": nascondi["id"], "state": "hidden"}, {"type": "setState", "targetId": mostra["id"], "state": "normal"}]})
        carta = f.base("container", 0.0, 0.0, w, h, layout="free", cols=12, gutter=0.0, padding=0.0, children=[davanti, dietro, gira], clipContent=True,
                       name=f"{f.tr('Carta', 'Card')} {i + 1}", fill="#ffffff", border={"width": 1.0, "color": "#d5dbe4", "style": "solid", "radius": 12.0},
                       flow={"width": {"fixed": w}, "height": {"fixed": h}})
        carte.append(carta)
    griglia = f.base("container", MARGIN, o.BODY_Y, CONTENT_W, h * math.ceil(len(carte) / 4) + GAP * (math.ceil(len(carte) / 4) - 1),
                     layout="row", cols=12, gutter=16.0, padding=0.0, children=carte, gap=GAP, wrap=True, justify="center")
    testa = {**f.testo(f"<p>{html.escape(titolo, quote=False)}</p>", o.BODY_Y - TITLE_Y - GAP, titolo=True), "position": {"x": MARGIN, "y": TITLE_Y}}
    return {"id": f.id("slide"), "name": titolo, "type": "content", "blocks": [testa, griglia], "triggers": triggers}


def pagina_di(corso, oid):
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            if s["id"] == oid or any(d.get("id") == oid for d in giro(s.get("blocks", []))):
                return sc, s
    raise Rifiuto("La pagina non c'è più: ricarica il corso.")


def scrivi_blocco(f, corso, oid, voce):
    """Il testo d'esempio di un blocco appena nato da un modello."""
    esc = lambda t: html.escape(str(t), quote=False)
    p = lambda t: f"<p>{esc(t)}</p>"
    sc, s = pagina_di(corso, oid)
    tipo, testo = voce["tipo"], str(voce.get("testo", ""))
    voci = [[str(x) for x in v] for v in voce.get("voci", [])]
    if tipo == "quiz":
        q = s["question"]
        prima = esc(q["prompt"].get(f.lingua, ""))
        q["prompt"] = {f.lingua: testo}
        q["choices"] = [{"id": f.id("opt"), "text": {f.lingua: t}, "correct": c == "si"} for t, c in voci]
        if voce.get("spiegazione"):
            q["feedback"] = {"correct": {f.lingua: str(voce["spiegazione"])}}
        s["name"] = testo[:255]
        for d in giro(s.get("blocks", [])):  # il testo della domanda è anche scritto sulla pagina
            if d.get("type") == "text" and prima and prima in d.get("content", {}).get(f.lingua, ""):
                d["content"][f.lingua] = d["content"][f.lingua].replace(prima, esc(testo))
        return
    if tipo in ("schede", "fisarmonica"):
        for i, (titolo, corpo) in enumerate(voci):
            s["layers"][i]["name"] = titolo
            for dove in [s, *s["layers"]]:
                b = [x for r in giro(dove["blocks"]) if o.e_riga(r) for x in r["children"]][i]
                b["label"] = {f.lingua: titolo}
                f.segna(b, titolo, bool(b["a11y"].get("selected")))
            [d for d in giro(s["layers"][i]["blocks"]) if d.get("type") == "text"][-1]["content"] = {f.lingua: p(corpo)}
        f.collega_voci(s)
        return
    if tipo == "flashcard":
        return
    b = oggetto(corso, oid)
    testi = [d for d in giro([b]) if d.get("type") == "text"]
    if tipo == "elenco":
        b["content"] = {f.lingua: "<ul>" + "".join(f"<li>{p(t)}</li>" for t in testo.split("\n")) + "</ul>"}
    elif tipo == "avviso":
        titolo, _, corpo = testo.partition("\n")
        testi[0]["content"] = {f.lingua: f"<p><strong>{esc(titolo)}</strong></p>{p(corpo)}"}
        testi[0]["size"]["height"] = o.stima(testi[0]["content"][f.lingua])
        nuova = testi[0]["size"]["height"] + 2 * GAP + 4
        posto = posto_del_blocco(corso, oid)
        if posto:
            sposta_in_basso(posto[2], posto[3], nuova - b["size"]["height"], posto[4])
        b["size"]["height"] = nuova
    elif tipo == "immagine-testo":
        for t, riga in zip(testi, testo.split("\n", 1)):
            t["content"] = {f.lingua: p(riga)}
    elif testi:
        testi[0]["content"] = {f.lingua: p(testo)}
    for d in giro([b]):
        if d.get("type") == "image" and voce.get("alt"):
            d["alt"] = {f.lingua: str(voce["alt"])}
    for nome in ("livello", "elenco", "variante", "posizione"):
        if voce.get(nome):
            del_blocco(f, corso, b, nome, str(voce[nome]))


def modello(f, corso, op, media):
    """Una pagina nuova dopo `pagina` con i blocchi del modello (core/modelli.js), come se li si aggiungesse a mano."""
    try:
        blocchi = json.loads(op["blocchi"])
        assert 0 < len(blocchi) <= 20 and all(isinstance(v, dict) for v in blocchi)
    except (KeyError, ValueError, AssertionError, TypeError):
        raise Rifiuto("Modello non valido.")
    n = [0]

    def inserisci(tipo, pagina, dopo="", src=None):
        n[0] += 1
        r = o.applica(corso, {"op": "inserisci", "seme": f"{f.seme}m{n[0]}"[:40], "tipo": tipo, "pagina": pagina, "dopo": dopo, **({"src": src} if src else {})}, media)
        return r["nuovo"]

    sc, m, _ = o.trova_pagina(corso, op.get("pagina"))
    vuota = o.componibile(sc["slides"][m]) and not radice(sc["slides"][m])[0]
    ultima = primo = op["pagina"] if vuota else inserisci("pagina", op.get("pagina"), op.get("pagina"))
    dopo = ""
    for voce in blocchi:
        tipo = voce.get("tipo")
        if tipo in ("quiz", "schede", "fisarmonica", "flashcard"):
            ultima = inserisci(tipo, ultima, ultima)
            if tipo == "flashcard":
                s = pagina_di(corso, ultima)[1]
                nuova = flashcard(f, s["name"], [[str(x) for x in v] for v in voce.get("voci", [])])
                nuova["id"] = ultima
                s.clear()
                s.update(nuova)
            elif tipo in ("schede", "fisarmonica"):
                for _ in voce.get("voci", [])[2:]:
                    n[0] += 1
                    o.applica(corso, {"op": "voce-aggiungi", "seme": f"{f.seme}m{n[0]}"[:40], "pagina": ultima}, media)
            scrivi_blocco(f, corso, ultima, voce)
            dopo = ""
            continue
        pagina = pagina_di(corso, ultima)[1]
        if not o.componibile(pagina):
            ultima, dopo = inserisci("pagina", ultima, ultima), ""
        nuovo = inserisci(tipo, ultima, dopo, voce.get("src"))
        scrivi_blocco(f, corso, nuovo, voce)
        ultima, dopo = pagina_di(corso, nuovo)[1]["id"], nuovo
    # la pagina d'appoggio resta vuota se il modello comincia con un'interazione
    sc, s = pagina_di(corso, primo)
    if o.componibile(s) and not radice(s)[0] and len(sc["slides"]) > 1:
        o.elimina_pagina(corso, sc, sc["slides"].index(s))
        primo = None
    return {"nuovo": primo, "avviso": "Modello aggiunto in pagine nuove: riscrivi i testi d'esempio."}


o.ALTRE.update({
    "proprieta": proprieta, "tema": tema, "sposta-a": sposta_a, "trasforma": trasforma, "risposta-sposta": risposta_sposta,
    "voce-sposta": voce_sposta, "modello": modello,
    **{f"lezione-{k}": lezione for k in ("aggiungi", "duplica", "elimina", "sposta")},
})
