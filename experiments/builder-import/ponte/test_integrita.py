"""Integrità delle operazioni: collegamenti entranti, completamento, copie. Dati sintetici.

    python3 -m unittest test_integrita        (le prove HTTP vogliono il binario, come test_ponte)
"""
import base64, copy, io, json, sys, unittest, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import operazioni as o
import estensioni  # noqa: E402,F401  (registra le altre operazioni)
import test_ponte  # modulo, non la classe: unittest non deve rieseguirne le prove


def corso(lingua="it"):
    f = o.Fabbrica("corsobase", {"metadata": {"language": lingua}})
    scena = lambda nome, *pagine: {"id": f.id("scene"), "name": nome, "slides": [f.pagina([f.testo(f"<p>{n}</p>", 100.0)], n) for n in pagine]}
    return {"metadata": {"language": lingua}, "variables": [], "navigation": {"mode": "free"},
            "scenes": [scena("Lezione uno", "Pagina A", "Pagina C"), scena("Lezione due", "Pagina B", "Pagina D")]}


def pagine(c):
    return [s for sc in c["scenes"] for s in sc["slides"]]


def blocco(c, tipo, slide, **altro):
    f = o.Fabbrica(f"blocco{len(json.dumps(c))}", c)
    b = f.base(tipo, 80.0, 400.0, 300.0, 56.0, **altro)
    o.radice(slide)[0].append(b)
    return b


def trigger(n, evento, *azioni, **altro):
    return {"id": f"trigger-00000000-0000-4000-8000-{n:012d}", "event": evento, "actions": list(azioni), **altro}


class Collegamenti(unittest.TestCase):
    def setUp(self):
        self.c = corso()
        self.a, self.altra, self.b, self.d = pagine(self.c)
        self.pulsante = blocco(self.c, "button", self.a, label={"it": "Vai avanti"})
        self.clic = trigger(1, {"type": "click", "targetId": self.pulsante["id"]},
                            {"type": "goToSlide", "slideId": self.b["id"]}, {"type": "showFeedback", "message": {"it": "Ciao"}})
        self.a["triggers"] = [self.clic]

    def elimina(self, oid, op="elimina", **altro):
        return o.applica(self.c, {"op": op, "id": oid, "seme": "semeelimina", **altro}, set())

    def rifiutata(self, oid, op="elimina", **altro):
        prima = json.dumps(self.c)
        with self.assertRaises(o.Rifiuto) as r:
            self.elimina(oid, op, **altro)
        self.assertEqual(json.dumps(self.c), prima, "rifiutata = documento identico")
        return r.exception

    def test_trigger_verso_la_pagina_eliminata_serve_una_scelta(self):
        e = self.rifiutata(self.b["id"])
        self.assertIn("Pagina A", str(e))
        self.assertIn("pulsante «Vai avanti»", str(e))
        self.assertEqual(e.dettagli["codice"], "riferimenti")
        self.assertEqual(e.dettagli["scelte"], ["destinazione", "annulla"])
        r = e.dettagli["riferimenti"]
        self.assertEqual([(x["pagina"], x["oggetto"], x["verso"], x["nomeVerso"], x["lezione"]) for x in r],
                         [(self.a["id"], self.pulsante["id"], self.b["id"], "Pagina B", "Lezione uno")])

    def test_destinazione_alternativa_conserva_pulsante_e_altre_azioni(self):
        self.elimina(self.b["id"], destinazione=self.d["id"])
        self.assertNotIn(self.b["id"], o.tutti_id(self.c))
        a = pagine(self.c)[0]
        self.assertIn(self.pulsante["id"], o.tutti_id(a))
        self.assertEqual(a["triggers"], [{**self.clic, "actions": [{"type": "goToSlide", "slideId": self.d["id"]}, self.clic["actions"][1]]}])

    def test_destinazione_non_valida(self):
        for dest in (self.b["id"], "slide-che-non-c-e"):
            self.rifiutata(self.b["id"], destinazione=dest)

    def test_azione_del_pulsante_e_area_cliccabile(self):
        self.a["triggers"] = []
        self.pulsante["action"] = {"type": "goToSlide", "target": self.b["id"]}
        area = blocco(self.c, "hotspot", self.a, action={"type": "goToSlide", "target": self.b["id"]})
        self.assertEqual([x["oggetto"] for x in self.rifiutata(self.b["id"]).dettagli["riferimenti"]], [self.pulsante["id"], area["id"]])
        self.elimina(self.b["id"], destinazione=self.a["id"])
        azioni = [d["action"]["target"] for d in o.giro(self.c) if d.get("action")]
        self.assertEqual(azioni, [self.a["id"]] * 2)

    def test_lezione_con_scena_e_pagina_collegate(self):
        seconda = self.c["scenes"][1]
        self.a["triggers"].append(trigger(2, {"type": "slideStart"}, {"type": "goToScene", "sceneId": seconda["id"]}))
        e = self.rifiutata(seconda["id"], "lezione-elimina")
        self.assertEqual({x["verso"] for x in e.dettagli["riferimenti"]}, {self.b["id"], seconda["id"]})
        self.rifiutata(seconda["id"], "lezione-elimina", destinazione=self.d["id"])  # sta nella lezione che se ne va
        self.elimina(seconda["id"], "lezione-elimina", destinazione=self.altra["id"])
        salti = [a for t in pagine(self.c)[0]["triggers"] for a in t["actions"] if a["type"] == "goToSlide"]
        self.assertEqual([a["slideId"] for a in salti], [self.altra["id"]] * 2)
        self.assertEqual(len(self.c["scenes"]), 1)

    def test_blocco_comandato_da_un_pulsante_della_pagina(self):
        video = blocco(self.c, "video", self.a, src="media/x.mp4", name="Spot")
        saluto = {"type": "showFeedback", "message": {"it": "Ciao"}}
        self.a["triggers"] = [
            trigger(1, {"type": "click", "targetId": self.pulsante["id"]}, {"type": "playMedia", "objectId": video["id"]}, saluto),
            trigger(2, {"type": "slideStart"}, {"type": "setState", "targetId": video["id"], "state": "hidden"}, name="Nascondi all'inizio"),
        ]
        e = self.rifiutata(video["id"])
        for pezzo in ("Pagina A", "il pulsante «Vai avanti» riproduce il video «Spot»", "la regola «Nascondi all'inizio» nasconde"):
            self.assertIn(pezzo, str(e))
        self.assertEqual(e.dettagli["scelte"], ["rimuovi", "annulla"])
        self.assertEqual([(x["tipo"], x["oggetto"], x["verso"], x["sostituibile"]) for x in e.dettagli["riferimenti"]],
                         [("comando", self.pulsante["id"], video["id"], False), ("comando", None, video["id"], False)])
        self.rifiutata(video["id"], destinazione=self.altra["id"])
        self.elimina(video["id"], comandi="rimuovi")
        a = pagine(self.c)[0]
        self.assertNotIn(video["id"], o.tutti_id(a))
        self.assertIn(self.pulsante["id"], o.tutti_id(a))
        self.assertEqual([t["actions"] for t in a["triggers"]], [[saluto]])

    def test_il_pulsante_eliminato_insieme_al_suo_video_non_chiede_niente(self):
        video = blocco(self.c, "video", self.a, src="media/x.mp4")
        self.a["triggers"] = [trigger(1, {"type": "click", "targetId": self.pulsante["id"]}, {"type": "playMedia", "objectId": video["id"]})]
        self.elimina(self.pulsante["id"])
        self.elimina(video["id"])
        self.assertEqual(pagine(self.c)[0]["triggers"], [])

    def test_spostare_l_ultimo_blocco_non_toglie_il_collegamento_in_silenzio(self):
        unico = o.radice(self.d)[0][0]["id"]
        self.clic["actions"][0]["slideId"] = self.d["id"]
        self.rifiutata(unico, "sposta", verso="su")

    def test_completamento_su_variabile_scritta_solo_li(self):
        self.a["triggers"] = []
        var = "var-00000000-0000-4000-8000-000000000001"
        self.c["variables"] = [{"id": var, "name": "fatto", "type": "boolean", "defaultValue": False}]
        self.b["triggers"] = [trigger(3, {"type": "slideStart"}, {"type": "setVariable", "variableId": var, "value": True})]
        self.c["completion"] = {"courseRules": [{"type": "custom", "variableId": var, "operator": "==", "value": True}]}
        for oid, op in ((self.b["id"], "elimina"), (self.c["scenes"][1]["id"], "lezione-elimina")):
            e = self.rifiutata(oid, op, destinazione=self.a["id"])
            self.assertEqual(e.dettagli["scelte"], ["annulla"])
            self.assertEqual(e.dettagli["riferimenti"][0]["tipo"], "completamento")
        # anche quando a scriverla è il clic su un blocco eliminato
        bottone = blocco(self.c, "button", self.b, label={"it": "Fatto"})
        self.b["triggers"][0]["event"] = {"type": "click", "targetId": bottone["id"]}
        self.rifiutata(bottone["id"])

    def test_completamento_su_un_numero_minimo_di_pagine(self):
        self.a["triggers"] = []
        self.c["completion"] = {"courseRules": [{"type": "slidesVisited", "minimum": 4}]}
        self.assertEqual(self.rifiutata(self.b["id"]).dettagli["riferimenti"][0]["tipo"], "completamento")
        self.c["completion"]["courseRules"][0]["minimum"] = 3
        self.elimina(self.b["id"])

    def test_senza_piu_domande_il_punteggio_non_blocca_il_completamento(self):
        self.a["triggers"] = []
        quiz = o.Fabbrica("semedomanda", self.c).quiz(False)
        self.c["scenes"][1]["slides"].append(quiz)
        self.c["completion"] = {"courseRules": [{"type": "scoreAtLeast", "minimum": 80.0}], "logicOperator": "all"}
        for oid, op in ((quiz["id"], "elimina"), (self.c["scenes"][1]["id"], "lezione-elimina")):
            c = copy.deepcopy(self.c)
            esito = o.applica(c, {"op": op, "id": oid, "seme": "semeelimina"}, set())
            self.assertEqual(c["completion"]["courseRules"], [{"type": "allSlides"}], op)
            self.assertIn("domande", esito["avviso"])

    def test_variabile_scritta_e_letta_solo_nella_pagina_che_se_ne_va(self):
        self.a["triggers"] = []
        f = o.Fabbrica("semeblocco", self.c)
        f.blocca(self.b, [[{"type": "quizPass"}]], "domanda superata")
        self.elimina(self.b["id"])
        self.assertEqual(self.c["variables"], [])


