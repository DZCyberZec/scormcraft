"""Aggiornamento fedele (rise_fedele.py e gli endpoint /api/rise). Il pacchetto Rise è inventato qui.

    python3 test_fedele.py
"""
import base64, copy, json, os, sys, tempfile, threading, unittest, urllib.error, urllib.request, zipfile
from pathlib import Path

QUI = Path(__file__).resolve().parent
sys.path.insert(0, str(QUI))
import ponte  # noqa: E402
import rise_fedele as rf  # noqa: E402

PNG = b"\x89PNG\r\n\x1a\nfinto"
FRASE = '<p data-editor-id="x1" style="text-align: center;">Una <strong>frase</strong> con <a href="https://example.org" rel="noopener" target="_blank">collegamento</a></p>'


def immagine(nome, **altro):
    return {"image": {"key": f"rise/courses/abc/{nome}", "crushedKey": nome, "useCrushedKey": True, "originalUrl": nome, **altro}}


def corso():
    def blocco(bid, famiglia, variante, voci, **altro):
        return {"id": bid, "family": famiglia, "variant": variante, "items": voci, "sconosciuto": {"n": [1, 2.5, None, True, "è  "]}, **altro}

    def risposta(aid, giusta):
        return {"id": aid, "title": f"Risposta {aid}", "correct": giusta, "feedback": f"Commento {aid}", "extra": 7}

    return {"course": {"title": "Corso di prova", "lessons": [{"id": "L1", "title": "Prima", "type": "blocks", "items": [
        blocco("B1", "text", "heading paragraph", [{"id": "i1", "heading": "<h2>Titolo</h2>", "paragraph": FRASE}]),
        blocco("B2", "knowledgeCheck", "multiple choice", [{"id": "q1", "type": "MULTIPLE_CHOICE", "title": "<p>Domanda?</p>", "feedbackType": "CHOICE",
                                                            "feedback": "non usato", "answers": [risposta("a1", True), risposta("a2", False)]}],
               settings={"requireCorrectAnswer": True, "revealCorrectAnswers": False, "v": 2}),
        blocco("B3", "interactive", "tabs", [{"id": "i1", "title": "Scheda", "description": "<p>Testo</p>", "media": immagine("foto.png")}]),
        blocco("B4", "flashcard", "flashcard", [{"id": "c1", "front": {"description": "Davanti", "media": immagine("foto.png")},
                                                 "back": {"description": "Dietro"}}]),
        blocco("B5", "image", "text aside", [{"id": "g1", "media": immagine("due%20parole.png"), "paragraph": "<p>Accanto</p>"}]),
        blocco("B6", "misterioso", "boh", [{"id": "z1", "title": "Non toccare"}]),
    ]}]}, "labelSet": {"a": "b"}}


