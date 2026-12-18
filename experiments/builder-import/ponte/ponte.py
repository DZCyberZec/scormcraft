"""Ponte locale fra il builder (experiments/ux-builder-v2) e la CLI `scormcraft mcp`.

Serve il builder e offre: importa, elenco, leggi, modifiche puntuali, anteprima, prova col player, file nuovi,
recupero di un salvataggio precedente, esporta SCORM 1.2, scarica.
Solo 127.0.0.1. Importazione, validazione ed esportazione sono quelle del core Rust: qui solo quali campi si possono
cambiare (controlla) e le operazioni sulla struttura (operazioni.py).

    python3 -I ponte.py [--porta 4600]
Ambiente: SCORMCRAFT_BIN (binario), SCORMCRAFT_PLAYER_DIR (player web compilato), CORSI_DIR (dove stanno i corsi).
"""
import argparse, base64, hashlib, json, mimetypes, os, re, secrets, shutil, subprocess, sys, threading, time, zlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

QUI = Path(__file__).resolve().parent
sys.path.insert(0, str(QUI))  # con -I la cartella dello script non è nel percorso
import operazioni  # noqa: E402
import estensioni  # noqa: E402  (registra le altre operazioni)
import rise_fedele  # noqa: E402
RADICE = QUI.parents[2]
BUILDER = QUI.parents[1] / "ux-builder-v2"
MAX_CARICATO = 200 * 1024 * 1024  # come il limite di importazione della CLI (apps/cli/src/folder.rs)
MAX_JSON = 2 * 1024 * 1024
VERSIONI = 20  # contenuti precedenti tenuti per corso, fuori da corso/ così non finiscono nell'export
ESTENSIONI = {  # come l'importatore (crates/scorm/src/build.rs, rise.rs)
    "image": {"png", "jpg", "jpeg", "gif", "webp", "svg"},
    "video": {"mp4", "m4v", "webm", "ogv", "mov"},
    "button": {"pdf", "png", "jpg", "jpeg", "gif", "webp", "svg", "mp4", "m4v", "webm", "ogv", "mov", "mp3", "m4a", "wav", "ogg"},
    "captions": {"vtt"},
}
PROVE = {}  # token -> (cartella del corso, course.json da servire, stato LMS d'avvio): le anteprime aperte
ID_CORSO = re.compile(r"[0-9a-f]{16}")
NOME_FILE = re.compile(r"[A-Za-z0-9_-]+(\.[a-z0-9]{1,8})?")
# Le lingue che il player sa parlare (crates/i18n/src/lib.rs, `Lang`): un test le confronta.
LINGUE = {"it": "Italiano", "en": "English", "es": "Español", "pt-BR": "Português (Brasil)", "fr": "Français", "de": "Deutsch",
          "nl": "Nederlands", "id": "Bahasa Indonesia", "pl": "Polski", "tr": "Türkçe", "ja": "日本語", "ko": "한국어",
          "zh-Hans": "简体中文", "vi": "Tiếng Việt", "th": "ไทย"}
estensioni.LINGUE = LINGUE
TAG_AMMESSO = re.compile(r'</?(p|strong|em)>|<br>|</a>|<a href="(https://|mailto:)[^"<>\s]*">')
BLOCCO = threading.Lock()  # una scrittura alla volta


class Errore(Exception):
    def __init__(self, stato, messaggio, **altro):
        super().__init__(messaggio)
        self.stato, self.corpo = stato, {"errore": messaggio, **altro}


def corsi_dir():
    return Path(os.environ.get("CORSI_DIR") or QUI.parent / "locale" / "corsi")


def binario():
    if os.environ.get("SCORMCRAFT_BIN"):
        return os.environ["SCORMCRAFT_BIN"]
    target = Path(os.environ.get("CARGO_TARGET_DIR") or RADICE / "target")
    return str(next((p for p in (target / "release" / "scormcraft", target / "debug" / "scormcraft") if p.is_file()), "scormcraft"))


# I messaggi del core sono in inglese e tecnici: al builder va una frase in italiano. Il primo che combacia vince;
# i nomi vengono da crates/scorm/src/error.rs, apps/cli/src/folder.rs e crates/core/src/schema.
MESSAGGI = [
    (r"not a readable zip|neither a zip|is not a valid course[\s\S]*at \.: |unreadable", "course_import",
     "Il file non è uno zip leggibile: scarica di nuovo il pacchetto SCORM da Rise."),
    (r"is over \d+ ?[GM]B|exceeds the .* limit|too (large|big)", None, "Il pacchetto è troppo grande o contiene troppi file."),
    (r"imsmanifest", "course_import", "Non è un pacchetto SCORM leggibile: il file imsmanifest.xml manca o è rovinato."),
    (r"no importable content", None, "Nel pacchetto non c'è niente da importare."),
    (r"unsafe path", None, "Il pacchetto contiene percorsi di file non sicuri: non è stato importato."),
    (r"can't be imported by an assistant", None, "Il pacchetto contiene indirizzi web o codice incorporato che il builder non importa: aprilo da SCORMCraft (File > Import course)."),
    (r"no course player", None, "Player non compilato: avvia il builder con avvia.sh."),
    (r"at least one choice must be correct", None, "Segna almeno una risposta corretta in ogni domanda."),
    (r"refers to unknown|has no state", None, "Un collegamento del corso punta a qualcosa che non è più in quella pagina. Non è stato salvato niente: annulla l'ultima operazione."),
    (r"at most \d+|may hold at most|may draw at most|nest at most", None, "Il corso supera un limite (troppe pagine o troppi oggetti). Non è stato salvato niente."),
]
RIPIEGO = {
    "course_import": "Non riesco a importare questo pacchetto: controlla che sia lo zip SCORM esportato da Rise e che non sia rovinato.",
    "course_validate": "Con questa modifica il corso non sarebbe valido: non è stato salvato niente. Annulla l'ultima operazione e riprova.",
    "course_export": "Esportazione non riuscita: chiudi il builder, riavvialo (avvia.sh) e riprova.",
}


def in_italiano(nome, testo):
    return next((it for schema, solo, it in MESSAGGI if solo in (None, nome) and re.search(schema, testo)), RIPIEGO[nome])