class Copie(unittest.TestCase):
    def duplica(self, c, oid, op="duplica"):
        return o.applica(c, {"op": op, "id": oid, "seme": "semecopia"}, set())["nuovo"]

    def test_testi_uguali_a_un_id_restano(self):
        c = corso()
        a = pagine(c)[0]
        testo = o.radice(a)[0][0]
        b = blocco(c, "button", a, label={"it": testo["id"]}, name=a["id"], action={"type": "openUrl", "target": "https://esempio.it/x.pdf"})
        video = blocco(c, "video", a, src=f"media/{testo['id']}")
        nuova = self.duplica(c, a["id"])
        copia = next(s for s in pagine(c) if s["id"] == nuova)
        _, bc, vc = o.radice(copia)[0]
        self.assertEqual((bc["label"], bc["name"], bc["action"], vc["src"]), (b["label"], a["id"], b["action"], video["src"]))
        self.assertNotIn(bc["id"], (b["id"], testo["id"]))

    def test_corso_in_indonesiano(self):
        c = corso("id")  # la lingua ha lo stesso nome del campo «id»
        a = pagine(c)[0]
        testo = o.radice(a)[0][0]
        for op, oid in (("duplica", testo["id"]), ("duplica", a["id"]), ("lezione-duplica", c["scenes"][0]["id"])):
            self.duplica(c, oid, op)
        testi = [d["content"]["id"] for d in o.giro(c) if "content" in d]
        self.assertTrue(all(t.startswith("<p>") for t in testi), testi)
        self.assertNotIn("<p>Pagina A</p>", o.tutti_id(c))

    def test_riferimenti_interni_esterni_e_zone(self):
        c = corso()
        a, altra, b, _ = pagine(c)
        area = blocco(c, "hotspot", a, action={"type": "goToSlide", "target": altra["id"]})
        fuori = blocco(c, "button", a, label={"it": "Esci"}, action={"type": "goToSlide", "target": b["id"]},
                       a11y={"ariaDescribedBy": area["id"]})
        a["triggers"] = [trigger(1, {"type": "click", "targetId": fuori["id"]}, {"type": "goToSlide", "slideId": a["id"]})]
        a["question"] = {"zones": [{"id": "zona-uno", "label": {"it": "Z"}}], "items": [{"id": "voce-uno", "label": {"it": "V"}, "zone": "zona-uno"}]}
        nuova = self.duplica(c, c["scenes"][0]["id"], "lezione-duplica")
        a2, altra2 = next(sc for sc in c["scenes"] if sc["id"] == nuova)["slides"]
        _, area2, fuori2 = o.radice(a2)[0]
        self.assertEqual(area2["action"]["target"], altra2["id"])  # interno
        self.assertEqual(fuori2["action"]["target"], b["id"])  # esterno
        self.assertEqual(fuori2["a11y"]["ariaDescribedBy"], area2["id"])
        self.assertEqual(a2["triggers"][0]["event"]["targetId"], fuori2["id"])
        self.assertEqual(a2["triggers"][0]["actions"][0]["slideId"], a2["id"])
        self.assertEqual(a2["question"]["items"][0]["zone"], a2["question"]["zones"][0]["id"])

    def test_variabili_di_pagina_si_copiano_quelle_del_corso_no(self):
        c = corso()
        a = pagine(c)[0]
        propria, condivisa = "var-00000000-0000-4000-8000-00000000000a", "var-00000000-0000-4000-8000-00000000000b"
        c["variables"] = [{"id": v, "name": v[-1], "type": "boolean", "defaultValue": False} for v in (propria, condivisa)]
        c["completion"] = {"courseRules": [{"type": "custom", "variableId": condivisa, "operator": "==", "value": True}]}
        a["triggers"] = [trigger(1, {"type": "slideStart"}, {"type": "setVariable", "variableId": v, "value": True}) for v in (propria, condivisa)]
        nuova = self.duplica(c, a["id"])
        scritte = [t["actions"][0]["variableId"] for t in next(s for s in pagine(c) if s["id"] == nuova)["triggers"]]
        self.assertNotEqual(scritte[0], propria)
        self.assertEqual(scritte[1], condivisa)
        self.assertEqual(len(c["variables"]), 3)

    def test_il_blocco_duplicato_tiene_anche_i_trigger_di_fine_media(self):
        c = corso()
        a = pagine(c)[0]
        video = blocco(c, "video", a, src="media/x.mp4")
        a["triggers"] = [trigger(1, {"type": "mediaComplete", "objectId": video["id"]}, {"type": "showFeedback", "message": {"it": "Visto"}})]
        nuovo = self.duplica(c, video["id"])
        self.assertEqual([t["event"]["objectId"] for t in pagine(c)[0]["triggers"]], [video["id"], nuovo])