def crea_pacchetto(percorso, dati=None, versione="1.2"):
    grezzo = json.dumps(dati or corso(), separators=(",", ":"), ensure_ascii=False).encode()
    manifest = ('<?xml version="1.0"?>\n<manifest><metadata><schemaversion>' + versione + '</schemaversion></metadata>\n'
                '<resources><resource identifier="r" href="scormdriver/indexAPI.html">\n<file href="scormdriver/indexAPI.html"/>\n'
                '<file href="scormcontent/assets/foto.png"/>\n</resource></resources></manifest>\n')
    with zipfile.ZipFile(percorso, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("imsmanifest.xml", manifest)
        z.writestr("scormdriver/indexAPI.html", "<!DOCTYPE html><title>corso</title>")
        z.writestr("scormcontent/runtime-data.js", f'__jsonp("runtime-data.js","{base64.b64encode(grezzo).decode()}")')
        z.writestr("scormcontent/assets/foto.png", PNG + b"vecchia")
        z.writestr("scormcontent/assets/due parole.png", PNG + b"altra")
        z.writestr(zipfile.ZipInfo("scormcontent/assets/video.mp4", (2020, 1, 2, 3, 4, 6)), b"v" * 5000)


def dati_di(percorso):
    with zipfile.ZipFile(percorso) as z:
        return rf.leggi_dati(z)[2]


FRASE_B = ["L1", "items", "B1", "items", "i1", "paragraph"]
RISPOSTA = ["L1", "items", "B2", "items", "q1", "answers"]
FOTO = ["L1", "items", "B3", "items", "i1", "media", "image"]


def mod(campo, prima, dopo):
    return {"campo": campo, "prima": prima, "dopo": dopo}


class Modulo(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.d = Path(self.tmp.name)
        self.zip, self.out = self.d / "o.zip", self.d / "u.zip"
        crea_pacchetto(self.zip)
        self.media = self.d / "media"
        self.media.mkdir()
        (self.media / "sostituito-0123456789ab.png").write_bytes(PNG + b"nuova")

    def tearDown(self):
        self.tmp.cleanup()

    def applica(self, *modifiche):
        rf.applica(self.zip, list(modifiche), self.out, self.media)

    def rifiuta(self, *modifiche, stato=400):
        with self.assertRaises(rf.Rifiuto) as c:
            self.applica(*modifiche)
        self.assertEqual(c.exception.stato, stato)
        self.assertFalse(self.out.exists())

    def confronta_voci(self, cambiate, aggiunte=()):
        with zipfile.ZipFile(self.zip) as a, zipfile.ZipFile(self.out) as b:
            self.assertEqual(b.namelist(), a.namelist() + list(aggiunte))
            for v in a.infolist():
                if v.filename not in cambiate:
                    self.assertEqual(b.read(v.filename), a.read(v.filename), v.filename)
                    self.assertEqual(b.getinfo(v.filename).date_time, v.date_time)

    def test_senza_modifiche_identico(self):
        self.applica()
        self.assertEqual(self.out.read_bytes(), self.zip.read_bytes())

    def test_un_testo_cambia_solo_quel_valore(self):
        nuova = FRASE.replace("Una ", "La nuova ")
        self.applica(mod(FRASE_B, FRASE, nuova))
        atteso = corso()
        atteso["course"]["lessons"][0]["items"][0]["items"][0]["paragraph"] = nuova
        self.assertEqual(dati_di(self.out), atteso)
        self.confronta_voci({rf.DATI})
        # tornare indietro a mano ridà gli stessi byte dei dati: stesso modo di scrivere il JSON
        with zipfile.ZipFile(self.out) as z:
            self.assertTrue(z.read(rf.DATI).startswith(b'__jsonp("runtime-data.js","'))

    def test_risposta_e_corretta(self):
        self.applica(mod(RISPOSTA + ["a2", "title"], "Risposta a2", "Altra"),
                     mod(RISPOSTA + ["a1", "correct"], True, False), mod(RISPOSTA + ["a2", "correct"], False, True))
        atteso = corso()
        a1, a2 = atteso["course"]["lessons"][0]["items"][1]["items"][0]["answers"]
        a2["title"], a1["correct"], a2["correct"] = "Altra", False, True
        self.assertEqual(dati_di(self.out), atteso)

    def test_scelta_singola_sempre_una_corretta(self):
        self.rifiuta(mod(RISPOSTA + ["a2", "correct"], False, True))
        self.rifiuta(mod(RISPOSTA + ["a1", "correct"], True, False))

    def test_conflitto(self):
        self.rifiuta(mod(FRASE_B, "<p>vecchio</p>", "<p>nuovo</p>"), stato=409)
        self.rifiuta(mod(["L1", "items", "B9", "title"], "a", "b"), stato=409)

    def test_solo_i_campi_dichiarati(self):
        self.rifiuta(mod(["L1", "items", "B1", "family"], "text", "quote"), stato=409)
        self.rifiuta(mod(["L1", "items", "B6", "items", "z1", "title"], "Non toccare", "toccato"), stato=409)

    def test_codice_rifiutato(self):
        for cattivo in ('<p>a<script>x()</script></p>', '<p onclick="x()">a</p>', '<p><a href="javascript:x()">a</a></p>',
                        '<p><a href="java&#x09;script:x()">a</a></p>', '<p><img src="x" onerror="x()"></p>', '<p>a<!-- b --></p>',
                        '<p>a</p><iframe></iframe>', '<p style="background:url(//e)">a</p>', '<p>a</p></div>', '<p>a <b'):
            with self.subTest(cattivo):
                self.rifiuta(mod(FRASE_B, FRASE, cattivo))
        self.rifiuta(mod(RISPOSTA + ["a1", "title"], "Risposta a1", "<img src=x onerror=alert(1)>"))

    def test_formattazione_conservata_ammessa(self):
        nuova = '<p data-editor-id="x1" style="text-align: center;">Uno <em>due</em><br><a href="mailto:a@b.it">c</a></p><p data-editor-id="x1">d</p>'
        self.applica(mod(FRASE_B, FRASE, nuova))

    def test_immagine_solo_quella_occorrenza(self):
        self.applica(mod(FOTO, "foto.png", "sostituito-0123456789ab.png"))
        atteso = corso()
        im = atteso["course"]["lessons"][0]["items"][2]["items"][0]["media"]["image"]
        im["key"] = im["crushedKey"] = "sostituito-0123456789ab.png"
        self.assertEqual(dati_di(self.out), atteso)  # la carta che usa foto.png non cambia
        nuovo = "scormcontent/assets/sostituito-0123456789ab.png"
        self.confronta_voci({rf.DATI, "imsmanifest.xml"}, [nuovo])
        with zipfile.ZipFile(self.zip) as a, zipfile.ZipFile(self.out) as b:
            self.assertEqual(b.read(nuovo), PNG + b"nuova")
            aggiunta = f'<file href="{nuovo}"/>'.encode()
            self.assertIn(aggiunta, b.read("imsmanifest.xml"))
            self.assertEqual(b.read("imsmanifest.xml").replace(aggiunta, b""), a.read("imsmanifest.xml"))

    def test_immagine_finta_rifiutata(self):
        (self.media / "sostituito-aaaaaaaaaaaa.png").write_bytes(b"<svg onload=x()>")
        self.rifiuta(mod(FOTO, "foto.png", "sostituito-aaaaaaaaaaaa.png"))
        self.rifiuta(mod(FOTO, "foto.png", "../../etc/passwd"))

    def test_testo_alternativo_nuovo_e_svuotato(self):
        self.applica(mod(FOTO + ["alt"], "", "Una foto"))
        atteso = corso()
        atteso["course"]["lessons"][0]["items"][2]["items"][0]["media"]["image"]["alt"] = "Una foto"
        self.assertEqual(dati_di(self.out), atteso)
        self.applica(mod(FOTO + ["alt"], "", ""))  # vuoto dove non c'era: nessuna chiave in più
        self.assertEqual(dati_di(self.out), corso())
        self.rifiuta_su_nuova_uscita(mod(FOTO + ["alt"], "", "<img src=x>"))

    def rifiuta_su_nuova_uscita(self, modifica):
        self.out.unlink()
        self.rifiuta(modifica)

    def test_regole_della_domanda(self):
        regole = ["L1", "items", "B2", "settings"]
        self.applica(mod(regole + ["requireCorrectAnswer"], True, False), mod(regole + ["revealCorrectAnswers"], False, True),
                     mod(RISPOSTA + ["a1", "feedback"], "Commento a1", ""))
        atteso = corso()
        b2 = atteso["course"]["lessons"][0]["items"][1]
        b2["settings"].update(requireCorrectAnswer=False, revealCorrectAnswers=True)
        b2["items"][0]["answers"][0]["feedback"] = ""
        self.assertEqual(dati_di(self.out), atteso)
        self.out.unlink()
        self.rifiuta(mod(regole + ["requireCorrectAnswer"], True, "no"))
        self.rifiuta(mod(regole + ["v"], 2, 3), stato=409)
        self.rifiuta(mod(["L1", "items", "B2", "items", "q1", "feedback"], "non usato", "x"), stato=409)  # il player non lo legge

    def test_commenti_secondo_il_tipo(self):
        dati = corso()
        domanda = dati["course"]["lessons"][0]["items"][1]["items"][0]
        for modo, attesi in (("CHOICE", {"a1/feedback", "a2/feedback"}), ("CORRECT_INCORRECT", {"q1/feedbackCorrect", "q1/feedbackIncorrect"}),
                             ("ANY", {"q1/feedback"})):
            domanda["feedbackType"] = modo
            campi = rf.indice(dati)["lezioni"][0]["blocchi"][1]["campi"]
            self.assertEqual({"/".join(c["campo"][-2:]) for c in campi if c["campo"] and "feedback" in c["campo"][-1]}, attesi, modo)

    def test_indice(self):
        out = rf.indice(corso())["lezioni"][0]
        per_blocco = {b["id"]: b["campi"] for b in out["blocchi"]}
        self.assertEqual(per_blocco["B6"], [])
        self.assertIn("B6", per_blocco)
        nomi = [c["valore"] for c in per_blocco["B5"] if c["genere"] == "immagine"]
        self.assertEqual(nomi, ["due%20parole.png"])
        self.assertEqual(rf.nel_pacchetto(nomi[0]), "scormcontent/assets/due parole.png")

    def test_id_ripetuti_non_si_indovina(self):
        dati = corso()
        blocchi = dati["course"]["lessons"][0]["items"]
        blocchi[0]["items"].append(copy.deepcopy(blocchi[0]["items"][0]))
        campi = rf.indice(dati)["lezioni"][0]["blocchi"][0]["campi"]
        self.assertEqual(campi, [])
        self.assertTrue(rf.indice(dati)["lezioni"][0]["blocchi"][2]["campi"])  # lo stesso id in un altro blocco va bene

    def test_pacchetti_rifiutati(self):
        crea_pacchetto(self.zip, versione="2004 4th Edition")
        self.rifiuta(mod(FRASE_B, FRASE, "<p>a</p>"), stato=422)
        with zipfile.ZipFile(self.zip, "w") as z:
            z.writestr("../fuori", "x")
        with self.assertRaises(rf.Rifiuto):
            rf.apri(self.zip)


    def test_nomi_utf8_senza_flag_restano(self):
        with zipfile.ZipFile(self.zip, "a") as z:
            z.writestr("scormcontent/assets/percha.mp4", b"v")
        # nome UTF-8 senza il flag 0x800, come lo scrive macOS: stessa lunghezza, due byte al posto di "ha"
        self.zip.write_bytes(self.zip.read_bytes().replace(b"percha.mp4", "perc\u00e9.mp4".encode()))
        rf.applica(self.zip, [mod(FRASE_B, FRASE, "<p>Nuova</p>")], self.out)
        with zipfile.ZipFile(self.out) as z:
            self.assertIn("scormcontent/assets/perc\u00e9.mp4", z.namelist())

    def test_il_campo_rifiutato_si_dice(self):
        with self.assertRaises(rf.Rifiuto) as e:
            rf.applica(self.zip, [mod(FRASE_B, FRASE, "<p><br></p>")], self.out)
        self.assertEqual(e.exception.altro["campo"], FRASE_B)

    def test_commento_formattato_si_svuota(self):
        dati = corso()
        risposta = dati["course"]["lessons"][0]["items"][1]["items"][0]["answers"][0]
        risposta["feedback"] = "<p>Commento</p>"
        rf.modifica_dati(dati, [mod([*RISPOSTA, "a1", "feedback"], "<p>Commento</p>", "<p><br></p>")])
        self.assertEqual(risposta["feedback"], "")

    def test_sfondo_solo_se_mostrato(self):
        for tipo, atteso in ((None, False), ("IMAGE", True)):
            dati = corso()
            b = dati["course"]["lessons"][0]["items"][1]
            b["background"] = {"media": immagine("foto.png")}
            b["settings"]["backgroundType"] = tipo
            campi = rf.indice(dati)["lezioni"][0]["blocchi"][1]["campi"]
            self.assertEqual(any(c["etichetta"] == "Immagine di sfondo" and not c.get("nascosto") for c in campi), atteso)

    def test_sfondo_nascosto_gia_sostituito_si_riapre(self):
        dati = corso()
        b = dati["course"]["lessons"][0]["items"][1]
        b["background"] = {"media": immagine("foto.png")}
        campo = ["L1", "items", "B2", "background", "media", "image"]
        rf.modifica_dati(dati, [mod(campo, "foto.png", "sostituito-0123456789ab.png")], self.media)

    def test_commento_a_elenco_si_svuota_e_la_domanda_si_indica(self):
        self.assertTrue(rf.solo_righe_vuote("<ul><li><br></li></ul><h3><br></h3>"))
        with self.assertRaises(rf.Rifiuto) as e:
            rf.applica(self.zip, [mod([*RISPOSTA, "a1", "correct"], True, False)], self.out)
        self.assertEqual(e.exception.altro["campo"], [*RISPOSTA, "a1", "correct"])

    def test_testo_non_salvabile_bloccato(self):
        dati = corso()
        dati["course"]["lessons"][0]["items"][0]["items"][0]["paragraph"] = "<p class='x'>Apici singoli</p>"
        campi = rf.indice(dati)["lezioni"][0]["blocchi"][0]["campi"]
        self.assertTrue(next(c for c in campi if c["campo"] == FRASE_B)["bloccato"])


class Ponte(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        os.environ["CORSI_DIR"] = self.tmp.name
        self.s = ponte.server(0)
        threading.Thread(target=self.s.serve_forever, daemon=True).start()
        self.base = f"http://127.0.0.1:{self.s.server_address[1]}"
        self.zip = Path(self.tmp.name) / "sorgente"
        crea_pacchetto(self.zip)
        stato, meta = self.chiedi("/api/rise/importa?nome=a.zip", self.zip.read_bytes())
        self.assertEqual(stato, 201, meta)
        self.cid = meta["id"]

    def tearDown(self):
        for s in (self.s, getattr(self.s, "anteprima", None)):
            if s:
                s.shutdown()
                s.server_close()
        os.environ.pop("CORSI_DIR")
        self.tmp.cleanup()

    def chiedi(self, url, corpo=None, origine=True, **intestazioni):
        if isinstance(corpo, dict):
            corpo = json.dumps(corpo).encode()
        if corpo is not None and origine:
            intestazioni["Origin"] = self.base if origine is True else origine
        r = urllib.request.Request(url if url.startswith("http") else self.base + url, data=corpo, headers=intestazioni)
        try:
            with urllib.request.urlopen(r) as risposta:
                stato, dati, tipo = risposta.status, risposta.read(), risposta.headers["Content-Type"]
        except urllib.error.HTTPError as e:
            stato, dati, tipo = e.code, e.read(), e.headers["Content-Type"]
        return stato, json.loads(dati) if tipo.startswith("application/json") else dati

    def salva(self, modifiche, ripristina=(), rev=None):
        rev = rev or self.chiedi(f"/api/rise/{self.cid}")[1]["revisione"]
        return self.chiedi(f"/api/rise/{self.cid}/modifiche", {"revisione": rev, "modifiche": modifiche, "ripristina": list(ripristina)})

    def esporta(self):
        nome = self.chiedi(f"/api/rise/{self.cid}/esporta", {})[1]["file"]
        return self.chiedi(f"/api/rise/{self.cid}/esporta/{nome}")[1]

    def test_modificare_e_rimettere_insieme_rifiutato(self):
        stato, r = self.chiedi(f"/api/rise/{self.cid}/modifiche", json.dumps(
            {"revisione": self.chiedi(f"/api/rise/{self.cid}")[1]["revisione"], "modifiche": [mod(FRASE_B, FRASE, "<p>Nuova</p>")], "ripristina": [FRASE_B]}).encode())
        self.assertEqual(stato, 400, r)

    def test_salva_due_volte_e_rimetti(self):
        self.assertEqual(self.esporta(), self.zip.read_bytes())
        rev = self.chiedi(f"/api/rise/{self.cid}")[1]["revisione"]
        stato, c = self.salva([mod(FRASE_B, FRASE, "<p>uno</p>")])
        self.assertEqual((stato, c["modificati"]), (200, 1), c)
        self.assertEqual(self.salva([mod(FRASE_B, "<p>uno</p>", "<p>due</p>")], rev=rev)[0], 409)  # pagina vecchia
        self.assertEqual(self.salva([mod(FRASE_B, FRASE, "<p>due</p>")])[0], 409)  # valore vecchio
        self.assertEqual(self.salva([mod(FRASE_B, "<p>uno</p>", "<p>due</p>")])[0], 200)
        self.assertNotEqual(self.esporta(), self.zip.read_bytes())
        stato, c = self.salva([], [FRASE_B])
        self.assertEqual((stato, c["modificati"]), (200, 0), c)
        self.assertEqual(self.esporta(), self.zip.read_bytes())

    def test_immagine_e_anteprima_su_altra_origine(self):
        stato, r = self.chiedi(f"/api/rise/{self.cid}/immagine?est=png", PNG + b"nuova")
        self.assertEqual(stato, 201, r)
        self.assertEqual(self.chiedi(f"/api/rise/{self.cid}/immagine?est=png", b"no")[0], 400)
        rev = self.chiedi(f"/api/rise/{self.cid}")[1]["revisione"]
        stato, a = self.chiedi(f"/api/rise/{self.cid}/anteprima", {"revisione": rev, "modifiche": [mod(FOTO, "foto.png", r["file"])]})
        self.assertEqual(stato, 201, a)
        radice = a["url"].rsplit("/", 1)[0]
        self.assertNotEqual(radice.rsplit("/", 1)[0], self.base)
        self.assertIn(b"window.API", self.chiedi(a["url"])[1])
        self.assertEqual(self.chiedi(f"{radice}/scormcontent/assets/{r['file']}")[1], PNG + b"nuova")
        self.assertEqual(self.chiedi(f"{radice}/scormcontent/assets/video.mp4", Range="bytes=0-9")[0:1], (206,))
        self.assertEqual(self.chiedi(f"{radice}/api/rise")[0], 404)
        self.assertEqual(self.chiedi(a["url"], Host="evil.example")[0], 403)
        self.assertEqual(self.chiedi(a["url"], b"x", origine=False)[0], 501)  # solo lettura
        # il pacchetto in anteprima non può comandare il ponte
        self.assertEqual(self.chiedi(f"/api/rise/{self.cid}/esporta", {}, origine=radice.rsplit("/", 1)[0])[0], 403)
        self.assertEqual(self.chiedi(f"/api/rise/{self.cid}")[1]["modificati"], 0)  # l'anteprima non salva

    def test_pagina_con_csp(self):
        with urllib.request.urlopen(self.base + "/app/fedele.html") as r:
            self.assertIn("default-src 'self'", r.headers["Content-Security-Policy"])


if __name__ == "__main__":
    unittest.main()