def strumento(nome, argomenti):
    """Chiama uno strumento di `scormcraft mcp`; restituisce il testo o solleva Errore 422 col messaggio in italiano."""
    righe = [
        {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05"}},
        {"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": nome, "arguments": argomenti}},
    ]
    try:
        p = subprocess.run([binario(), "mcp"], input="".join(json.dumps(r) + "\n" for r in righe), capture_output=True, text=True, timeout=1800)
        r = next(x for x in (json.loads(l) for l in p.stdout.splitlines() if l.strip()) if x.get("id") == 2)
    except (OSError, subprocess.TimeoutExpired, StopIteration, ValueError) as e:
        print(f"ponte: scormcraft: {type(e).__name__}", file=sys.stderr)
        raise Errore(500, "Il programma scormcraft non risponde: chiudi il builder e riavvialo (avvia.sh).")
    if "error" in r:
        raise Errore(422, in_italiano(nome, str(r["error"].get("message", r["error"]))))
    testo = r["result"]["content"][0]["text"]
    if r["result"].get("isError"):
        raise Errore(422, in_italiano(nome, testo))
    return testo


def scrivi_atomico(percorso, dati):
    tmp = percorso.with_name(f"{percorso.name}.tmp-{secrets.token_hex(4)}")
    try:
        tmp.write_bytes(dati)
        os.replace(tmp, percorso)
    finally:
        tmp.unlink(missing_ok=True)


def leggi_json(percorso, predefinito=None):
    try:
        return json.loads(percorso.read_bytes())
    except (OSError, ValueError):
        if predefinito is None:
            raise Errore(404, "File del corso mancante o illeggibile.")
        return predefinito


def cartella(cid):
    d = corsi_dir() / cid
    if not ID_CORSO.fullmatch(cid) or not (d / "corso" / "course.json").is_file():
        raise Errore(404, "Corso non trovato.")
    return d


def revisione(dati):
    return hashlib.sha256(dati).hexdigest()[:16]


def elenco():
    out = [leggi_json(d / "meta.json", {}) for d in corsi_dir().glob("*") if (d / "corso" / "course.json").is_file()]
    return sorted((m for m in out if m), key=lambda m: m["creato"], reverse=True)


def versioni(d, attuale):
    """I contenuti precedenti del corso che «recupera» sa rimettere, dal più recente."""
    nomi = sorted((p.name for p in (d / "versioni").glob("*.json")), reverse=True)
    return [{"revisione": m[2], "sostituita": int(m[1]) / 1e9} for n in nomi
            if (m := re.fullmatch(r"(\d+)-([0-9a-f]{16})\.json", n)) and m[2] != attuale]


def scrivi_corso(d, vecchi, nuovi):
    """Valida `nuovi` col core e li mette al posto di `vecchi`, che resta fra le versioni recuperabili."""
    candidato = d / "corso" / "candidato.json"
    try:
        candidato.write_bytes(nuovi)
        strumento("course_validate", {"path": str(candidato)})  # validazione del core: un corso non valido non si scrive
        if json.loads(nuovi) != json.loads(vecchi):
            archivio, rev = d / "versioni", revisione(vecchi)
            archivio.mkdir(exist_ok=True)
            copia = archivio / f"{time.time_ns()}-{rev}.json"
            scrivi_atomico(copia, vecchi)  # prima di sostituire: se non si riesce, non si salva
            for p in archivio.glob(f"*-{rev}.json"):
                if p != copia:
                    p.unlink()
            for p in sorted(archivio.glob("*.json"), reverse=True)[VERSIONI:]:
                p.unlink()
        os.replace(candidato, d / "corso" / "course.json")
    finally:
        candidato.unlink(missing_ok=True)


def recupera(cid, richiesta):
    """Rimette il contenuto di un salvataggio precedente; solo se chi lo chiede ha visto quello attuale."""
    d = cartella(cid)
    dati = (d / "corso" / "course.json").read_bytes()
    if not isinstance(richiesta, dict):
        raise Errore(400, "Richiesta non valida.")
    if richiesta.get("revisione") != revisione(dati):
        raise Errore(409, "Il corso è cambiato da quando lo hai aperto.", revisione=revisione(dati))
    voluta = richiesta.get("versione")
    file = next((p for p in (d / "versioni").glob("*.json") if p.name.partition("-")[2] == f"{voluta}.json"), None)
    if file is None:
        raise Errore(404, "Quella versione non c'è più.")
    nuovi = file.read_bytes()
    if revisione(nuovi) != voluta:
        raise Errore(422, "Quella versione è rovinata: non è stato cambiato niente.")
    scrivi_corso(d, dati, nuovi)
    return leggi(cid)


DECISIONI = ("", "libera", "studio")  # "" = da decidere


def decidi(cid, richiesta):
    """La scelta di chi forma su un «Continua» di Rise non applicato: resta in origine.json, accanto al corso e mai dentro
    (non si esporta, «recupera» non la tocca). `prima` è la scelta che chi chiede vede ora."""
    d = cartella(cid)
    rev = revisione((d / "corso" / "course.json").read_bytes())
    if not isinstance(richiesta, dict) or richiesta.get("decisione") not in DECISIONI:
        raise Errore(400, "Richiesta non valida.")
    if richiesta.get("revisione") != rev:
        raise Errore(409, "Il corso è cambiato da quando lo hai aperto.", revisione=rev)
    origine = leggi_json(d / "corso" / "origine.json", [])
    voce = next((o for o in origine if o.get("rule") == "continue" and all(o.get(k) == richiesta.get(k) for k in ("lesson", "block", "riseId"))), None)
    if voce is None:
        raise Errore(404, "Quel punto non c'è in questo corso.")
    if richiesta.get("prima") != voce.get("decisione", ""):
        raise Errore(409, "La scelta su questo punto è cambiata altrove.", decisione=voce.get("decisione", ""))
    voce["decisione"] = richiesta["decisione"]
    if not voce["decisione"]:
        del voce["decisione"]
    scrivi_atomico(d / "corso" / "origine.json", json.dumps(origine, ensure_ascii=False).encode())
    return {"revisione": rev, "origine": origine}


def leggi(cid):
    d = cartella(cid)
    dati = (d / "corso" / "course.json").read_bytes()
    meta = leggi_json(d / "meta.json", {})
    corso = json.loads(dati)
    lingua = corso["metadata"]["language"]
    return {"id": cid, "nome": meta.get("nome", cid), "revisione": revisione(dati), "corso": corso, "lingua": LINGUE.get(lingua, lingua),
            "origine": leggi_json(d / "corso" / "origine.json", []), "note": meta.get("note", []), "versioni": versioni(d, revisione(dati))}