def avanti(c, slide, *requisiti):
    """Il blocco come da contratto con l'importatore: ogni requisito è una lista di eventi alternativi."""
    nuova = lambda tipo, valore: c["variables"].append({"id": f"var-00000000-0000-4000-8000-{len(c['variables']):012d}", "name": f"v{len(c['variables'])}",
                                                        "type": tipo, "defaultValue": valore}) or c["variables"][-1]["id"]
    fatto, n, tt = nuova("boolean", False), len(requisiti), slide.setdefault("triggers", [])
    metti = lambda evento, azioni, se=None: tt.append(trigger(100 + len(tt) + 100 * len(c["variables"]), evento, *azioni, **({"conditions": [se]} if se else {})))
    uguale = lambda v, operatore, valore: {"variableId": v, "operator": operatore, "value": valore}
    scrivi = lambda v, valore, **altro: {"type": "setVariable", "variableId": v, "value": valore, **altro}
    apri = [{"type": "unlockNavigation", "direction": "next"}, scrivi(fatto, True)]
    metti({"type": "slideStart"}, [{"type": "lockNavigation", "direction": "next"}], uguale(fatto, "==", False))
    if n == 1:
        for e in requisiti[0]:
            metti(e, apri)
        return
    conta = nuova("number", 0)
    for eventi in requisiti:
        visto = nuova("boolean", False)
        for e in eventi:
            metti(e, [scrivi(visto, True), scrivi(conta, 1, operator="add")], uguale(visto, "==", False))
    for eventi in requisiti:
        for e in eventi:
            metti(e, apri, uguale(conta, ">=", n))


def aperta(c, slide, *eventi):
    """Dopo questi eventi «Avanti» è libero? Trigger in ordine, condizioni valutate via via."""
    var = {v["id"]: v["defaultValue"] for v in c["variables"]}
    chiusa = False
    vale = {"==": lambda a, b: a == b, ">=": lambda a, b: a >= b}
    for e in ({"type": "slideStart"}, *eventi):
        for t in slide.get("triggers", []):
            if t["event"] == e and t.get("enabled", True) and all(vale[x["operator"]](var[x["variableId"]], x["value"]) for x in t.get("conditions", [])):
                for a in t["actions"]:
                    if a["type"] == "setVariable":
                        var[a["variableId"]] = var[a["variableId"]] + a["value"] if a.get("operator") == "add" else a["value"]
                    chiusa = {"lockNavigation": True, "unlockNavigation": False}.get(a["type"], chiusa)
    return not chiusa


visto = lambda b: {"type": "mediaComplete", "objectId": b["id"]}
girata = lambda b: {"type": "stateChange", "targetId": b["id"], "state": "selected"}


