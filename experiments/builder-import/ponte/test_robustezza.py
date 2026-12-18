"""Collaudo del ponte: esiti dell'anteprima, caricamenti interrotti, due schede, recupero dopo il salvataggio.

    python3 -m unittest test_robustezza        (serve il binario, come test_ponte)
"""
import errno, hashlib, io, json, os, socket, threading, time, unittest, zipfile
from pathlib import Path
from unittest import mock

import test_ponte as base  # aggiunge anche la cartella del ponte al percorso
import ponte


class Base(unittest.TestCase):
    setUpClass = classmethod(base.Ponte.__dict__["setUpClass"].__func__)
    tearDownClass = classmethod(base.Ponte.__dict__["tearDownClass"].__func__)
    chiama = classmethod(base.Ponte.__dict__["chiama"].__func__)
    corso, parti = base.Ponte.corso, base.Ponte.parti

    def setUp(self):  # un corso nuovo per ogni prova
        type(self).id = self.chiama("POST", "/api/importa", base.pacchetto())[1]["id"]

    def invia(self, cosa, modifiche, revisione=None, **altro):
        return self.chiama("POST", f"/api/corsi/{self.id}/{cosa}", {"revisione": revisione or self.corso()["revisione"], "modifiche": modifiche, **altro})

    def campo(self, oid, campo, prima, dopo):
        return {"id": oid, "campo": campo, "prima": prima, "dopo": dopo}