def importa(sorgente_tmp, nome, lingua="it"):
    """`sorgente_tmp`: il file caricato, già su disco nella cartella dei corsi."""
    cid = secrets.token_hex(8)
    d = corsi_dir() / cid
    d.mkdir(parents=True)
    try:
        os.replace(sorgente_tmp, d / "sorgente.zip")
        testo = strumento("course_import", {"path": str(d / "corso"), "source": str(d / "sorgente.zip"), "language": lingua})
        note = []
        if "What changed on the way in:\n" in testo:
            blocco = testo.split("What changed on the way in:\n", 1)[1].split("\n\n", 1)[0]
            note = [r[2:] for r in blocco.splitlines() if r.startswith("- ")]
        # nell'elenco si legge il titolo del corso, non il nome dello zip (che resta se il corso non ne ha)
        dati = leggi_json(d / "corso" / "course.json", {}).get("metadata", {})
        titolo = dati.get("title", {}).get(dati.get("language"))
        meta = {"id": cid, "nome": str(titolo or nome)[:120], "creato": time.time(), "note": note}
        scrivi_atomico(d / "meta.json", json.dumps(meta, ensure_ascii=False).encode())
    except BaseException:
        shutil.rmtree(d, ignore_errors=True)
        raise
    return meta


def indice_oggetti(corso):
    """id -> (genere, oggetto) per tutto ciò che il builder può toccare."""
    out = {}

    def giro(v):
        if isinstance(v, list):
            for x in v:
                giro(x)
        elif isinstance(v, dict):
            if "id" in v and "type" in v and "position" in v:
                out[v["id"]] = (v["type"], v)
            for x in v.values():
                giro(x)

    for sc in corso["scenes"]:
        out[sc["id"]] = ("scene", sc)
        for s in sc["slides"]:
            out[s["id"]] = ("quiz" if s.get("type") == "quiz" else "slide", s)
            for genere, chiave in (("layer", "layers"), ("trigger", "triggers")):
                for x in s.get(chiave, []):
                    out[x["id"]] = (genere, x)
            for c in (s.get("question") or {}).get("choices", []):
                out[c["id"]] = ("choice", c)
            giro(s)
    return out


def html_ammesso(dopo, prima):
    """Solo <p>, <strong>, <em> e collegamenti https/mailto, più i tag che il testo aveva già."""
    gia = set(re.findall(r"<[^<>]*>", prima))
    if "<" in re.sub(r"<[^<>]*>", "", dopo):
        return False
    return all(t in gia or TAG_AMMESSO.fullmatch(t) for t in re.findall(r"<[^<>]*>", dopo))


def controlla(genere, ogg, campo, prima, dopo, media, bozza=False):
    """Solleva se `campo` di un oggetto di quel `genere` non si può cambiare in `dopo`.
    `bozza` (anteprima): un campo ancora vuoto passa; per salvare no."""
    parti = campo.split("/")
    testo = isinstance(dopo, str) and len(dopo) <= 20000
    pieno = testo and (bozza or dopo.strip() != "")
    ok = False
    if campo == "name":
        ok = genere in ("scene", "slide", "quiz", "layer", "trigger", "button") and pieno and len(dopo) <= 255
    elif campo == "a11y/ariaLabel":
        ok = genere in ("button", "container") and pieno and len(dopo) <= 255
    elif genere == "quiz" and len(parti) == 3 and parti[:2] == ["question", "prompt"]:
        ok = pieno
    elif genere == "choice" and campo == "correct":
        ok = isinstance(dopo, bool)
    elif genere == "choice" and len(parti) == 2 and parti[0] in ("text", "feedback"):
        ok = pieno if parti[0] == "text" else testo and parti[1] in ogg.get("text", {})
    elif genere == "text" and len(parti) == 2 and parti[0] == "content":
        ok = testo and isinstance(prima, str) and html_ammesso(dopo, prima)
    elif genere == "image" and len(parti) == 2 and parti[0] == "alt":
        ok = testo
    elif genere == "button" and campo == "action/target":
        ok = str((ogg.get("action") or {}).get("target", "")).startswith("media/") and testo and dopo in media and dopo.rsplit(".", 1)[-1] in ESTENSIONI["button"]
    elif genere == "button" and len(parti) == 2 and parti[0] == "label":
        ok = pieno and len(dopo) <= 200
    elif genere == "container" and campo == "background/src":  # la copertina della presentazione
        ok = (ogg.get("background") or {}).get("kind") == "image" and testo and dopo in media and dopo.rsplit(".", 1)[-1] in ESTENSIONI["image"]
    elif genere == "video" and campo == "captions":
        ok = dopo is None  # i sottotitoli del video vecchio si tolgono; aggiungerne è di Studio
    elif genere in ("image", "video") and campo == "src":
        ok = testo and dopo in media and dopo.rsplit(".", 1)[-1] in ESTENSIONI[genere]
    if not ok:
        raise Errore(400, f"Modifica non ammessa: {campo}.")


def campo_attuale(oggetti, m):
    """(genere, oggetto, contenitore, chiave, valore) del campo di una modifica; valore None se non c'è."""
    genere, ogg = oggetti.get(m["id"], (None, None))
    *via, ultimo = m["campo"].split("/")
    dove = ogg
    for k in via:
        dove = dove.get(k) if isinstance(dove, dict) else None
    attuale = dove.get(ultimo) if isinstance(dove, dict) else None
    if genere == "choice" and via == ["feedback"] and attuale is None:
        attuale = ""  # un commento che non c'è vale vuoto: così si può riscrivere dopo averlo tolto
    return genere, ogg, dove, ultimo, attuale


def posizioni(corso):
    """id -> {"pagina", "lezione"}: per tornare al punto da correggere."""
    out = {}
    for sc in corso["scenes"]:
        out[sc["id"]] = {"lezione": sc["id"]}
        for s in sc["slides"]:
            for d in operazioni.giro(s):
                if isinstance(d.get("id"), str):
                    out[d["id"]] = {"pagina": s["id"], "lezione": sc["id"]}
    return out


def riferimento(m, *mappe):
    """Che cosa tocca una modifica e dove: la prima mappa che conosce l'oggetto vince."""
    out = {k: m[k] for k in ("campo", "op", "nome") if k in m}
    oid = m.get("voce") or m.get("scelta") or m.get("id") or m.get("pagina")
    if oid:
        out["id"] = oid
    for cercato in (oid, m.get("pagina")):
        for mappa in mappe:
            if cercato in mappa:
                return {**out, **mappa[cercato]}
    return out