class Avanti(unittest.TestCase):
    def setUp(self):
        self.c = corso()
        self.c["navigation"] = {"mode": "linear", "allowSkip": False, "videoGuard": "always"}
        self.a, self.altra = pagine(self.c)[:2]
        self.v1, self.v2 = (blocco(self.c, "video", self.a, src="media/x.mp4") for _ in range(2))

    def op(self, azione, oid=None, c=None, **altro):
        return o.applica(c or self.c, {"op": azione, "id": oid, "seme": "semeavanti", **altro}, {"media/x.mp4"})

    def pagina(self, i=0):
        return pagine(self.c)[i]

    def test_tolto_un_video_resta_da_vedere_l_altro(self):
        avanti(self.c, self.a, [visto(self.v1)], [visto(self.v2)])
        self.op("elimina", self.v1["id"])
        self.assertFalse(aperta(self.c, self.pagina()))
        self.assertTrue(aperta(self.c, self.pagina(), visto(self.v2)), "pagina chiusa per sempre")
        self.assertEqual([v["type"] for v in self.c["variables"]], ["boolean"])

    def test_tolti_tutti_i_video_non_resta_il_blocco(self):
        avanti(self.c, self.a, [visto(self.v1)], [visto(self.v2)])
        self.op("elimina", self.v1["id"])
        self.op("elimina", self.v2["id"])
        self.assertEqual((self.pagina().get("triggers", []), self.c["variables"]), ([], []))

    def test_un_video_in_piu_va_visto_anche_lui(self):
        o.radice(self.a)[0].remove(self.v2)
        avanti(self.c, self.a, [visto(self.v1)])
        nuovo = {"id": self.op("duplica", self.v1["id"])["nuovo"]}
        a = self.pagina()
        self.assertFalse(aperta(self.c, a, visto(self.v1)))
        self.assertFalse(aperta(self.c, a, visto(nuovo)))
        self.assertFalse(aperta(self.c, a, visto(self.v1), visto(self.v1)), "rivedere lo stesso non conta due volte")
        self.assertTrue(aperta(self.c, a, visto(self.v1), visto(nuovo)))

    def test_le_interazioni_restano_quando_cambia_un_media(self):
        o.radice(self.a)[0].remove(self.v2)
        carta = blocco(self.c, "button", self.a, label={"it": "Gira"})
        domanda = [{"type": "quizPass"}, {"type": "quizFail"}]
        avanti(self.c, self.a, [visto(self.v1)], [girata(carta)], domanda)
        self.op("elimina", self.v1["id"])
        a = self.pagina()
        self.assertFalse(aperta(self.c, a, girata(carta)))
        for risposta in domanda:  # giusta o sbagliata: resta un solo requisito
            self.assertTrue(aperta(self.c, a, girata(carta), risposta))

    def test_la_carta_eliminata_o_spostata_porta_via_il_suo_requisito(self):
        o.radice(self.a)[0].remove(self.v2)
        video = visto(self.v1)
        carte = [blocco(self.c, "button", self.a, label={"it": f"Gira {i}"}) for i in range(2)]
        avanti(self.c, self.a, [video], [girata(carte[0])], [girata(carte[1])])
        con = copy.deepcopy(self.c)
        self.op("elimina", carte[0]["id"])
        self.assertFalse(aperta(self.c, self.pagina(), video))
        self.assertTrue(aperta(self.c, self.pagina(), video, girata(carte[1])), "pagina chiusa per sempre")
        self.op("sposta-a", carte[1]["id"], c=con, pagina=self.altra["id"], dopo="")
        prima, dopo = pagine(con)[:2]
        self.assertTrue(aperta(con, prima, video, girata(carte[0])))
        self.assertFalse(aperta(con, dopo))
        self.assertTrue(aperta(con, dopo, girata(carte[1])))

    def test_la_carta_duplicata_non_falsa_il_conteggio(self):
        o.radice(self.a)[0][1:] = []
        carte = [blocco(self.c, "button", self.a, label={"it": f"Gira {i}"}) for i in range(2)]
        avanti(self.c, self.a, [girata(carte[0])], [girata(carte[1])])
        nuova = {"id": self.op("duplica", carte[0]["id"])["nuovo"]}
        self.assertFalse(aperta(self.c, self.pagina(), girata(carte[0]), girata(nuova)))

    def test_eliminare_una_voce_toglie_il_suo_requisito(self):
        f = o.Fabbrica("semeschede", self.c)
        schede = f.schede("Schede")
        self.c["scenes"][0]["slides"].insert(1, schede)
        livelli = [{"type": "layerStart", "layerId": x["id"]} for x in schede["layers"]]
        avanti(self.c, schede, *([e] for e in livelli))
        self.op("voce-elimina", pagina=schede["id"], voce=livelli[0]["layerId"])
        s = self.pagina(1)
        self.assertFalse(aperta(self.c, s))
        self.assertTrue(aperta(self.c, s, livelli[1]), "pagina chiusa per sempre")

    def test_il_blocco_fatto_in_studio_non_si_riscrive(self):
        clic = blocco(self.c, "button", self.a, label={"it": "Ho letto"})
        suo = [trigger(1, {"type": "slideStart"}, {"type": "lockNavigation", "direction": "next"}),
               trigger(2, {"type": "click", "targetId": clic["id"]}, {"type": "unlockNavigation", "direction": "next"})]
        self.a["triggers"] = copy.deepcopy(suo)
        self.op("elimina", self.v1["id"])
        self.assertEqual(self.pagina()["triggers"], suo)

    def test_navigazione_libera_spegne_anche_il_blocco_delle_interazioni(self):
        o.radice(self.a)[0].clear()
        carta = blocco(self.c, "button", self.a, label={"it": "Gira"})
        avanti(self.c, self.a, [girata(carta)])
        o.applica_blocchi({**self.c, "navigation": {"mode": "free"}}, self.a)
        self.assertTrue(aperta(self.c, self.a))


    def test_con_la_protezione_spenta_non_si_aspetta_il_video_ma_il_resto_si(self):
        o.radice(self.a)[0].remove(self.v2)
        carte = [blocco(self.c, "button", self.a, label={"it": f"Gira {i}"}) for i in range(2)]
        video, domanda = visto(self.v1), [{"type": "quizPass"}, {"type": "quizFail"}]
        avanti(self.c, self.a, [video], [girata(carte[0])], [girata(carte[1])], domanda)
        tutto = [girata(carte[0]), girata(carte[1]), domanda[0]]
        proprieta = lambda nome, valore: self.op("proprieta", "corso", nome=nome, valore=valore)
        for spento in ("off", "mobile"):
            proprieta("video", spento)
            self.assertTrue(aperta(self.c, self.pagina(), *tutto), spento)
            self.assertFalse(aperta(self.c, self.pagina(), video, *tutto[1:]), "il video non vale per una carta")
        self.op("elimina", carte[0]["id"])  # il blocco si riscrive: la scelta resta
        self.assertTrue(aperta(self.c, self.pagina(), *tutto[1:]))
        self.assertFalse(aperta(self.c, self.pagina(), video, domanda[0]))
        proprieta("video", "always")
        self.assertFalse(aperta(self.c, self.pagina(), *tutto[1:]))
        self.assertTrue(aperta(self.c, self.pagina(), video, *tutto[1:]))

    def test_con_la_protezione_spenta_l_audio_si_aspetta_ancora(self):
        o.radice(self.a)[0].remove(self.v2)
        audio = blocco(self.c, "audio", self.a, src="media/x.mp3")
        avanti(self.c, self.a, [visto(self.v1)], [visto(audio)])
        self.op("proprieta", "corso", nome="video", valore="off")
        self.assertFalse(aperta(self.c, self.pagina()))
        self.assertTrue(aperta(self.c, self.pagina(), visto(audio)))


def con_pulsanti():
    """Tre lezioni di due pagine, navigazione ristretta. La prima pagina ha un blocco di Avanti e un pulsante che porta
    alla terza lezione come lo scrive l'importatore (rise.rs `hold_jumps`): un trigger che aspetta di esserci arrivati."""
    c = corso()
    c["navigation"] = {"mode": "linear", "allowSkip": False, "videoGuard": "always"}
    f = o.Fabbrica("terzalez", c)
    pagina = lambda n: f.pagina([f.testo(f"<p>{n}</p>", 100.0)], n)
    c["scenes"].append({"id": f.id("scene"), "name": "Lezione tre", "slides": [pagina("Pagina E"), pagina("Pagina F")]})
    a, _, _, _, e, _ = pagine(c)
    video = blocco(c, "video", a, src="media/x.mp4")
    avanti(c, a, [visto(video)])
    pulsante = blocco(c, "button", a, label={"it": "Vai alla tre"})
    var = "var-00000000-0000-4000-8000-0000000000ee"
    c["variables"].append({"id": var, "name": "Lezione raggiunta 3", "type": "boolean", "defaultValue": False})
    e["triggers"] = [trigger(500, {"type": "slideStart"}, {"type": "setVariable", "variableId": var, "value": True})]
    a["triggers"].append(trigger(501, {"type": "click", "targetId": pulsante["id"]}, {"type": "goToSlide", "slideId": e["id"]},
                                 conditions=[{"variableId": var, "operator": "==", "value": True}]))
    return c, pulsante, video


def porta(c, pulsante):
    """(pagina d'arrivo, che cosa serve) per un pulsante: None = si apre sempre, altrimenti le pagine che scrivono la variabile."""
    s = next(s for s in pagine(c) if pulsante["id"] in o.tutti_id(s["blocks"]))
    b = next(d for d in o.giro(s["blocks"]) if d.get("id") == pulsante["id"])
    salti = [(a["slideId"], t.get("conditions", [])) for t in s.get("triggers", []) if t["event"].get("targetId") == b["id"]
             for a in t["actions"] if a["type"] == "goToSlide"]
    if b.get("action", {}).get("type") == "goToSlide":
        salti.append((b["action"]["target"], []))
    assert len(salti) == 1, salti
    meta, condizioni = salti[0]
    if not condizioni:
        return meta, None
    var = condizioni[0]["variableId"]
    return meta, [p["name"] for p in pagine(c) if any(a.get("variableId") == var and a.get("value") is True
                                                     for t in p.get("triggers", []) for a in t["actions"])]


