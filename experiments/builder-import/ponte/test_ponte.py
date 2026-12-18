"""Il ponte con il programma scormcraft vero e un pacchetto Rise sintetico (nessun dato reale).

    python3 -m unittest test_ponte        (serve il binario: cargo build -p scormcraft-cli, o SCORMCRAFT_BIN)
"""
import base64, http.client, io, itertools, json, os, re, shutil, sys, tempfile, threading, unittest, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import operazioni
import ponte


def pacchetto(navigazione="free", altri=()):
    blocco = lambda bid, tipo, variante, voci: {"id": bid, "type": tipo, "family": tipo, "variant": variante, "items": voci}
    voce = lambda vid, titolo: {"id": vid, "title": titolo, "description": "<p>Corpo sintetico</p>"}
    blocchi = [
        blocco("b1", "text", "heading paragraph", [{"heading": "<p>Titolo di prova</p>", "paragraph": "<p>Testo <strong>di prova</strong></p>"}]),
        blocco("b2", "multimedia", "video", [{"media": {"video": {"key": "v.mp4", "captions": [{"key": "s.vtt", "code": "it"}]}}}]),
        blocco("b3", "interactive", "accordion", [voce("v1", "Prima voce con un titolo lungo oltre ventotto caratteri"), voce("v2", "Seconda voce")]),
        blocco("b4", "knowledgeCheck", "multiple choice", [{"type": "MULTIPLE_CHOICE", "title": "<p>Quale?</p>", "answers": [
            {"id": "a1", "title": "Uno", "correct": True}, {"id": "a2", "title": "Due", "correct": False, "feedback": "No"}]}]) | {"settings": {"requireCorrectAnswer": True}},
        blocco("b5", "interactive", "tabs", [voce("t1", "Scheda uno"), voce("t2", "Scheda due")]),
    ]
    seconda = [blocco("c1", "text", "heading paragraph", [{"heading": "<p>Intro due</p>", "paragraph": "<p>Uno</p>"}]), {"id": "c2", "type": "divider", "variant": "continue", "items": []},
               blocco("c3", "text", "heading paragraph", [{"heading": "<p>Seguito</p>", "paragraph": "<p>Due</p>"}])]
    dati = {"course": {"title": "Corso sintetico", "navigationMode": navigazione, "description": "<p>Descrizione sintetica</p>",
                       "lessons": [{"type": "blocks", "title": "Lezione", "items": [*blocchi, *altri]}, {"type": "blocks", "title": "Seconda lezione", "items": seconda}]}}
    rt = f'__jsonp("runtime-data.js","{base64.b64encode(json.dumps(dati).encode()).decode()}")'
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w") as z:
        z.writestr("scormcontent/runtime-data.js", rt)
        z.writestr("scormcontent/assets/v.mp4", b"0123456789")
        z.writestr("scormcontent/assets/p.jpg", b"immagine")
        z.writestr("scormcontent/assets/s.vtt", b"WEBVTT\n\n00:00.000 --> 00:01.000\nx\n")
        z.writestr("imsmanifest.xml", "<manifest><metadata><lom><general><language>en</language></general></lom></metadata><organizations><organization><title>T</title></organization></organizations></manifest>")
    return b.getvalue()


def ricco():
    """Gli altri blocchi di Rise che il builder sa toccare, con la navigazione che si sblocca a video e domande."""
    foto, video = {"image": {"key": "p.jpg"}}, {"video": {"key": "v.mp4"}}
    voce = lambda vid, **altro: {"id": vid, "title": f"Voce {vid} con un titolo oltre ventotto caratteri", "description": "<p>Corpo</p>", **altro}
    blocco = lambda bid, famiglia, variante, voci, **altro: {"id": bid, "type": famiglia, "family": famiglia, "variant": variante, "items": voci, **altro}
    carta = lambda cid, fronte, retro: {"id": cid, "front": fronte, "back": retro}
    return pacchetto("restricted", [
        blocco("r1", "interactive", "flashcard", [carta("f1", {"media": foto, "description": ""}, {"description": "<p>Retro uno</p>"}),
                                                  carta("f2", {"description": "<p>Fronte</p>", "media": video}, {"media": video, "description": ""})]),
        blocco("r2", "interactive", "tabs", [voce("s1", media=video), voce("s2", media=video), voce("s3")]),
        blocco("r3", "interactive", "labeledgraphic", [voce("p1", x=20, y=30), voce("p2", x=60, y=40)], media=foto),
        blocco("r4", "image", "text overlay", [{"id": "o1", "media": foto, "paragraph": "<p>Sopra</p>"}]),
        blocco("r5", "image", "text aside", [{"id": "l1", "media": foto, "paragraph": "<p>Accanto</p>"}]),
        blocco("r6", "interactive", "process", [voce("q1", type="step"), voce("q2", type="step")]),
    ])


def blocchi(slide):
    """Tutti i blocchi di una pagina, a qualsiasi profondità (le pagine importate stanno in un contenitore a flusso)."""
    return [d for d in operazioni.giro(slide.get("blocks", [])) if "type" in d and "position" in d]


def problemi(prima, corso):
    """Ciò che dopo un'operazione non va: trigger verso un'altra pagina, carte e voci che non rispondono al clic,
    pagine chiuse per sempre, blocchi sovrapposti, righe dell'elenco lezioni rotte. Solo id e generi, mai testi."""
    out = []
    presentazione = lambda c: [s for sc in c["scenes"] if operazioni.presentazione(sc) for s in sc["slides"]]
    salti = lambda c: [d["action"]["target"] for d in operazioni.giro(presentazione(c)) if (d.get("action") or {}).get("type") == "goToSlide"]
    prime = [sc["slides"][0]["id"] for sc in corso["scenes"] if not operazioni.presentazione(sc)]
    if not set(salti(corso)) <= set(prime) and set(salti(prima)) <= {sc["slides"][0]["id"] for sc in prima["scenes"]}:
        out.append("una riga dell'elenco non porta a una prima pagina")
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            qui = operazioni.tutti_id([s.get("blocks", []), s.get("layers", [])])
            livelli = {x["id"] for x in s.get("layers", [])}
            triggers = s.get("triggers", [])
            for t in triggers:
                for chiave in ("targetId", "objectId"):
                    if t["event"].get(chiave) is not None and t["event"][chiave] not in qui:
                        out.append(f"{s['id']}: evento {t['event']['type']} su un blocco di un'altra pagina")
                for a in t["actions"]:
                    if a.get("targetId", None) not in (None, *qui) or a.get("layerId", None) not in (None, *livelli):
                        out.append(f"{s['id']}: azione {a['type']} su un oggetto di un'altra pagina")
            azioni = {a["type"] for t in triggers for a in t["actions"]}
            if "lockNavigation" in azioni and "unlockNavigation" not in azioni:
                out.append(f"{s['id']}: pagina chiusa per sempre")
            bloccanti = {t["event"].get("objectId") for t in triggers if t["event"]["type"] == "mediaComplete"}
            if bloccanti - operazioni.media_di(s):
                out.append(f"{s['id']}: si aspetta un video che non si vede")
            cliccati = {t["event"].get("targetId") for t in triggers}
            for b in operazioni.giro(s.get("blocks", [])):
                if b.get("type") == "button" and any(x.get("name") == "selected" for x in b.get("states", [])):
                    if {t["event"].get("state") for t in triggers if t["event"].get("targetId") == b["id"]} != {"selected", "normal"}:
                        out.append(f"{s['id']}: carta che non si gira")
            for n, dove in enumerate([s, *s.get("layers", [])] if s.get("layers") else []):
                for riga in (d for d in operazioni.giro(dove["blocks"]) if operazioni.e_riga(d)):
                    for b in riga["children"]:
                        aperta_senza = b["a11y"].get("selected") and riga.get("layout") != "column"
                        if b["id"] not in cliccati and not aperta_senza:
                            out.append(f"{s['id']}: voce che non risponde al clic")
            if operazioni.componibile(s):
                lista, flusso = operazioni.radice(s)
                if not flusso and any(b["position"]["y"] + 1 < operazioni.fondo(a) for a, b in zip(lista, lista[1:])):
                    out.append(f"{s['id']}: blocchi sovrapposti")
    return out