def applica(corso, modifiche, media, bozza=False, origine=()):
    """Applica in ordine le modifiche (campi e operazioni) a `corso`. In `bozza` ciò che non si può fare si salta
    e si riferisce; per salvare un solo problema annulla tutto. C'è un esito per ogni modifica."""
    esiti, conflitti, quiz, testi = [], [], set(), {}
    oggetti = mappa = None
    iniziale = posizioni(corso)  # per ciò che un'operazione precedente ha tolto
    for i, m in enumerate(modifiche):
        mappa = mappa or posizioni(corso)
        dove_sta = {"i": i, **riferimento(m, mappa, iniziale)}
        try:
            if "op" in m:
                copia = json.loads(json.dumps(corso))  # un'operazione rifiutata a metà non lascia tracce
                try:
                    esito = operazioni.applica(copia, m, media, origine)
                except (KeyError, TypeError, IndexError, AttributeError, ValueError):
                    raise operazioni.Rifiuto("Il corso ha una forma che il builder non sa cambiare: modificalo in Studio.")
                corso.clear()
                corso.update(copia)
                oggetti = mappa = None
                esiti.append({**dove_sta, "stato": "applicata", **esito})
                continue
            oggetti = oggetti or indice_oggetti(corso)
            genere, ogg, dove, ultimo, attuale = campo_attuale(oggetti, m)
            if attuale is None or type(attuale) is not type(m["prima"]) or attuale != m["prima"]:
                conflitti.append({k: v for k, v in dove_sta.items() if k in ("id", "campo", "pagina", "lezione")})
                if bozza:
                    esiti.append({**dove_sta, "stato": "saltata", "errore": "Il testo lì è cambiato altrove."})
                continue
            controlla(genere, ogg, m["campo"], m["prima"], m["dopo"], media, bozza)
            if not (genere == "choice" and m["campo"].startswith("feedback/")):
                if m["dopo"] is None:
                    del dove[ultimo]
                else:
                    dove[ultimo] = m["dopo"]
            elif m["dopo"].strip():
                ogg.setdefault("feedback", {})[ultimo] = m["dopo"]
            else:  # come Studio (question_settings.rs, set_feedback): vuoto toglie la chiave, il player usa il suo testo
                ogg.get("feedback", {}).pop(ultimo, None)
                if not ogg.get("feedback"):
                    ogg.pop("feedback", None)
            if m["campo"] == "correct":
                quiz.add(m["id"])
            elif genere == "text" and m["campo"].startswith("content/"):
                testi.setdefault((m["id"], m["campo"]), [m["prima"], m["dopo"]])[1] = m["dopo"]
            esiti.append({**dove_sta, "stato": "applicata"})
        except (operazioni.Rifiuto, Errore) as e:
            dettagli = getattr(e, "dettagli", {})  # rifiuto strutturato di operazioni.py: passa com'è
            saltata = {**dettagli, **dove_sta, "stato": "saltata", "errore": str(e)}
            if not bozza:
                rifiuto = Errore(getattr(e, "stato", 400), str(e))
                rifiuto.corpo = {**dettagli, **rifiuto.corpo, "esiti": [saltata]}
                raise rifiuto
            esiti.append(saltata)
    if not bozza and conflitti:
        return esiti, conflitti
    for sc in corso["scenes"]:
        for s in sc["slides"]:
            q = s.get("question") if s.get("type") == "quiz" else None
            if q and quiz & {c["id"] for c in q.get("choices", [])}:
                giuste = sum(bool(c.get("correct")) for c in q["choices"])
                if giuste < 1 or (giuste > 1 and not q.get("allowMultiple")):
                    perche = "Il quiz deve avere una risposta corretta (una sola, se è a scelta singola)."
                    da_correggere = {"stato": "da-correggere", "id": s["id"], "pagina": s["id"], "lezione": sc["id"], "motivo": perche}
                    if not bozza:
                        raise Errore(400, perche, esiti=[da_correggere])
                    esiti.append(da_correggere)
    for (oid, _), (prima, dopo) in testi.items():
        if operazioni.assesta(corso, oid, prima, dopo):
            esiti.append({"id": oid, **posizioni(corso).get(oid, {}), "avviso": "Un testo allungato potrebbe non stare tutto nella sua pagina: controllalo, o spostalo in una pagina nuova."})
    return esiti, conflitti


def domande_vuote(prima, dopo):
    """Il core accetta una domanda senza testo: qui non si salva quella nata vuota in questo salvataggio. Restituisce gli id."""
    testi = lambda corso: {x["id"]: (x.get("prompt") or x.get("text") or {}) for sc in corso["scenes"] for s in sc["slides"] if s.get("type") == "quiz"
                           for x in [s["question"], *s["question"].get("choices", [])]}
    vecchi = testi(prima)
    return [k for k, t in testi(dopo).items() if k not in vecchi and not any(v.strip() for v in t.values())]


def valida_richiesta(richiesta):
    modifiche = richiesta.get("modifiche") if isinstance(richiesta, dict) else None
    campo = lambda m: isinstance(m.get("campo"), str) and isinstance(m.get("id"), str) and "dopo" in m and "prima" in m
    operazione = lambda m: isinstance(m.get("op"), str) and all(isinstance(v, str) for v in m.values())
    if not isinstance(modifiche, list) or not all(isinstance(m, dict) and (operazione(m) if "op" in m else campo(m)) for m in modifiche):
        raise Errore(400, "Richiesta non valida.")
    return modifiche


def modifica(cid, richiesta, anteprima=False):
    """Salva le modifiche, oppure (`anteprima`) restituisce il corso come verrebbe, senza scrivere il corso."""
    d = cartella(cid)
    file = d / "corso" / "course.json"
    modifiche = valida_richiesta(richiesta)
    dati = file.read_bytes()
    if richiesta.get("revisione") != revisione(dati):
        raise Errore(409, "Il corso è cambiato da quando lo hai aperto.", revisione=revisione(dati))
    corso = json.loads(dati)
    media = {f"media/{p.name}" for p in (d / "corso" / "media").glob("*") if p.is_file()}
    esiti, conflitti = applica(corso, modifiche, media, anteprima, leggi_json(d / "corso" / "origine.json", []))
    vuote, pos = domande_vuote(json.loads(dati), corso), posizioni(corso)
    perche = "Scrivi la domanda e tutte le risposte nuove prima di salvare."
    da_scrivere = [{"stato": "da-correggere", "id": k, **pos.get(k, {}), "motivo": perche} for k in vuote]
    if anteprima:
        esiti += da_scrivere
        return {"corso": corso, "esiti": esiti, "saltate": sum(e.get("stato") == "saltata" for e in esiti)}
    if conflitti:
        raise Errore(409, "Alcuni campi sono cambiati altrove: niente è stato salvato.", revisione=revisione(dati), conflitti=conflitti)
    if vuote:
        raise Errore(422, perche, esiti=da_scrivere)
    nuovo = json.dumps(corso, ensure_ascii=False, indent=2).encode()
    scrivi_corso(d, dati, nuovo)
    return {"revisione": revisione(nuovo), "corso": corso, "esiti": esiti, "versioni": versioni(d, revisione(nuovo))}