class Anteprima(Base):
    def del_player(self, url, coda="scormcraft/course.json"):
        return self.chiama("GET", url.removesuffix("index.html") + coda, intestazioni={"Origin": "null"})[1]

    def test_dice_l_esito_di_ogni_modifica_e_dove(self):
        slides, quiz, _ = self.parti()
        a, b = quiz["question"]["choices"]
        lezione = self.corso()["corso"]["scenes"][1]["id"]
        mie = [self.campo(a["id"], "text/it", "Uno", "Uno bis"), self.campo(b["id"], "text/it", "Cambiata altrove", "Mai"),
               {"op": "elimina", "seme": "semeaa1", "id": "non-esiste"}]
        for cosa in ("anteprima", "prova"):
            s, r = self.invia(cosa, mie)
            self.assertIn(s, (200, 201), r)
            self.assertEqual(r["saltate"], 2, cosa)
            uno, due, tre = r["esiti"]
            self.assertEqual(uno, {"i": 0, "stato": "applicata", "id": a["id"], "campo": "text/it", "pagina": quiz["id"], "lezione": lezione})
            self.assertEqual((due["i"], due["stato"], due["id"], due["campo"], due["pagina"], due["lezione"]), (1, "saltata", b["id"], "text/it", quiz["id"], lezione))
            self.assertTrue(due["errore"])
            self.assertEqual((tre["i"], tre["stato"], tre["op"], tre["id"]), (2, "saltata", "elimina", "non-esiste"))
        testi = [c["text"]["it"] for s in self.del_player(r["url"])["scenes"][1]["slides"] if s["type"] == "quiz" for c in s["question"]["choices"]]
        self.assertEqual(testi, ["Uno bis", "Due"])
        self.assertEqual(r["libera"], False)
        self.assertEqual(self.invia("prova", [], libera=True)[1]["libera"], True)

    def test_anche_quando_il_resto_non_e_un_corso_valido(self):
        a, b = self.parti()[1]["question"]["choices"]
        # si cambia la risposta giusta, ma metà del cambio è in conflitto: restano zero risposte corrette
        s, r = self.invia("prova", [self.campo(a["id"], "correct", True, False), self.campo(b["id"], "correct", True, True)])
        self.assertEqual(s, 422, r)
        self.assertEqual([(e["stato"], e["id"]) for e in r["esiti"] if "i" in e], [("applicata", a["id"]), ("saltata", b["id"])])

    def test_avvisa_se_cio_che_si_vede_non_si_potra_salvare(self):
        quiz = self.parti()[1]
        a, b = quiz["question"]["choices"]
        s, r = self.invia("anteprima", [self.campo(b["id"], "correct", False, True)])  # due giuste a scelta singola
        self.assertEqual(s, 200, r)
        avviso = next(e for e in r["esiti"] if e.get("stato") == "da-correggere")
        self.assertEqual((avviso["pagina"], "errore" in avviso, "i" in avviso), (quiz["id"], False, False))
        s, r = self.invia("modifiche", [self.campo(b["id"], "correct", False, True)])
        self.assertEqual((s, r["esiti"][0]["pagina"]), (400, quiz["id"]))

    def test_una_domanda_nuova_ancora_vuota_si_vede_ma_e_segnata(self):
        voci = self.parti()[2]
        nuova = [{"op": "inserisci", "seme": "semeac1", "tipo": "quiz", "pagina": voci["id"], "dopo": voci["id"]}]
        s, r = self.invia("prova", nuova)
        self.assertEqual(s, 201, r)
        da_scrivere = [e for e in r["esiti"] if e["stato"] == "da-correggere"]
        self.assertTrue(da_scrivere)
        self.assertEqual({e["pagina"] for e in da_scrivere}, {r["esiti"][0]["nuovo"]})
        s, r = self.invia("modifiche", nuova)
        self.assertEqual((s, r["esiti"]), (422, da_scrivere))

    def test_il_rifiuto_strutturato_di_un_operazione_passa_com_e(self):
        quiz = self.parti()[1]
        rifiuto = ponte.operazioni.Rifiuto("Serve una scelta.")
        rifiuto.dettagli = {"codice": "riferimenti", "scelte": ["destinazione", "annulla"], "riferimenti": [{"pagina": "p"}]}
        op = [{"op": "elimina", "seme": "semead1", "id": quiz["id"]}]
        with mock.patch.object(ponte.operazioni, "applica", side_effect=rifiuto):
            bozza, salvataggio = self.invia("anteprima", op)[1], self.invia("modifiche", op)
        esito = bozza["esiti"][0]
        self.assertEqual({k: esito[k] for k in rifiuto.dettagli}, rifiuto.dettagli)
        self.assertEqual((esito["stato"], esito["pagina"]), ("saltata", quiz["id"]))
        self.assertEqual(salvataggio, (400, {**rifiuto.dettagli, "errore": "Serve una scelta.", "esiti": [esito]}))

    def test_il_salvataggio_in_conflitto_dice_dove(self):
        quiz = self.parti()[1]
        a = quiz["question"]["choices"][0]
        s, r = self.invia("modifiche", [self.campo(a["id"], "text/it", "Altro", "x")])
        self.assertEqual((s, r["conflitti"][0]["pagina"]), (409, quiz["id"]))

    def test_anteprima_ed_esportazione_hanno_gli_stessi_dati(self):
        slides, quiz, voci = self.parti()
        a, b = quiz["question"]["choices"]
        mie = [self.campo(a["id"], "correct", True, False), self.campo(b["id"], "correct", False, True), self.campo(b["id"], "text/it", "Due", "Due bis"),
               {"op": "duplica", "seme": "semeab1", "id": quiz["id"]},
               {"op": "proprieta", "seme": "semeab2", "id": "corso", "nome": "punteggio", "valore": "60"}]
        s, r = self.invia("prova", mie)
        self.assertEqual((s, r["saltate"]), (201, 0), r)
        anteprima = self.del_player(r["url"])
        self.assertEqual(self.invia("modifiche", mie)[0], 200)
        nome = self.chiama("POST", f"/api/corsi/{self.id}/esporta")[1]["file"]
        with zipfile.ZipFile(io.BytesIO(self.chiama("GET", f"/api/corsi/{self.id}/esporta/{nome}")[1])) as z:
            esportato = json.loads(z.read("scormcraft/course.json"))
        self.assertEqual(anteprima, esportato)
        self.assertEqual(self.del_player(self.invia("prova", [])[1]["url"]), esportato)


def impronta(cartella):
    """Ogni file sotto `cartella` col suo contenuto: per dire «non è cambiato niente»."""
    return {str(p.relative_to(cartella)): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(cartella.rglob("*")) if p.is_file()}


class Flusso:
    """Il corpo di una richiesta che a un certo punto si guasta: `pezzi` sono byte da dare o eccezioni da sollevare."""
    def __init__(self, *pezzi):
        self.pezzi = list(pezzi)

    def read(self, _):
        x = self.pezzi.pop(0) if self.pezzi else b""
        if isinstance(x, Exception):
            raise x
        return x


