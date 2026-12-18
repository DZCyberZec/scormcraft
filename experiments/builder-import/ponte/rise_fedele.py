"""«Aggiornamento fedele» di un pacchetto Rise 360 (SCORM 1.2): pacchetto e player restano quelli originali, cambiano
solo singoli valori di scormcontent/runtime-data.js e singoli file immagine. Non passa dal Course JSON di SCORMCraft.

Un campo si indirizza con il percorso dei suoi id, mai con la posizione: [lezione, "items", blocco, "items", voce, "heading"].
In una lista il passo è l'id dell'elemento, in un oggetto è il nome della chiave.
Una modifica è {"campo": percorso, "prima": valore visto, "dopo": valore nuovo}; per un'immagine i valori sono i nomi
del file (quello che il player carica) e "dopo" è un file della cartella `immagini`.
"""
import base64, html, json, mimetypes, re, secrets, shutil, threading, zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from urllib.parse import unquote

DATI = "scormcontent/runtime-data.js"
ASSET = "scormcontent/assets/"
MANIFEST = "imsmanifest.xml"
MAX_VOCI, MAX_SCOMPATTATO = 10000, 1024 ** 3
MAX_TESTO = 100_000
# famiglie di blocco di cui conosciamo i testi; le altre si elencano e restano come sono
FAMIGLIE = {"text", "knowledgeCheck", "interactive", "interactive-fullscreen", "flashcard", "image", "continue", "multimedia"}
TESTI = {"heading": "Titolo", "paragraph": "Testo", "title": "Titolo", "description": "Testo", "caption": "Didascalia",
         "completeHint": "Avviso se non si può ancora continuare", "feedback": "Commento alla risposta"}
TIPI = {"text": "Testo", "knowledgeCheck": "Domanda di verifica", "interactive": "Schede o fisarmonica",
        "interactive-fullscreen": "Immagine con punti o processo", "flashcard": "Carte da girare", "image": "Immagine",
        "continue": "Pulsante Continua", "multimedia": "Video o allegato", "list": "Elenco", "quote": "Citazione",
        "gallery": "Galleria", "divider": "Separatore"}
TAG_NUOVI = {"p", "br", "strong", "em", "b", "i", "u", "span", "div", "a", "ul", "ol", "li"}
TAG_VIETATI = {"script", "style", "iframe", "object", "embed", "link", "meta", "base", "form", "svg", "math"}
TAG = re.compile(r'<(/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"\'<>/=]+(?:="[^"<>]*")?)*)\s*(/?)>')
ATTRIBUTO = re.compile(r'([^\s"\'<>/=]+)(?:="([^"<>]*)")?')
IMMAGINI = {"png": (b"\x89PNG\r\n\x1a\n",), "jpg": (b"\xff\xd8\xff",), "jpeg": (b"\xff\xd8\xff",),
            "gif": (b"GIF87a", b"GIF89a"), "webp": (b"RIFF",)}


class Rifiuto(Exception):
    def __init__(self, messaggio, stato=400, **altro):
        super().__init__(messaggio)
        self.stato, self.altro = stato, altro


# --- lettura del pacchetto ---

def apri(percorso):
    """Lo zip controllato: percorsi sicuri, niente doppioni, dimensioni ragionevoli, Rise in SCORM 1.2."""
    try:
        z = zipfile.ZipFile(percorso)
    except (zipfile.BadZipFile, OSError):
        raise Rifiuto("Il file non è uno zip leggibile: scarica di nuovo il pacchetto da Rise.", 422)
    try:
        nomi_utf8(z)  # prima dei controlli sui doppioni
        voci = z.infolist()
        nomi = [v.filename for v in voci]
        if len(voci) > MAX_VOCI or sum(v.file_size for v in voci) > MAX_SCOMPATTATO:
            raise Rifiuto("Il pacchetto è troppo grande o contiene troppi file.", 422)
        if len(set(nomi)) != len(nomi) or any(n.startswith("/") or "\\" in n or ".." in PurePosixPath(n).parts for n in nomi):
            raise Rifiuto("Il pacchetto contiene percorsi di file non sicuri o ripetuti.", 422)
        if any(v.flag_bits & 1 for v in voci):
            raise Rifiuto("Il pacchetto è protetto da password.", 422)
        if DATI not in nomi or MANIFEST not in nomi:
            raise Rifiuto("Questo non è un corso Rise 360 esportato in SCORM.", 422)
        if not re.search(rb"<schemaversion>\s*1\.2\s*</schemaversion>", z.read(MANIFEST)):
            raise Rifiuto("Il pacchetto non è SCORM 1.2: da Rise esportalo di nuovo scegliendo SCORM 1.2.", 422)
    except BaseException:
        z.close()
        raise
    return z