def mosse(corso):
    """Ogni operazione su ogni pagina, blocco, voce e risposta (la presentazione compresa: lì va rifiutata)."""
    tipi = [*operazioni.TIPI_BLOCCO, *operazioni.TIPI_PAGINA]
    file = {"immagine": "media/x.png", "immagine-testo": "media/x.png", "video": "media/x.mp4"}
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            blocchi = [b["id"] for b in operazioni.radice(s)[0]] if operazioni.componibile(s) else []
            for oid in [s["id"], *blocchi]:
                yield from ({"op": op, "id": oid, "verso": v} for op, v in (("sposta", "su"), ("sposta", "giu"), ("duplica", ""), ("elimina", "")))
            for dopo in ["", *(blocchi or [s["id"]])]:
                yield from ({"op": "inserisci", "pagina": s["id"], "dopo": dopo, "tipo": t, **({"src": file[t]} if t in file else {})} for t in tipi)
            if s.get("layers"):
                yield {"op": "voce-aggiungi", "pagina": s["id"]}
                yield from ({"op": "voce-elimina", "pagina": s["id"], "voce": x["id"]} for x in s["layers"])
            if s["type"] == "quiz":
                yield {"op": "risposta-aggiungi", "pagina": s["id"]}
                yield from ({"op": "risposta-elimina", "pagina": s["id"], "scelta": c["id"]} for c in s["question"].get("choices", []))


def a_tappeto(cartella_corso):
    """Applica ogni mossa a una copia del corso, controlla e fa validare il risultato al core.
    Restituisce (quante fatte, quante rifiutate, problemi)."""
    originale = (cartella_corso / "course.json").read_text()
    prima, candidato = json.loads(originale), cartella_corso / "candidato.json"
    fatte, rifiutate, guai = 0, 0, []
    try:
        for n, op in enumerate(mosse(prima)):
            corso = json.loads(originale)
            try:
                operazioni.applica(corso, {**op, "seme": f"seme{n:06}"}, {"media/x.png", "media/x.mp4"})
            except operazioni.Rifiuto:
                rifiutate += 1
                continue
            fatte += 1
            candidato.write_text(json.dumps(corso))
            try:
                ponte.strumento("course_validate", {"path": str(candidato)})
            except ponte.Errore as e:
                guai.append((op, str(e)))
            guai += [(op, p) for p in problemi(prima, corso)]
    finally:
        candidato.unlink(missing_ok=True)
    return fatte, rifiutate, guai


SEMI = itertools.count()