def pieno(*_):
    raise OSError(errno.ENOSPC, "disco pieno")


class Guasti(Base):
    def dir(self):
        return ponte.corsi_dir() / self.id

    def resti(self):
        return [p.name for p in ponte.corsi_dir().rglob("*") if p.name.endswith(".tmp") or ".tmp-" in p.name or p.name == "candidato.json"]

    def grezza(self, percorso, corpo, dichiarati):
        """POST che dichiara `dichiarati` byte, ne manda `corpo` e chiude il suo lato."""
        with socket.create_connection(("127.0.0.1", self.porta), timeout=60) as s:
            s.sendall(f"POST {percorso} HTTP/1.1\r\nHost: 127.0.0.1:{self.porta}\r\nOrigin: http://127.0.0.1:{self.porta}\r\nContent-Length: {dichiarati}\r\n\r\n".encode() + corpo)
            s.shutdown(socket.SHUT_WR)
            return int(s.makefile("rb").readline().split()[1])

    def carica(self, *pezzi):
        g = ponte.Gestore.__new__(ponte.Gestore)
        g.headers, g.rfile = {"Content-Length": "100"}, Flusso(*pezzi)
        return g.carica()

    def test_un_caricamento_interrotto_non_lascia_temporanei(self):
        with self.assertRaises(ponte.Errore):  # lettura corta: il client ha chiuso
            self.carica(b"abc")
        for guasto in (ConnectionResetError(), TimeoutError()):
            with self.assertRaises(type(guasto)):
                self.carica(b"abc", guasto)
        aperto = Path.open
        def senza_spazio(p, *a, **k):
            f = aperto(p, *a, **k)
            f.write = pieno
            return f
        with mock.patch.object(Path, "open", senza_spazio), self.assertRaises(OSError):
            self.carica(b"abc")
        self.assertEqual(self.resti(), [])
        for percorso in ("/api/importa", f"/api/corsi/{self.id}/file?genere=image&est=png"):
            self.assertEqual(self.grezza(percorso, b"abc", 100), 400)
        self.assertEqual(self.resti(), [])

    def test_una_richiesta_troncata_non_salva(self):
        a = self.parti()[1]["question"]["choices"][0]
        corpo = json.dumps({"revisione": self.corso()["revisione"], "modifiche": [self.campo(a["id"], "text/it", "Uno", "Troncata")]}).encode()
        prima = impronta(self.dir())
        self.assertEqual(self.grezza(f"/api/corsi/{self.id}/modifiche", corpo, len(corpo) + 20), 400)
        self.assertEqual(impronta(self.dir()), prima)

    def test_un_errore_di_scrittura_lascia_il_corso_com_era(self):
        a = self.parti()[1]["question"]["choices"][0]
        mia = [self.campo(a["id"], "text/it", "Uno", "Mai")]
        prima, rev = impronta(self.dir()), self.corso()["revisione"]
        scrivi = Path.write_bytes
        def a_meta(p, dati):
            scrivi(p, dati[: len(dati) // 2])
            pieno()
        def testo_a_meta(p, testo, **_):
            a_meta(p, testo.encode())
        with mock.patch.object(Path, "write_bytes", a_meta), mock.patch.object(Path, "write_text", testo_a_meta):
            for cosa in ("modifiche", "prova"):
                self.assertEqual(self.invia(cosa, mia, rev)[0], 500, cosa)
                self.assertEqual(self.resti(), [], cosa)
        with mock.patch.object(ponte.os, "replace", pieno):
            self.assertEqual(self.invia("modifiche", mia, rev)[0], 500)
        self.assertEqual((impronta(self.dir()), self.resti()), (prima, []))

    def test_un_errore_dopo_il_caricamento_non_lascia_resti(self):
        prima, corsi = impronta(self.dir()), sorted(p.name for p in ponte.corsi_dir().iterdir())
        with mock.patch.object(ponte, "scrivi_atomico", pieno):
            self.assertEqual(self.chiama("POST", "/api/importa", base.pacchetto())[0], 500)
        with mock.patch.object(ponte.os, "replace", pieno):
            self.assertEqual(self.chiama("POST", f"/api/corsi/{self.id}/file?genere=image&est=png", b"immagine")[0], 500)
        self.assertEqual(self.chiama("POST", f"/api/corsi/{self.id}/file?genere=image&est=exe", b"x")[0], 400)
        self.assertEqual((impronta(self.dir()), sorted(p.name for p in ponte.corsi_dir().iterdir()), self.resti()), (prima, corsi, []))

    def test_all_avvio_si_tolgono_solo_i_caricamenti_abbandonati(self):
        vecchio, fresco = ponte.corsi_dir() / "caricato-0000000000000000.tmp", ponte.corsi_dir() / "caricato-1111111111111111.tmp"
        for f in (vecchio, fresco):
            f.write_bytes(b"x")
        self.addCleanup(fresco.unlink, missing_ok=True)
        os.utime(vecchio, (time.time() - 7200,) * 2)
        prima = impronta(self.dir())
        ponte.server(0).server_close()
        self.assertEqual((vecchio.exists(), fresco.exists(), impronta(self.dir())), (False, True, prima))

    def test_la_risposta_non_si_scrive_tenendo_fermi_gli_altri(self):
        a = self.parti()[1]["question"]["choices"][0]
        visti, vera = [], ponte.Gestore.rispondi
        def spia(g, stato, *a, **k):
            if g.command == "POST":
                visti.append((g.path.split("?")[0].rsplit("/", 1)[-1], ponte.BLOCCO.locked()))
            return vera(g, stato, *a, **k)
        rev = self.corso()["revisione"]
        with mock.patch.object(ponte.Gestore, "rispondi", spia):
            self.invia("modifiche", [self.campo(a["id"], "text/it", "Uno", "Due")], rev)
            self.invia("prova", [])
            self.chiama("POST", f"/api/corsi/{self.id}/file?genere=image&est=png", b"immagine")
            self.chiama("POST", f"/api/corsi/{self.id}/esporta")
            self.chiama("POST", "/api/importa", base.pacchetto())
        self.assertEqual(visti, [(n, False) for n in ("modifiche", "prova", "file", "esporta", "importa")])

    def test_due_schede_sulla_stessa_revisione(self):
        a, b = self.parti()[1]["question"]["choices"]
        rev, esiti = self.corso()["revisione"], {}
        mie = {"prima": [self.campo(a["id"], "text/it", "Uno", "Scheda prima")], "seconda": [self.campo(b["id"], "text/it", "Due", "Scheda seconda")]}
        fili = [threading.Thread(target=lambda n=n: esiti.update({n: self.invia("modifiche", mie[n], rev)})) for n in mie]
        for t in fili:
            t.start()
        for t in fili:
            t.join()
        self.assertEqual(sorted(s for s, _ in esiti.values()), [200, 409])
        vinta = next(n for n, (s, _) in esiti.items() if s == 200)
        self.assertEqual(self.corso()["corso"], esiti[vinta][1]["corso"])

    def test_una_richiesta_che_fallisce_mentre_l_altra_salva(self):
        a = self.parti()[1]["question"]["choices"][0]
        rev, esiti = self.corso()["revisione"], {}
        corpo = json.dumps({"revisione": rev, "modifiche": []}).encode()
        salva = threading.Thread(target=lambda: esiti.update(ok=self.invia("modifiche", [self.campo(a["id"], "text/it", "Uno", "Salvata")], rev)[0]))
        salva.start()
        self.assertEqual(self.grezza(f"/api/corsi/{self.id}/modifiche", corpo[:-5], len(corpo)), 400)
        self.assertEqual(self.grezza(f"/api/corsi/{self.id}/file?genere=image&est=png", b"abc", 100), 400)
        salva.join()
        self.assertEqual((esiti["ok"], self.parti()[1]["question"]["choices"][0]["text"]["it"], self.resti()), (200, "Salvata", []))

    def test_i_collegamenti_simbolici_non_escono_dalla_cartella(self):
        (self.dir() / "corso" / "media" / "fuori.png").symlink_to(self.dir() / "meta.json")
        url = self.invia("prova", [])[1]["url"].removesuffix("index.html")
        for percorso in (f"/api/corsi/{self.id}/media/fuori.png", url + "scormcraft/media/fuori.png"):
            self.assertEqual(self.chiama("GET", percorso)[0], 404, percorso)


class Recupero(Base):
    def file(self):
        return ponte.corsi_dir() / self.id / "corso" / "course.json"

    def recupera(self, versione, revisione=None):
        return self.chiama("POST", f"/api/corsi/{self.id}/recupera", {"revisione": revisione or self.corso()["revisione"], "versione": versione})

    def riavvia(self):
        """Ponte spento e riacceso (e quindi browser senza più memoria): resta solo ciò che è sul disco."""
        cls = type(self).__mro__[0]
        cls.server.shutdown()
        cls.server.server_close()
        cls.server = ponte.server(0)
        cls.porta = cls.server.server_address[1]
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        ponte.PROVE.clear()

    def cambia_risposta(self):
        a, b = self.parti()[1]["question"]["choices"]
        s, r = self.invia("modifiche", [self.campo(a["id"], "correct", True, False), self.campo(b["id"], "correct", False, True)])
        self.assertEqual(s, 200, r)
        return r

    def giuste(self):
        return [c["correct"] for c in self.parti()[1]["question"]["choices"]]

    def test_risposta_corretta_salva_annulla_riapri(self):
        aperto = self.corso()
        self.assertEqual(aperto["versioni"], [])
        r = self.cambia_risposta()
        self.assertEqual([v["revisione"] for v in r["versioni"]], [aperto["revisione"]])
        self.riavvia()
        s, tornato = self.recupera(self.corso()["versioni"][0]["revisione"])
        self.assertEqual((s, tornato["revisione"], tornato["corso"]), (200, aperto["revisione"], aperto["corso"]))
        self.riavvia()
        self.assertEqual(self.giuste(), [True, False])
        # la versione appena lasciata è recuperabile: annullare l'annulla
        self.assertEqual(self.recupera(self.corso()["versioni"][0]["revisione"])[0], 200)
        self.assertEqual(self.giuste(), [False, True])

    def test_dopo_un_eliminazione_tornano_pagina_e_file(self):
        aperto, prima = self.corso(), self.file().read_bytes()
        lezione = aperto["corso"]["scenes"][1]
        s, r = self.invia("modifiche", [{"op": "lezione-elimina", "seme": "semere1", "id": lezione["id"]}])
        self.assertEqual(s, 200, r)
        self.assertNotIn(lezione["id"], [sc["id"] for sc in r["corso"]["scenes"]])
        self.assertEqual(self.recupera(aperto["revisione"])[0], 200)
        self.assertEqual(self.file().read_bytes(), prima)
        for b in ponte.operazioni.giro(aperto["corso"]):
            if str(b.get("src", "")).startswith("media/"):
                self.assertEqual(self.chiama("GET", f"/api/corsi/{self.id}/{b['src']}")[0], 200, b["src"])
        nome = self.chiama("POST", f"/api/corsi/{self.id}/esporta")[1]["file"]
        with zipfile.ZipFile(io.BytesIO(self.chiama("GET", f"/api/corsi/{self.id}/esporta/{nome}")[1])) as z:
            self.assertFalse([n for n in z.namelist() if "versioni" in n])

    def test_un_altra_scheda_non_si_fa_sovrascrivere(self):
        vecchia = self.corso()["revisione"]
        self.cambia_risposta()
        nuova = self.corso()["revisione"]
        a = self.parti()[1]["question"]["choices"][0]
        self.assertEqual(self.invia("modifiche", [self.campo(a["id"], "text/it", "Uno", "Dell'altra scheda")])[0], 200)
        salvato = self.file().read_bytes()
        s, r = self.recupera(vecchia, nuova)
        self.assertEqual((s, r["revisione"]), (409, ponte.revisione(salvato)))
        self.assertEqual(self.file().read_bytes(), salvato)

    def test_una_versione_sconosciuta_o_rovinata_non_cambia_niente(self):
        vecchia = self.corso()["revisione"]
        self.cambia_risposta()
        salvato = self.file().read_bytes()
        for versione in ("0" * 16, "../meta", None, vecchia[:-1]):
            self.assertEqual(self.recupera(versione)[0], 404, versione)
        with mock.patch.object(ponte.os, "replace", pieno):
            self.assertEqual(self.recupera(vecchia)[0], 500)
        next((ponte.corsi_dir() / self.id / "versioni").glob(f"*-{vecchia}.json")).write_bytes(b"{")
        self.assertEqual(self.recupera(vecchia)[0], 422)
        self.assertEqual(self.file().read_bytes(), salvato)

    def test_se_la_versione_non_si_puo_mettere_da_parte_non_si_salva(self):
        a = self.parti()[1]["question"]["choices"][0]
        prima = impronta(ponte.corsi_dir() / self.id)
        with mock.patch.object(ponte, "scrivi_atomico", pieno):
            self.assertEqual(self.invia("modifiche", [self.campo(a["id"], "text/it", "Uno", "Mai")])[0], 500)
        self.assertEqual(impronta(ponte.corsi_dir() / self.id), prima)

    def test_si_tengono_le_ultime_venti_e_non_i_salvataggi_senza_modifiche(self):
        self.assertEqual(self.invia("modifiche", [])[1]["versioni"], [])
        a = self.parti()[1]["question"]["choices"][0]
        testo, viste = "Uno", []
        for n in range(22):
            viste.append(self.corso()["revisione"])
            s, r = self.invia("modifiche", [self.campo(a["id"], "text/it", testo, f"Giro {n}")])
            self.assertEqual(s, 200, r)
            testo = f"Giro {n}"
        self.assertEqual([v["revisione"] for v in r["versioni"]], viste[:1:-1])


def con_blocco(requisiti, con_video=False, domanda=False):
    """Un corso di una pagina col blocco di Avanti del builder (`Fabbrica.blocca`) su ciò che dice `requisiti`."""
    f = ponte.operazioni.Fabbrica("corsoblocco", {"metadata": {"language": "it"}, "variables": [], "scenes": [],
                                                 "navigation": {"mode": "linear", "allowSkip": False, "videoGuard": "always"}})
    slide = f.quiz(True) if domanda else f.pagina([])
    if con_video:
        video = f.base("video", 80.0, 200.0, 640.0, 360.0, src="media/v.mp4")
        slide.setdefault("blocks", []).append(video)
        requisiti = [[{"type": "mediaComplete", "objectId": video["id"]}], *requisiti]
    f.corso["scenes"].append({"id": f.id("scene"), "name": "Lezione", "slides": [slide]})
    f.blocca(slide, requisiti, "da finire")
    return f.corso, slide


def poni(corso, oid, nome, valore):
    return ponte.operazioni.applica(corso, {"op": "proprieta", "id": oid, "nome": nome, "valore": valore, "seme": "semeblocco"}, set())


class Blocchi(unittest.TestCase):
    PASSA, SBAGLIA = {"type": "quizPass"}, {"type": "quizFail"}
    SCHEDA = [{"type": "layerStart", "layerId": "layer-1"}]

    def test_dove_basta_rispondere_i_tentativi_si_limitano(self):
        for altro in ([], [self.SCHEDA]):
            for dove in ("corso", "pagina"):
                corso, slide = con_blocco([[self.PASSA, self.SBAGLIA], *altro], domanda=True)
                poni(corso, "corso" if dove == "corso" else slide["id"], "tentativi", "2")
                self.assertEqual(slide["question"]["maxAttempts"], 2, (dove, altro))
            corso, slide = con_blocco([[self.PASSA], *altro], domanda=True)  # qui serve la risposta giusta
            with self.assertRaises(ponte.operazioni.Rifiuto):
                poni(corso, "corso", "tentativi", "2")

    def test_navigazione_libera_spegne_la_protezione_anche_con_carte_schede_o_domande(self):
        carta = [{"type": "stateChange", "targetId": "button-1", "state": "selected"}]
        for altro in (self.SCHEDA, carta, [self.PASSA]):
            corso, slide = con_blocco([altro], con_video=True)
            avviso = poni(corso, "corso", "navigazione", "free")["avviso"]
            self.assertEqual(corso["navigation"]["videoGuard"], "off", altro)
            self.assertIn("protezione", avviso)
            self.assertFalse([t for t in slide["triggers"] if t.get("enabled", True) and t["actions"][0]["type"] == "lockNavigation"])
            poni(corso, "corso", "navigazione", "linear")
            self.assertEqual(corso["navigation"]["videoGuard"], "always", altro)
        corso, _ = con_blocco([self.SCHEDA])  # senza video la protezione non c'entra
        poni(corso, "corso", "navigazione", "free")
        self.assertEqual(corso["navigation"]["videoGuard"], "always")


if __name__ == "__main__":
    unittest.main()