def nomi_utf8(z):
    """Gli zip di macOS scrivono i nomi in UTF-8 senza dirlo e Python li legge come cp437: riscritti cambierebbero."""
    for v in z.infolist():
        if not v.flag_bits & 0x800:
            try:
                v.filename = v.orig_filename.encode("cp437").decode("utf-8")
            except UnicodeError:
                pass
    z.NameToInfo = {v.filename: v for v in z.infolist()}


def leggi_dati(z):
    """(testo di runtime-data.js, posizione del base64, dati)."""
    try:
        testo = z.read(DATI).decode("utf-8")
        m = re.search(r'__jsonp\(\s*"runtime-data\.js"\s*,\s*"([A-Za-z0-9+/=]+)"', testo)
        dati = json.loads(base64.b64decode(m[1]))
        assert isinstance(dati["course"]["lessons"], list)
    except (TypeError, KeyError, ValueError, AssertionError, zipfile.BadZipFile):
        raise Rifiuto("I dati di questo corso hanno un formato che non riconosco: non lo modifico.", 422)
    return testo, m.span(1), dati


def passo(dove, chiave):
    """Un passo del percorso; None se non c'è o se l'id è ambiguo."""
    if isinstance(dove, list):
        trovati = [x for x in dove if isinstance(x, dict) and x.get("id") == chiave]
        return trovati[0] if len(trovati) == 1 else None
    return dove.get(chiave) if isinstance(dove, dict) else None


def nodo(dati, campo):
    dove = dati["course"]["lessons"]
    for chiave in campo:
        dove = passo(dove, chiave)
    return dove


def trova(dati, campo):
    """(contenitore, chiave, valore) di un percorso; solleva se non porta a un solo punto."""
    dove = nodo(dati, campo[:-1])
    valore = passo(dove, campo[-1]) if isinstance(dove, dict) else None
    if valore is None:
        raise Rifiuto("Quel punto non c'è più nel corso.", 409, campo=campo)
    return dove, campo[-1], valore


def nome_immagine(im):
    """Il riferimento che il player usa davvero (rise: `useCrushedKey ? crushedKey : key`, altrimenti `src`)."""
    if not isinstance(im, dict) or not isinstance(im.get("key"), str) or not im["key"]:
        return None
    if "useCrushedKey" in im:
        return (im["useCrushedKey"] and im.get("crushedKey")) or im["key"]
    return im.get("src") or im["key"]


def nel_pacchetto(rif):
    return ASSET + unquote(rif)


def formattato(testo):
    return bool(re.search(r"<[a-zA-Z/!]|&#?\w+;", testo))


# --- indice per la pagina ---