def nuovo_file(cid, genere, estensione, sorgente_tmp):
    """Mette il file caricato in media/ con un nome nuovo; il corso cambia solo quando il builder salva chi lo usa."""
    d = cartella(cid)
    if estensione not in ESTENSIONI.get(genere, ()):
        raise Errore(400, "Tipo di file non ammesso per questo blocco.")
    (d / "corso" / "media").mkdir(exist_ok=True)
    nome = f"sostituito-{secrets.token_hex(6)}.{estensione}"
    os.replace(sorgente_tmp, d / "corso" / "media" / nome)
    return {"src": f"media/{nome}"}


def esporta(cid):
    d = cartella(cid)
    player = os.environ.get("SCORMCRAFT_PLAYER_DIR")
    if not player or not (Path(player) / "index.html").is_file():
        raise Errore(500, "Player non compilato: avvia il builder con avvia.sh.")
    (d / "esporta").mkdir(exist_ok=True)
    n = 1 + max((int(m.group(1)) for p in (d / "esporta").iterdir() if (m := re.fullmatch(r"corso-scorm12-(\d+)\.zip", p.name))), default=0)
    nome = f"corso-scorm12-{n}.zip"  # sempre un nome nuovo: la CLI non sostituisce zip oltre 16 MiB
    strumento("course_export", {"path": str(d / "corso"), "format": "scorm12", "output": str(d / "esporta" / nome)})
    return {"file": nome}


# --- aggiornamento fedele di un corso Rise (rise_fedele.py): originale + elenco delle modifiche, mai il Course JSON ---

def rise_cartella(cid):
    d = corsi_dir() / "rise" / cid
    if not ID_CORSO.fullmatch(cid) or not (d / "originale.zip").is_file():
        raise Errore(404, "Corso non trovato.")
    return d


def rise_stato(d):
    """(modifiche salvate, revisione)."""
    f = d / "modifiche.json"
    grezzo = f.read_bytes() if f.is_file() else b"[]"
    return json.loads(grezzo), revisione(grezzo)


def rise_dati(d, modifiche):
    with rise_fedele.apri(d / "originale.zip") as z:
        dati = rise_fedele.leggi_dati(z)[2]
    rise_fedele.modifica_dati(dati, modifiche, d / "media")
    return dati


def rise_leggi(cid):
    d = rise_cartella(cid)
    salvate, rev = rise_stato(d)
    out = rise_fedele.indice(rise_dati(d, salvate))
    toccati = {tuple(m["campo"]) for m in salvate}
    for lez in out["lezioni"]:
        for c in [*lez["titolo"], *(c for b in lez["blocchi"] for c in b["campi"])]:
            c["modificato"] = tuple(c["campo"] or ()) in toccati
    return {"id": cid, "nome": leggi_json(d / "meta.json", {}).get("nome", cid), "revisione": rev, "modificati": len(salvate), **out}


def rise_importa(sorgente_tmp, nome):
    with rise_fedele.apri(sorgente_tmp) as z:
        dati = rise_fedele.leggi_dati(z)[2]
        rise_fedele.avvio(z)
    cid = secrets.token_hex(8)
    d = corsi_dir() / "rise" / cid
    (d / "media").mkdir(parents=True)
    meta = {"id": cid, "nome": str(dati["course"].get("title") or nome)[:120], "creato": time.time()}
    scrivi_atomico(d / "meta.json", json.dumps(meta, ensure_ascii=False).encode())
    os.replace(sorgente_tmp, d / "originale.zip")
    return meta


def rise_unisci(d, richiesta):
    """Le modifiche salvate più quelle della richiesta, controllate. Ogni voce tiene il valore dell'originale."""
    if not isinstance(richiesta, dict) or not isinstance(richiesta.get("modifiche"), list) or not isinstance(richiesta.get("ripristina", []), list):
        raise Errore(400, "Richiesta non valida.")
    salvate, rev = rise_stato(d)
    if richiesta.get("revisione") != rev:
        raise Errore(409, "Il corso è cambiato da quando lo hai aperto: ricarica la pagina.", revisione=rev)
    rise_fedele.modifica_dati(rise_dati(d, salvate), richiesta["modifiche"], d / "media")  # contro il valore di adesso
    if {tuple(m["campo"]) for m in richiesta["modifiche"]} & {tuple(c) for c in richiesta.get("ripristina", [])}:
        raise Errore(400, "Un campo è sia modificato sia da rimettere come in origine: ricarica la pagina.")
    tutte = {tuple(m["campo"]): m for m in salvate}
    for m in richiesta["modifiche"]:
        k = tuple(m["campo"])
        tutte[k] = {"campo": m["campo"], "prima": tutte.get(k, m)["prima"], "dopo": m["dopo"]}
    for campo in richiesta.get("ripristina", []):
        tutte.pop(tuple(campo), None)
    unite = [m for m in tutte.values() if m["dopo"] != m["prima"]]
    rise_dati(d, unite)  # l'insieme deve reggere anche applicato all'originale
    return unite


def rise_salva(cid, richiesta):
    d = rise_cartella(cid)
    scrivi_atomico(d / "modifiche.json", json.dumps(rise_unisci(d, richiesta), ensure_ascii=False).encode())
    return rise_leggi(cid)


def rise_esporta(cid):
    d = rise_cartella(cid)
    (d / "esporta").mkdir(exist_ok=True)
    n = 1 + max((int(m[1]) for p in (d / "esporta").iterdir() if (m := re.fullmatch(r"corso-scorm12-(\d+)\.zip", p.name))), default=0)
    nome = f"corso-scorm12-{n}.zip"
    rise_fedele.applica(d / "originale.zip", rise_stato(d)[0], d / "esporta" / nome, d / "media")
    return {"file": nome}


def rise_immagine(cid, estensione, sorgente_tmp):
    d = rise_cartella(cid)
    if estensione not in rise_fedele.IMMAGINI:
        raise Errore(400, "Scegli un'immagine PNG, JPG, GIF o WEBP.")
    nome = f"sostituito-{hashlib.sha256(sorgente_tmp.read_bytes()).hexdigest()[:12]}.{estensione}"
    temporanea = d / "media" / f"controllo-{secrets.token_hex(4)}.{estensione}"
    os.replace(sorgente_tmp, temporanea)
    try:
        rise_fedele.controlla_immagine(temporanea)
        os.replace(temporanea, d / "media" / nome)
    finally:
        temporanea.unlink(missing_ok=True)
    return {"file": nome}