class Pulsanti(unittest.TestCase):
    def setUp(self):
        self.c, self.pulsante, self.video = con_pulsanti()
        self.p = pagine(self.c)

    def op(self, azione, oid, **altro):
        return o.applica(self.c, {"op": azione, "id": oid, "seme": "semeporta", **altro}, {"media/x.mp4"})

    def cambia(self, meta, **altro):
        return self.op("pulsante-destinazione", self.pulsante["id"], destinazione=meta["id"], **altro)

    def test_cambia_la_destinazione_con_la_condizione_giusta(self):
        a, c, b, _, e, _ = self.p
        self.assertEqual(porta(self.c, self.pulsante), (e["id"], ["Pagina E"]))
        self.assertIn("raggiunta", self.cambia(b)["avviso"])  # più avanti: quando ci si è già arrivati
        self.assertEqual(porta(self.c, self.pulsante), (b["id"], ["Pagina B"]))
        self.cambia(c)  # la pagina dopo: si apre col blocco di questa pagina
        self.assertEqual(porta(self.c, self.pulsante), (c["id"], ["Pagina A"]))
        self.cambia(a)  # indietro o qui: un'azione del pulsante, senza trigger
        self.assertEqual(porta(self.c, self.pulsante), (a["id"], None))
        self.assertEqual([x["name"] for x in self.c["variables"] if "raggiunta" in x["name"]], [], "le variabili orfane se ne vanno")
        self.cambia(e)
        self.assertEqual(porta(self.c, self.pulsante), (e["id"], ["Pagina E"]))

    def test_con_la_navigazione_libera_basta_l_azione(self):
        self.c["navigation"] = {"mode": "free", "allowSkip": True}
        for t in self.p[0]["triggers"][:]:
            if any(a["type"] == "lockNavigation" for a in t["actions"]):
                self.p[0]["triggers"].remove(t)
        self.cambia(self.p[3])
        self.assertEqual(porta(self.c, self.pulsante), (self.p[3]["id"], None))

    def test_cambiando_navigazione_il_pulsante_cambia_forma(self):
        e = self.p[4]["id"]
        o.applica(self.c, {"op": "proprieta", "id": "corso", "nome": "navigazione", "valore": "free", "seme": "semeporta"}, set())
        self.assertEqual(porta(self.c, self.pulsante), (e, None))
        o.applica(self.c, {"op": "proprieta", "id": "corso", "nome": "navigazione", "valore": "linear", "seme": "semeritorno"}, set())
        self.assertEqual(porta(self.c, self.pulsante)[0], e)
        self.assertEqual(len(porta(self.c, self.pulsante)[1]), 1)

    def test_solo_i_pulsanti_che_portano_a_una_pagina(self):
        prima = json.dumps(self.c)
        altro = blocco(self.c, "button", self.p[0], label={"it": "Apri"}, action={"type": "openUrl", "target": "https://esempio.it"})
        prima = json.dumps(self.c)
        for oid, meta in ((altro["id"], self.p[1]["id"]), (self.video["id"], self.p[1]["id"]), (self.pulsante["id"], "slide-che-non-c-e")):
            with self.assertRaises(o.Rifiuto):
                self.op("pulsante-destinazione", oid, destinazione=meta)
        self.assertEqual(json.dumps(self.c), prima)


class Destinazioni(unittest.TestCase):
    """Eliminando la lezione dove porta un pulsante in avanti: ogni destinazione proposta deve riuscire."""
    def setUp(self):
        self.c, self.pulsante, self.video = con_pulsanti()
        self.tre = self.c["scenes"][2]["id"]

    def elimina(self, c, **altro):
        return o.applica(c, {"op": "lezione-elimina", "id": self.tre, "seme": "semevia1", **altro}, {"media/x.mp4"})

    def rifiuto(self, c, **altro):
        prima = json.dumps(c)
        with self.assertRaises(o.Rifiuto) as r:
            self.elimina(c, **altro)
        self.assertEqual(json.dumps(c), prima)
        return r.exception

    def test_ogni_destinazione_proposta_riesce(self):
        r = self.rifiuto(self.c)
        self.assertEqual(r.dettagli["scelte"], ["destinazione", "annulla"])
        self.assertEqual(r.dettagli["destinazioni"], [s["id"] for s in pagine(self.c)[:4]])
        for meta in r.dettagli["destinazioni"]:
            c = copy.deepcopy(self.c)
            self.elimina(c, destinazione=meta)
            self.assertEqual(porta(c, self.pulsante)[0], meta)

    def test_se_nessuna_va_bene_lo_dice_e_non_ne_propone(self):
        self.c["completion"] = {"courseRules": [{"type": "slidesVisited", "minimum": 5}], "logicOperator": "all"}
        r = self.rifiuto(self.c)
        self.assertEqual(r.dettagli["scelte"], ["annulla"])
        self.assertIn("Nessuna pagina", str(r))
        self.assertIn("5 pagine", str(r))
        self.assertIn("completamento", [x["tipo"] for x in r.dettagli["riferimenti"]])

    def test_collegamenti_e_comandi_insieme_si_risolvono_entrambi(self):
        e = pagine(self.c)[4]
        video = blocco(self.c, "video", e, src="media/x.mp4")
        a = pagine(self.c)[0]
        comando = trigger(700, {"type": "click", "targetId": self.pulsante["id"]}, {"type": "playMedia", "targetId": video["id"]})
        a["triggers"].append(comando)
        r = self.rifiuto(self.c)
        self.assertEqual(r.dettagli["scelte"], ["destinazione", "rimuovi", "annulla"])
        meta = r.dettagli["destinazioni"][1]
        self.assertEqual(self.rifiuto(self.c, destinazione=meta).dettagli["scelte"], ["rimuovi", "annulla"])
        self.elimina(self.c, destinazione=meta, comandi="rimuovi")
        self.assertEqual(porta(self.c, self.pulsante)[0], meta)


def fuori_pagina(c):
    """Le azioni che il core rifiuterebbe: comandano qualcosa che non è nella loro pagina."""
    return [a["type"] for s in pagine(c) for t in s.get("triggers", []) for a in t["actions"]
            for k in o.BERSAGLIO if a.get(k) and a[k] not in o.tutti_id([s.get("blocks", []), s.get("layers", [])])]


class ComandiSeparati(unittest.TestCase):
    """Spostare un blocco lontano da ciò che comanda, o da chi lo comanda."""
    def setUp(self):
        self.c = corso()
        self.a, _, self.b, _ = pagine(self.c)
        self.testo = blocco(self.c, "text", self.a, content={"it": "<p>Ferma l'audio</p>"})
        self.video = blocco(self.c, "video", self.a, src="media/x.mp4")
        self.a["triggers"] = [trigger(1, {"type": "click", "targetId": self.testo["id"]}, {"type": "pauseMedia", "targetId": self.video["id"]},
                                      {"type": "setVariable", "variableId": "var-00000000-0000-4000-8000-000000000001", "value": True})]
        self.c["variables"] = [{"id": "var-00000000-0000-4000-8000-000000000001", "name": "v", "type": "boolean", "defaultValue": False}]

    def op(self, c, **op):
        return o.applica(c, {"seme": "semesposta", **op}, {"media/x.mp4"})

    def test_rifiuta_subito_e_in_modo_leggibile(self):
        for op in ({"op": "sposta", "id": self.video["id"], "verso": "giu"}, {"op": "sposta-a", "id": self.testo["id"], "pagina": self.b["id"], "dopo": ""}):
            c = copy.deepcopy(self.c)
            with self.assertRaises(o.Rifiuto) as r:
                self.op(c, **op)
            self.assertEqual(c, self.c)
            self.assertEqual(r.exception.dettagli["scelte"], ["rimuovi", "annulla"])
            uso = r.exception.dettagli["riferimenti"][0]
            self.assertEqual((uso["tipo"], uso["oggetto"], uso["verso"], uso["verbo"]), ("comando", self.testo["id"], self.video["id"], "mette in pausa"))
            self.assertIn("Ferma l'audio", str(r.exception))
            self.assertIn("stessa pagina", str(r.exception))

    def test_togliendo_il_comando_si_sposta(self):
        self.op(self.c, op="sposta", id=self.video["id"], verso="giu", comandi="rimuovi")
        self.assertEqual(fuori_pagina(self.c), [])
        azioni = [a["type"] for s in pagine(self.c) for t in s.get("triggers", []) for a in t["actions"]]
        self.assertEqual(azioni, ["setVariable"])  # il resto del trigger resta, sulla pagina dove è finito il blocco