def indice(dati):
    """Lezioni, blocchi e campi. Ciò che non si può indirizzare in modo certo non compare. `info` è di sola lettura;
    un campo `opzionale` può mancare nei dati (vale "") e si può lasciare vuoto."""
    def campo(percorso, etichetta, genere, valore, **altro):
        try:
            if trova(dati, percorso)[2] is None:
                return []
        except Rifiuto:
            return []
        if genere == "html" and not salvabile(valore):
            altro["bloccato"] = True
        return [{"campo": percorso, "etichetta": etichetta, "genere": genere, "valore": valore, **altro}]

    def opzionale(ogg, percorso, chiave, etichetta):
        v = ogg.get(chiave, "")
        if not isinstance(v, str) or not isinstance(nodo(dati, percorso), dict):
            return []
        altro = {"bloccato": True} if formattato(v) and not salvabile(v) else {}
        return [{"campo": [*percorso, chiave], "etichetta": etichetta, "genere": "html" if formattato(v) else "testo", "valore": v, "opzionale": True, **altro}]

    def info(etichetta, valore):
        return [{"campo": None, "etichetta": etichetta, "genere": "info", "valore": valore}]

    def testi(ogg, percorso, chi="", nomi=TESTI):
        out = []
        for k in ("heading", "title", "description", "paragraph", "caption", "completeHint"):
            v = ogg.get(k)
            if isinstance(v, str) and v:
                out += campo([*percorso, k], chi + nomi[k], "html" if formattato(v) else "testo", v)
        return out

    def immagine(ogg, percorso, chi="Immagine"):
        rif = nome_immagine((ogg.get("media") or {}).get("image") if isinstance(ogg.get("media"), dict) else None)
        if not rif:
            return []
        qui = [*percorso, "media", "image"]
        out = campo(qui, chi, "immagine", rif)
        return out and out + opzionale(ogg["media"]["image"], qui, "alt", "Testo alternativo (descrive l'immagine a chi non la vede)")

    def voce(it, percorso, blocco):
        continua = blocco.get("family") == "continue"
        out = testi(it, percorso, nomi={**TESTI, "title": "Scritta sul pulsante"} if continua else TESTI) + immagine(it, percorso)
        if continua and it.get("type"):
            out += info("Tipo di completamento", {"completeBlock": "Completare il contenuto sopra", "completeAll": "Completare tutto quello che sta sopra"}.get(it["type"], str(it["type"])))
        for lato, nome in (("front", "Fronte: "), ("back", "Retro: ")):
            if isinstance(it.get(lato), dict):
                out += testi(it[lato], [*percorso, lato], nome) + immagine(it[lato], [*percorso, lato], nome + "immagine")
        risposte = it.get("answers") if isinstance(it.get("answers"), list) else []
        singola = "response" not in str(blocco.get("variant", "")) and str(it.get("type", "")).upper() != "MULTIPLE_RESPONSE"
        # quale commento legge il player (`feedbackType`): gli altri non si offrono
        modo = it.get("feedbackType")
        if risposte:
            out += info("Commenti mostrati", {"CHOICE": "Uno per ogni risposta", "CORRECT_INCORRECT": "Uno se è giusto, uno se è sbagliato"}.get(modo, "Uno per tutta la domanda"))
            if modo == "CORRECT_INCORRECT":
                out += opzionale(it, percorso, "feedbackCorrect", "Commento se la risposta è giusta")
                out += opzionale(it, percorso, "feedbackIncorrect", "Commento se la risposta è sbagliata")
            elif modo != "CHOICE":
                out += opzionale(it, percorso, "feedback", "Commento alla domanda")
        for n, a in enumerate(risposte, 1):
            if not isinstance(a, dict) or not isinstance(a.get("id"), str):
                continue
            qui = [*percorso, "answers", a["id"]]
            if isinstance(a.get("title"), str):
                out += campo([*qui, "title"], f"Risposta {n}", "html" if formattato(a["title"]) else "testo", a["title"])
            if isinstance(a.get("correct"), bool):
                out += campo([*qui, "correct"], f"La risposta {n} è corretta", "corretta", a["correct"], singola=singola, domanda=it.get("id"))
            if modo == "CHOICE":
                out += opzionale(a, qui, "feedback", f"Commento alla risposta {n}")
        return out

    lezioni = []
    for lez in dati["course"]["lessons"]:
        lid = lez.get("id")
        titolo = campo([lid, "title"], "Titolo della lezione", "testo", lez.get("title")) if isinstance(lez.get("title"), str) else []
        blocchi = []
        for b in lez.get("items") or []:
            bid, famiglia = b.get("id"), b.get("family")
            qui = [lid, "items", bid]
            campi = []
            if famiglia in FAMIGLIE:
                for it in b.get("items") or []:
                    if isinstance(it, dict) and isinstance(it.get("id"), str):
                        campi += voce(it, [*qui, "items", it["id"]], b)
                campi += immagine(b, qui, "Immagine principale")
                regole = b.get("settings") if famiglia == "knowledgeCheck" and isinstance(b.get("settings"), dict) else {}
                for k, etichetta in (("requireCorrectAnswer", "Per continuare serve la risposta giusta"),
                                     ("revealCorrectAnswers", "Dopo l'invio mostra qual è la risposta giusta, anche a chi sbaglia")):
                    # `revealAnswers`, se c'è, vince su `revealCorrectAnswers` (nel player): allora non si offre
                    if isinstance(regole.get(k), bool) and not (k == "revealCorrectAnswers" and "revealAnswers" in regole):
                        campi += campo([*qui, "settings", k], etichetta, "sino", regole[k])
                if regole:
                    n = regole.get("retryCount")
                    campi += info("Nuovi tentativi", "Illimitati" if n is None or n == -1 else str(n))
                # il player lo disegna solo con backgroundType IMAGE
                if isinstance(b.get("background"), dict):
                    visto = (b.get("settings") or {}).get("backgroundType") == "IMAGE"
                    campi += [c if visto else {**c, "nascosto": True} for c in immagine(b["background"], [*qui, "background"], "Immagine di sfondo")]
            tipo = TIPI.get(famiglia) or f"Blocco «{famiglia or b.get('type') or 'sconosciuto'}»"
            blocchi.append({"id": bid, "tipo": tipo, "famiglia": f"{famiglia}/{b.get('variant')}", "campi": campi})
        lezioni.append({"id": lid, "titolo": titolo, "nome": lez.get("title") or "Lezione senza titolo", "blocchi": blocchi})
    return {"titolo": dati["course"].get("title") or "Corso", "lezioni": lezioni}


