#!/usr/bin/env python3
"""Pacchetto Rise 360 dimostrativo, tutto inventato (testi e media), nel formato letto da crates/scorm/src/rise.rs.

    python3 rise_demo.py <uscita.zip>                              (serve ffmpeg nel PATH)
    python3 rise_demo.py <uscita.zip> --controlla <scormcraft>     importa, valida e controlla il risultato

Contiene anche una lezione quiz che registra il corso (soglia 70, 2 tentativi) e un pulsante verso
un'altra lezione: la loro forma viene dallo schema incluso nel runtime di Rise, NON è stata osservata
in un pacchetto vero.
"""
import base64
import json
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path


def ffmpeg(cartella, nome, *args):
    uscita = Path(cartella) / nome
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-fflags", "+bitexact", str(uscita)], check=True)
    return uscita.read_bytes()


def media():
    with tempfile.TemporaryDirectory() as d:
        sorgente = lambda s: ("-f", "lavfi", "-i", s)
        return {
            "magazzino.mp4": ffmpeg(d, "v.mp4", *sorgente("testsrc=size=640x360:rate=25:duration=4"), *sorgente("sine=frequency=330:duration=4"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest"),
            "annuncio.mp3": ffmpeg(d, "a.mp3", *sorgente("sine=frequency=550:duration=3")),
            "copertina.png": ffmpeg(d, "c.png", *sorgente("color=c=0x1f6f78:size=1280x720"), "-frames:v", "1"),
            "scaffale.png": ffmpeg(d, "s.png", *sorgente("color=c=0xe0a458:size=640x360"), "-frames:v", "1"),
            "magazzino.vtt": b"WEBVTT\n\n00:00.000 --> 00:02.000\nBenvenuti nel magazzino dei Biscotti Lunari.\n\n00:02.000 --> 00:04.000\nIn questo video inventato non succede nulla di vero.\n",
        }


def blocco(n, tipo, variante, voci, **altro):
    return {"id": f"blocco-{n}", "type": tipo, "family": tipo, "variant": variante, "items": [{"id": f"voce-{n}-{i}", **v} for i, v in enumerate(voci, 1)], **altro}


def titolo(n, testo, corpo):
    return blocco(n, "text", "heading paragraph", [{"heading": f"<p>{testo}</p>", "paragraph": f"<p>{corpo}</p>"}])


def continua(n, tipo="completeBlock"):
    return blocco(n, "divider", "continue", [{"type": tipo, "title": "Continua", "completeHint": "Completa il blocco qui sopra per andare avanti"}])


def domanda(n, testo, risposte, giuste, tipo="MULTIPLE_CHOICE"):
    return {
        "id": f"domanda-{n}", "type": tipo, "title": f"<p>{testo}</p>", "feedback": "",
        "answers": [{"id": f"risposta-{n}-{i}", "title": r, "correct": i in giuste} for i, r in enumerate(risposte)],
    }


def corso():
    linguette = [
        ("Ingresso", "Al Magazzino Lunare si entra dalla porta a forma di biscotto.", "scaffale.png"),
        ("Scaffali", "Gli scaffali blu tengono la farina di cometa, quelli gialli lo zucchero.", None),
        ("Uscita", "Il punto di ritrovo inventato è sotto la grande meridiana.", None),
    ]
    prima = [
        titolo(1, "Benvenuti al Magazzino Lunare", "Questo corso è una dimostrazione: aziende, luoghi e regole sono inventati."),
        continua(2, "continue"),
        blocco(3, "multimedia", "video", [{"media": {"video": {"key": "magazzino.mp4", "captions": [{"key": "magazzino.vtt", "code": "it"}]}}, "caption": "<p>Giro del magazzino</p>"}], settings={"forwardSeekRestricted": True}),
        blocco(4, "multimedia", "audio", [{"media": {"audio": {"key": "annuncio.mp3"}}, "caption": "<p>Annuncio di reparto</p>"}]),
        continua(5),
        blocco(6, "interactive", "tabs", [
            {"title": t, "description": f"<p>{d}</p>", **({"media": {"image": {"key": img, "dimensions": {"originalWidth": 640, "originalHeight": 360}}}} if img else {})}
            for t, d, img in linguette
        ]),
        continua(7),
        blocco(8, "knowledgeCheck", "multiple choice", [domanda(1, "Di che colore sono gli scaffali della farina di cometa?", ["Blu", "Gialli", "Viola"], {0})]),
    ]
    seconda = [
        titolo(11, "Le carte del turno", "Gira le carte per scoprire le regole del turno inventato."),
        blocco(12, "interactive", "flashcard", [
            {"front": {"description": "<p>Inizio turno</p>"}, "back": {"description": "<p>Saluta il gatto custode.</p>"}},
            {"front": {"description": "<p>Fine turno</p>"}, "back": {"description": "<p>Spegni la lanterna numero sette.</p>"}},
        ]),
        continua(13),
        blocco(14, "knowledgeCheck", "multiple response", [domanda(2, "Quali azioni fanno parte del turno?", ["Salutare il gatto", "Spegnere la lanterna", "Contare le nuvole"], {0, 1}, "MULTIPLE_RESPONSE")]),
        continua(15, "continue"),
        titolo(16, "Ripasso", "Se vuoi rivedere il video del magazzino, torna alla prima lezione."),
        # Pulsante interno: destinazione = id della lezione.
        blocco(17, "interactive", "button", [{"type": "lesson", "destination": "lezione-1", "label": "Torna alla prima lezione", "description": "<p>Rivedi il giro del magazzino.</p>"}]) | {"family": "buttons"},
    ]
    lezioni = [
        {"id": "lezione-1", "type": "blocks", "title": "Il magazzino", "items": prima},
        {"id": "lezione-2", "type": "blocks", "title": "Il turno", "items": seconda},
        # Nel quiz la risposta giusta è indicata per id, non sulle singole risposte.
        {"id": "lezione-quiz", "type": "quiz", "title": "Verifica finale", "settings": {"passingScore": 70, "retryCount": 2},
         "items": [{"id": "domanda-3", "type": "MULTIPLE_CHOICE", "title": "<p>Quale porta si usa per entrare?</p>", "feedbackType": "ANY", "correct": "risposta-3-0",
                    "answers": [{"id": "risposta-3-0", "title": "Quella a forma di biscotto"}, {"id": "risposta-3-1", "title": "Quella a forma di luna"}]}]},
    ]
    return {
        "labelSet": {"name": "Italiano", "iso639Code": "it", "labels": {"courseStart": "Inizia il corso"}},
        "fonts": [],
        "course": {
            "id": "demo-magazzino-lunare", "title": "Magazzino Lunare (dimostrazione)",
            "description": "<p>Corso dimostrativo con contenuti interamente inventati.</p>",
            "color": "#1f6f78", "navigationMode": "restricted",
            "theme": {"colorAccent": "#1f6f78", "blockCorners": "ROUNDED", "coverImageAlpha": 50},
            "coverImage": {"media": {"image": {"key": "copertina.png"}}},
            "exportSettings": {"completionPercentage": 100, "reporting": "passed-incomplete", "completeWith": "reporting", "quizId": "lezione-quiz"},
            "lessons": lezioni,
        },
    }


MANIFESTO = """<?xml version="1.0" encoding="UTF-8"?>
<manifest identifier="demo-magazzino-lunare" version="1" xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2">
  <metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
  <organizations default="o"><organization identifier="o"><title>Magazzino Lunare (dimostrazione)</title>
    <item identifier="i1" identifierref="r1"><title>Magazzino Lunare (dimostrazione)</title><adlcp:masteryscore>70</adlcp:masteryscore></item>
  </organization></organizations>
  <resources><resource identifier="r1" type="webcontent" adlcp:scormtype="sco" href="scormcontent/index.html"><file href="scormcontent/index.html"/></resource></resources>
</manifest>
"""


def scrivi(uscita):
    dati = base64.b64encode(json.dumps(corso(), ensure_ascii=False).encode()).decode()
    voci = {
        "imsmanifest.xml": MANIFESTO.encode(),
        "scormcontent/index.html": b"<!doctype html><title>Demo</title><p>Pacchetto dimostrativo: va importato, non eseguito.</p>",
        "scormcontent/runtime-data.js": f'__jsonp("runtime-data.js","{dati}")'.encode(),
        **{f"scormcontent/assets/{n}": b for n, b in media().items()},
    }
    with zipfile.ZipFile(uscita, "w", zipfile.ZIP_DEFLATED) as z:
        for nome, contenuto in voci.items():
            z.writestr(zipfile.ZipInfo(nome), contenuto, zipfile.ZIP_DEFLATED)  # data fissa


def controlla(uscita, binario):
    with tempfile.TemporaryDirectory() as d:
        # La CLI non ha un comando "import": si passa da `scormcraft mcp`, come fa il ponte.
        richiesta = {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "course_import", "arguments": {"path": f"{d}/corso", "source": str(Path(uscita).resolve())}}}
        p = subprocess.run([binario, "mcp"], input=json.dumps(richiesta) + "\n", capture_output=True, text=True, check=True)
        r = json.loads(p.stdout.splitlines()[-1])
        assert "error" not in r and not r["result"].get("isError"), p.stdout
        print(r["result"]["content"][0]["text"])
        subprocess.run([binario, "validate", f"{d}/corso/course.json"], check=True)
        c = json.loads(Path(f"{d}/corso/course.json").read_text())
    lezioni = [s["slides"] for s in c["scenes"] if not s["id"].startswith("presentation-")]
    assert len(lezioni) == 3 and len(lezioni[0]) != len(lezioni[1]), [len(x) for x in lezioni]
    assert [s["type"] for s in lezioni[2]] == ["quiz", "results"], "lezione quiz"
    assert c["scoring"]["passingScore"] == 70 and lezioni[2][1]["maxRetries"] == 2, "soglia o tentativi del quiz"
    tipi = lambda v: ([v.get("type")] + [t for x in v.values() for t in tipi(x)]) if isinstance(v, dict) else [t for x in v for t in tipi(x)] if isinstance(v, list) else []
    assert any({"video", "audio"} <= set(tipi(s.get("blocks", []))) for s in lezioni[0]), "video e audio non sono sulla stessa pagina"
    assert any(s.get("layers") for s in lezioni[0]), "schede assenti"
    assert "magazzino" in json.dumps(c) and ".vtt" in json.dumps(c), "sottotitoli assenti"
    assert "goToSlide" in json.dumps(lezioni[1]), "pulsante verso la prima lezione assente"
    print("OK: diapositive per lezione", [len(x) for x in lezioni])


if __name__ == "__main__":
    if len(sys.argv) not in (2, 4) or (len(sys.argv) == 4 and sys.argv[2] != "--controlla"):
        sys.exit(__doc__)
    scrivi(sys.argv[1])
    if len(sys.argv) == 4:
        controlla(sys.argv[1], sys.argv[3])