class Soglia(unittest.TestCase):
    """Il corso registrato da un quiz (rise.rs `completion`): la soglia sta in `scoring` e nella regola «punteggio
    almeno», le domande fuori da quel quiz valgono 0."""
    def setUp(self):
        self.c = corso()
        f = o.Fabbrica("semequiz", self.c)
        self.esame, self.altra = f.quiz(False), f.quiz(False)
        self.altra["question"]["points"] = 0.0
        self.esito = {"id": f.id("slide"), "name": "Punteggio", "type": "results", "passingScore": 70.0, "blocks": []}
        self.c["scenes"][1]["slides"] += [self.altra, self.esame, self.esito]
        self.c["scoring"] = {"mode": "graded", "passingScore": 70.0}
        self.c["completion"] = {"courseRules": [{"type": "allSlides"}, {"type": "scoreAtLeast", "minimum": 70.0}], "logicOperator": "all"}

    def op(self, **op):
        return o.applica(self.c, {"seme": "semesoglia", **op}, set())

    def poni(self, oid, nome, valore):
        return self.op(op="proprieta", id=oid, nome=nome, valore=valore)

    def regole(self):
        return [(r["type"], r.get("minimum")) for r in self.c["completion"]["courseRules"]]

    def test_la_soglia_dal_pannello_cambia_anche_la_regola(self):
        self.poni("corso", "punteggio", "90")
        self.assertEqual((self.c["scoring"]["passingScore"], self.regole(), self.esito["passingScore"]), (90.0, [("allSlides", None), ("scoreAtLeast", 90.0)], 90.0))

    def test_una_regola_diversa_fatta_in_studio_resta(self):
        self.c["completion"]["courseRules"][1]["minimum"] = 55.0
        self.poni("corso", "punteggio", "90")
        self.assertEqual(self.regole()[1], ("scoreAtLeast", 55.0))

    def test_cambiare_completamento_non_toglie_la_soglia(self):
        self.poni("corso", "completamento", "viste:60")
        self.assertEqual(self.regole(), [("percentViewed", 60.0), ("scoreAtLeast", 70.0)])
        self.poni("corso", "completamento", "pagine")
        self.assertEqual((self.regole(), self.c["completion"]["logicOperator"]), ([("allSlides", None), ("scoreAtLeast", 70.0)], "all"))

    def test_senza_piu_domande_con_punti_il_corso_resta_completabile(self):
        for op in ({"op": "elimina", "id": self.esame["id"]}, {"op": "proprieta", "id": self.esame["id"], "nome": "punti", "valore": "0"}):
            self.setUp()
            esito = self.op(**op)
            self.assertEqual(self.regole(), [("allSlides", None)], op)
            self.assertIn("punteggio", esito["avviso"])
            self.assertEqual(self.c["scoring"]["passingScore"], 70.0)

    ORIGINE = [{"rule": "tracking", "type": "rule/tracking", "mode": "quiz", "reporting": "passed-incomplete"}]

    def con_origine(self, origine=ORIGINE, **op):
        return o.applica(self.c, {"seme": f"semeorig{len(self.c['variables'])}{op['op']}".replace("-", ""), **op}, set(), origine)

    def test_la_soglia_torna_quando_tornano_i_punti(self):
        passi = [{"op": "elimina", "id": self.esame["id"]}, {"op": "proprieta", "id": self.altra["id"], "nome": "punti", "valore": "10"}]
        self.con_origine(**passi[0])
        self.assertEqual(self.regole(), [("allSlides", None)])
        esito = self.con_origine(**passi[1])
        self.assertEqual(self.regole(), [("allSlides", None), ("scoreAtLeast", 70.0)])
        self.assertIn("70%", esito["avviso"])

    def test_la_soglia_torna_con_una_domanda_inserita(self):
        self.con_origine(op="elimina", id=self.esame["id"])
        self.con_origine(op="inserisci", tipo="quiz", pagina=self.esito["id"], dopo=self.esito["id"])
        self.assertEqual(self.regole()[1], ("scoreAtLeast", 70.0))

    def test_non_si_aggiunge_dove_rise_non_la_chiedeva(self):
        for origine in ([], [{**self.ORIGINE[0], "reporting": "completed-failed"}], [{**self.ORIGINE[0], "mode": "course"}]):
            self.setUp()
            self.op(op="proprieta", id=self.esame["id"], nome="punti", valore="0")
            self.con_origine(origine, op="proprieta", id=self.esame["id"], nome="punti", valore="5")
            self.assertEqual(self.regole(), [("allSlides", None)], origine)

    QUIZ = [*ORIGINE, {"rule": "quiz", "type": "rule/quiz", "tracked": True, "applied": True}]

    def punti_nuovi(self):
        vecchie = {self.esame["id"], self.altra["id"]}
        return [s["question"]["points"] for s in pagine(self.c) if s["type"] == "quiz" and s["id"] not in vecchie]

    def test_una_domanda_nuova_fuori_dal_quiz_finale_vale_zero(self):
        prima = pagine(self.c)[0]["id"]
        for op in ({"op": "inserisci", "tipo": "quiz", "pagina": prima, "dopo": prima},
                   {"op": "modello", "pagina": prima, "blocchi": json.dumps([{"tipo": "quiz"}])}):
            self.setUp()
            prima = op["pagina"] = pagine(self.c)[0]["id"]
            esito = self.con_origine(self.QUIZ, **op)
            self.assertEqual(self.punti_nuovi(), [0.0], op["op"])
            self.assertIn("vale 0 punti", esito["avviso"])
            self.assertNotIn("10 punti", esito["avviso"])

    def test_dentro_il_quiz_finale_o_senza_quiz_che_registra_vale_dieci(self):
        for origine, pagina in ((self.QUIZ, lambda: self.esito["id"]), (self.ORIGINE, lambda: pagine(self.c)[0]["id"]), ([], lambda: pagine(self.c)[0]["id"])):
            self.setUp()
            dove = pagina()
            self.con_origine(origine, op="inserisci", tipo="quiz", pagina=dove, dopo=dove)
            self.assertEqual(self.punti_nuovi(), [10.0], origine)

    def test_finche_una_domanda_da_punti_la_soglia_resta(self):
        self.altra["question"]["points"] = 5.0
        self.op(op="elimina", id=self.esame["id"])
        self.assertEqual(self.regole()[1], ("scoreAtLeast", 70.0))