# --- controllo di ciò che si scrive ---

def etichette(testo):
    """I tag di un HTML; solleva se qualcosa non è un tag scritto per intero (commenti, `<` sciolti...)."""
    trovati = list(TAG.finditer(testo))
    if "<" in TAG.sub("", testo):
        raise Rifiuto("Il testo contiene codice che non posso salvare.")
    return [(m[1] == "/", m[2].lower(), [(k.lower(), html.unescape(v or "")) for k, v in ATTRIBUTO.findall(m[3])]) for m in trovati]


def controlla_testo(prima, dopo):
    if not isinstance(dopo, str) or len(dopo) > MAX_TESTO:
        raise Rifiuto("Testo troppo lungo o non valido.")
    if re.sub(r"<[^<>]*>|&nbsp;|\s", "", dopo) == "" and re.sub(r"<[^<>]*>|&nbsp;|\s", "", prima):
        raise Rifiuto("Il testo non può restare vuoto.")
    if not formattato(prima):
        if re.search(r"<[a-zA-Z/!?]", dopo):
            raise Rifiuto("Qui si può scrivere solo testo semplice, senza codice.")
        return
    try:
        gia = etichette(prima)
    except Rifiuto:
        gia = []
    tag_gia = {t for _, t, _ in gia}
    attributi_gia = {(t, k, v) for _, t, aa in gia for k, v in aa}
    aperti = []
    for chiude, tag, attributi in etichette(dopo):
        if tag in TAG_VIETATI or tag not in TAG_NUOVI | tag_gia:
            raise Rifiuto(f"Il testo contiene un elemento non ammesso (<{tag}>).")
        for k, v in attributi:
            compatto = re.sub(r"[\x00-\x20]", "", v).lower()
            if k.startswith("on") or k in ("srcdoc", "formaction") or compatto.startswith(("javascript:", "vbscript:", "data:")):
                raise Rifiuto("Il testo contiene codice che non posso salvare.")
            link = tag == "a" and (k in ("rel", "target") or (k == "href" and compatto.startswith(("https://", "http://", "mailto:"))))
            if (tag, k, v) not in attributi_gia and not link:
                raise Rifiuto(f"Il testo contiene una formattazione nuova non ammessa ({k}).")
        if tag == "br":
            continue
        if not chiude:
            aperti.append(tag)
        elif not aperti or aperti.pop() != tag:
            raise Rifiuto("La formattazione del testo non è chiusa correttamente.")
    if aperti:
        raise Rifiuto("La formattazione del testo non è chiusa correttamente.")


def controlla_immagine(percorso):
    est = percorso.suffix.lstrip(".").lower()
    try:
        with percorso.open("rb") as f:
            testa = f.read(12)
    except OSError:
        raise Rifiuto("L'immagine caricata non c'è più: caricala di nuovo.")
    if not testa.startswith(IMMAGINI.get(est, (b"\0\0\0\0nessuno",))) or (est == "webp" and testa[8:12] != b"WEBP"):
        raise Rifiuto("Il file non è un'immagine PNG, JPG, GIF o WEBP valida.")