# --- anteprima col player vero: gli stessi file dell'esportazione (crates/export/src/lib.rs), senza fare lo zip ---

def cartella_player():
    player = os.environ.get("SCORMCRAFT_PLAYER_DIR")
    if not player or not (Path(player) / "index.html").is_file():
        raise Errore(500, "Player non compilato: avvia il builder con avvia.sh.")
    return Path(player)


def nel_pacchetto(v, media):
    """`media/x` -> `scormcraft/media/x`, come `rewrite_media`."""
    if isinstance(v, str):
        return f"scormcraft/{v}" if v in media else v
    if isinstance(v, list):
        return [nel_pacchetto(x, media) for x in v]
    if isinstance(v, dict):
        return {k: nel_pacchetto(x, media) for k, x in v.items()}
    return v


def naviga_libero(corso):
    """Solo per l'anteprima: si salta ovunque, niente attese."""
    corso.setdefault("navigation", {}).update(mode="free", allowSkip=True, allowBack=True, showMenu=True, videoGuard="off")
    for sc in corso["scenes"]:
        sc.pop("locked", None)
        for s in sc["slides"]:
            s.pop("navigation", None)
            s["showInMenu"] = True
            for t in s.get("triggers", []):
                t["actions"] = [a for a in t["actions"] if a.get("type") != "lockNavigation"] or [{"type": "unlockNavigation", "direction": "next"}]


def stato_d_avvio(corso, pagina):
    """Ciò che il finto LMS dell'anteprima risponde per riaprire il corso su `pagina` (player/src/lms.rs `encode_state`)."""
    ids = [s["id"] for sc in corso["scenes"] for s in sc["slides"]]
    if pagina not in ids[1:]:
        return {}
    fatte = ids[:ids.index(pagina) + 1]
    z = zlib.compressobj(9, zlib.DEFLATED, -15)
    dati = z.compress(json.dumps({"visited": fatte, "completedSlides": fatte[:-1]}).encode()) + z.flush()
    return {"cmi.core.lesson_location": pagina, "cmi.suspend_data": "p1." + base64.urlsafe_b64encode(dati).decode().rstrip("=")}


def prova(cid, richiesta):
    """Prepara un'anteprima: il corso con le modifiche non salvate, validato dal core e tenuto in memoria."""
    d = cartella(cid)
    cartella_player()
    bozza = modifica(cid, richiesta, anteprima=True)
    corso, resoconto = bozza["corso"], {k: bozza[k] for k in ("esiti", "saltate")}
    libera = richiesta.get("libera") is True
    if libera:
        naviga_libero(corso)
    candidato = d / "corso" / "candidato.json"
    try:
        candidato.write_text(json.dumps(corso, ensure_ascii=False))
        strumento("course_validate", {"path": str(candidato)})
    except Errore as e:  # anche qui: quali modifiche sono state saltate spiega perché il resto non sta in piedi
        raise Errore(e.stato, str(e), **resoconto)
    finally:
        candidato.unlink(missing_ok=True)
    media = {f"media/{p.name}" for p in (d / "corso" / "media").glob("*") if p.is_file() and not p.is_symlink()}
    token = secrets.token_urlsafe(24)
    PROVE[token] = (d, json.dumps(nel_pacchetto(corso, media), ensure_ascii=False).encode(), stato_d_avvio(corso, richiesta.get("pagina")))
    while len(PROVE) > 8:
        del PROVE[next(iter(PROVE))]
    return {"url": f"/prova/{token}/index.html", "libera": libera, **resoconto}


def pagina_player(avvio):
    """index.html come nel pacchetto (`launch_page`), più un finto LMS: senza, il player non riapre una pagina precisa."""
    pagina = (cartella_player() / "index.html").read_text().replace('="/./', '="./').replace('="/', '="./').replace('=".//', '="//')
    dati = json.dumps(avvio).replace("<", "\\u003c")
    lms = ('<script>(()=>{const d=' + dati + ',si=()=>"true";window.API={LMSInitialize:si,LMSFinish:si,LMSCommit:si,'
           'LMSGetValue:k=>d[k]||"",LMSSetValue:(k,v)=>{d[k]=String(v);return "true"},LMSGetLastError:()=>"0",'
           'LMSGetErrorString:()=>"",LMSGetDiagnostic:()=>""};window.__lms=d})()</script>')
    # L'iframe ha origine "null": una <track> si carica solo se il video chiede il CORS (il ponte lo concede a /prova).
    lms += ('<script>new MutationObserver(()=>{for(const m of document.querySelectorAll("video:not([crossorigin]),audio:not([crossorigin])"))'
            'if(m.querySelector("track")){m.crossOrigin="anonymous";m.load()}}).observe(document.documentElement,{childList:true,subtree:true})</script>')
    meta = '<meta name="scormcraft-course" content="scormcraft/course.json"><meta name="scormcraft-base" content=".">'
    return pagina.replace("<head>", "<head>" + lms, 1).replace("</head>", meta + "</head>", 1).encode()