class Ponte(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        player = cls.tmp / "player"
        player.mkdir()
        (player / "index.html").write_text("<html><head></head><body></body></html>")
        os.environ.update(CORSI_DIR=str(cls.tmp / "corsi"), SCORMCRAFT_PLAYER_DIR=str(player))
        cls.server = ponte.server(0)
        cls.porta = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        s, r = cls.chiama("POST", "/api/importa?nome=prova", pacchetto())
        assert s == 201, r
        assert r["nome"] == "Corso sintetico", "nell'elenco c'è il titolo del corso, non il nome dello zip"
        cls.id = r["id"]

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        shutil.rmtree(cls.tmp)

    @classmethod
    def chiama(cls, metodo, percorso, corpo=None, origine=True, intestazioni=None):
        c = http.client.HTTPConnection("127.0.0.1", cls.porta, timeout=120)
        h = {"Origin": f"http://127.0.0.1:{cls.porta}"} if origine is True and metodo == "POST" else {}
        h.update(intestazioni or {})
        c.request(metodo, percorso, json.dumps(corpo) if isinstance(corpo, dict) else corpo, h)
        r = c.getresponse()
        dati = r.read()
        c.close()
        return r.status, json.loads(dati) if r.getheader("Content-Type", "").startswith("application/json") else dati

    def corso(self):
        return self.chiama("GET", f"/api/corsi/{self.id}")[1]

    def modifica(self, *modifiche, revisione=None):
        return self.chiama("POST", f"/api/corsi/{self.id}/modifiche", {
            "revisione": revisione or self.corso()["revisione"], "modifiche": [dict(zip(("id", "campo", "prima", "dopo"), m)) for m in modifiche]})

    def parti(self):
        slides = self.corso()["corso"]["scenes"][1]["slides"]
        quiz = next(s for s in slides if s["type"] == "quiz")
        voci = next(s for s in slides if s.get("layers"))
        return slides, quiz, voci

    def test_importa_in_italiano_con_origine_e_note(self):
        d = self.corso()
        self.assertEqual(d["corso"]["metadata"]["language"], "it")
        blocchi_rise = ["text/heading paragraph", "multimedia/video", "interactive/accordion", "knowledgeCheck/multiple choice", "interactive/tabs",
                        "text/heading paragraph", "text/heading paragraph"]
        # la CLI con le regole del corso le aggiunge in coda, tutt'e due o nessuna
        self.assertIn([o["type"] for o in d["origine"]], (blocchi_rise, blocchi_rise + ["rule/tracking", "rule/completion"]))
        self.assertTrue(d["note"])
        _, _, voci = self.parti()
        self.assertEqual(voci["layers"][0]["name"], "Prima voce con un titolo lungo oltre ventotto caratteri")
        self.assertEqual(d["origine"][2]["slide"], voci["id"])

    def test_modifiche_salvano_e_i_conflitti_non_scrivono(self):
        _, quiz, _ = self.parti()
        a, b = quiz["question"]["choices"]
        prima = self.corso()["revisione"]
        s, r = self.modifica((a["id"], "correct", True, False), (b["id"], "correct", False, True), (b["id"], "text/it", "Due", "Due bis"))
        self.assertEqual(s, 200, r)
        scelte = self.parti()[1]["question"]["choices"]
        self.assertEqual([(c["correct"], c["text"]["it"]) for c in scelte], [(False, "Uno"), (True, "Due bis")])
        self.assertEqual(self.modifica((a["id"], "text/it", "Uno", "X"), revisione=prima)[0], 409)
        s, r = self.modifica((a["id"], "text/it", "Uno", "X"), (b["id"], "text/it", "Due", "Y"))
        self.assertEqual((s, len(r["conflitti"])), (409, 1))
        self.assertEqual(self.parti()[1]["question"]["choices"][0]["text"]["it"], "Uno", "niente scritto")
        self.modifica((a["id"], "correct", False, True), (b["id"], "correct", True, False), (b["id"], "text/it", "Due bis", "Due"))

    def test_commento_svuotato_toglie_la_chiave_e_si_riscrive(self):
        b = self.parti()[1]["question"]["choices"][1]
        for prima, dopo, atteso in [("No", " ", None), ("", "Di nuovo", {"it": "Di nuovo"}), ("Di nuovo", "", None), ("", "No", {"it": "No"})]:
            s, r = self.modifica((b["id"], "feedback/it", prima, dopo))
            self.assertEqual(s, 200, r)
            self.assertEqual(self.parti()[1]["question"]["choices"][1].get("feedback"), atteso)
        self.assertEqual(self.modifica((b["id"], "feedback/fr", "", "x"))[0], 400, "solo la lingua della risposta")

    def test_lingua_scelta_all_importazione(self):
        rust = (ponte.RADICE / "crates/i18n/src/lib.rs").read_text()
        tag = dict(re.findall(r'Lang::(\w+) => "([^"]+)",', rust.split("pub fn name")[0]))
        nomi = dict(re.findall(r'Lang::(\w+) => "([^"]+)",', rust.split("pub fn name")[1]))
        self.assertEqual(ponte.LINGUE, {tag[k]: nomi[k] for k in tag})
        self.assertEqual(self.chiama("GET", "/api/lingue")[1][0], {"codice": "it", "nome": "Italiano"})
        self.assertEqual(self.chiama("POST", "/api/importa?lingua=xx", pacchetto())[0], 400)
        for codice in ("fr", "pt-BR", "zh-Hans"):
            s, r = self.chiama("POST", f"/api/importa?lingua={codice}", pacchetto())
            self.assertEqual(s, 201, r)
            d = self.chiama("GET", f"/api/corsi/{r['id']}")[1]
            self.assertEqual((d["corso"]["metadata"]["language"], d["lingua"]), (codice, ponte.LINGUE[codice]))
            shutil.rmtree(self.tmp / "corsi" / r["id"])

    def test_modifiche_non_ammesse(self):
        slides, quiz, voci = self.parti()
        a, b = quiz["question"]["choices"]
        video = next(x for s in slides for x in blocchi(s) if x["type"] == "video")
        testo = next(x for s in slides for x in blocchi(s) if x["type"] == "text" and "di prova</strong>" in x["content"]["it"])
        layer = voci["layers"][0]
        for nome, m, atteso in [
            ("indirizzo web nel video", (video["id"], "src", video["src"], "https://evil.example/v.mp4"), 400),
            ("file fuori da media/", (video["id"], "src", video["src"], "media/../course.json"), 400),
            ("script nel testo", (testo["id"], "content/it", testo["content"]["it"], "<p><img src=x onerror=a()></p>"), 400),
            ("collegamento javascript", (testo["id"], "content/it", testo["content"]["it"], '<p><a href="javascript:a()">x</a></p>'), 400),
            ("tipo del blocco", (video["id"], "type", "video", "embed"), 400),
            ("campo inesistente", (layer["id"], "nome", "a", "X"), 409),
            ("visibilità di un livello", (layer["id"], "visible", False, True), 400),
            ("nessuna risposta corretta", (a["id"], "correct", True, False), 400),
            ("due risposte in un quiz a scelta singola", (b["id"], "correct", False, True), 400),
        ]:
            self.assertEqual(self.modifica(m)[0], atteso, nome)

    def test_sostituzione_video_e_intervallo(self):
        video = next(x for s in self.parti()[0] for x in blocchi(s) if x["type"] == "video")
        url = f"/api/corsi/{self.id}/file?genere=video&est="
        self.assertEqual(self.chiama("POST", url + "exe", b"x")[0], 400)
        s, r = self.chiama("POST", url + "webm", b"nuovo video")
        self.assertEqual(s, 201, r)
        self.assertEqual(self.modifica((video["id"], "src", video["src"], r["src"]))[0], 200)
        nome = r["src"].split("/")[1]
        s, dati = self.chiama("GET", f"/api/corsi/{self.id}/media/{nome}", intestazioni={"Range": "bytes=0-4"})
        self.assertEqual((s, dati), (206, b"nuovo"))
        self.modifica((video["id"], "src", r["src"], video["src"]))

    def test_esporta_ogni_volta_con_un_nome_nuovo(self):
        nomi = [self.chiama("POST", f"/api/corsi/{self.id}/esporta")[1]["file"] for _ in range(2)]
        self.assertNotEqual(*nomi)
        s, dati = self.chiama("GET", f"/api/corsi/{self.id}/esporta/{nomi[1]}")
        self.assertEqual(s, 200)
        with zipfile.ZipFile(io.BytesIO(dati)) as z:
            self.assertIn("scormcraft/course.json", z.namelist())
            self.assertIn("adlcp:scormtype", z.read("imsmanifest.xml").decode().lower())

    def test_solo_questa_origine_e_nessun_percorso(self):
        altrui = {"Origin": "http://evil.example"}
        self.assertEqual(self.chiama("POST", f"/api/corsi/{self.id}/esporta", origine=False, intestazioni=altrui)[0], 403)
        self.assertEqual(self.chiama("POST", f"/api/corsi/{self.id}/esporta", origine=False)[0], 403)
        self.assertEqual(self.chiama("GET", "/api/corsi", intestazioni={"Host": "evil.example"})[0], 403)
        for p in ("/app/../../../Cargo.toml", "/README.md", "/api/corsi/..%2F..", f"/api/corsi/{self.id}/media/..", f"/api/corsi/{self.id}/media/%2E%2E%2Fcourse.json"):
            self.assertEqual(self.chiama("GET", p)[0], 404, p)
        self.assertEqual(self.chiama("POST", "/api/importa", intestazioni={"Content-Length": str(ponte.MAX_CARICATO + 1)})[0], 413)
        self.assertEqual(self.chiama("POST", "/api/importa", b"non uno zip")[0], 422)
        self.assertEqual([p.name for p in (self.tmp / "corsi").iterdir()], [self.id], "un'importazione fallita non lascia resti")

    def operazioni(self, *ops, anteprima=False):
        ops = [{"seme": f"seme{n:06}", **o} for n, o in enumerate(ops)]
        return self.chiama("POST", f"/api/corsi/{self.id}/{'anteprima' if anteprima else 'modifiche'}", {"revisione": self.corso()["revisione"], "modifiche": ops})

    def ripristina(self):
        self.addCleanup((self.tmp / "corsi" / self.id / "corso" / "course.json").write_bytes, (self.tmp / "corsi" / self.id / "corso" / "course.json").read_bytes())

    @staticmethod
    def unita(slide):
        return operazioni.radice(slide)[0]

    def controlla_pagine(self, corso):
        """Nessun blocco sovrapposto o fuori pagina, nessun riferimento a oggetti spariti, nessuna pagina chiusa per sempre."""
        ids = operazioni.tutti_id(corso)
        for sc in corso["scenes"]:
            for s in sc["slides"]:
                if operazioni.componibile(s):
                    lista, flusso = operazioni.radice(s)
                    for a, b in zip(lista, lista[1:]):
                        if not flusso:
                            self.assertGreaterEqual(b["position"]["y"] + 1, operazioni.fondo(a), s["name"])
                    if not flusso:
                        self.assertLessEqual(max(map(operazioni.fondo, lista), default=0), 720, s["name"])
                triggers = s.get("triggers", [])
                for t in triggers:
                    for chiave in ("targetId", "objectId"):
                        self.assertIn(t["event"].get(chiave, s["id"]), ids, t["name"])
                azioni = [a["type"] for t in triggers for a in t["actions"]]
                self.assertEqual("lockNavigation" in azioni, "unlockNavigation" in azioni, s["name"])

    def test_inserisce_ogni_tipo_senza_sovrapposizioni_e_il_core_lo_accetta(self):
        self.ripristina()
        pagina = self.parti()[0][0]["id"]
        src = {}
        for genere, est in (("image", "png"), ("video", "mp4")):
            src[genere] = self.chiama("POST", f"/api/corsi/{self.id}/file?genere={genere}&est={est}", b"x")[1]["src"]
        tipi = ["titolo", "paragrafo", "immagine", "immagine-testo", "video", "avviso", "elenco", "separatore", "quiz", "schede", "fisarmonica", "pagina"]
        media = {"immagine": src["image"], "immagine-testo": src["image"], "video": src["video"]}
        ops = [{"op": "inserisci", "pagina": pagina, "tipo": t, **({"src": media[t]} if t in media else {})} for t in tipi]
        prima = self.corso()
        s, anteprima = self.operazioni(*ops, anteprima=True)
        self.assertEqual(s, 200, anteprima)
        self.assertFalse([e for e in anteprima["esiti"] if e.get("errore")])
        self.assertEqual(self.corso()["revisione"], prima["revisione"], "l'anteprima non scrive")
        self.assertEqual(self.operazioni(*ops)[0], 422, "il core rifiuta una domanda senza testo, e il corso resta")
        campi = []
        for d in operazioni.giro(anteprima["corso"]["scenes"]):
            if d.get("content", {}).get("it") == "<p></p>":
                campi.append({"id": d["id"], "campo": "content/it", "prima": "<p></p>", "dopo": "<p>Testo nuovo</p>"})
            for chiave, v in (("prompt", d.get("prompt")), ("text", d.get("text"))):
                if v and v.get("it") == "":
                    oid = next(x["id"] for x in operazioni.giro(anteprima["corso"]["scenes"]) if x.get("question") is d)if chiave == "prompt" else d["id"]
                    campi.append({"id": oid, "campo": f"question/prompt/it" if chiave == "prompt" else "text/it", "prima": "", "dopo": "Domanda nuova"})
        s, r = self.operazioni(*ops, *campi)
        self.assertEqual(s, 200, r)
        corso = self.corso()["corso"]
        self.assertEqual(corso, r["corso"])
        nuovo = [e["nuovo"] for e in anteprima["esiti"] if "nuovo" in e]
        self.assertTrue(set(nuovo) <= operazioni.tutti_id(corso), "gli id dell'anteprima sono quelli salvati")
        self.controlla_pagine(corso)
        quiz = [x for x in corso["scenes"][1]["slides"] if x["type"] == "quiz" and x["name"] == "Nuova domanda"]
        self.assertEqual((quiz[0]["question"]["points"], [c["correct"] for c in quiz[0]["question"]["choices"]]), (10.0, [True, False]))
        self.assertEqual(self.chiama("POST", f"/api/corsi/{self.id}/esporta")[0], 201)

    def test_il_blocco_in_mezzo_a_una_pagina_piena_conserva_l_ordine(self):
        self.ripristina()
        slide = next(s for s in self.parti()[0] if operazioni.componibile(s) and len(self.unita(s)) > 1 and not s.get("backgroundStack"))
        primo, *resto = [b["id"] for b in self.unita(slide)]
        s, r = self.operazioni(*[{"op": "inserisci", "pagina": slide["id"], "dopo": primo, "tipo": "quiz"}], anteprima=True)
        pagine = r["corso"]["scenes"][1]["slides"]
        i = next(n for n, x in enumerate(pagine) if x["id"] == slide["id"])
        self.assertEqual(pagine[i + 1]["type"], "quiz")
        self.assertEqual([b["id"] for b in self.unita(pagine[i + 2])], resto)

    def test_sposta_duplica_elimina_e_gate(self):
        self.ripristina()
        slides = self.parti()[0]
        pagina = next(s for s in slides if any(b["type"] == "video" for b in blocchi(s)))
        corso = self.corso()["corso"]
        corso["navigation"].update(mode="linear", allowSkip=False, videoGuard="always")
        (self.tmp / "corsi" / self.id / "corso" / "course.json").write_text(json.dumps(corso))
        video = next(b for b in blocchi(pagina) if b["type"] == "video")
        # duplicare il video blocca anche la pagina nuova; eliminare tutti e due non lascia blocchi né variabili
        s, r = self.operazioni({"op": "duplica", "id": video["id"]})
        self.assertEqual(s, 200, r)
        copia = r["esiti"][0]["nuovo"]
        self.controlla_pagine(r["corso"])
        chiuse = [x for x in r["corso"]["scenes"][1]["slides"] if any(a["type"] == "lockNavigation" for t in x.get("triggers", []) for a in t["actions"])]
        self.assertTrue(chiuse)
        s, r = self.operazioni({"op": "sposta", "id": copia, "verso": "su"}, {"op": "sposta", "id": copia, "verso": "giu"},
                               {"op": "elimina", "id": copia}, {"op": "elimina", "id": video["id"]})
        self.assertEqual(s, 200, r)
        self.controlla_pagine(r["corso"])
        self.assertFalse(r["corso"].get("variables"), "nessuna variabile orfana")
        self.assertNotIn(video["id"], operazioni.tutti_id(r["corso"]))

    def test_spostare_verso_una_pagina_piena_non_sposta_ne_perde_nulla(self):
        self.ripristina()
        corso = self.corso()["corso"]
        f = operazioni.Fabbrica("semeprova", corso)
        piena = f.pagina()
        operazioni.radice(piena)[0].append(f.testo("<p>piena</p>", 640.0))
        a, b = f.testo("<p>a</p>", 100.0), f.testo("<p>b</p>", 100.0)
        a["position"]["y"], b["position"]["y"] = 48.0, 164.0
        seconda = {"id": "slide-seconda", "name": "Due", "type": "content", "blocks": [a, b]}
        corso["scenes"][1]["slides"] = [piena, seconda]
        operazioni.applica(corso, {"op": "sposta", "id": a["id"], "verso": "su", "seme": "semeprova2"}, set())
        pagine = corso["scenes"][1]["slides"]
        # la pagina piena è a flusso: accoglie il blocco e scorre, senza spezzarsi
        self.assertEqual([[x["content"]["it"] for x in operazioni.radice(s)[0]] for s in pagine], [["<p>piena</p>", "<p>a</p>"], ["<p>b</p>"]])
        self.assertTrue(operazioni.scorre(pagine[0]))
        operazioni.applica(corso, {"op": "sposta", "id": b["id"], "verso": "su", "seme": "semeprova3"}, set())
        self.assertEqual([[x["content"]["it"] for x in operazioni.radice(s)[0]] for s in corso["scenes"][1]["slides"]], [["<p>piena</p>", "<p>a</p>", "<p>b</p>"]])

    def test_pagina_piena_il_blocco_resta_e_la_pagina_scorre(self):
        self.ripristina()
        corso = self.corso()["corso"]
        f = operazioni.Fabbrica("semeprova", corso)
        piena = f.pagina(nome="Capitolo")
        operazioni.radice(piena)[0].extend([f.testo("<p>uno</p>", 500.0), f.testo("<p>due</p>", 100.0)])
        corso["scenes"][1]["slides"] = [piena]
        primo = operazioni.radice(piena)[0][0]["id"]
        esito = operazioni.applica(corso, {"op": "inserisci", "pagina": piena["id"], "dopo": primo, "tipo": "paragrafo", "seme": "semeprova2"}, set())
        self.assertIn("scorre", esito["avviso"])
        self.assertEqual(len(corso["scenes"][1]["slides"]), 1, "nessuna pagina spezzata")
        self.assertEqual([x["id"] for x in operazioni.radice(piena)[0]][:2], [primo, esito["nuovo"]])
        self.assertEqual(piena["blocks"][0]["children"][0]["type"], "scroll-panel")
        # una domanda in mezzo: ciò che segue va nella pagina dopo, con un nome che lo dice
        esito = operazioni.applica(corso, {"op": "inserisci", "pagina": piena["id"], "dopo": primo, "tipo": "quiz", "seme": "semeprova3"}, set())
        self.assertEqual([s["name"] for s in corso["scenes"][1]["slides"]][2], "Capitolo (segue)")
        self.assertIn("«Capitolo (segue)»", esito["avviso"])

    def test_navigazione_libera_e_protezione_spengono_i_blocchi_e_tornano(self):
        s, r = self.chiama("POST", "/api/importa", ricco())
        self.assertEqual(s, 201, r)
        self.addCleanup(shutil.rmtree, self.tmp / "corsi" / r["id"])
        corso = self.chiama("GET", f"/api/corsi/{r['id']}")[1]["corso"]
        prima = json.dumps(corso, sort_keys=True)

        def poni(nome, valore):
            return operazioni.applica(corso, {"op": "proprieta", "id": "corso", "nome": nome, "valore": valore, "seme": "semeprova"}, set())

        def accesi():
            out = {}
            for sc in corso["scenes"]:
                for slide in sc["slides"]:
                    for t in slide.get("triggers", []):
                        if genere := operazioni.genere_blocco(slide, t):
                            out.setdefault(genere, set()).add(t.get("enabled", True))
            return out

        self.assertEqual(accesi(), {"video": {True}, "quiz": {True}})
        for spento in ("off", "mobile"):
            poni("video", spento)
            self.assertEqual(accesi(), {"video": {False}, "quiz": {True}}, spento)
        poni("video", "always")
        self.assertEqual(json.dumps(corso, sort_keys=True), prima, "riacceso, il corso torna identico")
        self.assertIn("protezione", poni("navigazione", "free")["avviso"])
        self.assertEqual((accesi(), corso["navigation"]["videoGuard"]), ({"video": {False}, "quiz": {False}}, "off"))
        # un blocco nato con la navigazione libera nasce spento
        slide = next(x for x in corso["scenes"][1]["slides"] if operazioni.componibile(x))
        operazioni.applica(corso, {"op": "inserisci", "pagina": slide["id"], "tipo": "quiz", "seme": "semeprova2"}, set())
        self.assertEqual(accesi(), {"video": {False}, "quiz": {False}})
        poni("navigazione", "linear")
        self.assertEqual((accesi(), corso["navigation"]["videoGuard"]), ({"video": {True}, "quiz": {True}}, "always"))

    def test_la_pagina_vuota_accoglie_il_primo_blocco_senza_restare_bianca(self):
        self.ripristina()
        for tipo in ("paragrafo", "quiz", "schede", "flashcard", "modello"):
            corso = self.corso()["corso"]
            lezione = operazioni.applica(corso, {"op": "lezione-aggiungi", "id": corso["scenes"][1]["id"], "seme": "semeprova"}, set())["nuovo"]
            sc = next(x for x in corso["scenes"] if x["id"] == lezione)
            vuota = sc["slides"][0]["id"]
            if tipo == "modello":
                op = {"op": "modello", "pagina": vuota, "blocchi": json.dumps([{"tipo": "quiz", "testo": "Domanda?", "voci": [["Sì", "si"], ["No", ""]]}])}
            else:
                op = {"op": "inserisci", "pagina": vuota, "dopo": "", "tipo": tipo}
            operazioni.applica(corso, {**op, "seme": "semeprova2"}, set())
            self.assertEqual(len(sc["slides"]), 1, tipo)
            self.assertEqual(sc["slides"][0]["id"], vuota, tipo)
            self.assertTrue(sc["slides"][0].get("question") or sc["slides"][0].get("layers") or operazioni.radice(sc["slides"][0])[0], tipo)

    def test_eliminare_cio_che_e_usato_altrove_non_scrive(self):
        self.ripristina()
        corso = self.corso()["corso"]
        a, b = corso["scenes"][1]["slides"][:2]
        a["triggers"] = [{"id": "trigger-salto", "name": "Salto", "event": {"type": "slideStart"}, "actions": [{"type": "jumpToSlide", "slideId": b["id"]}]}]
        corso["completion"] = {"courseRules": [{"type": "slidesViewed", "slideIds": [b["id"]]}], "logicOperator": "all"}
        file = self.tmp / "corsi" / self.id / "corso" / "course.json"
        file.write_text(json.dumps(corso))
        dati = file.read_bytes()
        s, r = self.operazioni({"op": "elimina", "id": b["id"]})
        self.assertEqual(s, 400, r)
        self.assertEqual(file.read_bytes(), dati)
        self.assertEqual(self.operazioni({"op": "boh"})[0], 400)
        self.assertEqual(self.operazioni({"op": "inserisci", "pagina": a["id"], "tipo": "video", "src": "media/../x.mp4"})[0], 400)

    def test_voci_e_risposte(self):
        _, quiz, voci = self.parti()
        schede = [x for x in self.parti()[0] if x.get("layers")][1]
        for interazione in (voci, schede):  # fisarmonica (due righe per livello) e schede (una)
            with self.subTest(interazione["name"]):
                self.voci_e_risposte(quiz, interazione)

    def voci_e_risposte(self, quiz, voci):
        file = self.tmp / "corsi" / self.id / "corso" / "course.json"
        originale = file.read_bytes()
        pagina = lambda corso, oid: next(x for x in corso["scenes"][1]["slides"] if x["id"] == oid)
        ops = ({"op": "voce-aggiungi", "pagina": voci["id"]}, {"op": "risposta-aggiungi", "pagina": quiz["id"]})
        self.assertEqual(self.operazioni(*ops)[0], 422, "la risposta nuova è vuota: il core la rifiuta")
        s, r = self.operazioni(*ops, anteprima=True)
        nuova = r["esiti"][1]["nuovo"]
        s, r = self.operazioni(*ops, {"id": nuova, "campo": "text/it", "prima": "", "dopo": "Tre"})
        self.assertEqual(s, 200, r)

        def controlla(corso, n):
            self.controlla_pagine(corso)
            slide = pagina(corso, voci["id"])
            self.assertEqual([sum(len(x["children"]) for x in liste) for liste in operazioni.righe(slide)], [n] * (n + 1))
            azioni = [a["type"] for t in slide["triggers"] for a in t["actions"]]
            chiusure = n if operazioni.e_fisarmonica(slide) else 0
            self.assertEqual((azioni.count("showLayer"), azioni.count("hideLayer")), (n * n, chiusure))
            for k, liste in enumerate(operazioni.righe(slide)):
                aperti = [bool(b["a11y"].get("selected")) for x in liste for b in x["children"]]
                self.assertEqual(aperti, [j == k - 1 for j in range(n)])
            return slide

        slide = controlla(r["corso"], 3)
        s, r = self.operazioni({"op": "voce-elimina", "pagina": voci["id"], "voce": slide["layers"][0]["id"]}, {"op": "risposta-elimina", "pagina": quiz["id"], "scelta": nuova})
        self.assertEqual(s, 200, r)
        controlla(r["corso"], 2)
        self.assertEqual(self.chiama("POST", f"/api/corsi/{self.id}/esporta")[0], 201)
        file.write_bytes(originale)

    def riga(self, corso):
        return next(d for d in operazioni.giro(corso["scenes"][0]) if (d.get("action") or {}).get("type") == "goToSlide")

    def test_presentazione_staccata_e_righe_che_seguono(self):
        self.ripristina()
        corso = self.corso()["corso"]
        presentazione, lezione = corso["scenes"][0], corso["scenes"][2]
        self.assertTrue(presentazione["id"].startswith("presentation-"))
        prima, seconda = (s["id"] for s in lezione["slides"][:2])
        self.assertEqual(self.riga(corso)["action"]["target"], prima)
        slide = presentazione["slides"][0]
        for op in ({"op": "elimina", "id": slide["id"]}, {"op": "elimina", "id": slide["blocks"][0]["id"]},
                   {"op": "duplica", "id": slide["id"]}, {"op": "inserisci", "pagina": slide["id"], "tipo": "paragrafo"}):
            s, r = self.operazioni(op)
            self.assertEqual(s, 400, op)
            self.assertIn("presentazione", r["errore"])
        for op, atteso in (({"op": "sposta", "id": prima, "verso": "giu"}, seconda), ({"op": "elimina", "id": prima}, seconda)):
            s, r = self.operazioni(op, anteprima=True)
            self.assertEqual((s, self.riga(r["corso"])["action"]["target"]), (200, atteso), r)
            self.controlla_pagine(r["corso"])
        s, r = self.operazioni({"op": "inserisci", "pagina": prima, "tipo": "pagina"}, anteprima=True)
        self.assertEqual(self.riga(r["corso"])["action"]["target"], r["corso"]["scenes"][2]["slides"][0]["id"])
        self.assertNotEqual(self.riga(r["corso"])["action"]["target"], prima)
        self.assertEqual(self.operazioni({"op": "elimina", "id": prima})[0], 200)
        self.assertEqual(self.riga(self.corso()["corso"])["action"]["target"], seconda)

    def test_copertina_e_sottotitoli(self):
        self.ripristina()
        corso = self.corso()["corso"]
        fascia = next(d for d in operazioni.giro(corso["scenes"][0]) if d.get("background"))
        src = self.chiama("POST", f"/api/corsi/{self.id}/file?genere=image&est=png", b"x")[1]["src"]
        video = next(x for s in self.parti()[0] for x in blocchi(s) if x["type"] == "video")
        nuovo = self.chiama("POST", f"/api/corsi/{self.id}/file?genere=video&est=mp4", b"v")[1]["src"]
        if fascia["background"]["kind"] == "image":
            self.fail("il pacchetto sintetico non ha copertina")
        self.assertEqual(self.modifica((fascia["id"], "background/src", None, src))[0], 409, "senza immagine non si mette")
        sfondo = {"kind": "image", "src": video["src"], "fit": "cover"}
        fascia["background"] = sfondo
        (self.tmp / "corsi" / self.id / "corso" / "course.json").write_text(json.dumps(corso))
        self.assertEqual(self.modifica((fascia["id"], "background/src", video["src"], nuovo))[0], 400, "un video non fa da copertina")
        self.assertEqual(self.modifica((fascia["id"], "background/src", video["src"], src))[0], 200)
        self.assertTrue(video["captions"])
        self.assertEqual(self.modifica((video["id"], "captions", video["captions"], {}))[0], 400)
        s, r = self.modifica((video["id"], "src", video["src"], nuovo), (video["id"], "captions", video["captions"], None))
        self.assertEqual(s, 200, r)
        self.assertNotIn("captions", next(x for s in self.parti()[0] for x in blocchi(s) if x["type"] == "video"))

    def test_i_trigger_di_stato_seguono_la_carta(self):
        corso = self.corso()["corso"]
        f = operazioni.Fabbrica("semecarte", corso)
        carta = f.testo("<p>retro</p>", 100.0)
        gira = {"id": "trigger-gira", "event": {"type": "stateChange", "targetId": carta["id"], "state": "selected"},
                "actions": [{"type": "setState", "targetId": carta["id"], "state": "hidden"}]}
        uno, due = f.pagina([carta]), f.pagina([])
        uno["triggers"] = [gira]
        corso["scenes"][1]["slides"] = [uno, due]
        girate = lambda c: [[t["event"]["targetId"] for t in s.get("triggers", [])] for s in c["scenes"][1]["slides"]]
        spostata = json.loads(json.dumps(corso))
        operazioni.applica(spostata, {"op": "sposta", "id": carta["id"], "verso": "giu", "seme": "semesposta"}, set())
        self.assertEqual(girate(spostata), [[carta["id"]]])  # la pagina rimasta vuota se ne va, il trigger no
        esito = operazioni.applica(corso, {"op": "duplica", "id": carta["id"], "seme": "semeduplica"}, set())
        self.assertEqual(girate(corso)[0], [carta["id"], esito["nuovo"]])
        self.assertEqual(corso["scenes"][1]["slides"][0]["triggers"][1]["actions"][0]["targetId"], esito["nuovo"])

    def importa(self, dati):
        """Un corso a parte, tolto a fine prova: (cartella del corso, lettura, salvataggio di operazioni)."""
        s, r = self.chiama("POST", "/api/importa", dati)
        self.assertEqual(s, 201, r)
        cid = r["id"]
        self.addCleanup(shutil.rmtree, self.tmp / "corsi" / cid)
        leggi = lambda: self.chiama("GET", f"/api/corsi/{cid}")[1]

        def salva(*ops):
            ops = [{"seme": f"seme{os.urandom(4).hex()}", **o} for o in ops]
            s, r = self.chiama("POST", f"/api/corsi/{cid}/modifiche", {"revisione": leggi()["revisione"], "modifiche": ops})
            self.assertEqual(s, 200, r)
            self.assertEqual(problemi(r["corso"], r["corso"]), [])
            return r

        return self.tmp / "corsi" / cid / "corso", leggi, salva

    @staticmethod
    def carte(corso):
        """(pagina, griglia delle carte) del corso ricco."""
        s = next(x for x in corso["scenes"][1]["slides"] if any(t["event"]["type"] == "stateChange" for t in x.get("triggers", [])))
        return s, operazioni.radice(s)[0][-1]

    @staticmethod
    def girate(corso):
        return [sum(t["event"]["type"] == "stateChange" for t in s.get("triggers", [])) for s in corso["scenes"][1]["slides"]]

    def test_spostare_e_dividere_le_flashcard(self):
        _, leggi, salva = self.importa(ricco())
        pagina, griglia = self.carte(leggi()["corso"])
        primo = operazioni.radice(pagina)[0][0]["id"]
        for op in ({"op": "inserisci", "pagina": pagina["id"], "dopo": primo, "tipo": "pagina"}, {"op": "sposta", "id": griglia["id"], "verso": "su"},
                   {"op": "sposta", "id": griglia["id"], "verso": "giu"}):
            corso = salva(op)["corso"]
            dove = next(s for s in corso["scenes"][1]["slides"] if griglia["id"] in operazioni.tutti_id(s))
            self.assertEqual(sum(t["event"]["type"] == "stateChange" for t in dove["triggers"]), 4, op)
            self.assertEqual(sum(self.girate(corso)), 4, op)

    def test_duplicare_le_flashcard_copia_i_trigger(self):
        _, leggi, salva = self.importa(ricco())
        pagina, griglia = self.carte(leggi()["corso"])
        corso = salva({"op": "duplica", "id": griglia["id"]})["corso"]
        self.assertEqual(sum(self.girate(corso)), 8)
        corso = salva({"op": "duplica", "id": pagina["id"]})["corso"]
        self.assertEqual(sum(self.girate(corso)), 8 + self.girate(corso)[[s["id"] for s in corso["scenes"][1]["slides"]].index(pagina["id"])])

    def test_voce_aggiunta_alle_schede_come_le_altre(self):
        _, leggi, salva = self.importa(ricco())
        corso = leggi()["corso"]
        schede = next(s for s in corso["scenes"][1]["slides"] if s.get("layers") and not operazioni.e_fisarmonica(s))
        bottoni = lambda s: [[b for r in liste for b in r["children"]] for liste in operazioni.righe(s)]
        aspetto = lambda b: {k: b.get(k) for k in operazioni.ASPETTO}
        chiusa, aperta = aspetto(bottoni(schede)[0][0]), aspetto(bottoni(schede)[1][0])
        self.assertNotEqual(chiusa, aperta)
        dopo = next(s for s in salva({"op": "voce-aggiungi", "pagina": schede["id"]})["corso"]["scenes"][1]["slides"] if s["id"] == schede["id"])
        for k, riga in enumerate(bottoni(dopo)):
            self.assertEqual([aspetto(b) for b in riga], [aperta if j == k - 1 else chiusa for j in range(len(riga))], k)
        for prima, poi in zip(bottoni(schede), bottoni(dopo)):
            for a, b in zip(prima, poi):  # i pulsanti di prima cambiano al più in larghezza
                self.assertEqual({**a, "size": 0, "flow": 0}, {**b, "size": 0, "flow": 0})
        # anche una pagina a schede nata qui ha lo stesso aspetto
        nuova = salva({"op": "inserisci", "pagina": schede["id"], "tipo": "schede"})
        nuova = next(s for s in nuova["corso"]["scenes"][1]["slides"] if s["id"] == nuova["esiti"][0]["nuovo"])
        senza_colore = lambda a: {**a, "style": {k: v for k, v in a["style"].items() if k in ("fontFamily", "textTransform")}, "shadow": bool(a["shadow"])}
        self.assertEqual([senza_colore(aspetto(b)) for b in bottoni(nuova)[1]], [senza_colore(aperta), senza_colore(chiusa)])

    def test_i_video_nascosti_non_chiudono_e_la_voce_aperta_eliminata_non_blocca(self):
        _, leggi, salva = self.importa(ricco())
        corso = leggi()["corso"]
        schede = next(s for s in corso["scenes"][1]["slides"] if s.get("layers") and operazioni.media_di(s))
        salva({"op": "voce-elimina", "pagina": schede["id"], "voce": schede["layers"][0]["id"]})

    def test_ogni_operazione_su_ogni_blocco(self):
        for nome, dati in (("base", pacchetto()), ("ricco", ricco())):
            with self.subTest(nome):
                dove, leggi, _ = self.importa(dati)
                if nome == "ricco":
                    slides = leggi()["corso"]["scenes"][1]["slides"]
                    self.assertTrue(any(s.get("backgroundStack") for s in slides) and any(operazioni.media_di(s) for s in slides if s.get("layers")))
                fatte, _, guai = a_tappeto(dove)
                self.assertGreater(fatte, 200)
                self.assertEqual(guai[:5], [], f"{len(guai)} problemi")

    def test_gli_errori_del_core_arrivano_in_italiano(self):
        s, r = self.chiama("POST", "/api/importa", b"PK\x03\x04rotto")
        self.assertEqual((s, r["errore"]), (422, "Il file non è uno zip leggibile: scarica di nuovo il pacchetto SCORM da Rise."))
        dove, leggi, _ = self.importa(pacchetto())
        corso = leggi()["corso"]
        next(s for s in corso["scenes"][1]["slides"] if s.get("layers"))["triggers"][0]["actions"][0]["layerId"] = "layer-00000000-0000-4000-8000-000000000000"
        (dove / "course.json").write_text(json.dumps(corso))
        testo = next(x for x in operazioni.giro(corso["scenes"][1]["slides"]) if x.get("type") == "text")
        s, r = self.chiama("POST", f"/api/corsi/{dove.parent.name}/modifiche", {"revisione": leggi()["revisione"], "modifiche": [
            {"id": testo["id"], "campo": "content/it", "prima": testo["content"]["it"], "dopo": "<p>x</p>"}]})
        self.assertEqual(s, 422, r)
        self.assertIn("punta a qualcosa che non è più in quella pagina", r["errore"])
        for nome in ponte.RIPIEGO:
            self.assertEqual(ponte.in_italiano(nome, "something brand new went wrong"), ponte.RIPIEGO[nome])

    # --- proprietà, tema, lezioni, modelli, anteprima (ponte/estensioni.py) ---

    def nuovo(self, zip_bytes):
        s, r = self.chiama("POST", "/api/importa?nome=altro", zip_bytes)
        self.assertEqual(s, 201, r)
        self.id = r["id"]
        self.addCleanup(shutil.rmtree, self.tmp / "corsi" / r["id"])
        return self.corso()["corso"]

    def salva(self, *ops, rifiutate=0):
        """Le operazioni, salvate: il core valida il corso prima di scriverlo."""
        prima = self.corso()
        lista = [{"seme": f"prova{next(SEMI)}", **o} for o in ops]
        dove = "anteprima" if rifiutate else "modifiche"  # un salvataggio con un rifiuto non scrive niente
        s, r = self.chiama("POST", f"/api/corsi/{self.id}/{dove}", {"revisione": prima["revisione"], "modifiche": lista})
        self.assertEqual(s, 200, r)
        self.assertEqual(sum("errore" in e for e in r["esiti"]), rifiutate, r["esiti"])
        self.assertEqual(problemi(prima["corso"], r["corso"]), [])
        return r["corso"], r["esiti"]

    def test_proprieta_di_corso_pagina_blocco_e_tema(self):
        c = self.nuovo(pacchetto())
        slides = [s for sc in c["scenes"][1:] for s in sc["slides"]]
        quiz = next(s for s in slides if s["type"] == "quiz")
        uno = lambda i, n, v: {"op": "proprieta", "id": i, "nome": n, "valore": v}
        c, _ = self.salva(*[uno("corso", n, v) for n, v in (("titolo", "Nuovo titolo"), ("lingua", "en"), ("navigazione", "locked"), ("indietro", "no"), ("indice", "no"),
                                                             ("video", "mobile"), ("punteggio", "65"), ("tentativi", "2"), ("completamento", "viste:60"))],
                          uno(quiz["id"], "punti", "7"), uno(quiz["id"], "tentativi", "3"), uno(quiz["id"], "giusto", "Bravo"), uno(quiz["id"], "sbagliato", "Riprova"),
                          uno(quiz["id"], "menu", "no"), uno(quiz["id"], "sfondo", "#102030"))
        q = next(s for sc in c["scenes"] for s in sc["slides"] if s["id"] == quiz["id"])
        self.assertEqual(c["metadata"]["title"]["en"], "Nuovo titolo")
        self.assertEqual(c["metadata"]["language"], "en")
        self.assertEqual((c["navigation"]["mode"], c["navigation"]["allowBack"], c["navigation"]["showMenu"], c["navigation"]["videoGuard"]), ("locked", False, False, "mobile"))
        self.assertEqual((c["scoring"]["passingScore"], c["completion"]["courseRules"]), (65.0, [{"type": "percentViewed", "minimum": 60.0}]))
        self.assertEqual((q["question"]["points"], q["question"]["maxAttempts"], q["question"]["feedback"]["incorrect"], q["showInMenu"], q["background"]["color"]),
                         (7.0, 3, {"en": "Riprova"}, False, "#102030"))
        self.assertIn("en", q["question"]["prompt"])
        _, esiti = self.salva(uno("corso", "punteggio", "200"), uno("corso", "navigazione", "a caso"), uno(quiz["id"], "sfondo", "rosso"), rifiutate=3)
        primario = c["theme"]["colors"]["primary"]
        c, _ = self.salva(*[{"op": "tema", "nome": n, "valore": v} for n, v in (("primary", "#aa0011"), ("heading", "Georgia"), ("angoli", "12"), ("ombra", "leggera"), ("pulsanti", "contorno"))])
        testo = json.dumps(c["scenes"])
        self.assertNotIn(primario, testo)
        self.assertIn("#aa0011", testo)
        self.assertEqual(c["theme"]["fonts"]["heading"], "Georgia")
        self.salva({"op": "tema", "nome": "text", "valore": "#aa0011"}, rifiutate=1)

    def test_i_tentativi_non_si_limitano_dove_si_passa_solo_rispondendo_bene(self):
        self.nuovo(pacchetto("restricted"))
        self.salva({"op": "proprieta", "id": "corso", "nome": "tentativi", "valore": "1"}, rifiutate=1)

    def test_lezioni_e_righe_della_presentazione(self):
        c = self.nuovo(pacchetto())
        lezioni = lambda c: [sc for sc in c["scenes"] if not operazioni.presentazione(sc)]
        righe = lambda c: [(b.get("action") or {}).get("target", "avanti") for b in operazioni.giro(c["scenes"][0]["slides"]) if b.get("type") == "button" and b.get("name", "").startswith("Lezione")]
        attese = lambda c: ["avanti", *[sc["slides"][0]["id"] for sc in lezioni(c)][1:]]
        prima = lezioni(c)
        c, _ = self.salva({"op": "lezione-aggiungi", "id": prima[0]["id"]}, {"op": "lezione-duplica", "id": prima[1]["id"]})
        self.assertEqual(len(lezioni(c)), 4)
        self.assertEqual(righe(c), attese(c))
        c, _ = self.salva({"op": "lezione-sposta", "id": lezioni(c)[3]["id"], "verso": "su"}, {"op": "lezione-sposta", "id": lezioni(c)[0]["id"], "verso": "giu"})
        self.assertEqual(righe(c), attese(c))
        c, _ = self.salva(*[{"op": "lezione-elimina", "id": sc["id"]} for sc in lezioni(c)[1:]])
        self.assertEqual((len(lezioni(c)), righe(c)), (1, attese(c)))
        self.salva({"op": "lezione-elimina", "id": lezioni(c)[0]["id"]}, rifiutate=1)

    def test_riordina_voci_risposte_e_trasforma_e_modello(self):
        for genere in ("acc", "tabs"):
            c = self.nuovo(pacchetto())
            s = next(s for sc in c["scenes"] for s in sc["slides"] if s.get("layers") and operazioni.e_fisarmonica(s) == (genere == "acc"))
            nomi = [x["name"] for x in s["layers"]]
            c, _ = self.salva({"op": "voce-aggiungi", "pagina": s["id"]})
            s2 = next(x for sc in c["scenes"] for x in sc["slides"] if x["id"] == s["id"])
            ids = [x["id"] for x in s2["layers"]]
            c, _ = self.salva({"op": "voce-sposta", "pagina": s["id"], "voce": ids[1], "verso": "su"})
            s3 = next(x for sc in c["scenes"] for x in sc["slides"] if x["id"] == s["id"])
            self.assertEqual([x["name"] for x in s3["layers"]][1], nomi[0])
            self.assertEqual([x["visible"] for x in s3["layers"]], [x["visible"] for x in s2["layers"]])
            # ogni pulsante continua ad aprire la voce di cui porta il titolo, in ogni livello
            for dove in [s3, *s3["layers"]]:
                bottoni = [b for r in operazioni.giro(dove["blocks"]) if operazioni.e_riga(r) for b in r["children"]]
                self.assertEqual(len(bottoni), 3, genere)
                for i, b in enumerate(bottoni):
                    self.assertTrue(next(iter(b["label"].values())).startswith(s3["layers"][i]["name"][:10]), (genere, i))
        c = self.nuovo(pacchetto())
        slides = [s for sc in c["scenes"][1:] for s in sc["slides"]]
        quiz = next(s for s in slides if s["type"] == "quiz")
        scelte = [x["id"] for x in quiz["question"]["choices"]]
        c, _ = self.salva({"op": "risposta-sposta", "pagina": quiz["id"], "scelta": scelte[1], "verso": "su"}, {"op": "risposta-aggiungi", "pagina": quiz["id"], "da": scelte[0]})
        q = next(s for sc in c["scenes"] for s in sc["slides"] if s["id"] == quiz["id"])["question"]
        self.assertEqual([x["id"] for x in q["choices"]][:2], scelte[::-1])
        self.assertEqual((q["choices"][2]["text"], q["choices"][2]["correct"]), (q["choices"][1]["text"], False))
        pagina = next(s for s in slides if operazioni.componibile(s) and any(b["type"] == "text" for b in operazioni.radice(s)[0]))
        testo = next(b for b in operazioni.radice(pagina)[0] if b["type"] == "text")
        for a in ("elenco", "avviso", "paragrafo", "titolo"):
            c, _ = self.salva({"op": "trasforma", "id": testo["id"], "in": a})
            self.assertIn("di prova" if "di prova" in json.dumps(testo) else "<", json.dumps([b for b in operazioni.giro(c["scenes"]) if b.get("id") == testo["id"]]))
        altra = c["scenes"][2]["slides"][0]["id"]
        c, _ = self.salva({"op": "sposta-a", "id": testo["id"], "pagina": altra, "dopo": ""})
        arrivo = next(s for sc in c["scenes"] for s in sc["slides"] if s["id"] == altra)
        self.assertIn(testo["id"], [b.get("id") for b in operazioni.giro(arrivo["blocks"])] + [b.get("id") for b in operazioni.giro(c["scenes"][2]["slides"])])
        blocchi = [{"tipo": "titolo", "testo": "T", "livello": "2"}, {"tipo": "elenco", "testo": "a\nb", "elenco": "numerato"}, {"tipo": "avviso", "testo": "Attento\nCorpo", "variante": "attenzione"},
                   {"tipo": "schede", "voci": [["Uno", "x"], ["Due", "y"], ["Tre", "z"]]}, {"tipo": "fisarmonica", "voci": [["Alfa", "x"], ["Beta", "y"]]},
                   {"tipo": "flashcard", "voci": [["Fronte A", "Retro A"], ["Fronte B", "Retro B"], ["Fronte C", "Retro C"]]},
                   {"tipo": "quiz", "testo": "Domanda del modello?", "voci": [["No", "no"], ["Sì", "si"]], "spiegazione": "Perché sì"}, {"tipo": "paragrafo", "testo": "Fine"}]
        c, _ = self.salva({"op": "modello", "pagina": altra, "blocchi": json.dumps(blocchi)})
        tutto = json.dumps(c["scenes"], ensure_ascii=False)
        for atteso in ("<ol>", "Attento", "Tre", "Beta", "Retro C", "Domanda del modello?", "Perché sì", "<p>Fine</p>"):
            self.assertIn(atteso, tutto)
        self.assertNotIn("Nuova domanda", tutto)

    def test_anteprima_col_player_solo_in_lettura_e_solo_col_token(self):
        c = self.nuovo(pacchetto())
        file = Path(os.environ["CORSI_DIR"]) / self.id / "corso" / "course.json"
        su_disco = file.read_bytes()
        seconda = c["scenes"][2]["slides"][0]["id"]
        corpo = {"revisione": self.corso()["revisione"], "modifiche": [{"op": "proprieta", "seme": "bozza1", "id": "corso", "nome": "titolo", "valore": "Bozza </script>"}], "pagina": seconda, "libera": True}
        s, r = self.chiama("POST", f"/api/corsi/{self.id}/prova", corpo)
        self.assertEqual(s, 201, r)
        base = r["url"].removesuffix("index.html")
        nullo = {"Origin": "null"}
        s, pagina = self.chiama("GET", r["url"], intestazioni=nullo)
        self.assertEqual(s, 200)
        self.assertIn(b'name="scormcraft-course" content="scormcraft/course.json"', pagina)
        self.assertIn(b"window.API", pagina)
        self.assertIn(seconda.encode(), pagina)
        s, corso = self.chiama("GET", base + "scormcraft/course.json", intestazioni=nullo)
        self.assertEqual((s, corso["metadata"]["title"]["it"], corso["navigation"]["mode"]), (200, "Bozza </script>", "free"))
        media = next(b["src"] for b in operazioni.giro(corso["scenes"]) if b.get("type") == "video")
        self.assertTrue(media.startswith("scormcraft/media/"))
        self.assertEqual(self.chiama("GET", base + media, intestazioni=nullo)[0], 200)
        self.assertEqual(file.read_bytes(), su_disco)
        for percorso in (base + "scormcraft/media/..%2fcourse.json", base + "assets/../index.html", base + "course.json", "/prova/inventato/index.html"):
            self.assertEqual(self.chiama("GET", percorso, intestazioni=nullo)[0], 404, percorso)
        # l'origine "null" del player non apre il resto del ponte
        for metodo, percorso in (("GET", "/api/corsi"), ("GET", f"/api/corsi/{self.id}"), ("POST", f"/api/corsi/{self.id}/modifiche"), ("POST", base + "index.html")):
            self.assertEqual(self.chiama(metodo, percorso, {} if metodo == "POST" else None, origine=False, intestazioni=nullo)[0], 403, percorso)
        self.assertEqual(self.chiama("GET", r["url"], intestazioni={"Host": "altrove.example"})[0], 403)

    def test_il_builder_sa_del_ponte(self):
        self.assertIn(b'name="scormcraft-ponte"', self.chiama("GET", "/app/index.html")[1])


if __name__ == "__main__":
    unittest.main()