class NuoveDaAprire(unittest.TestCase):
    """Dove Rise teneva «Continua» finché tutte le voci o le carte non erano aperte, lo stesso vale per quelle nuove."""
    def setUp(self):
        self.c = corso()
        self.c["navigation"] = {"mode": "linear", "allowSkip": False, "videoGuard": "always"}
        self.f = o.Fabbrica("semevoci", self.c)

    def pagina(self, s):
        self.c["scenes"][0]["slides"].insert(0, s)
        return s

    def schede(self, quante=None):
        s = self.pagina(self.f.schede("Voci"))
        eventi = [{"type": "layerStart", "layerId": x["id"]} for x in s["layers"]]
        self.f.blocca(s, [[e] for e in eventi][:quante], "esplorate")
        return s, eventi

    def aggiungi(self, s):
        o.applica(self.c, {"op": "voce-aggiungi", "pagina": s["id"], "seme": "semenuova"}, set())
        s = pagine(self.c)[0]
        return s, {"type": "layerStart", "layerId": s["layers"][-1]["id"]}

    def test_la_voce_aggiunta_va_aperta_come_le_altre(self):
        s, eventi = self.schede()
        s, nuova = self.aggiungi(s)
        self.assertFalse(aperta(self.c, s, *eventi))
        self.assertTrue(aperta(self.c, s, *eventi, nuova))

    def test_se_non_le_voleva_tutte_la_nuova_resta_facoltativa(self):
        s, eventi = self.schede(quante=1)
        s, _ = self.aggiungi(s)
        self.assertTrue(aperta(self.c, s, eventi[0]))

    def test_le_carte_duplicate_vanno_girate(self):
        import estensioni
        carte_ = estensioni.flashcard(self.f, "Carte", [("a", "b"), ("c", "d")])
        s = self.pagina({**self.f.pagina(carte_["blocks"], "Carte"), "triggers": carte_["triggers"]})  # a flusso, come l'importatore
        carte = lambda s: [d for d in o.giro(s["blocks"]) if d.get("type") == "button"]
        vecchie = [girata(b) for b in carte(s)]
        self.f.blocca(s, [[e] for e in vecchie], "girate")
        griglia = o.radice(s)[0][1]["id"]
        o.applica(self.c, {"op": "duplica", "id": griglia, "seme": "semecarte"}, set())
        s = pagine(self.c)[0]
        tutte = [girata(b) for b in carte(s)]
        self.assertEqual(len(tutte), 4)
        self.assertFalse(aperta(self.c, s, *vecchie))
        self.assertTrue(aperta(self.c, s, *tutte))