# --- applicazione ---

def modifica_dati(dati, modifiche, immagini=None):
    """Cambia `dati` sul posto. Restituisce {nome nello zip: file} delle immagini nuove da aggiungere."""
    voci = {tuple(c["campo"]): c for lez in indice(dati)["lezioni"] for c in [*lez["titolo"], *(c for b in lez["blocchi"] for c in b["campi"])] if c["campo"]}
    nuovi, domande, conflitti, fatte = {}, {}, [], []
    for m in modifiche:
        try:
            percorso, prima, dopo = tuple(m["campo"]), m["prima"], m["dopo"]
            voce = voci.get(percorso)
        except (TypeError, KeyError):
            raise Rifiuto("Richiesta non valida.")
        if voce is None:
            raise Rifiuto("Quel punto non si può modificare.", 409, campo=m["campo"])
        if type(voce["valore"]) is not type(prima) or voce["valore"] != prima:
            conflitti.append(m["campo"])
            continue
        fatte.append((voce, list(percorso), dopo))
    if conflitti:
        raise Rifiuto("Alcuni campi sono cambiati altrove: niente è stato salvato.", 409, conflitti=conflitti)
    for voce, percorso, dopo in fatte:
        try:
            scrivi(dati, voce, percorso, dopo, immagini, nuovi, domande)
        except Rifiuto as e:
            e.altro.setdefault("campo", percorso)
            raise
    for percorso, (singola, campo) in domande.items():
        risposte = trova(dati, list(percorso))[2]
        giuste = sum(a.get("correct") is True for a in risposte)
        if giuste < 1 or (singola and giuste != 1):
            raise Rifiuto("Ogni domanda a scelta singola deve avere una sola risposta corretta." if singola else "Segna almeno una risposta corretta.", campo=campo)
    return nuovi


def solo_righe_vuote(valore):
    """Ciò che resta di un testo cancellato: paragrafi e a capo vuoti, non un altro elemento."""
    return re.sub(r"</?(?:p|br|div|span|strong|em|b|i|u|ul|ol|li|h[1-6])(?:\s[^<>]*)?/?>|&nbsp;|\s", "", valore) == ""


def salvabile(valore):
    """Un testo che non passerebbe il controllo nemmeno invariato si mostra ma non si modifica."""
    try:
        controlla_testo(valore, valore)
        return True
    except Rifiuto:
        return False


def scrivi(dati, voce, percorso, dopo, immagini, nuovi, domande):
    genere, opzionale = voce["genere"], voce.get("opzionale", False)
    if opzionale:
        dove, chiave, valore = nodo(dati, percorso[:-1]), percorso[-1], voce["valore"]
    else:
        dove, chiave, valore = trova(dati, percorso)
    if genere == "immagine":
        if not isinstance(dopo, str) or not re.fullmatch(r"sostituito-[0-9a-f]{12}\.[a-z]{3,4}", dopo) or immagini is None:
            raise Rifiuto("Immagine non valida.")
        controlla_immagine(Path(immagini) / dopo)
        senza_scelta = "useCrushedKey" not in valore
        # solo i riferimenti di QUESTA occorrenza: il file vecchio resta, per chi altro lo usa
        valore["key"] = dopo
        for k in ("crushedKey", "src", "thumbnail"):
            if k in valore and (valore[k] or (k == "src" and senza_scelta)):
                valore[k] = dopo
        nuovi[ASSET + dopo] = Path(immagini) / dopo
        return
    if genere in ("corretta", "sino"):
        if not isinstance(dopo, bool):
            raise Rifiuto("Richiesta non valida.")
        if genere == "corretta":
            domande[tuple(percorso[:-2])] = (voce["singola"], percorso)
    elif opzionale and isinstance(dopo, str) and solo_righe_vuote(dopo):
        dopo = ""  # svuotando un testo formattato il browser lascia «<p><br></p>»
    elif genere == "testo":
        controlla_testo("", dopo)  # un campo semplice resta semplice
        if not opzionale and not dopo.strip() and valore.strip():
            raise Rifiuto("Il testo non può restare vuoto.")
    else:
        controlla_testo(valore, dopo)
    if not (opzionale and dopo == "" and chiave not in dove):  # vuoto dove non c'era: nessuna chiave in più
        dove[chiave] = dopo