class Gestore(BaseHTTPRequestHandler):
    server_version = "ponte"

    def log_message(self, formato, *args):  # niente nomi di file o titoli nel registro
        pass

    def rispondi(self, stato, dati, tipo="application/json; charset=utf-8", intestazioni=()):
        if not isinstance(dati, bytes):
            dati = json.dumps(dati, ensure_ascii=False).encode()
        self.send_response(stato)
        for k, v in (("Content-Type", tipo), ("Content-Length", str(len(dati))), ("X-Content-Type-Options", "nosniff"), ("Cache-Control", "no-store"), *intestazioni):
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(dati)

    def file(self, percorso, extra=()):
        """Un file intero o un intervallo (serve al video per spostarsi)."""
        lungo = percorso.stat().st_size
        tipo = mimetypes.guess_type(percorso.name)[0] or "application/octet-stream"
        tipo = {".js": "text/javascript", ".wasm": "application/wasm", ".vtt": "text/vtt", ".woff": "font/woff"}.get(percorso.suffix, tipo)
        inizio, fine, stato = 0, lungo - 1, 200
        m = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range") or "")
        if m and (m[1] or m[2]) and lungo:
            inizio, fine = (int(m[1]), min(int(m[2] or fine), fine)) if m[1] else (max(lungo - int(m[2]), 0), fine)
            if inizio > fine:
                return self.rispondi(416, b"", tipo, (("Content-Range", f"bytes */{lungo}"),))
            stato = 206
        self.send_response(stato)
        for k, v in (("Content-Type", tipo), ("Content-Length", str(fine - inizio + 1 if lungo else 0)), ("Accept-Ranges", "bytes"),
                     ("X-Content-Type-Options", "nosniff"), ("Cache-Control", "no-store"), *extra):
            self.send_header(k, v)
        if stato == 206:
            self.send_header("Content-Range", f"bytes {inizio}-{fine}/{lungo}")
        self.end_headers()
        if self.command == "HEAD":
            return
        with percorso.open("rb") as f:
            f.seek(inizio)
            resta = fine - inizio + 1 if lungo else 0
            while resta > 0 and (pezzo := f.read(min(65536, resta))):
                self.wfile.write(pezzo)
                resta -= len(pezzo)

    def lunghezza(self, massimo):
        n = self.headers.get("Content-Length", "")
        if not n.isdigit() or "Transfer-Encoding" in self.headers:
            raise Errore(411, "Manca la lunghezza del contenuto.")
        if int(n) > massimo:
            raise Errore(413, f"Troppo grande: il limite è {massimo // (1024 * 1024)} MB.")
        return int(n)

    def leggi_richiesta(self):
        n = self.lunghezza(MAX_JSON)
        dati = self.rfile.read(n)
        if len(dati) != n:  # anche se ciò che è arrivato fosse JSON valido
            raise Errore(400, "Richiesta interrotta.")
        try:
            return json.loads(dati)
        except ValueError:
            raise Errore(400, "JSON non valido.")

    def carica(self):
        """Il corpo della richiesta in un file temporaneo dentro la cartella dei corsi."""
        resta = self.lunghezza(MAX_CARICATO)
        corsi_dir().mkdir(parents=True, exist_ok=True)
        tmp = corsi_dir() / f"caricato-{secrets.token_hex(8)}.tmp"
        try:  # disconnessione o disco pieno a metà: il temporaneo non resta
            with tmp.open("wb") as f:
                while resta and (pezzo := self.rfile.read(min(65536, resta))):
                    f.write(pezzo)
                    resta -= len(pezzo)
            if resta:
                raise Errore(400, "Caricamento interrotto.")
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
        return tmp

    def gestisci(self):
        porta = self.server.server_address[1]
        host = self.headers.get("Host", "")
        origine = self.headers.get("Origin")
        # Host: contro il DNS rebinding. Origin: contro le richieste da altri siti (i browser la mandano sempre nelle POST).
        if host not in (f"127.0.0.1:{porta}", f"localhost:{porta}"):
            raise Errore(403, "Host non ammesso.")
        u = urlsplit(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        parti = u.path.strip("/").split("/")
        leggendo = self.command in ("GET", "HEAD")
        # L'anteprima gira in un iframe sandbox, con origine "null": quella è ammessa solo per leggere i suoi file,
        # dietro un indirizzo che non si indovina.
        if parti[0] == "prova" and leggendo:
            return self.servi_prova(parti[1:])
        if (origine is not None or self.command == "POST") and origine != f"http://{host}":
            raise Errore(403, "Origine non ammessa.")

        if parti[0] != "api":
            return self.statico(u.path) if leggendo else self.rispondi(405, {"errore": "Metodo non ammesso."})
        if parti[1:] == ["corsi"] and leggendo:
            return self.rispondi(200, elenco())
        if parti[1:] == ["lingue"] and leggendo:
            return self.rispondi(200, [{"codice": k, "nome": v} for k, v in LINGUE.items()])
        if parti[1:] == ["importa"] and not leggendo:
            lingua = q.get("lingua", "it")
            if lingua not in LINGUE:
                raise Errore(400, "Lingua non supportata dal player.")
            tmp = self.carica()
            try:
                nome = re.sub(r"[\x00-\x1f]", "", q.get("nome", ""))[:120] or "Corso importato"  # solo un'etichetta
                with BLOCCO:
                    meta = importa(tmp, nome, lingua)
                return self.rispondi(201, meta)
            finally:
                tmp.unlink(missing_ok=True)
        if parti[1:2] == ["rise"]:
            return self.rise(parti[2:], q, leggendo)
        if len(parti) < 3 or parti[1] != "corsi":
            raise Errore(404, "Non trovato.")
        cid, resto = parti[2], parti[3:]
        if leggendo:
            if not resto:
                return self.rispondi(200, leggi(cid))
            if len(resto) == 2 and resto[0] in ("media", "esporta") and NOME_FILE.fullmatch(resto[1]):
                base = cartella(cid) / ("corso/media" if resto[0] == "media" else "esporta")
                f = base / resto[1]
                if f.is_file() and not f.is_symlink():
                    # sandbox: un SVG del corso aperto da solo non può eseguire script con l'origine del ponte
                    extra = (("Content-Security-Policy", "sandbox"),) if resto[0] == "media" else (("Content-Disposition", f'attachment; filename="{f.name}"'),)
                    return self.file(f, extra)
            raise Errore(404, "Non trovato.")
        if resto in (["modifiche"], ["anteprima"], ["prova"], ["recupera"], ["decisioni"]):
            richiesta = self.leggi_richiesta()
            with BLOCCO:
                if resto == ["prova"]:
                    stato, esito = 201, prova(cid, richiesta)
                elif resto == ["recupera"]:
                    stato, esito = 200, recupera(cid, richiesta)
                elif resto == ["decisioni"]:
                    stato, esito = 200, decidi(cid, richiesta)
                else:
                    stato, esito = 200, modifica(cid, richiesta, resto == ["anteprima"])
            return self.rispondi(stato, esito)
        if resto == ["file"]:
            tmp = self.carica()
            try:
                with BLOCCO:
                    esito = nuovo_file(cid, q.get("genere", ""), q.get("est", "").lower(), tmp)
                return self.rispondi(201, esito)
            finally:
                tmp.unlink(missing_ok=True)
        if resto == ["esporta"]:
            with BLOCCO:
                esito = esporta(cid)
            return self.rispondi(201, esito)
        raise Errore(404, "Non trovato.")

    def rise(self, parti, q, leggendo):
        if not parti and leggendo:
            voci = [leggi_json(d / "meta.json", {}) for d in (corsi_dir() / "rise").glob("*") if (d / "originale.zip").is_file()]
            return self.rispondi(200, sorted((m for m in voci if m), key=lambda m: m["creato"], reverse=True))
        if parti == ["importa"] and not leggendo:
            tmp = self.carica()
            try:
                nome = re.sub(r"[\x00-\x1f]", "", q.get("nome", ""))[:120] or "Corso Rise"
                with BLOCCO:
                    meta = rise_importa(tmp, nome)
                return self.rispondi(201, meta)
            finally:
                tmp.unlink(missing_ok=True)
        if not parti:
            raise Errore(404, "Non trovato.")
        cid, resto = parti[0], parti[1:]
        if leggendo:
            if not resto:
                with BLOCCO:
                    esito = rise_leggi(cid)
                return self.rispondi(200, esito)
            d = rise_cartella(cid)
            if len(resto) == 2 and resto[0] == "esporta" and NOME_FILE.fullmatch(resto[1]) and (d / "esporta" / resto[1]).is_file():
                return self.file(d / "esporta" / resto[1], (("Content-Disposition", f'attachment; filename="{resto[1]}"'),))
            if resto == ["immagine"]:  # la miniatura: un file nuovo o quello del pacchetto
                nome = rise_fedele.nel_pacchetto(q.get("nome", ""))
                nuovo = d / "media" / Path(nome).name
                if Path(nome).suffix.lower().lstrip(".") in rise_fedele.IMMAGINI:
                    if nuovo.is_file():
                        return self.file(nuovo)
                    with rise_fedele.apri(d / "originale.zip") as z:
                        if nome in z.namelist():
                            return self.rispondi(200, z.read(nome), mimetypes.guess_type(nome)[0] or "application/octet-stream")
            raise Errore(404, "Non trovato.")
        if resto in (["modifiche"], ["anteprima"]):
            richiesta = self.leggi_richiesta()
            with BLOCCO:
                if resto == ["modifiche"]:
                    return self.rispondi(200, rise_salva(cid, richiesta))
                d = rise_cartella(cid)
                token = rise_fedele.nuova_anteprima(d / "originale.zip", rise_unisci(d, richiesta), d / "media")
                if not getattr(self.server, "anteprima", None):
                    porta = self.server.server_address[1]
                    self.server.anteprima = rise_fedele.server_anteprima(porta + 1 if porta else 0)
                porta = self.server.anteprima.server_address[1]
            return self.rispondi(201, {"url": f"http://127.0.0.1:{porta}/{token}/{rise_fedele.CONTENITORE}"})
        if resto == ["immagine"]:
            tmp = self.carica()
            try:
                with BLOCCO:
                    esito = rise_immagine(cid, q.get("est", "").lower(), tmp)
                return self.rispondi(201, esito)
            finally:
                tmp.unlink(missing_ok=True)
        if resto == ["esporta"]:
            with BLOCCO:
                esito = rise_esporta(cid)
            return self.rispondi(201, esito)
        raise Errore(404, "Non trovato.")

    def servi_prova(self, parti):
        voce = PROVE.get(parti[0]) if parti else None
        if voce is None:
            raise Errore(404, "Anteprima scaduta: riaprila.")
        d, corso, avvio = voce
        resto = parti[1:]
        cors = (("Access-Control-Allow-Origin", "*"),)
        if resto == ["index.html"]:
            # sandbox anche nell'intestazione: aperta da sola, la pagina non ha comunque l'origine del ponte
            return self.rispondi(200, pagina_player(avvio), "text/html; charset=utf-8", (("Content-Security-Policy", "sandbox allow-scripts allow-popups; form-action 'none'"), *cors))
        if resto == ["scormcraft", "course.json"]:
            return self.rispondi(200, corso, intestazioni=cors)
        if len(resto) == 2 and resto[0] == "assets" and NOME_FILE.fullmatch(resto[1]):
            f = cartella_player() / "assets" / resto[1]
            if f.is_file():
                if f.suffix == ".js":  # come `relative_links`
                    return self.rispondi(200, f.read_bytes().replace(b'"/./', b'"./'), "text/javascript", cors)
                return self.file(f, cors)
        if len(resto) == 3 and resto[:2] == ["scormcraft", "media"] and NOME_FILE.fullmatch(resto[2]):
            f = d / "corso" / "media" / resto[2]
            if f.is_file() and not f.is_symlink():
                return self.file(f, (("Content-Security-Policy", "sandbox"), *cors))
        raise Errore(404, "Non trovato.")

    def statico(self, percorso):
        if percorso == "/":
            return self.rispondi(302, b"", "text/plain", (("Location", "/app/index.html"),))
        f = (BUILDER / percorso.lstrip("/")).resolve()
        dentro = any(f.is_relative_to(BUILDER / d) for d in ("app", "core"))
        if not dentro or not f.is_file() or f.suffix not in (".html", ".js", ".css", ".svg", ".json"):
            raise Errore(404, "Non trovato.")
        if f == BUILDER / "app" / "index.html":  # così il builder sa che può offrire «Importa corso»
            pagina = f.read_text().replace("</head>", '<meta name="scormcraft-ponte" content="1">\n</head>', 1)
            return self.rispondi(200, pagina.encode(), "text/html; charset=utf-8")
        if f == BUILDER / "app" / "fedele.html":  # mostra testi di un pacchetto altrui: nessuno script oltre i nostri
            return self.file(f, (("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src http://127.0.0.1:* http://localhost:*; object-src 'none'; base-uri 'none'"),))
        return self.file(f)

    def servi(self):
        try:
            self.gestisci()
        except Errore as e:
            self.close_connection = True  # il corpo può essere rimasto non letto
            self.rispondi(e.stato, e.corpo)
        except rise_fedele.Rifiuto as e:
            self.close_connection = True
            self.rispondi(e.stato, {"errore": str(e), **e.altro})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:  # nessun dettaglio interno al browser
            print(f"ponte: {type(e).__name__}: {e}", file=sys.stderr)
            self.close_connection = True
            self.rispondi(500, {"errore": "Errore interno del ponte."})

    do_GET = do_HEAD = do_POST = servi


def server(porta):
    # Un ponte ucciso a metà caricamento lascia il temporaneo. Solo i vecchi: un altro ponte può star caricando ora.
    for tmp in corsi_dir().glob("caricato-*.tmp"):
        if time.time() - tmp.stat().st_mtime > 3600:
            tmp.unlink(missing_ok=True)
    return ThreadingHTTPServer(("127.0.0.1", porta), Gestore)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--porta", type=int, default=4600)
    s = server(a.parse_args().porta)
    print(f"Builder su http://127.0.0.1:{s.server_address[1]}/app/index.html  (Ctrl+C per fermare)", flush=True)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