class Salvataggio(unittest.TestCase):
    """Col ponte vero: importa, modifica, salva, riapre. La classe base è quella di test_ponte."""
    @classmethod
    def setUpClass(cls):
        test_ponte.Ponte.setUpClass.__func__(cls)

    @classmethod
    def tearDownClass(cls):
        test_ponte.Ponte.tearDownClass.__func__(cls)

    chiama = classmethod(test_ponte.Ponte.chiama.__func__)
    importa = test_ponte.Ponte.importa

    def test_duplica_modifica_sposta_salva_riapri_ed_elimina_annullata(self):
        cartella, leggi, salva = self.importa(test_ponte.pacchetto())
        file = cartella / "course.json"
        lezione = leggi()["corso"]["scenes"][1]
        prima = lezione["slides"][0]["id"]
        copia = salva({"op": "duplica", "id": prima})["esiti"][0]["nuovo"]
        testo = next(d for s in leggi()["corso"]["scenes"][1]["slides"] if s["id"] == copia for d in o.giro(s["blocks"]) if d.get("type") == "text")
        s, r = self.chiama("POST", f"/api/corsi/{cartella.parent.name}/modifiche", {"revisione": leggi()["revisione"], "modifiche": [
            {"id": testo["id"], "campo": "content/it", "prima": testo["content"]["it"], "dopo": "<p>Cambiato nella copia</p>"}]})
        self.assertEqual(s, 200, r)
        salva({"op": "sposta", "id": copia, "verso": "giu"})
        riaperto = leggi()["corso"]
        ids = [x["id"] for x in riaperto["scenes"][1]["slides"]]
        self.assertEqual(ids.index(copia), 2)
        self.assertEqual(sum("Cambiato nella copia" in json.dumps(x, ensure_ascii=False) for x in riaperto["scenes"][1]["slides"]), 1)

        # la copia di una pagina dopo salvataggio e riapertura si duplica ancora
        salva({"op": "duplica", "id": copia})

        # una pagina collegata: rifiutata, poi annullata (non si rimanda niente), il file non cambia
        c = leggi()["corso"]
        a, b = c["scenes"][1]["slides"][:2]
        a["triggers"] = a.get("triggers", []) + [trigger(9, {"type": "slideStart"}, {"type": "goToSlide", "slideId": b["id"]})]
        file.write_text(json.dumps(c))
        dati = file.read_bytes()
        chiedi = lambda **altro: self.chiama("POST", f"/api/corsi/{cartella.parent.name}/modifiche", {
            "revisione": leggi()["revisione"], "modifiche": [{"op": "elimina", "id": b["id"], "seme": "semeannulla", **altro}]})
        s, r = chiedi()
        self.assertEqual(s, 400, r)
        self.assertIn(a["name"], r["errore"])
        self.assertEqual((r["codice"], r["scelte"]), ("riferimenti", ["destinazione", "annulla"]))
        self.assertEqual(file.read_bytes(), dati)
        s, r = chiedi(destinazione=copia)
        self.assertEqual(s, 200, r)  # e il core accetta il corso col collegamento spostato
        self.assertIn({"type": "goToSlide", "slideId": copia}, [x for t in leggi()["corso"]["scenes"][1]["slides"][0]["triggers"] for x in t["actions"]])

    def test_anteprima_e_salvataggio_dicono_la_stessa_cosa_sul_comando_separato(self):
        cartella, leggi, salva = self.importa(test_ponte.pacchetto())
        file = cartella / "course.json"
        c = leggi()["corso"]
        primo, secondo = c["scenes"][1]["slides"][0], c["scenes"][1]["slides"][1]
        testo = next(d for d in o.giro(primo["blocks"]) if d.get("type") == "text")
        video = next(d for s in c["scenes"][1]["slides"] for d in o.giro(s["blocks"]) if d.get("type") == "video")
        primo = next(s for s in c["scenes"][1]["slides"] if video["id"] in o.tutti_id(s["blocks"]))
        testo = next(d for d in o.giro(primo["blocks"]) if d.get("type") == "text")
        primo.setdefault("triggers", []).append(trigger(8, {"type": "click", "targetId": testo["id"]}, {"type": "pauseMedia", "targetId": video["id"]}))
        file.write_text(json.dumps(c))
        richiesta = {"revisione": leggi()["revisione"], "modifiche": [
            {"op": "sposta-a", "id": testo["id"], "pagina": c["scenes"][2]["slides"][0]["id"], "dopo": "", "seme": "semeanteprima"}]}
        for rotta, stato in (("anteprima", 200), ("modifiche", 400)):
            s, r = self.chiama("POST", f"/api/corsi/{cartella.parent.name}/{rotta}", richiesta)
            self.assertEqual(s, stato, r)
            esito = r["esiti"][0] if rotta == "anteprima" else r
            self.assertEqual(esito.get("codice"), "riferimenti", r)
        self.assertEqual(r["scelte"], ["rimuovi", "annulla"])

    def rise_col_quiz(self):
        """Un corso Rise registrato dal suo quiz finale: una lezione di testo e una di verifica."""
        domanda = {"id": "d1", "type": "MULTIPLE_CHOICE", "title": "<p>Quale?</p>", "correct": "a1",
                   "answers": [{"id": "a1", "title": "Uno"}, {"id": "a2", "title": "Due"}]}
        dati = {"course": {"title": "Col quiz", "navigationMode": "restricted",
                           "exportSettings": {"completionPercentage": 100, "reporting": "passed-incomplete", "quizId": "verifica"},
                           "lessons": [{"id": "uno", "type": "blocks", "title": "Uno", "items": [
                               {"id": "t1", "type": "text", "family": "text", "variant": "paragraph", "items": [{"paragraph": "<p>Testo</p>"}]}]},
                               {"id": "verifica", "type": "quiz", "title": "Verifica", "settings": {"passingScore": 70}, "items": [domanda]}]}}
        b = io.BytesIO()
        with zipfile.ZipFile(b, "w") as z:
            z.writestr("scormcontent/runtime-data.js", f'__jsonp("runtime-data.js","{base64.b64encode(json.dumps(dati).encode()).decode()}")')
            z.writestr("imsmanifest.xml", "<manifest><organizations><organization><title>T</title></organization></organizations></manifest>")
        return self.importa(b.getvalue())

    def test_la_soglia_torna_anche_dopo_un_altro_salvataggio(self):
        _, leggi, salva = self.rise_col_quiz()
        c = leggi()["corso"]
        quiz = next(s for s in pagine(c) if s["type"] == "quiz")
        soglia = lambda: [r for r in leggi()["corso"]["completion"]["courseRules"] if r["type"] == "scoreAtLeast"]
        self.assertEqual(len(soglia()), 1)
        punti = lambda v: {"op": "proprieta", "id": quiz["id"], "nome": "punti", "valore": v}
        salva(punti("0"))
        self.assertEqual(soglia(), [])
        esiti = salva(punti("5"))["esiti"]
        self.assertEqual(soglia(), [{"type": "scoreAtLeast", "minimum": 70.0}])
        self.assertIn("70%", esiti[0]["avviso"])

    def test_la_domanda_inserita_fuori_dal_quiz_finale_non_conta(self):
        cartella, leggi, _ = self.rise_col_quiz()
        prima = leggi()["corso"]["scenes"]
        testo = next(s for sc in prima if not o.presentazione(sc) for s in sc["slides"])["id"]
        s, r = self.chiama("POST", f"/api/corsi/{cartella.parent.name}/anteprima", {"revisione": leggi()["revisione"], "modifiche": [
            {"op": "inserisci", "tipo": "quiz", "pagina": testo, "dopo": testo, "seme": "semefuori"}]})
        self.assertEqual(s, 200, r)
        punti = sorted(p["question"]["points"] for p in pagine(r["corso"]) if p["type"] == "quiz")
        self.assertEqual((punti, "vale 0 punti" in r["esiti"][0]["avviso"]), ([0.0, 10.0], True))

    def test_la_decisione_sul_continua_resta_col_corso(self):
        cartella, leggi, salva = self.importa(test_ponte.pacchetto())
        punto = {"rule": "continue", "type": "rule/continue", "lesson": 2, "block": 1, "riseId": "c1", "page": None, "applied": False, "effect": "e", "choice": "c"}
        origine = cartella / "origine.json"
        origine.write_text(json.dumps([*json.loads(origine.read_text()), punto]))
        corso_prima = (cartella / "course.json").read_bytes()
        decidi = lambda **altro: self.chiama("POST", f"/api/corsi/{cartella.parent.name}/decisioni", {
            "revisione": leggi()["revisione"], "lesson": 2, "block": 1, "riseId": "c1", "prima": "", "decisione": "libera", **altro})
        scelta = lambda: next(x for x in leggi()["origine"] if x.get("riseId") == "c1" and x.get("rule") == "continue").get("decisione")

        s, r = decidi()
        self.assertEqual(s, 200, r)
        self.assertEqual((scelta(), r["revisione"]), ("libera", leggi()["revisione"]))
        self.assertIn("libera", [x.get("decisione") for x in r["origine"]])
        self.assertEqual((cartella / "course.json").read_bytes(), corso_prima)  # mai nel corso

        for richiesta, stato in (({"revisione": "0" * 16, "decisione": "studio", "prima": "libera"}, 409), ({"decisione": "studio", "prima": ""}, 409),
                                 ({"decisione": "forse", "prima": "libera"}, 400), ({"block": 9}, 404), ({"lesson": "2"}, 404)):
            s, r = decidi(**richiesta)
            self.assertEqual(s, stato, (richiesta, r))
        self.assertEqual(scelta(), "libera")

        # resta dopo un salvataggio e un ritorno alla versione precedente; si può annullare
        pagina = leggi()["corso"]["scenes"][1]["slides"][0]["id"]
        salva({"op": "duplica", "id": pagina})
        d = leggi()
        self.chiama("POST", f"/api/corsi/{cartella.parent.name}/recupera", {"revisione": d["revisione"], "versione": d["versioni"][0]["revisione"]})
        self.assertEqual(scelta(), "libera")
        s, r = decidi(prima="libera", decisione="")
        self.assertEqual((s, scelta()), (200, None), r)

    def test_destinazione_di_un_pulsante_lezione_col_core(self):
        bottone = lambda i, n: {"id": f"bt{i}", "type": "interactive", "family": "buttons", "variant": "button",
                                "items": [{"type": "lesson", "destination": n, "label": f"Vai {i}"}]}
        lezione = lambda n, *items: {"id": n, "type": "blocks", "title": n, "items": [
            {"id": f"t{n}", "type": "text", "family": "text", "variant": "paragraph", "items": [{"paragraph": f"<p>{n}</p>"}]}, *items]}
        dati = {"course": {"title": "Pulsanti", "navigationMode": "restricted", "lessons": [
            lezione("uno", bottone(1, "tre")), lezione("due"), lezione("tre"), lezione("quattro")]}}
        b = io.BytesIO()
        with zipfile.ZipFile(b, "w") as z:
            z.writestr("scormcontent/runtime-data.js", f'__jsonp("runtime-data.js","{base64.b64encode(json.dumps(dati).encode()).decode()}")')
            z.writestr("imsmanifest.xml", "<manifest><organizations><organization><title>T</title></organization></organizations></manifest>")
        cartella, leggi, salva = self.importa(b.getvalue())
        c = leggi()["corso"]
        pulsante = next(b for _, b in o.pulsanti(c))
        mete = [sc["slides"][0]["id"] for sc in c["scenes"] if not o.presentazione(sc)]
        for meta, con_azione in ((mete[3], False), (mete[0], True), (mete[2], False)):
            r = salva({"op": "pulsante-destinazione", "id": pulsante["id"], "destinazione": meta})  # il core lo accetta
            s, p = next(x for x in o.pulsanti(r["corso"]) if x[1]["id"] == pulsante["id"])
            self.assertEqual(("action" in p, o.salto(r["corso"], s, p)[1]), (con_azione, meta))
        self.assertEqual(sum("raggiunta" in v["name"] for v in leggi()["corso"]["variables"]), 1)

if __name__ == "__main__":
    unittest.main()