def nel_manifest(manifest, nomi):
    """Se il manifest elenca gli asset, aggiunge i nuovi accanto al primo; il resto del file non cambia."""
    m = re.search(rb'<file\s+href="' + ASSET.encode() + rb'[^"]*"\s*(?:/>|>.*?</file>)', manifest, re.S)
    if not m:
        return manifest
    aggiunta = b"".join(b'<file href="' + n.encode() + b'"/>' for n in nomi if f'href="{n}"'.encode() not in manifest)
    return manifest[:m.end()] + aggiunta + manifest[m.end():]


def sostituzioni(z, modifiche, immagini=None):
    """{nome: byte} delle voci dello zip che cambiano o si aggiungono; vuoto se non ci sono modifiche."""
    if not modifiche:
        return {}
    testo, (da, a), dati = leggi_dati(z)
    nuovi = modifica_dati(dati, modifiche, immagini)
    grezzo = json.dumps(dati, separators=(",", ":"), ensure_ascii=False)  # la forma in cui Rise lo scrive
    try:
        grezzo = grezzo.encode()
    except UnicodeEncodeError:  # surrogati isolati: in ASCII si conservano
        grezzo = json.dumps(dati, separators=(",", ":")).encode()
    out = {DATI: (testo[:da] + base64.b64encode(grezzo).decode() + testo[a:]).encode()}
    if nuovi:
        if set(nuovi) & set(z.namelist()):
            nuovi = {n: f for n, f in nuovi.items() if n not in z.namelist()}
        manifest = z.read(MANIFEST)
        if (con := nel_manifest(manifest, nuovi)) != manifest:
            out[MANIFEST] = con
        out.update({n: f.read_bytes() for n, f in nuovi.items()})
    return out


def applica(zip_originale, modifiche, zip_uscita, immagini=None):
    """Scrive `zip_uscita`: senza modifiche è la copia byte per byte dell'originale."""
    with apri(zip_originale) as z:
        cambiate = sostituzioni(z, modifiche, immagini)
        if not cambiate:
            shutil.copyfile(zip_originale, zip_uscita)
            return
        parziale = Path(f"{zip_uscita}.parziale")
        try:
            with zipfile.ZipFile(parziale, "w") as out:
                out.comment = z.comment
                for v in z.infolist():
                    if v.filename in cambiate:
                        out.writestr(v, cambiate.pop(v.filename), compress_type=v.compress_type)
                    else:
                        with z.open(v) as da, out.open(v, "w") as a:
                            shutil.copyfileobj(da, a, 1024 * 1024)
                for nome, dati in cambiate.items():
                    out.writestr(nome, dati, compress_type=zipfile.ZIP_DEFLATED)
            parziale.replace(zip_uscita)
        finally:
            parziale.unlink(missing_ok=True)


def avvio(z):
    """La pagina con cui il pacchetto parte, dal manifest."""
    m = re.search(rb'<resource\b[^>]*?\shref="([^"]+)"', z.read(MANIFEST))
    nome = html.unescape(m[1].decode()) if m else ""
    if unquote(nome.split("?")[0]) not in z.namelist():
        raise Rifiuto("Il manifest del pacchetto non dice da dove parte il corso.", 422)
    return nome


# --- anteprima: un'origine a parte, in sola lettura, così il JavaScript del pacchetto non arriva alle API del ponte ---

ANTEPRIME = {}  # token -> (zip originale, voci sostituite, pagina d'avvio)
CONTENITORE = "_anteprima.html"
PAGINA = """<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><title>Anteprima</title>
<style>html,body{margin:0;height:100%;font:14px system-ui,sans-serif}body{display:flex;flex-direction:column}
output{display:block;padding:8px 12px;background:#efeadf}iframe{flex:1;border:0;width:100%}</style></head>
<body><output id="stato" aria-live="polite">Avvio del corso…</output>
<script>
const d={"cmi.core.student_id":"anteprima","cmi.core.student_name":"Anteprima, Utente","cmi.core.lesson_status":"not attempted",
"cmi.core.credit":"credit","cmi.core.lesson_mode":"normal","cmi.core.entry":"ab-initio","cmi.core.total_time":"0000:00:00"};
const STATI={"not attempted":"non iniziato",incomplete:"in corso",completed:"completato",passed:"superato",failed:"non superato",browsed:"sfogliato"};
const si=()=>"true";
function mostra(){const s=d["cmi.core.lesson_status"],p=d["cmi.core.score.raw"];
document.getElementById("stato").textContent="Stato: "+(STATI[s]||s)+" · Punteggio: "+(p===undefined||p===""?"nessuno":p)+" (prova: niente viene registrato)"}
window.API={LMSInitialize:si,LMSFinish:si,LMSCommit:si,LMSGetValue:k=>k in d?d[k]:k.endsWith("_count")?"0":"",
LMSSetValue:(k,v)=>{d[k]=String(v);mostra();return "true"},LMSGetLastError:()=>"0",LMSGetErrorString:()=>"",LMSGetDiagnostic:()=>""};
const f=document.createElement("iframe");f.title="Corso";f.allow="fullscreen";f.src=AVVIO;document.body.append(f);mostra();
</script></body></html>"""


def nuova_anteprima(zip_originale, modifiche, immagini):
    with apri(zip_originale) as z:
        voci = sostituzioni(z, modifiche, immagini)
        partenza = avvio(z)
    token = secrets.token_urlsafe(24)
    ANTEPRIME[token] = (Path(zip_originale), voci, partenza)
    while len(ANTEPRIME) > 4:
        del ANTEPRIME[next(iter(ANTEPRIME))]
    return token


class Anteprima(BaseHTTPRequestHandler):
    server_version = "anteprima"

    def log_message(self, formato, *args):
        pass

    def manda(self, stato, dati, tipo="text/plain; charset=utf-8", altre=()):
        self.send_response(stato)
        for k, v in (("Content-Type", tipo), ("Content-Length", str(len(dati))), ("X-Content-Type-Options", "nosniff"), ("Cache-Control", "no-store"), *altre):
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(dati)

    def do_GET(self):
        porta = self.server.server_address[1]
        if self.headers.get("Host", "") not in (f"127.0.0.1:{porta}", f"localhost:{porta}"):
            return self.manda(403, b"Host non ammesso.")
        token, _, nome = unquote(self.path.split("?")[0].split("#")[0]).lstrip("/").partition("/")
        if token not in ANTEPRIME:
            return self.manda(404, "Anteprima scaduta: riaprila.".encode())
        percorso, voci, partenza = ANTEPRIME[token]
        if nome == CONTENITORE:
            pagina = PAGINA.replace("AVVIO", json.dumps(partenza).replace("<", "\\u003c"))
            return self.manda(200, pagina.encode(), "text/html; charset=utf-8")
        try:
            dati = voci.get(nome)
            if dati is None:
                with zipfile.ZipFile(percorso) as z:
                    nomi_utf8(z)
                    dati = z.read(nome)  # shortcut: un video intero in memoria a richiesta; a pezzi se i corsi crescono
        except (KeyError, OSError, zipfile.BadZipFile):
            return self.manda(404, b"Non trovato.")
        tipo = mimetypes.guess_type(nome)[0] or "application/octet-stream"
        tipo = {".js": "text/javascript", ".vtt": "text/vtt", ".woff": "font/woff", ".wasm": "application/wasm"}.get(PurePosixPath(nome).suffix, tipo)
        r = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range") or "")
        if r and (r[1] or r[2]) and dati:
            lungo = len(dati)
            da, a = (int(r[1]), min(int(r[2] or lungo - 1), lungo - 1)) if r[1] else (max(lungo - int(r[2]), 0), lungo - 1)
            if da > a:
                return self.manda(416, b"", tipo, (("Content-Range", f"bytes */{lungo}"),))
            return self.manda(206, dati[da:a + 1], tipo, (("Content-Range", f"bytes {da}-{a}/{lungo}"), ("Accept-Ranges", "bytes")))
        self.manda(200, dati, tipo, (("Accept-Ranges", "bytes"),))

    do_HEAD = do_GET


def server_anteprima(porta):
    try:
        s = ThreadingHTTPServer(("127.0.0.1", porta), Anteprima)
    except OSError:  # porta occupata: una libera qualsiasi
        s = ThreadingHTTPServer(("127.0.0.1", 0), Anteprima)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s
